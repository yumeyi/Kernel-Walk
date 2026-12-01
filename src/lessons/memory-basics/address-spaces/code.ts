import { parseMarkedCode } from '@/engine/code';

/* What the hardware does for every memory reference of a user process. Not meant to compile. */
export const code = parseMarkedCode(`
/* registers loaded by the kernel, in kernel mode only */
uint32_t base_reg, limit_reg;

uint32_t mmu_translate(uint32_t logical) {         /* logical = what the program sees */   //@issue
    if (logical >= limit_reg)                      /* compare BEFORE adding the base */    //@check
        trap_to_kernel(ADDRESSING_ERROR);          /* illegal: the OS usually kills P */   //@trap
    return base_reg + logical;                     /* relocation: this is the physical */  //@relocate
}

void kernel_move_process(struct proc *p, uint32_t new_base) {                              //@move
    memmove(phys(new_base), phys(p->base), p->limit); /* copy the image (ranges may overlap) */ //@move
    p->base = new_base; base_reg = new_base;       /* then reload the base register */     //@move
}
`);
