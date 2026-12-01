import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of the kernel paths behind mmap(), read()/write() and msync(). Not meant to compile. */
export const code = parseMarkedCode(`
void *mmap_file(struct proc *p, struct file *f, int flags) {
    vma_t *v = add_vma(p, f, flags);          /* record the range only; no page is read yet */ //@map
    v->shared = (flags & MAP_SHARED) != 0;                                                  //@map
    return v->start;                                                                        //@map
}

void munmap_file(struct proc *p, vma_t *v) {
    for (pte_t *e = first_pte(v); e < end_pte(v); e++)                                      //@unmap
        if (e->present && is_private_copy(e->frame)) free_frame(e->frame); /* drop copies */ //@unmap
    clear_ptes(p, v);                          /* dirty cache pages stay for write-back */  //@unmap
}

/* What the MMU does on every access: the kernel is involved only on a miss or a violation. */
void mem_access(struct proc *p, vaddr_t va, bool is_write) {
    pte_t *pte = lookup_pte(p, va);            /* page-table walk (or TLB hit) */           //@access
    if (pte->present && (!is_write || pte->writable)) return; /* hit: memory speed */      //@hit
    file_page_fault(p, va, is_write);          /* trap into the kernel */                   //@trap
}

void file_page_fault(struct proc *p, vaddr_t va, bool is_write) {
    vma_t *v = find_vma(p, va);                /* kernel: which mapping covers va? */
    if (!v) { kill(p, SIGSEGV); return; }      /* address is not mapped at all */           //@segv
    int page = file_page_of(v, va);
    pte_t *pte = lookup_pte(p, va);
    if (pte->present) {                        /* present but write-protected */            //@wp
        if (v->shared) {
            mark_dirty(pte->frame); pte->writable = 1;  /* the store reaches the file */    //@wp-shared
        } else {                                                                            //@cow-wp
            frame_t c = alloc_frame(); copy_page(c, pte->frame); /* private copy */        //@cow-wp
            pte->frame = c; pte->writable = 1;                                              //@cow-wp
        }                                                                                   //@restart-wp
        return;                                /* the store is retried */                  //@restart-wp
    }
    frame_t f = page_cache_lookup(v->file, page);                                           //@fault
    if (f == NO_FRAME) {                       /* miss: read the page from disk */          //@load-fault
        f = alloc_frame();                                                                  //@load-fault
        disk_read(v->file, page, f);           /* major fault: slow */                      //@load-fault
        page_cache_insert(v->file, page, f);                                                //@load-fault
    }                                          /* else: minor fault, only fix the PTE */    //@minor
    if (!is_write) {                                                                        //@install-ro
        *pte = (pte_t){ .present = 1, .writable = 0, .frame = f };  /* shared page */       //@install-ro
    } else if (v->shared) {                                                                 //@install-rw
        mark_dirty(f);                                                                      //@install-rw
        *pte = (pte_t){ .present = 1, .writable = 1, .frame = f };                          //@install-rw
    } else {                                                                                //@cow-fault
        frame_t c = alloc_frame(); copy_page(c, f);   /* MAP_PRIVATE: copy on write */     //@cow-fault
        *pte = (pte_t){ .present = 1, .writable = 1, .frame = c };                          //@cow-fault
    }                                                                                       //@restart-fault
}

ssize_t sys_read(struct file *f, void *user_buf, int page, size_t off, size_t len) {
    frame_t fr = page_cache_lookup(f, page);                                                //@sys-read
    if (fr == NO_FRAME) { /* miss */                                                        //@load-read
        fr = alloc_frame(); disk_read(f, page, fr); page_cache_insert(f, page, fr);         //@load-read
    }                                                                                       //@load-read
    copy_to_user(user_buf, frame_addr(fr) + off, len);   /* one extra copy */             //@copy-out
    return len;                                                                             //@copy-out
}

ssize_t sys_write(struct file *f, const void *user_buf, int page, size_t off, size_t len) {
    frame_t fr = page_cache_lookup(f, page);                                                //@sys-write
    if (fr == NO_FRAME) { /* a partial-page write must read the rest first */               //@load-write
        fr = alloc_frame(); disk_read(f, page, fr); page_cache_insert(f, page, fr);         //@load-write
    }                                                                                       //@load-write
    copy_from_user(frame_addr(fr) + off, user_buf, len); mark_dirty(fr);                    //@copy-in
    return len;                                                                             //@copy-in
}

int msync_all(void) {
    for_each_dirty_cache_page(fr) { disk_write(fr); clear_dirty(fr); }                      //@sync
    write_protect_shared_ptes();               /* next store is noticed and dirties again */ //@sync
    return 0;                                                                               //@sync
}
`);
