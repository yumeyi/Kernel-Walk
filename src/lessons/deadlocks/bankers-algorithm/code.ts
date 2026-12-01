import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C (vectors are compared component-wise). Not meant to compile. */
export const code = parseMarkedCode(`
bool request_resources(int i, int request[]) {
    if (!leq(request, need[i]))              /* asked for more than declared */ //@req-check1
        error();                                                                //@req-error
    if (!leq(request, available))            /* not enough right now */         //@req-check2
        return wait(i);                                                         //@req-wait
    available  -= request;                   /* pretend to allocate */          //@req-pretend
    allocation[i] += request;                                                   //@req-pretend
    need[i]    -= request;                                                      //@req-pretend
    if (is_safe()) return true;              /* grant */                         //@req-grant
    restore(available, allocation[i], need[i]);   /* unsafe: undo, make i wait */ //@req-restore
    return wait(i);
}

bool is_safe(void) {
    work = available;  finish[] = false;                                        //@safety-init
    for (;;) {
        i = first unfinished process with need[i] <= work;                      //@scan
        if (no such i) break;
        work += allocation[i];               /* i finishes and releases */      //@release
        finish[i] = true;
    }
    return all finish[];                     /* safe iff everyone can finish */ //@safe
                                             /* false: some process can never finish */ //@unsafe
}
`);
