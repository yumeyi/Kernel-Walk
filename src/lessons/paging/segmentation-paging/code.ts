import { parseMarkedCode } from '@/engine/code';

/* A software model of the IA-32 translation hardware (protected mode, 4 KB pages). */
export const code = parseMarkedCode(`
uint32_t translate(uint16_t selector, uint32_t offset) {
    unsigned index = selector >> 3;                 /* bits 3-15; bit 2 = table (GDT/LDT), bits 0-1 = RPL */ //@sel
    struct descriptor d = gdt[index];               /* one memory read at gdtr.base + index * 8 */ //@fetch
    uint32_t limit = d.g ? (d.limit << 12) | 0xFFF : d.limit;  /* granularity bit */ //@limit-check
    if (offset > limit)                             /* legal offsets are 0 .. limit */ //@limit-check
        raise_general_protection(0);                 /* #GP (#SS for the stack segment): refused before paging */ //@limit-fault
    uint32_t linear = d.base + offset;              /* modulo 2^32 */ //@linear
    unsigned dir = linear >> 22;                    /* top 10 bits */ //@split
    unsigned tbl = (linear >> 12) & 0x3FF;          /* next 10 bits; low 12 bits = page offset */ //@split
    pde_t pde = read_phys(cr3 + dir * 4);           /* page directory entry */ //@pde
    if (!(pde & PDE_PRESENT))                       /* no page table at all */
        raise_page_fault(linear);
    pte_t pte = read_phys(frame_addr(pde) + tbl * 4); /* page table entry */ //@pte
    if (!(pte & PTE_PRESENT))                       /* same check one level down */ //@pte-fault
        raise_page_fault(linear);                   /* #PF: the OS may bring the page in */ //@pte-fault
    return frame_addr(pte) | (linear & 0xFFF);      /* frame base + page offset */ //@combine
}

uint8_t byte = read_phys(translate(sel, off));      /* the access that was asked for */ //@access
`);
