import { parseMarkedCode } from '@/engine/code';

/* Simplified sketches of the real mechanisms (not complete programs): the names follow Linux,
   but locking details such as lockdep, PREEMPT_RT and memory-order variants are left out. */
export const code = parseMarkedCode(`
/* ---- Linux spinlock (kernel/locking/spinlock.c, simplified) ---- */
void spin_lock_irqsave_sketch(spinlock_t *l, unsigned long *flags) {
    local_irq_save(*flags);          /* mask local interrupts */     //@sl-disable
    preempt_disable();               /* no switch while we hold it */ //@sl-disable
    while (!atomic_try_acquire(&l->val))   /* queued: FIFO order */  //@sl-acquire
        cpu_relax();          /* head: lock word; others: own node */ //@sl-acquire
}
/* ... critical section: short, must never sleep ... */              //@sl-critical
void spin_unlock_irqrestore_sketch(spinlock_t *l, unsigned long flags) {
    atomic_release(&l->val);         /* next queued waiter takes it */ //@sl-release
    local_irq_restore(flags);        /* interrupts back on */        //@sl-release
    preempt_enable();                /* may reschedule now */        //@sl-release
}

/* ---- futex-based mutex (user space, lock after Drepper's "mutex2", unlock glibc-style) ---- */
void lock(int *f) {                  /* 0 free, 1 locked, 2 contended */
    int c = cmpxchg(f, 0, 1);        /* fast path: no syscall */     //@fx-fast
    if (c == 0) return;                                              //@fx-fast
    do {
        if (c == 2 || cmpxchg(f, 1, 2) != 0)  /* mark: waiters exist */ //@fx-wait
            futex(f, FUTEX_WAIT, 2); /* sleep only if *f is still 2 */ //@fx-wait
    } while ((c = cmpxchg(f, 0, 2)) != 0);  /* retry as "contended" */ //@fx-wait
}
/* kernel side of FUTEX_WAIT */
long futex_wait_sketch(int *uaddr, int val) {
    bucket = hash(uaddr); spin_lock(&bucket->lock);  /* per-futex queue */ //@fx-queue
    if (*uaddr != val) { spin_unlock(&bucket->lock); return -EAGAIN; }           //@fx-queue
    enqueue(bucket, current); spin_unlock(&bucket->lock); schedule();            //@fx-queue
    return 0;
}
void unlock(int *f) {
    if (xchg(f, 0) == 2)             /* someone is waiting? */       //@fx-wake
        futex(f, FUTEX_WAKE, 1);     /* wake exactly one */          //@fx-wake
}

/* ---- RCU: replace a configuration object ---- */
int reader(void) {
    rcu_read_lock();                                                 //@rcu-read
    struct cfg *c = rcu_dereference(global_cfg);                     //@rcu-read
    int v = c->value;                /* old or new, never a mix */   //@rcu-read
    rcu_read_unlock();                                               //@rcu-read
    return v;
}
void writer(int v) {                 /* called with the update_lock MUTEX held: it may sleep */
    struct cfg *old = global_cfg;
    struct cfg *nw = kmalloc(sizeof *nw, GFP_KERNEL);
    *nw = *old; nw->value = v;       /* copy, then modify the copy */
    rcu_assign_pointer(global_cfg, nw);   /* publish with one store */ //@rcu-publish
    synchronize_rcu();               /* wait for pre-existing readers */ //@rcu-grace
    kfree(old);                      /* nobody can see it any more */ //@rcu-reclaim
}

/* ---- Windows dispatcher objects: thread A waits, thread B signals ---- */
HANDLE ev = CreateEvent(NULL, FALSE, FALSE, NULL); /* auto-reset */
WaitForSingleObject(ev, INFINITE);   /* nonsignaled: thread waits */ //@win-wait
SetEvent(ev);                        /* object becomes signaled */   //@win-signal
/* auto-reset event: exactly one waiter is released, then the */  //@win-release
/* object returns to nonsignaled; a mutex hands ownership to it; */  //@win-release
/* a manual-reset event (CreateEvent(..., TRUE, ...)) releases */  //@win-release
/* every waiter and stays signaled until ResetEvent() */  //@win-release
/* kernel mode (driver code): */
KeAcquireSpinLock(&lock, &oldIrql);  /* raise to DISPATCH_LEVEL */   //@win-spin
KeReleaseSpinLock(&lock, oldIrql);                                   //@win-spin
`);
