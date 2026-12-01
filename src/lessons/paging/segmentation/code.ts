import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of the segmentation hardware. Not meant to compile. */
export const code = parseMarkedCode(`
paddr_t translate(struct proc *p, unsigned seg, unsigned offset) {
    if (seg >= p->stlr)               /* segment number beyond the table */ //@stlr-check
        trap(ADDRESSING_ERROR);                                            //@stlr-trap
    struct segment s = p->seg_table[seg];                                  //@limit-check
    if (offset >= s.limit)            /* legal offsets are 0 .. limit-1 */ //@limit-check
        trap(ADDRESSING_ERROR);                                            //@limit-trap
    return s.base + offset;           /* one addition, no frames */        //@add
}
`);
