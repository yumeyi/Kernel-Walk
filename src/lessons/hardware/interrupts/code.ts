import { parseMarkedCode } from '@/engine/code';

/* Simplified, Linux-inspired pseudo-C. Not a complete program: hardware steps are comments. */
export const code = parseMarkedCode(`
/* ---- done by the CPU hardware, not by software ---- */
/* after each instruction:                                         */
/*   if (irq && priority(irq) > ipl) take(vector(irq));            */ //@check
/* int n / a faulting instruction: take(vector) at once, any ipl   */ //@trap
/*   take(v): switch to the kernel stack; push FLAGS, CS, PC      */ //@hw-save
/*            (PC of the next instruction; for a fault, its own);  */
/*            mode = kernel; look up gate v, PC = common_entry   */ //@lookup

/* Interrupt descriptor table: vector -> handler (simplified: the real */
/* IDT holds one small entry stub per vector, which calls common_entry) */
void (*idt[256])(struct pt_regs *) = {
    [0]    = divide_error,        /* exception: divide by zero */   //@vec-0
    [14]   = page_fault,          /* exception: page fault */
    [32]   = timer_interrupt,     /* IRQ 0  */                      //@vec-32
    [33]   = keyboard_interrupt,  /* IRQ 1  */                      //@vec-33
    [46]   = disk_interrupt,      /* IRQ 14 */                      //@vec-46
    [0x80] = system_call,         /* trap: int 0x80 */              //@vec-128
};

void common_entry(struct pt_regs *regs, int vector) {
    save_remaining_registers(regs);                                 //@save-regs
    int old = raise_ipl(vector);  /* IRQs only: mask <= its level */ //@mask
    idt[vector](regs);                                              //@dispatch
    if (fatal_signal_pending(current))     /* e.g. SIGFPE */         //@exit
        do_exit();         /* never returns: schedule() runs another */ //@exit
    set_ipl(old);          /* no new IRQ is taken until iret */      //@unmask
    restore_registers(regs);                                        //@restore
    iret();               /* pop PC, CS, FLAGS: back where we were */ //@iret
}

void keyboard_interrupt(struct pt_regs *regs) {
    unsigned char sc = inb(KBD_DATA_PORT);  /* read the scan code */ //@kbd
    tty_put(scancode_to_char(sc));          /* wake a reader */      //@kbd
    eoi();                     /* tell the interrupt controller */  //@eoi-kbd
}

void disk_interrupt(struct pt_regs *regs) {
    complete_request(disk_status());  /* wake the waiting process */ //@disk
    eoi();                                                          //@eoi-disk
}

void timer_interrupt(struct pt_regs *regs) {
    ticks++;                                                        //@timer
    if (--current->time_slice == 0) need_resched = 1;               //@timer
    eoi();                                                          //@eoi-timer
}

void system_call(struct pt_regs *regs) {
    long nr = regs->eax;               /* 3 = read on 32-bit x86 */  //@syscall-nr
    long ret = sys_call_table[nr](regs->ebx, regs->ecx, regs->edx);  //@syscall-call
    regs->eax = ret;                   /* the result, in saved eax */   //@syscall-ret
}

void divide_error(struct pt_regs *regs) {
    if (user_mode(regs))
        force_signal(current, SIGFPE);  /* default action: terminate */ //@fault
    else
        panic("divide error in kernel");
}

/* user program */
int main(void) { ... x = a / b; ... n = read(fd, buf, 4); ... }   //@user
`);
