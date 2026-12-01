import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of a flash translation layer. Not meant to compile. */
export const code = parseMarkedCode(`
void ftl_write(int lpn, const void *data) {                                           //@write
    invalidate(l2p[lpn]);                      /* the old copy becomes garbage */     //@write
    ensure_free_page();                        /* may collect garbage first */        //@write
    int ppn = next_free_page(active_block);    /* pages are programmed in order */     //@program
    flash_program(ppn, data);                  /* a page can only be written once */   //@program
    l2p[lpn] = ppn;                            /* remap: logical -> new page */        //@program
}

void ensure_free_page(void) {
    while (!page_available(active_block)) {
        if (erased_blocks() >= 2) {                                                    //@newblock
            active_block = wear_leveling ? least_erased_block()  /* dynamic wear leveling */ //@newblock-level
                                         : first_erased_block();                        //@newblock-first
            break;
        }
        active_block = only_erased_block();        /* GC copies into the reserve */    //@gc
        int victim = wear_leveling && spread() >= 2                                      //@gc
                   ? least_worn_block()                    /* static wear leveling */  //@gc-level
                   : block_with_fewest_valid_pages();      /* greedy */                //@gc-greedy
        for_each_valid_page(victim, p) {                                               //@copy
            int n = next_free_page(active_block);                                      //@copy
            flash_program(n, flash_read(p));       /* copy: an extra flash write */     //@copy
            l2p[owner_of(p)] = n;                                                      //@copy
        }
        flash_erase(victim);                       /* erase works on whole blocks */   //@erase
    }
}

void ftl_trim(int lpn) {
    if (l2p[lpn] == NONE) return;              /* nothing stored: TRIM is a no-op */   //@trim-none
    invalidate(l2p[lpn]); l2p[lpn] = NONE;     /* host: "data unused" */              //@trim
}

int ftl_read(int lpn) {
    if (l2p[lpn] == NONE) return NO_DATA;      /* never written, or trimmed */        //@read-none
    return flash_read(l2p[lpn]);                                                       //@read
}
`);
