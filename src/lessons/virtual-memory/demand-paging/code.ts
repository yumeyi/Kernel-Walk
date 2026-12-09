import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of the page-fault path: the hardware traps, the kernel handler does the rest. */
export const code = parseMarkedCode(`
paddr_t mmu_access(struct proc *p, vaddr_t va) {   /* hardware, on every reference */
    pte_t pte = p->page_table[va >> OFFSET_BITS];                             //@access
    if (!pte.valid)                      /* bit 0: not in memory */           //@access
        raise(PAGE_FAULT, va);           /* trap to the kernel, see below */  //@trap
    return (pte.frame << OFFSET_BITS) | (va & OFFSET_MASK);                   //@hit
}

void page_fault_handler(struct proc *p, vaddr_t va) {
    /* entered through the trap: user mode -> kernel mode, registers saved */ //@trap
    unsigned page = va >> OFFSET_BITS;                                        //@trap
    if (!in_address_space(p, page)) {    /* the PCB's own table, not the page table */ //@check
        kill(p, SIGSEGV);                /* illegal reference: terminate */   //@illegal
        return;                                                               //@illegal
    }
    frame_t f = take_free_frame();                                            //@find-free
    if (f == NO_FRAME) {                                                      //@pick-victim
        struct page *victim = choose_victim();  /* page replacement */        //@pick-victim
        if (victim->dirty)                                                    //@writeback
            disk_write(victim->block, victim->frame);  /* the faulting process waits for this too */ //@writeback
        victim->pte.valid = 0;           /* the old owner loses its frame */  //@update-victim
        f = victim->frame;                                                    //@update-victim
    }
    block_process(p);                    /* running → waiting (I/O queue) */    //@read-start
    disk_read(backing_block(p, page), f); /* slow: other processes run now */ //@read-start
    /* ... disk interrupt: the read is complete, p becomes ready again ... */ //@read-done
    p->page_table[page].frame = f;                                            //@update
    p->page_table[page].valid = 1;       /* the page is now in memory */      //@update
    /* return from trap: the faulting instruction runs again from scratch */  //@restart
}
`);
