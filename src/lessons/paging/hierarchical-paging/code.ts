import { parseMarkedCode } from '@/engine/code';

/* A software model of what the MMU does in hardware. Constants depend on the architecture:
   x86-64 has LEVELS = 4 (5 with LA57), BITS = 9, PTE_SIZE = 8, OFFSET_BITS = 12. */
export const code = parseMarkedCode(`
uint64_t walk(uint64_t cr3, uint64_t va) {
    uint64_t table = cr3 & ADDR_MASK;           /* physical base of the root table */ //@start
    for (int lvl = LEVELS - 1; lvl >= 0; lvl--) {
        unsigned idx = (va >> (OFFSET_BITS + BITS * lvl)) & INDEX_MASK; /* this level's bits */ //@index
        uint64_t pte = read_phys(table + idx * PTE_SIZE, PTE_SIZE); /* one access per level */ //@read
        if (!(pte & PTE_PRESENT))                 /* entry (and everything below) absent */ //@fault
            raise_page_fault(va);                                                   //@fault
        if ((lvl == 1 || lvl == 2) && (pte & PTE_PS)) { /* x86-64: PS valid at PD/PDPT only */ //@huge
            uint64_t low = (1ull << (OFFSET_BITS + BITS * lvl)) - 1;                 //@huge
            return (pte & ~low & PHYS_MASK) | (va & low);  /* stop early, bigger offset */ //@huge
        }
        table = pte & ADDR_MASK;                  /* next table (or the data frame) */ //@next
    }
    return table | (va & OFFSET_MASK);            /* frame base + page offset */     //@combine
}

uint64_t pa = walk(cr3, va);                      /* the TLB caches this result */   //@access
uint8_t byte = read_phys(pa);                     /* the access that was asked for */ //@access
`);
