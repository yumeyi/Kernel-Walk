import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of the checks the MMU performs on every access. Not meant to compile. */
export const code = parseMarkedCode(`
paddr_t access(struct proc *p, vaddr_t va, enum op op) {
    unsigned page   = va >> OFFSET_BITS;                       //@split
    unsigned offset = va & (PAGE_SIZE - 1);                    //@split
    if (page >= p->ptlr)            /* beyond the table's length */ //@ptlr-check
        trap(ADDRESSING_ERROR);                                //@ptlr-trap
    pte_t pte = p->page_table[page];                           //@valid-check
    if (!pte.valid)                 /* not mapped */           //@valid-check
        trap(PAGE_FAULT);                                      //@valid-trap
    if (!(pte.perm & op))           /* r, w or x not granted */ //@perm-check
        trap(PROTECTION_FAULT);                                //@perm-trap
    return pte.frame * PAGE_SIZE + offset;                     //@physical
}
`);
