import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C: the general structure of a process with a critical section. Not meant to compile. */
export const code = parseMarkedCode(`
while (true) {
    /* ---- entry section ---- */                                    //@entry
    acquire(&lock);                     /* ask permission */         //@entry

    /* ---- critical section ---- */                                 //@critical
    counter++;                          /* shared data */            //@critical

    /* ---- exit section ---- */                                     //@exit
    release(&lock);                     /* I am done */              //@exit

    /* ---- remainder section ---- */                                //@remainder
    do_other_work();                    /* no shared data */         //@remainder
}
`);
