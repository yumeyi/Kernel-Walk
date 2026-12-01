import { parseMarkedCode, type MarkedCode } from '@/engine/code';
import type { ShareMode } from './engine';

/* Compile: gcc -Wall -Wextra -o prop_share prop_share.c */
const lottery = parseMarkedCode(`
#include <stdio.h>
#include <stdlib.h>

struct proc { const char *name; int tickets; int wins; };

int pick_lottery(struct proc p[], int n, int total_tickets) {
    int winner = rand() % total_tickets;                /* random ticket */ //@lottery-draw
    int counter = 0;
    for (int i = 0; i < n; i++) {
        counter += p[i].tickets;                        //@lottery-walk
        if (counter > winner)
            return i;                                   //@lottery-win
    }
    return n - 1;
}

int main(void) {
    struct proc p[] = { {"P1", 200, 0}, {"P2", 80, 0}, {"P3", 400, 0} };
    srand(42);
    for (int t = 0; t < 20; t++) {
        int idx = pick_lottery(p, 3, 680);
        p[idx].wins++;
    }
    for (int i = 0; i < 3; i++)                         //@lottery-done
        printf("%s: %d wins\\n", p[i].name, p[i].wins);
    return 0;
}
`);

const stride = parseMarkedCode(`
/* Stride scheduling: deterministic proportional share (Waldspurger & Weihl, 1995). */
#define STRIDE_NUMERATOR 10000

struct proc {
    const char *name;
    int tickets;
    double stride;   /* STRIDE_NUMERATOR / tickets */
    double pass;     /* starts at 0 */
};

void stride_tick(struct proc p[], int n) {
    int best = 0;
    for (int i = 1; i < n; i++) {                       //@stride-pick
        if (p[i].pass < p[best].pass)
            best = i;
    }
    run_one_quantum(&p[best]);
    p[best].pass += p[best].stride;                     //@stride-advance
}

/* After one full cycle (e.g. 17 ticks for 200/80/400), passes equalize. */
void finish(void) { }                                   //@stride-done
`);

const fairShare = parseMarkedCode(`
/* Two-level Fair-Share scheduler: first balance groups, then tasks inside the group. */
struct group {
    char id;
    int weight;
    double stride, pass;
    struct proc *members;
    int n_members;
};

void fair_share_tick(struct group g[], int ng) {
    struct group *best_g = &g[0];
    for (int i = 1; i < ng; i++) {                      //@fair-group
        if (g[i].pass < best_g->pass)
            best_g = &g[i];
    }
    struct proc *best_p = pick_min_pass(best_g);        //@fair-proc
    run_one_quantum(best_p);
    best_g->pass += best_g->stride;                     //@fair-advance
    best_p->pass += best_p->stride;
}

void finish(void) { }                                   //@fair-done
`);

const BY_MODE: Record<ShareMode, MarkedCode> = {
  lottery,
  stride,
  'fair-share': fairShare,
};

export const codeFor = (mode: ShareMode): MarkedCode => BY_MODE[mode];
