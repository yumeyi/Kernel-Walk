import { parseMarkedCode } from '@/engine/code';

/* Teaching pseudo-C driver snippets for hardware I/O registers. Not meant to compile standalone. */

export const pollingCode = parseMarkedCode(`
void write_polling(const uint8_t *buf, size_t n) {
    for (size_t i = 0; i < n; i++) {                                          //@poll-loop
        while (read_status() & STATUS_BUSY) { /* busy-wait for ready */ }     //@poll-wait
        write_data_out(buf[i]);                                               //@poll-issue
        write_control(CMD_WRITE | CMD_READY);                                 //@poll-issue
    }
    while (read_status() & STATUS_BUSY) { /* wait for last byte to finish */ }//@poll-drain
}
`);

export const interruptCode = parseMarkedCode(`
static const uint8_t *tx_buf;
static size_t tx_idx, tx_len;
static bool tx_done;

void write_interrupt(const uint8_t *buf, size_t n) {
    tx_buf = buf; tx_idx = 0; tx_len = n; tx_done = false;                    //@irq-setup
    write_data_out(tx_buf[tx_idx++]);                                         //@irq-issue-first
    write_control(CMD_WRITE | CMD_IRQ_EN | CMD_READY);                        //@irq-issue-first
    wait_event(io_wait_queue, tx_done); /* sleep; CPU runs other processes */ //@irq-sleep
}

void io_isr(void) {
    ack_interrupt();                   /* read status / clear IRQ line */     //@irq-ack
    if (tx_idx < tx_len) {                                                    //@irq-check
        write_data_out(tx_buf[tx_idx++]);                                     //@irq-issue-next
        write_control(CMD_WRITE | CMD_IRQ_EN | CMD_READY);                    //@irq-issue-next
    } else {
        tx_done = true;                /* all n bytes sent */                 //@irq-wake
        wake_up(&io_wait_queue);                                              //@irq-wake
    }
}
`);

export const dmaCode = parseMarkedCode(`
static bool dma_done;

void write_dma(const void *buf, size_t n) {
    dma_addr_t addr = dma_map_and_pin(buf, n); /* pin RAM, get DMA addr */    //@dma-setup
    write_reg(DMA_ADDR, addr);                 /* source DMA address */       //@dma-setup
    write_reg(DMA_COUNT, n);                   /* byte count register */      //@dma-setup
    dma_done = false;                                                         //@dma-start
    write_reg(DMA_CTRL, DMA_WRITE | DMA_IRQ_EN | DMA_GO);                     //@dma-start
    wait_event(dma_wait_queue, dma_done);      /* CPU free for full block */  //@dma-sleep
    dma_unmap_and_unpin(addr, n);              /* release pinned pages */     //@dma-unmap
}

void dma_isr(void) {
    ack_dma_interrupt();                       /* clear controller IRQ */     //@dma-ack
    dma_done = true;                           /* transfer of n bytes done */ //@dma-wake
    wake_up(&dma_wait_queue);                                                 //@dma-wake
}
`);
