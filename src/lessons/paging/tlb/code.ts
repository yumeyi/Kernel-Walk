import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of the TLB path in the MMU. Not meant to compile. */
export const code = parseMarkedCode(`
paddr_t translate(int asid, unsigned page, unsigned offset) {
    tlb_entry *e = tlb_lookup(asid, page);   /* all entries compared at once */ //@hit
    if (e)
        return e->frame * PAGE_SIZE + offset;   /* hit: 1 memory access */      //@hit
    unsigned frame = page_table[page].frame;    /* miss: +1 memory access */    //@miss
    if (tlb_full())
        tlb_evict_one();                        /* FIFO or LRU victim */        //@evict
    tlb_insert(asid, page, frame);                                              //@fill
    return frame * PAGE_SIZE + offset;
}

void context_switch(struct proc *next) {
    load_page_table_base(next->pgdir);
    if (!HAVE_ASID)
        tlb_flush_all();                        /* stale translations! */       //@flush
}
`);
