import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of a swapping dispatcher. Not meant to compile. */
export const code = parseMarkedCode(`
void dispatch(struct proc *p) {                                                        //@request
    if (footprint(p) > RAM_SIZE) { fail(p); return; }  /* can never run */             //@fail
    if (is_resident(p)) { touch_lru(p); goto run; }    /* nothing to move */           //@hit
    while (free_memory() < footprint(p)) {             /* make room */                 //@evict
        struct proc *v = least_recently_run();                                         //@evict
        write_to_backing_store(v);                     /* swap out: v is dirty */      //@evict
        free_memory_of(v);                                                             //@evict
    }
    read_from_backing_store(p);                        /* swap in (or first load) */   //@load
run:
    run_for_one_quantum(p);                            /* useful work */               //@run
}
`);
