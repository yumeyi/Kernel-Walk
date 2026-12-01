import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c entry.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stdbool.h>

enum cpu_mode { KERNEL_MODE = 0, USER_MODE = 1 }; /* the mode bit (x86: ring 0 / ring 3) */
extern enum cpu_mode mode;
extern void kill_current_process(int sig);
extern void schedule(void);
extern long do_syscall(long nr, long a, long b);
extern void handle_irq(int irq);

/* Hardware, on any trap, interrupt or exception: */
void hw_enter_kernel(void) {                        //@enter
    mode = KERNEL_MODE;                             /* privileged instructions now allowed */
    /* interrupt, exception: switch to the kernel stack, save PC and flags, */  //@enter-idt
    /*   jump through the interrupt vector table (IDT)                      */  //@enter-idt
    /* syscall: RIP -> rcx, RFLAGS -> r11, jump to IA32_LSTAR; the kernel's */  //@enter-lstar
    /*   entry code then switches to the kernel stack                       */  //@enter-lstar
}

void hw_return_to_user(void) {                      //@leave
    mode = USER_MODE;                               /* iret / sysret restores user mode */
}

/* Kernel handlers (run in kernel mode) */
long syscall_entry(long nr, long a, long b) {
    return do_syscall(nr, a, b);                    //@handler
}
void timer_interrupt(void) {
    handle_irq(0);                                  //@timer-handler
    schedule();                                     //@timer-sched
}

/* General-protection fault: a privileged instruction was tried in user mode. */
void gp_fault(void) {
    kill_current_process(11);                       /* SIGSEGV-like */  //@gp-kill
    schedule();                                     //@gp-sched
}

void user_program(void) { }                         //@user
void privileged_instruction(void) { }               /* e.g. hlt, executed in user mode */  //@hlt
void trap_instruction(void) { }                     //@trap
`);
