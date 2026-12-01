import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of what the MMU does on every memory access. Not meant to compile. */
export const code = parseMarkedCode(`
paddr_t translate(vaddr_t va) {
    if (va >= (1UL << LOGICAL_BITS))        /* beyond the address space */ //@limit
        trap(ADDRESSING_ERROR);                                            //@limit
    unsigned page   = va >> OFFSET_BITS;    /* high bits */                //@split
    unsigned offset = va & (PAGE_SIZE - 1); /* low bits */                 //@split
    if (!page_table[page].valid)            /* check the valid bit */      //@valid
        trap(PAGE_FAULT);                                                  //@valid
    unsigned frame = page_table[page].frame;  /* one extra memory read */  //@lookup
    return frame * PAGE_SIZE + offset;      /* = (frame << OFFSET_BITS) | offset */ //@physical
}
`);
