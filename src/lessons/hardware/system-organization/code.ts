import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c driver.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stdint.h>

/* Device controller registers, mapped into the physical address space. */
struct ctrl_regs {
    volatile uint32_t command;      /* write: start a transfer */
    volatile uint32_t status;       /* read: busy / done / error */
    volatile uint32_t block;        /* which block to read */
    volatile uint32_t dma_addr;     /* where in main memory (DMA only) */
    volatile uint32_t buffer[1024]; /* the controller's local buffer */
};
#define READ_CMD 1u

extern struct ctrl_regs *ctrl;
extern void do_other_work(void);
extern void wake_up_reader(void);

/* Driver start-up: the OS maps the controller's registers and sets up buffers. */  //@init

/* An ordinary load: the CPU, cache, bus and RAM do it all. */
uint32_t load_word(const uint32_t *p) {
    return *p;                                      //@load
}

/* Programmed / interrupt-driven I/O: the CPU copies from the buffer. */
void start_read(uint32_t block) {
    ctrl->block = block;                            //@cmd
    ctrl->command = READ_CMD;                       /* a store the bus delivers to the controller */  //@cmd
    do_other_work();                                //@other
}

void disk_interrupt(uint32_t *dst, int words) {     //@irq
    for (int i = 0; i < words; i++)
        dst[i] = ctrl->buffer[i];                   //@copy
}

/* With DMA, the controller moves the data itself. */
void start_read_dma(uint32_t block, uint32_t phys) {
    ctrl->block = block;                            //@dma-setup
    ctrl->dma_addr = phys;                          /* destination in RAM */  //@dma-setup
    ctrl->command = READ_CMD;                       /* the controller now writes RAM by itself */  //@dma-setup
    do_other_work();                                //@dma-other
}

void dma_interrupt(void) {                          /* the data is already in RAM: nothing to copy */  //@dma-irq
    wake_up_reader();                               /* mark the request finished */  //@dma-done
}

/* (hardware) the device controller works on its own while the CPU runs  */  //@devwork
/* (hardware) the cache looks the address up before RAM is touched      */  //@cache
/* (hardware) the bus carries the request to RAM or the controller      */  //@bus
/* (hardware) the DMA controller writes its buffer into RAM over the bus */  //@dma
`);
