import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C (vectors are compared component-wise). Not meant to compile. */
export const code = parseMarkedCode(`
int find_deadlock(int deadlocked[]) {
    work = available;                                                       //@init
    for (i = 0; i < n; i++)                                                 //@init
        finish[i] = is_zero(allocation[i]);   /* holds nothing: cannot wait in a cycle */ //@init
    for (;;) {
        i = first unfinished process with request[i] <= work;               //@scan
        if (no such i) break;
        work += allocation[i];                /* i could finish and release */ //@release
        finish[i] = true;
    }
    return the set of i with !finish[i];      /* these are deadlocked */    //@deadlock
                                              /* (an empty set: no deadlock) */ //@free
}

void recover(void) {
    while (find_deadlock(set)) {
        v = process in set holding the most units;  /* tie: lowest number */ //@victim
        abort(v);  available += allocation[v];  /* release everything it held */ //@victim
    }                                                                       //@rerun
}

void recover_all(int set[]) {
    for each v in set: abort(v), available += allocation[v];                //@abort-all
}
`);
