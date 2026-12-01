import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { HmtMode } from './engine';

/* Compile: gcc -Wall -Wextra -o hmt_sim hmt_sim.c */
const coarse = parseMarkedCode(`
#include <stdio.h>

#ifndef STALL_LEN
#define STALL_LEN 4                                     /* the stall slider */
#endif
#ifndef SWITCH_COST
#define SWITCH_COST 1                                   /* the switch slider */
#endif

struct hw_thread { int pc, len, stall; const char *ops; };

static int ready(const struct hw_thread *t) { return t->pc < t->len && t->stall == 0; }
static int done(const struct hw_thread *t) { return t->pc >= t->len && t->stall == 0; }
static int stall_cycles;

/* One clock cycle of a coarse-grained core; returns 1 if an op issued. */
int step_coarse(struct hw_thread th[2], int *active, int *flush_left) {
    int stalled[2] = { th[0].stall > 0, th[1].stall > 0 }; /* misses outstanding now */
    struct hw_thread *cur = &th[*active];
    int other = 1 - *active, issued = 0, miss = 0;
    if (*flush_left > 0) {
        (*flush_left)--;                                /* drain old thread's pipeline */ //@coarse-flush-cont
    } else if (ready(cur)) {
        char op = cur->ops[cur->pc++];                  //@coarse-issue
        issued = 1;
        miss = op == 'M';
    } else if (ready(&th[other])) {
        *active = other;                                /* first flush cycle of the switch */
        *flush_left = SWITCH_COST - 1;                  //@coarse-flush-start
    } else {
        stall_cycles++;                                 /* nobody can issue: cycle lost */ //@coarse-stall
    }
    for (int h = 0; h < 2; h++)                         /* misses progress, even during a flush */
        if (stalled[h]) th[h].stall--;
    if (miss) cur->stall = STALL_LEN;                   /* cache miss: wait STALL_LEN cycles */
    return issued;
}

int main(void) {
    struct hw_thread th[2] = { {0, 5, 0, "CMCMC"}, {0, 5, 0, "CMCMC"} };
    int active = 0, flush_left = 0, cycles = 0;
    while (!done(&th[0]) || !done(&th[1])) {
        step_coarse(th, &active, &flush_left);
        cycles++;
    }
    printf("%d cycles, %d lost to stalls\\n", cycles, stall_cycles); //@coarse-done
    return 0;
}
`);

const single = parseMarkedCode(`
/* Single hardware thread: memory stalls leave the pipeline idle. */
void step_single(struct hw_thread *cur) {
    if (cur->stall > 0) {
        cur->stall--;                                   /* pipeline frozen waiting on RAM */ //@single-stall
        return;
    }
    char op = cur->ops[cur->pc++];                      //@single-issue
    if (op == 'M') cur->stall = STALL_LEN;
}

void on_finish(void) { }                                //@single-done
`);

const fine = parseMarkedCode(`
/* Fine-grained multithreading: zero-cost interleaving every cycle. */
void step_fine(struct hw_thread th[2], int *turn) {
    int first = *turn, second = 1 - first;
    int h = ready(&th[first]) ? first : (ready(&th[second]) ? second : -1);
    if (h < 0) {
        wait_all_stalls(th);                            //@fine-stall
        return;
    }
    issue_from(&th[h]);                                 /* no pipeline flush needed */ //@fine-issue
    *turn = 1 - h;
}

void on_finish(void) { }                                //@fine-done
`);

const smt = parseMarkedCode(`
/* Simultaneous Multithreading (SMT / Hyper-Threading): 2-wide superscalar core. */
void step_smt(struct hw_thread th[2]) {
    int r0 = ready(&th[0]), r1 = ready(&th[1]);
    if (r0 && r1) {
        issue_slot(0, &th[0]);                          /* issue H0 & H1 in SAME cycle */ //@smt-dual
        issue_slot(1, &th[1]);
    } else if (r0 || r1) {
        issue_slot(0, r0 ? &th[0] : &th[1]);            //@smt-single
    } else {
        wait_all_stalls(th);                            //@smt-stall
    }
}

void on_finish(void) { }                                //@smt-done
`);

const BY_MODE: Record<HmtMode, MarkedCode> = {
  single,
  coarse,
  fine,
  smt,
};

export const codeFor = (mode: HmtMode): MarkedCode => BY_MODE[mode];
