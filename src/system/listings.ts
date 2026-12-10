import type { CodeLang } from '@/components/highlightC';
import { parseMarkedCode, type MarkedCode } from '@/engine/code';

/**
 * Code shown in the CPU panel. Original, heavily simplified sketches: user programs in C with the
 * matching x86-64 (Intel syntax), and kernel paths as Linux 6.x-flavoured pseudo-C whose function
 * names are real but whose bodies keep only the lines that matter for the walkthrough.
 */
export interface Listing {
  title: string;
  lang: CodeLang;
  code: MarkedCode;
}

const c = (title: string, src: string): Listing => ({
  title,
  lang: 'c',
  code: parseMarkedCode(src),
});
const asm = (title: string, src: string): Listing => ({
  title,
  lang: 'asm',
  code: parseMarkedCode(src),
});

export const LISTINGS = {
  // ---------------------------------------------------------------- shared
  editor: c(
    'editor.c',
    `
/* P2, an editor: its main loop (simplified) */
for (;;) {
    handle_input();                                   //@loop
    redraw_screen();                                  //@loop
}`,
  ),
  idle: c(
    'kernel/sched/idle.c',
    `
static void do_idle(void)
{
    while (!need_resched()) {
        arch_cpu_idle();   /* sti; hlt: sleep until an interrupt */   //@hlt
    }
    schedule_idle();       /* something became runnable */
}`,
  ),
  syscallEntry: asm(
    'arch/x86/entry/entry_64.S',
    `
entry_SYSCALL_64:          ; RIP from MSR_LSTAR, IF cleared by FMASK   //@entry
    swapgs                 ; switch to the kernel's per-CPU data       //@entry
    mov  [tss.sp2], rsp    ; stash the user RSP                        //@entry
    mov  rsp, [cpu_current_top_of_stack] ; this task's kernel stack //@entry
    push [tss.sp2]         ; save user RSP (just after the user SS)    //@entry
    push r11               ; save user RFLAGS (SYSCALL put it in R11)  //@entry
    push rcx               ; save user RIP (just after the user CS)    //@entry
    push ...               ; orig RAX and the other registers: pt_regs //@entry
    call do_syscall_64     ; table lookup by RAX
    ; ... restore user registers ...
    swapgs                                                             //@exit
    sysretq                ; back to user mode, RAX = return value     //@exit`,
  ),
  irqEntry: asm(
    'arch/x86/entry/entry_64.S',
    `
; The CPU has already pushed SS, RSP, RFLAGS, CS, RIP on the kernel stack
; (and an error code for #PF), cleared IF and loaded RIP from the IDT.
asm_common_interrupt:              ; device interrupts                 //@entry
    push  regs             ; save the remaining registers (pt_regs)    //@entry
    call  common_interrupt ; run the device's handler                  //@call
    jmp   1f
asm_sysvec_apic_timer_interrupt:   ; (the local APIC timer's own stub) //@sysvec
    push  regs                                                         //@sysvec
    call  sysvec_apic_timer_interrupt ; its own C handler              //@sysvec
1:  pop   regs                                                         //@exit
    iretq                  ; pop RIP, CS, RFLAGS, RSP, SS: resume      //@exit`,
  ),

  // ---------------------------------------------------------------- read a file
  catC: c(
    'cat.c (simplified)',
    `
int fd = open("notes.txt", O_RDONLY);        /* fd 3 */
char buf[4096];
ssize_t n;
while ((n = read(fd, buf, sizeof buf)) > 0)                           //@read
    write(1, buf, n);                                                 //@after`,
  ),
  readAsm: asm(
    'glibc read() wrapper',
    `
read:
    mov   eax, 0           ; system-call number: SYS_read              //@nr
                           ; rdi = fd, rsi = buf, rdx = count (already set)
    syscall                ; enter the kernel                          //@syscall
    cmp   rax, -4095       ; negative = error                          //@ret
    jae   __syscall_error
    ret                                                                //@ret`,
  ),
  readKernel: c(
    'fs/read_write.c, mm/filemap.c (simplified)',
    `
ssize_t ksys_read(unsigned int fd, char __user *buf, size_t count)
{
    struct fd f = fdget_pos(fd);              /* fd -> struct file */  //@fd
    return vfs_read(f.file, buf, count, &f.file->f_pos);               //@vfs
}

ssize_t filemap_read(struct kiocb *iocb, struct iov_iter *iter)
{
    folio = filemap_get_folio(mapping, index); /* page cache lookup */ //@lookup
    if (!folio) {                                                      //@miss
        page_cache_sync_readahead(...); /* new locked folio, submit_bio() */ //@submit
        folio_wait_locked(folio);       /* sleep until the read is done */  //@sleep
    }
    copy_folio_to_iter(folio, offset, len, iter);  /* copy_to_user */  //@copy
    iocb->ki_pos += len;                           /* file offset */   //@copy
    return len;                                                        //@done
}`,
  ),
  nvme: c(
    'drivers/nvme/host/pci.c (simplified)',
    `
static blk_status_t nvme_queue_rq(struct blk_mq_hw_ctx *hctx, ...)
{
    nvme_setup_cmd(ns, req);              /* build the READ command */ //@cmd
    nvme_sq_copy_cmd(nvmeq, &cmd);        /* into the SQ in RAM */     //@cmd
    writel(nvmeq->sq_tail, nvmeq->q_db);  /* ring the doorbell (MMIO) */ //@doorbell
    return BLK_STS_OK;
}

static irqreturn_t nvme_irq(int irq, void *data)
{
    nvme_poll_cq(nvmeq);  /* read the CQ entry, end the request */     //@irq
    /* -> bio done -> folio uptodate + unlocked -> waiters woken */    //@wake
    return IRQ_HANDLED;
}`,
  ),

  // ---------------------------------------------------------------- boot
  resetVector: asm(
    'firmware: reset vector (physical 0xFFFFFFF0 = CS base 0xFFFF0000 + IP 0xFFF0)',
    `
reset_vector:              ; first instruction after power-on          //@reset
    jmp   firmware_entry   ; 16-bit real mode, jump into the flash     //@reset
firmware_entry:
    ; init RAM, enumerate PCIe, set up interrupt controllers ...       //@post
    ; load the boot loader named by the NVRAM boot entry from the ESP //@loader`,
  ),
  bootLoader: c(
    'boot loader (GRUB, simplified)',
    `
static grub_err_t grub_cmd_linux(int argc, char *argv[])   /* "linux" */
{
    grub_file_read(kernel, vmlinuz, size);   /* load compressed kernel */ //@kernel
}

static grub_err_t grub_cmd_initrd(int argc, char *argv[])  /* "initrd" */
{
    grub_file_read(initrd, initramfs, len);  /* load initramfs into RAM */ //@kernel
}

/* "boot": StartImage() runs the kernel's EFI stub, which calls
   ExitBootServices() and then jumps to startup_64 */`,
  ),
  bootKernel: c(
    'init/main.c (simplified)',
    `
asmlinkage void start_kernel(void)   /* reached from startup_64 */ //@entry
{
    setup_arch(&command_line);   /* memory map, the kernel's page tables */ //@setup
    trap_init();                 /* IDT: exceptions, syscall entry */      //@setup
    sched_init();                                                         //@setup
    time_init();                 /* clocks; the local APIC timer */                  //@setup
    rest_init();                 /* -> kernel_init() as PID 1 */          //@rest
}

static int kernel_init(void *unused)
{
    smp_init();                  /* wake the other CPUs (INIT/SIPI) */   //@smp
    do_basic_setup();            /* probe devices, bind drivers */       //@drivers
    run_init_process("/init");   /* exec from initramfs: user mode */    //@init
}`,
  ),
  initC: c(
    '/init (initramfs) and systemd, sketched',
    `
/* /init in the initramfs: the kernel returned to user mode at its _start */  //@start
mount("/dev/nvme0n1p2", "/root", "ext4", 0, NULL);                    //@mount
switch_root("/root");                                                  //@mount
execve("/sbin/init", argv, envp);           /* systemd, still PID 1 */ //@mount

/* systemd: start a login prompt on tty1 (sketched with fork(); systemd 255+
   uses posix_spawn() and a helper, systemd-executor, that calls execve()) */
pid_t pid = fork();                                                    //@fork
if (pid == 0)
    execve("/sbin/agetty", agetty_argv, envp);                        //@fork
for (;;)
    epoll_wait(epfd, events, 64, -1);       /* wait for events */      //@wait`,
  ),
  gettyC: c(
    'agetty (sketched)',
    `
int main(void)                                                         //@start
{
    write(1, "login: ", 7);                                            //@prompt
    read(0, name, sizeof name);                 /* wait for a user name */
}`,
  ),

  // ---------------------------------------------------------------- run a program
  bashC: c(
    'bash: running ./hello (simplified)',
    `
pid_t pid = fork();                                                    //@fork
if (pid == 0) {                             /* child */
    execve("./hello", argv, envp);          /* does not return */      //@exec
}
waitpid(pid, &status, 0);                   /* parent sleeps */        //@wait
print_prompt();                                                        //@prompt`,
  ),
  helloC: c(
    'hello.c (gcc -static -o hello hello.c)',
    `
#include <unistd.h>

int main(void)
{
    write(1, "hello\\n", 6);                                           //@write
    return 0;                               /* -> exit(0) */           //@exit
}`,
  ),
  helloAsm: asm(
    'hello (static, x86-64)',
    `
_start:                    ; ELF entry point                           //@entry
    xor   ebp, ebp         ; 1st instruction: its page is not present  //@entry
    mov   r9, rdx          ; rtld_fini from the kernel/ld.so (0 if static)
    pop   rsi              ; 2nd arg: argc (top of the new stack)
    mov   rdx, rsp         ; 3rd arg: argv (envp follows on the stack)
    and   rsp, -16         ; align the stack for the call
    lea   rdi, [rip + main] ; 1st arg: main
    call  __libc_start_main ; (main, argc, argv, ...) -> main()
main:
    mov   edx, 6           ; count
    lea   rsi, [rip + msg] ; buf
    mov   edi, 1           ; fd 1 = stdout
    call  write            ; -> mov eax, 1; syscall                    //@write
    xor   eax, eax         ; return 0
    ret                    ; -> exit(0): mov eax, 231; syscall         //@exit`,
  ),
  procKernel: c(
    'kernel/fork.c, fs/exec.c, mm/memory.c (simplified)',
    `
pid_t kernel_clone(struct kernel_clone_args *args)        /* fork() */
{
    p = copy_process(...);   /* new task_struct, copy fds, signals */  //@copy
                             /* mm: share pages read-only (COW) */     //@copy
    wake_up_new_task(p);     /* make the child runnable */             //@wake
    return p->pid;           /* the child gets 0 instead */            //@wake
}

int do_execveat_common(...)                                /* execve() */
{
    file = do_open_execat(fd, filename, flags); /* path + exec check */ //@open
    load_elf_binary(bprm);   /* new mm, map PT_LOAD segments, stack */  //@load
    start_thread(regs, elf_entry, bprm->p);  /* user RIP, RSP */       //@load
}

vm_fault_t handle_mm_fault(vma, address, flags, regs)     /* #PF */
{
    return do_read_fault(vmf);   /* -> filemap_map_pages(): cached, map it and its neighbours, no I/O */ //@fault
}

void do_exit(long code)                                    /* exit() */
{
    exit_mm(); exit_files(current);   /* free memory and files */      //@exit
    exit_notify(current);             /* zombie; SIGCHLD to parent */  //@exit
}`,
  ),

  // ---------------------------------------------------------------- press a key
  catStdin: c(
    'cat (reading the terminal)',
    `
while ((n = read(0, buf, sizeof buf)) > 0)  /* blocks for a line */    //@read
    write(1, buf, n);                                                  //@write`,
  ),
  ttyKernel: c(
    'drivers/input/serio/i8042.c, drivers/tty/n_tty.c (simplified)',
    `
static irqreturn_t i8042_interrupt(int irq, void *dev_id)
{
    data = i8042_read_data();      /* inb(0x60): the scan code */      //@inb
    serio_interrupt(port, data);   /* -> atkbd -> input -> tty */      //@irq-serio
    return IRQ_HANDLED;
}

static void n_tty_receive_char(struct tty_struct *tty, u8 c)
{
    if (c == '\\r' && I_ICRNL(tty))                                     //@icrnl
        c = '\\n';                  /* Enter sends CR: map it to NL */  //@icrnl
    if (L_ECHO(tty))
        echo_char(c, tty);         /* draw it on the console */        //@echo
    put_tty_queue(c, ldata);       /* append to the line buffer */     //@tty
    if (c == '\\n') {                                                  //@line
        ldata->canon_head = ldata->read_head;  /* a line is ready */   //@line
        wake_up_interruptible(&tty->read_wait);                        //@wake
    }
}

static ssize_t n_tty_read(struct tty_struct *tty, u8 *kbuf, ...)
{
    wait_woken(&wait, TASK_INTERRUPTIBLE, timeout); /* sleep */        //@sleep
    canon_copy_from_read_buf(tty, &kbuf, &nr);      /* take the line */ //@copy
}`,
  ),

  // ---------------------------------------------------------------- access memory
  loadC: c(
    'browser: one load',
    `
long *p = (long *)0x7f3a1c2a1008;
long v = *p;                     /* the access we follow */            //@load`,
  ),
  loadAsm: asm(
    'x86-64',
    `
    mov   rdi, 0x7f3a1c2a1008
    mov   rax, [rdi]       ; load 8 bytes: MMU translates RDI          //@load
    add   rax, 1           ; next instruction                          //@next`,
  ),
  mmu: c(
    'what the MMU does (hardware, as pseudo-C)',
    `
paddr_t translate(vaddr_t va)
{
    if (tlb_lookup(va >> 12, &pfn))        /* TLB hit */               //@tlb
        return pfn << 12 | (va & 0xfff);                               //@hit
    pte = walk(cr3, va);    /* 4 levels: PML4, PDPT, PD, PT */         //@walk
    if (!pte.present || !allowed(pte))                                 //@check
        raise(PAGE_FAULT, va);       /* CR2 = va */                    //@fault
    tlb_insert(va >> 12, pte.pfn);                                     //@fill
    return pte.pfn << 12 | (va & 0xfff);                               //@fill
}`,
  ),
  faultKernel: c(
    'arch/x86/mm/fault.c, mm/memory.c (simplified)',
    `
void exc_page_fault(struct pt_regs *regs, unsigned long error_code)
{
    unsigned long address = read_cr2();                                //@entry
    vma = lock_vma_under_rcu(mm, address);  /* valid region? */        //@check
    handle_mm_fault(vma, address, flags, regs);                        //@check
}

vm_fault_t do_swap_page(struct vm_fault *vmf)   /* PTE holds a swap entry */
{
    folio = swapin_readahead(entry, ...);   /* new frame, read swap */ //@read
    folio_lock_or_retry(folio, vmf);        /* sleep until it arrives */ //@sleep
    set_pte_at(mm, address, pte, mk_pte(page, prot)); /* present */    //@pte
    return 0;                     /* iretq: retry the instruction */   //@pte
}`,
  ),

  // ---------------------------------------------------------------- timer
  gccLoop: c(
    'gcc (compiling, simplified)',
    `
for (insn = first; insn; insn = insn->next)   /* pure computation */   //@loop
    optimize(insn);                                                    //@loop`,
  ),
  playerLoop: c(
    'player (mixing audio, simplified)',
    `
for (int i = 0; i < nframes; i++)                                      //@mix
    mix_audio(&frames[i]);                                             //@mix`,
  ),
  timerKernel: c(
    'kernel/time, kernel/sched/core.c (simplified)',
    `
void sysvec_apic_timer_interrupt(struct pt_regs *regs)  /* the tick */  //@irq
{
    tick_nohz_handler(...);     /* update jiffies and clocks */         //@tick
    sched_tick();               /* charge the running task */           //@tick
}

void sched_tick(void)
{
    curr->sched_class->task_tick(rq, curr, 0);  /* -> update_curr() */  //@tick
}

static void update_curr(struct cfs_rq *cfs_rq)
{
    curr->vruntime += calc_delta_fair(delta_exec, curr);                //@tick
    if (update_deadline(cfs_rq, curr))   /* slice used up? */           //@tick
        resched_curr(rq);                /* set TIF_NEED_RESCHED */     //@flag
}

/* on the way back to user mode */
if (test_thread_flag(TIF_NEED_RESCHED))                                //@check
    schedule();                 /* -> __schedule() */                   //@pick

static void __schedule(void)
{
    next = pick_next_task(rq, prev);   /* EEVDF: eligible, earliest deadline */ //@pick
    context_switch(rq, prev, next);                                     //@switch
}

context_switch(rq, prev, next)
{
    switch_mm_irqs_off(prev->mm, next->mm);  /* load CR3 (PCID) */      //@mm
    switch_to(prev, next);       /* save prev's regs + RSP, load next's */ //@save,load
}`,
  ),
  switchAsm: asm(
    'arch/x86/entry/entry_64.S: __switch_to_asm',
    `
__switch_to_asm:
    push  rbp              ; save callee-saved registers of prev       //@save
    push  rbx                                                          //@save
    push  r12                                                          //@save
    mov   [rdi + TASK_sp], rsp   ; prev->thread.sp = RSP               //@save
    mov   rsp, [rsi + TASK_sp]   ; RSP = next->thread.sp               //@load
    pop   r12              ; restore next's registers                  //@load
    pop   rbx                                                          //@load
    pop   rbp                                                          //@load
    jmp   __switch_to      ; ... then return to next's code            //@load`,
  ),

  // ---------------------------------------------------------------- lock contention
  mutexAppC: c(
    'worker.c (shared mutex)',
    `
pthread_mutex_lock(&lock);          /* CAS fast path, futex if held */ //@lock
shared_counter++;                   /* protected critical section */   //@crit
pthread_mutex_unlock(&lock);        /* swap in 0, wake if waiters */   //@unlock`,
  ),
  // A futex mutex as in glibc and Drepper's "Futexes Are Tricky": 0 free, 1 locked, 2 locked
  // with (possible) waiters. Only unlocking a 2 costs a system call.
  mutexAsm: asm(
    'futex mutex lock / unlock (x86-64)',
    `
mutex_lock:
    xor   eax, eax           ; expected = 0 (free)
    mov   esi, 1             ; desired = 1 (locked, no waiters)
    lock cmpxchg [rdi], esi  ; atomic CAS                             //@cas
    jnz   lock_wait          ; held by someone else: slow path        //@slow
    ret
lock_wait:
    mov   eax, 2
    xchg  eax, [rdi]         ; lock = 2 (contended), get old value    //@mark
    test  eax, eax           ; old value 0: it was freed meanwhile    //@mark
    jz    got_it
    call  futex_wait         ; futex(&lock, FUTEX_WAIT, 2): sleep     //@wait
    jmp   lock_wait          ; woken: swap in 2 again and re-check    //@retry
got_it:
    ret                      ; owner; lock stays 2                    //@retry

mutex_unlock:
    xor   eax, eax
    xchg  eax, [rdi]         ; lock = 0, get old value                //@unlock
    cmp   eax, 2             ; were there waiters?                    //@unlock
    jne   done
    call  futex_wake         ; futex(&lock, FUTEX_WAKE, 1)            //@wake
done:
    ret`,
  ),
  spinAppC: c(
    'worker.c (spinlock; spin_lock / spin_unlock below, not glibc)',
    `
spin_lock(&lock);                   /* retry until the word is free */ //@lock
shared_counter++;                   /* protected critical section */   //@crit
spin_unlock(&lock);                 /* a plain store of 0 */           //@unlock`,
  ),
  spinAsm: asm(
    'spin_lock / spin_unlock (x86-64)',
    `
spin_lock:
    mov   eax, 1
    xchg  eax, [rdi]         ; atomic exchange (implicit LOCK)        //@xchg
    test  eax, eax           ; old value 1: someone holds it          //@test
    jnz   spin_lock          ; spin: burn cycles and retry            //@spin
    ret

spin_unlock:
    mov   dword ptr [rdi], 0 ; release: an ordinary store suffices    //@release
    ret`,
  ),
  futexKernel: c(
    'kernel/futex/waitwake.c (simplified)',
    `
long do_futex(u32 __user *uaddr, int op, u32 val)
{
    if (op == FUTEX_WAIT) {
        futex_wait_setup(uaddr, val, &q, &hb); /* go on only if *uaddr == val */ //@wait
        futex_wait_queue(hb, &q, NULL);        /* enqueue, then sleep */  //@queue
    } else if (op == FUTEX_WAKE) {                                    //@wakeop
        wake_up_q(&wake_q);           /* move waiter to ready queue */ //@wake
    }
    return 0;
}

void futex_wait_queue(struct futex_hash_bucket *hb, struct futex_q *q, ...)
{
    futex_queue(q, hb);               /* onto the futex wait queue */ //@enqueue
    schedule();                       /* yield CPU until woken */     //@sleep
}`,
  ),

  // ---------------------------------------------------------------- network packet
  sockServerC: c(
    'server.c (TCP socket)',
    `
ssize_t n = recv(connfd, buf, sizeof buf, 0);   /* wait for packet */ //@recv
handle_request(buf, n);                                               //@after`,
  ),
  netKernel: c(
    'net/ipv4/tcp.c, drivers/net/ethernet/... (simplified)',
    `
int tcp_recvmsg(struct sock *sk, struct msghdr *msg, size_t len)
{
    if (skb_queue_empty(&sk->sk_receive_queue))                       //@empty
        sk_wait_data(sk, &timeo);      /* sleep on socket wait queue */ //@wait
    size_t n = min(len, skb->len);     /* 4096 asked, 1460 queued */
    skb_copy_datagram_iter(skb, 0, &msg->msg_iter, n);                //@copy
    return n;                          /* bytes copied, not len */    //@done
}

irqreturn_t nic_msix_irq(int irq, void *data)       /* hard IRQ */
{
    napi_schedule(&rx_ring->napi);  /* poll later, in a softirq */    //@irq
    return IRQ_HANDLED;
}

int nic_napi_poll(struct napi_struct *napi, int budget)  /* softirq */
{
    skb = build_skb(rx_ring->buf[i], len);   /* frame from the ring */ //@wake
    napi_gro_receive(napi, skb);  /* IP, TCP, queue, sk_data_ready */  //@wake
    return 1;
}`,
  ),

  // ---------------------------------------------------------------- vm vs container
  containerAppC: c(
    'nginx inside the container (sketched)',
    `
int fd = open("/data/config", O_RDONLY);   /* host kernel handles directly */ //@open`,
  ),
  containerKernel: c(
    'kernel/seccomp.c, fs/namei.c (simplified)',
    `
int seccomp_run_filters(const struct seccomp_data *sd)  /* run the BPF filter */ //@seccomp
{
    return SECCOMP_RET_ALLOW;          /* this call number is allowed */        //@seccomp
}

struct file *do_filp_open(int dfd, struct filename *name)
{
    return path_openat(&nd, op, flags);    /* container mnt namespace */    //@vfs
}`,
  ),
  vmGuestC: c(
    'guest kernel: virtio-blk driver (VMX non-root)',
    `
/* Runs natively in the guest; only sensitive operations leave it. */
vq->avail->ring[idx] = head;              /* request into guest RAM */      //@ring
outw(queue_idx, ioaddr + VIRTIO_PCI_QUEUE_NOTIFY); /* I/O port: VM exit */  //@outb
return true;                              /* resumes here after VMRESUME */ //@resume`,
  ),
  kvmHost: c(
    'arch/x86/kvm/x86.c (simplified)',
    `
static int vcpu_enter_guest(struct kvm_vcpu *vcpu)
{
    /* vmx_vcpu_run() -> __vmx_vcpu_run(): VMRESUME, run the guest (non-root) */
    exit_fastpath = kvm_x86_call(vcpu_run)(vcpu, run_flags);              //@vmenter
    /* VM exit: guest state saved in the VMCS, host state loaded */        //@vmexit
    /* vmx_handle_exit() -> handle_io(): ioeventfd -> wake QEMU */
    return kvm_x86_call(handle_exit)(vcpu, exit_fastpath);                //@handle
}`,
  ),
} satisfies Record<string, Listing>;

export type ListingId = keyof typeof LISTINGS;
