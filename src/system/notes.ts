import type { Locale } from '@/i18n/locales';
import { cr3Of, type SystemState } from './engine';

/**
 * Scenario data keeps code-like text in English (addresses, API names, bus transactions), but many
 * values carry a short plain-language note: `0x6 (wrote 6 bytes)`, a message label such as
 * `quantum expired while spinning`, a cache line's `what`. Those notes are translated here when
 * shown, so the scripts stay readable and the hex values stay in one place.
 *
 * Every note the scenarios produce must be listed either in `NOTES_ZH` or in `CODE_NOTES`
 * (left as is); `notes.test.ts` runs all scenarios and enforces this.
 */
export const NOTES_ZH: Readonly<Record<string, string>> = {
  // boot
  'fetch 0xFFFFFFF0': '取指令 0xFFFFFFF0',
  'CPU signature': 'CPU 識別碼',
  'firmware identity map': '韌體的恆等映射',
  'read ESP: boot loader': '讀取 ESP：開機載入程式',
  'boot loader (.efi)': '開機載入程式（.efi）',
  'jump to kernel entry': '跳到核心進入點',
  'CR3, IDT, APIC timer': 'CR3、IDT、APIC 計時器',
  'PCI probe: NVMe': 'PCI 探測：NVMe',
  'run /init': '執行 /init',
  'child PID 812': '子行程 PID 812',
  'wrote 7 bytes': '寫出 7 位元組',
  // run a program
  'bash pages': 'bash 的 page',
  'child PID 2831': '子行程 PID 2831',
  'fork returns 0': 'fork 回傳 0',
  'ELF header': 'ELF 標頭',
  '#PF (instruction fetch)': '#PF（取指令）',
  'not present': '不在記憶體',
  'SYS_write = 0x1 on entry; returns 6': '進入時為 SYS_write = 0x1；回傳 6',
  '"hello\\n" in .rodata': '"hello\\n"，位於 .rodata',
  'hello’s, until the switch': '仍是 hello 的，直到切換',
  'child 2831 exited': '子行程 2831 已結束',
  // key press
  'tty read buffer': 'tty 讀取緩衝區',
  'buf is here': 'buf 在這裡',
  'IRQ 1 → vector': 'IRQ 1 → 向量',
  'scan code': '掃描碼',
  'returns 3': '回傳 3',
  'wrote 3 bytes': '寫出 3 位元組',
  // read a file
  'MMIO write: SQ doorbell': 'MMIO 寫入：SQ doorbell',
  'DMA write 4 KiB': 'DMA 寫入 4 KiB',
  'vector → handler (IDT)': '向量 → 處理常式（IDT）',
  'page cache (source)': 'page cache（來源）',
  'buf (destination)': 'buf（目的地）',
  'skb data (source)': 'skb 資料（來源）',
  'src: page, direct map of PFN 0x3a5f1': 'src：該 page 在直接映射區的位址，PFN 0x3a5f1',
  'sysret: return 4096': 'sysret：回傳 4096',
  'returns 4096': '回傳 4096',
  'sysret: return 1460': 'sysret：回傳 1460',
  // memory access
  'counters line': 'counters 所在的 cache line',
  'counters page': 'counters 所在的 page',
  'page walk: 4 levels': 'page walk：4 層',
  'PTE line (last level; upper levels hit in the paging-structure caches)':
    'PTE 所在的 cache line（最後一層；上層項目由 paging-structure cache 命中）',
  'read line 0x2a5000': '讀取 cache line 0x2a5000',
  '64 B line → rax': '64 B cache line → rax',
  'swap entry: type 0, offset 0x2f1c': '交換項目：type 0，offset 0x2f1c',
  'faulting address': '發生錯誤的位址',
  'read swap slot': '讀取交換槽',
  'P1 page (swap-in)': 'P1 的 page（換入中）',
  'PTE: present, frame 0x3c1': 'PTE：在記憶體，frame 0x3c1',
  'retry: mov rax, [VA]': '重新執行：mov rax, [VA]',
  // timer
  'task_struct (PCBs)': 'task_struct（PCB）',
  'gcc heap': 'gcc heap',
  'player .text (from its last run)': 'player .text（上次執行時留下）',
  'audio buffer': '音訊緩衝區',
  'player audio-frame buffer': 'player 的音訊訊框緩衝區',
  'local APIC timer': 'local APIC 計時器',
  'timer vector': '計時器向量',
  'CR3 ← P2, save P1 regs': 'CR3 ← P2，保存 P1 的暫存器',
  'restore P2 regs': '恢復 P2 的暫存器',
  'CR3 ← P3, save P1 regs': 'CR3 ← P3，保存 P1 的暫存器',
  'restore P3 regs': '恢復 P3 的暫存器',
  // lock contention
  'T1/T2 (shared)': 'T1/T2（共用）',
  'T1, main thread': 'T1，主執行緒',
  'lock = 1 (from T1)': 'lock = 1（來自 T1）',
  'LOCK CMPXCHG 0 → 1 (fail)': 'LOCK CMPXCHG 0 → 1（失敗）',
  'lock = 1 (CAS failed)': 'lock = 1（CAS 失敗）',
  'old lock value: CAS failed': '鎖的舊值：CAS 失敗',
  'lock = 2 (waiters)': 'lock = 2（有等待者）',
  'sleep only if lock == 2': '只在 lock == 2 時睡眠',
  'lock = 0 (old value 2)': 'lock = 0（舊值 2）',
  'wake one waiter': '喚醒一個等待者',
  'read for ownership: lock = 1': '為寫入取得獨占（RFO）：lock = 1',
  invalidated: '已失效',
  'quantum expired while spinning': '自旋時用完時間配額',
  'lock = 1 (spinning)': 'lock = 1（自旋中）',
  'lock still held': '鎖仍被持有',
  'switch to T1 → unlock': '切換到 T1 → 解鎖',
  'tick → switch_to(T2): XCHG 0 → 1': '計時器中斷 → switch_to(T2)：XCHG 0 → 1',
  'read for ownership, then store lock = 0': 'RFO 後寫入 lock = 0',
  'LOCK XCHG 0 → 1 (acquired)': 'LOCK XCHG 0 → 1（取得鎖）',
  // network packet
  offset: '位移', // the second argument of skb_copy_datagram_iter()
  'sk_buff ring': 'sk_buff 環狀緩衝區',
  'from accept': '來自 accept',
  'recv buf': '接收用的 buf',
  'DMA write 1514 B': 'DMA 寫入 1514 B',
  'skb found in RX': '接收佇列裡已有 skb',
  // VM vs container
  'nginx (container)': 'nginx（容器內）',
  'QEMU (host)': 'QEMU（主機）',
  'EPT of the VM': 'VM 的 EPT',
  'guest RAM': '客體 RAM',
  'queue 0': '佇列 0',
  'notify port': '通知埠',
  'guest’s own page tables; EPT root in the VMCS': '客體自己的 page table；EPT 的根位址在 VMCS 中',
  '4 GiB, mapped by EPT': '4 GiB，由 EPT 映射',
  '2D page walk (guest page tables + EPT)': '二維 page walk（客體 page table + EPT）',
  'guest VA': '客體虛擬位址',
  'VM exit (I/O instruction)': 'VM exit（I/O 指令）',
  'ioeventfd → wake QEMU I/O thread': 'ioeventfd → 喚醒 QEMU 的 I/O 執行緒',
};

/** Notes and labels that are code, names or notation, and read the same in every language. */
export const CODE_NOTES: ReadonlySet<string> = new Set<string>([
  // identifiers, API calls, file and program names, C expressions, bus notation
  'initramfs',
  'vmlinuz + initramfs',
  'P1',
  'P2',
  'P3',
  'P1 /init',
  'P1 systemd',
  'P2 agetty',
  'P1 bash',
  'P2 hello',
  'P1 gcc',
  'P1 server',
  'player',
  'workers',
  'QEMU',
  'mount("/") + execve',
  'fork() + execve()',
  'write("login: ")',
  'stdout',
  'stdin',
  '"login: "',
  'INIT + SIPI (IPI)',
  'argc',
  'argv',
  'envp',
  'bash .text',
  'hello .text',
  'hello .rodata',
  'browser .text',
  'gcc .text',
  'counters',
  'notes.txt #0',
  '[stack] buf',
  '.bss (mutex m)',
  '.bss (spinlock s)',
  'mutex m',
  'spinlock s',
  'fork()',
  'SYS_clone',
  'copy_process()',
  'wake_up_new_task()',
  'waitpid(pid)',
  'SYS_wait4',
  'pid',
  'switch_to(child)',
  'execve("./hello")',
  'SYS_execve',
  '"./hello"',
  'load_elf_binary()',
  'iretq → _start',
  '_start',
  'filemap_map_pages()',
  'write(1, "hello\\n", 6)',
  '"hello\\n"',
  'exit(0) → SIGCHLD',
  'SYS_exit_group',
  'status',
  'waitpid() → 2831',
  '&status = 0',
  'IRQ 1',
  'inb(0x60)',
  'EOI → local APIC',
  'put_tty_queue("i")',
  'tty',
  "'i'",
  'echo "i"',
  'put_tty_queue("\\n")',
  "'\\n'",
  'echo "\\n"',
  'wake_up(cat)',
  'switch_to(cat)',
  'buf',
  'copy_to_user() 3 B',
  'write(1, "hi\\n", 3)',
  'fd',
  '4096',
  '1460',
  '42',
  'syscall',
  'SYS_read',
  'vfs_read()',
  'filemap_read()',
  'submit_bio()',
  'nvme_queue_rq()',
  'schedule()',
  'switch_to(P1)',
  'switch_to(P2)',
  'MSI-X',
  'MSI-X → local APIC',
  'wake_up(P1)',
  'copy_to_user() 4 KiB',
  'dst: buf',
  'to: msg_iter',
  'p',
  'mmap',
  'VA 0x7f3a1c2a1008',
  'PA 0x2a5008 → rax',
  'PTE → TLB',
  '#PF, CR2 = 0x7f3a1c2a1008',
  'va',
  'pfn',
  'insn',
  'sched_tick()',
  'schedule() → P1',
  'schedule() → P2',
  'schedule() → P3',
  'prev: P1 task_struct',
  'prev: P1',
  'next: P2',
  'next: P3',
  'iret → P1',
  'iret → P2',
  'iret → P3',
  'frames',
  'futex(FUTEX_WAIT, 2)',
  'futex(FUTEX_WAKE, 1)',
  'SYS_futex',
  'FUTEX_WAIT_PRIVATE',
  'FUTEX_WAKE_PRIVATE',
  'wake_up_q(T2)',
  'switch_to(T2)',
  'lock = 0',
  'lock = 1',
  'lock = 1 (T2)',
  'lock = 2 (T2)',
  'connfd',
  'syscall (recvfrom)',
  'SYS_recvfrom',
  'tcp_recvmsg()',
  'schedule() → idle',
  'nic_msix_irq()',
  'sk_data_ready → wake_up',
  'sk',
  'skb',
  'msg: buf',
  'copy_to_user() 1460 B',
  '"/data/config"',
  'O_RDONLY',
  'syscall (openat)',
  'SYS_openat',
  'AT_FDCWD',
  'seccomp_run_filters()',
  'do_filp_open(mntns)',
  'sysret: fd = 4',
  'vq',
  'vcpu',
  'VM entry (VMRESUME)',
]);

const PAREN = /\(([^()]*)\)/g;

/** Text shown for a scenario note in the given locale. */
export function localizeNote(text: string, locale: Locale): string {
  if (locale === 'en') return text;
  const whole = NOTES_ZH[text];
  if (whole !== undefined) return whole;
  // Full-width parentheses carry their own spacing, so the space before them goes too.
  return text.replace(/ ?\(([^()]*)\)/g, (m, inner: string) => {
    const zh = NOTES_ZH[inner];
    return zh !== undefined ? `（${zh}）` : m;
  });
}

/**
 * Drop the spaces next to full-width brackets in zh-TW text: a template such as `{p} 的頁表`
 * filled with a note that ends in `）` (`nginx（容器）`) would otherwise read `nginx（容器） 的頁表`.
 * Full-width brackets carry their own spacing. English text is returned unchanged.
 */
export function tidyFullWidth(text: string, locale: Locale): string {
  if (locale === 'en') return text;
  return (
    text
      .replace(/ +(?=[（「])/g, '')
      .replace(/(?<=[）」]) +/g, '')
      // a template's space after a Chinese name (`{p} 的位址空間` with p = 編輯器)
      .replace(/(?<=[一-鿿]) +(?=[一-鿿])/g, '')
  );
}

/**
 * Strings in a state that are shown with `localizeNote`. `whole`: the full text must be listed;
 * `notes`: values of the form `code (note)`, where only the parenthesized notes must be listed.
 */
export function shownNotes(s: SystemState): { whole: string[]; notes: string[] } {
  const whole: string[] = [];
  const notes: string[] = [];
  if (s.message) whole.push(s.message.label);
  for (const list of s.tlb) for (const e of list) whole.push(e.what);
  for (const list of s.cache) for (const l of list) whole.push(l.what);
  for (const f of s.frames)
    for (const v of Object.values(f.params ?? {})) if (typeof v === 'string') whole.push(v);
  for (const r of s.regs)
    for (const v of Object.values(r)) if (typeof v === 'string') notes.push(v);
  s.cpus.forEach((_, i) => notes.push(cr3Of(s, i)));
  for (const p of Object.values(s.procs)) for (const r of p.vm ?? []) notes.push(r.name);
  if (s.pte) {
    notes.push(s.pte.va);
    (s.pte.raw.startsWith('0x') ? notes : whole).push(s.pte.raw);
  }
  return { whole, notes };
}

/** Notes or labels with no translation and not marked as code (empty when complete). */
export function missingNotes(s: SystemState): string[] {
  const known = (x: string) => x in NOTES_ZH || CODE_NOTES.has(x);
  const { whole, notes } = shownNotes(s);
  const out = whole.filter((w) => !known(w));
  for (const v of notes) for (const m of v.matchAll(PAREN)) if (!known(m[1]!)) out.push(m[1]!);
  return out;
}
