import { parseMarkedCode } from '@/engine/code';

/* Pseudo-C of the fault handler and of the background page daemon. Not meant to compile. */
export const code = parseMarkedCode(`
void reference(page_t page, bool write) {
    if (resident(page)) {                         /* hit */                                    //@hit
        touch(page, write);                                                                    //@hit
        return;                                                                                //@hit
    }
    if (on_free_list(page)) {                     /* the frame still holds the page */          //@reclaim
        frame_t f = remove_from_free_list(page);  /* soft fault: no disk I/O */                //@reclaim
        map(page, f);                                                                          //@reclaim
        wake_daemon_if_pool_low();                                                             //@reclaim
        return;                                                                                //@reclaim
    }
    /* hard fault */                                                                           //@fault
    frame_t f = take_free_frame();                /* empty, else the oldest free-list frame */ //@alloc-free
    if (f == NO_FRAME) {                          /* the pool is empty: evict synchronously */ //@alloc-victim
        page_t victim = choose_victim_lru();                                                   //@alloc-victim
        if (dirty(victim)) disk_write(victim);    /* the process waits for this write */       //@sync-write
        f = frame_of(victim);                                                                  //@alloc-victim
    }
    disk_read(page, f);                           /* the process waits for the read */         //@read
    for (int j = 1; j <= PREFETCH; j++)           /* prepaging: read-ahead, same seek */       //@prefetch
        read_ahead(page + j);                                                                  //@prefetch
    wake_daemon_if_pool_low();
}

void page_daemon(void) {                          /* runs when the free pool is below target */
    while (free_frames() < POOL_TARGET) {                                                      //@daemon
        page_t victim = choose_victim_lru();                                                   //@daemon
        if (dirty(victim)) disk_write_async(victim);  /* nobody waits: the daemon does it */   //@daemon
        add_to_free_list(frame_of(victim));       /* but keep the page's identity */           //@daemon
    }
}
`);
