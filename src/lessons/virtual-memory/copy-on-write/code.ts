import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of fork() and of the page-fault handler with copy-on-write. Not meant to compile. */
export const code = parseMarkedCode(`
void fork_address_space(struct proc *parent, struct proc *child) {
    for (int p = 0; p < NPAGES; p++) {
        pte_t *pte = &parent->page_table[p];
        if (pte->present && pte->writable) {   /* only writable pages need protection */ //@fork
            pte->writable = 0; pte->cow = 1;   /* parent loses write permission too */    //@fork
        }
        child->page_table[p] = *pte;           /* copy the entry, not the page */         //@fork
        if (pte->present) frame_ref[pte->frame]++;                                       //@fork
    }
    flush_tlb(parent);                         /* stale writable entries must go */       //@fork
}

void mmu_access(struct proc *p, vaddr_t va, bool is_write) {   /* hardware, every access */
    pte_t *pte = &p->page_table[va >> OFFSET_BITS];                                      //@access
    if (pte->present && (!is_write || pte->writable))                                    //@access
        return;                                /* allowed: completes at full speed */    //@ok
    raise(PAGE_FAULT, p, va, is_write);        /* trap to the kernel's handler */        //@raise
}

void page_fault(struct proc *p, vaddr_t va, bool is_write) {
    pte_t *pte = &p->page_table[va >> OFFSET_BITS];
    if (!pte->present) {                       /* untouched anonymous page */            //@zero
        frame_t f = alloc_frame();             /* zero-fill-on-demand */                 //@zero
        memset(frame_addr(f), 0, PAGE_SIZE);   /* never leak another process's data */   //@zero-map
        frame_ref[f] = 1;                                                                //@zero-map
        *pte = (pte_t){ .present = 1, .writable = 1, .frame = f };                       //@zero-map
        return;                                                                          //@zero-map
    }
    if (!is_write || !pte->cow) {              /* a real violation */                    //@fault-check
        kill(p, SIGSEGV);                                                                //@segv
        return;                                                                          //@segv
    }
    if (frame_ref[pte->frame] > 1) {           /* still shared: copy it */               //@fault-shared
        frame_t f = alloc_frame();                                                       //@copy-alloc
        copy_page(f, pte->frame);                                                        //@copy
        frame_ref[pte->frame]--; frame_ref[f] = 1;                                       //@copy
        pte->frame = f;                                                                  //@copy
    }                                          /* else: last owner, no copy */           //@reuse
    pte->writable = 1; pte->cow = 0;           /* retry the write */                     //@restart
}

void process_exit(struct proc *p) {
    for (int i = 0; i < NPAGES; i++)                                                     //@exit
        if (p->page_table[i].present && --frame_ref[p->page_table[i].frame] == 0)        //@exit
            free_frame(p->page_table[i].frame);        /* last user releases it */       //@exit
}
`);
