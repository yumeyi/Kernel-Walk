import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C: one line of attack per condition. Not meant to compile. */
export const code = parseMarkedCode(`
/* 1. Break mutual exclusion: readers take no lock */
rcu_read_lock();                              /* no exclusive hold */   //@mutex
cfg = rcu_dereference(global_cfg);            /* just read it */        //@mutex
rcu_read_unlock();                                                      //@mutex

/* 2. Break hold and wait: all or nothing, or never wait while holding */
lock_all(&a, &b);                             /* request all at once */ //@holdWait
lock(&a);                                     /* or: try, do not wait */ //@holdWait
if (trylock(&b) != 0) {                       /* cannot get b */        //@holdWait
    unlock(&a);                               /* give up a, retry */    //@holdWait
    goto retry;                                                         //@holdWait
}                                                                       //@holdWait

/* 3. Break no preemption: the system takes the resource away */
if (!available(r)) {                          /* request cannot be met */ //@noPreempt
    save_state(holder);                       /* roll the holder back */  //@noPreempt
    revoke(holder, r);                        /* give r to the requester */ //@noPreempt
}                                                                       //@noPreempt

/* 4. Break circular wait: one global order */
if (a > b) swap(&a, &b);                      /* lower rank first */    //@circular
lock(a);                                                                //@circular
lock(b);                                                                //@circular
`);
