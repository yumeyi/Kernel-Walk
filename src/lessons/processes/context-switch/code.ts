import { parseMarkedCode } from '@/engine/code';

/* Compile: gcc -Wall -Wextra -c taskstruct.c -o /dev/null */
export const code = parseMarkedCode(`
#include <stdint.h>

enum task_state { TASK_RUNNING, TASK_READY, TASK_WAITING };

/* A drastically simplified task_struct: what the kernel must remember about a process. */
struct cpu_context { uint64_t pc, sp, rax /* … all registers … */; };
struct mm_struct   { uint64_t page_table_base; };       /* the address space */
struct task {
    int                pid;
    enum task_state    state;
    struct cpu_context ctx;        /* saved registers while not running */
    struct mm_struct  *mm;         /* shared by the threads of one process */
    void              *kernel_stack;
    int                open_files[16];
};

extern struct task *pick_next_task(void);              /* the scheduler */
extern void save_registers(struct cpu_context *c);    /* assembly in practice */
extern void load_registers(const struct cpu_context *c);
extern void load_page_table(uint64_t base);            /* writes CR3 on x86 */
extern struct task *current_task;

void boot(void) { }                                     //@init
void timer_trap(void) { }                               //@trap
void syscall_trap(void) { }                             //@syscall
void block_current(void) { current_task->state = TASK_WAITING; }   //@block

void context_switch(struct task *prev) {
    save_registers(&prev->ctx);                         /* 2. save the old CPU state */  //@save
    struct task *next = pick_next_task();               /* 3. the scheduler decides */  //@choose
    if (next->mm != prev->mm)                           //@mm-skip
        load_page_table(next->mm->page_table_base);     /* 4. new address space (not for threads of one process) */  //@mm
    current_task = next;
    load_registers(&next->ctx);                         /* 5. restore the new CPU state */  //@load
}                                                       /* then return to user mode there */

void return_to_user(void) { }                           //@resume
void finished(void) { }                                 //@done
`);
