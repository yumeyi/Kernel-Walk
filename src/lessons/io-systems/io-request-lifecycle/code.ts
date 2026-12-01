import { parseMarkedCode } from '@/engine/code';

/* Teaching pseudo-C showing a blocking read() request crossing user, kernel, driver, and hardware. */
export const code = parseMarkedCode(`
ssize_t app_read(int fd, void *buf) {
    ssize_t n = read(fd, buf, 4096);   /* trap into kernel */       //@user-call
    return n;                          /* 4096 or -1 (EIO) */       //@user-ret
}

ssize_t sys_read(struct file *f, void *ubuf, size_t len) {
    blk_t blk = file_offset_to_block(f);                              //@kern-lookup
    page_t *pg = page_cache_lookup(f->inode, blk);                    //@kern-cache
    if (pg != NULL) {                                                 //@kern-hit
        copy_to_user(ubuf, pg->data, len);                            //@hit-copy
        f->off += len; return len;                                    //@hit-ret
    }
    io_req_t req = alloc_io_req(blk, pg = alloc_page());              //@kern-miss
    driver_submit(&req);                                              //@kern-submit
    wait_event(req.wait_q, req.done);  /* P1 blocks; P2 runs */       //@kern-sleep
    if (req.err != 0)                                                 //@kern-check
        return -EIO;                   /* user sees -1, errno=EIO */  //@kern-ret-err
    page_cache_insert(f->inode, blk, pg);                             //@kern-insert
    copy_to_user(ubuf, pg->data, len);                                //@miss-copy
    f->off += len; return len;                                        //@miss-ret
}

void driver_submit(io_req_t *req) {
    dma_addr_t pa = dma_map_page(req->page);                          //@drv-dma
    mmio_write(DEV_ADDR, pa); mmio_ring(DEV_DOORBELL);                //@drv-mmio
}

/* [HW] DMA engine copies 4096 B to RAM -> raises IRQ 14 on done */   //@hw-dma
/* [HW] on a media (ECC) error: abort DMA, set ERR_BIT, raise IRQ 14 */ //@hw-fault

void disk_isr(void) {
    u32 st = mmio_read(DEV_STATUS);    /* reading it acks the device */ //@isr-status
    req->err = (st & ERR_BIT) ? -EIO : 0;                             //@isr-err
    eoi();                     /* EOI to the interrupt controller */  //@isr-eoi
    req->done = 1; wake_up(&req->wait_q);                             //@isr-wake
}
`);
