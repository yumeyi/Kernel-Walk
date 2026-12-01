import { parseMarkedCode } from '@/engine/code';

/* Row-order and column-order loops over the same array, and the page-locking idea. Not meant to compile. */
export const arrayCode = parseMarkedCode(`
#define N 64
int data[N][N];          /* stored row by row: data[i][0..N-1] are neighbors in memory */

void clear_by_rows(void) {
    for (int i = 0; i < N; i++)                /* each page is left once and not revisited */   //@row-loop
        for (int j = 0; j < N; j++)                                                       //@row-loop
            data[i][j] = 0;                                                               //@row-loop
}

void clear_by_columns(void) {
    for (int j = 0; j < N; j++)                /* every step jumps to another page */       //@col-loop
        for (int i = 0; i < N; i++)                                                       //@col-loop
            data[i][j] = 0;                                                               //@col-loop
}
`);

export const pinCode = parseMarkedCode(`
ssize_t sys_read_dma(struct file *f, void *user_buf, size_t len) {
    frame_t fr = frame_of(user_buf);                                                        //@syscall
    if (use_pin) frame_pin(fr);                /* set the pin (lock) bit */                 //@pin
    start_dma(f, frame_phys_addr(fr), len);    /* device writes straight to memory */       //@dma
    sleep_until_dma_done();                    /* other processes run meanwhile */          //@switch
    if (use_pin) frame_unpin(fr);              /* the buffer may be replaced again */       //@unpin
    return len;                                                                             //@complete
}

frame_t pick_victim(void) {
    sort_by_last_use(frames);                  /* global LRU */                             //@fault
    for_each_frame_oldest_first(fr) {                                                       //@victim
        if (fr->pinned) continue;              /* never evict a frame under DMA */          //@skip
        return fr;                                                                          //@victim
    }
    return NO_FRAME;
}

void load_page(frame_t fr, page_t p) {                                                      //@replace
    read_page_from_disk(p, fr);                                                             //@replace
}
`);
