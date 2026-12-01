import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of a Treiber stack. T1 runs one pop(); T2 runs pop(), pop(), then push(A). Not meant to compile. */
export const code = parseMarkedCode(`
struct node { struct node *next; };
atomic(struct node *) head;             /* in 'tagged' mode: pointer + version counter */

struct node *pop(void) {
    struct node *old, *next;
    do {
        old = head;                                                  //@t1-0,t2-0,t2-4
        if (old == NULL) return NULL;                                //@t1-1,t2-1,t2-5
        next = old->next;               /* may read a freed node! */ //@t1-2,t2-2,t2-6
    } while (!CAS(&head, old, next));   /* head still == old ? */    //@t1-3,t2-3,t2-7
    return old;                         /* caller frees it */
}

void push(struct node *n) {             /* T2 pushes A again */
    n = alloc(A);                       /* malloc reuses the freed block */ //@t2-8
    do {
        old = head;                                                  //@t2-9
        n->next = old;                                               //@t2-10
    } while (!CAS(&head, old, n));                                   //@t2-11
}
`);
