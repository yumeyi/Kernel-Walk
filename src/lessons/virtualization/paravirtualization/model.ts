import type { Localized } from '@/i18n/locales';

export type Group = 'approaches' | 'mechanisms';
export const GROUPS: Group[] = ['approaches', 'mechanisms'];

export interface Item {
  id: string;
  group: Group;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  name: Localized;
  sub: Localized;
  a: Localized;
  b: Localized;
  c: Localized;
}

/** Fields — approaches: how privileged work is handled / examples / trade-off. mechanisms: what it is / examples / why it helps. */
export const ITEMS: Item[] = [
  // ------------------------------------------------------- approaches
  {
    id: 'full',
    group: 'approaches',
    tone: 'muted',
    name: { en: 'Full virtualization (software)', 'zh-TW': '完全虛擬化（軟體）' },
    sub: { en: 'an unmodified guest, by translation', 'zh-TW': '不修改的客體，靠翻譯' },
    a: {
      en: 'The guest OS is unmodified and unaware. The hypervisor catches or rewrites its privileged and sensitive instructions (trap-and-emulate, binary translation).',
      'zh-TW':
        '客體作業系統不需修改，也毫無所覺。hypervisor 攔截或改寫它的特權與敏感指令（trap-and-emulate、二進位翻譯）。',
    },
    b: {
      en: 'Early VMware products on x86 (binary translation).',
      'zh-TW': 'VMware 早期在 x86 上的產品（二進位翻譯）。',
    },
    c: {
      en: 'Runs any OS, including closed-source ones; the translation machinery is complex and costs some performance.',
      'zh-TW': '能執行任何作業系統，包括閉源的；翻譯機制很複雜，也會損失一些效能。',
    },
  },
  {
    id: 'para',
    group: 'approaches',
    tone: 'accent',
    name: { en: 'Paravirtualization', 'zh-TW': '半虛擬化' },
    sub: { en: 'a modified guest that cooperates', 'zh-TW': '被修改過、會配合的客體' },
    a: {
      en: 'The guest kernel is changed so that, instead of executing privileged instructions, it makes explicit calls to the hypervisor — hypercalls — and uses simplified interfaces for page tables, timers and devices.',
      'zh-TW':
        '客體核心被修改過：它不執行特權指令，而是明確地呼叫 hypervisor——也就是 hypercall——並使用簡化過的 page table、計時器與裝置介面。',
    },
    b: {
      en: 'Xen’s PV guests (2003 onward) on x86 CPUs that could not be virtualized classically; Linux ships Xen PV support in its kernel.',
      'zh-TW':
        'Xen 的 PV 客體（2003 年起），用在當時無法以傳統方式虛擬化的 x86 CPU 上；Linux 核心內建 Xen PV 支援。',
    },
    c: {
      en: 'No trap-and-translate overhead and a simpler hypervisor, but the OS must be ported: impossible for closed-source systems, and it ties the guest to a hypervisor’s interface.',
      'zh-TW':
        '沒有 trap 與翻譯的 overhead，hypervisor 也更簡單，但作業系統必須移植：對閉源系統不可能，而且會讓客體綁定某個 hypervisor 的介面。',
    },
  },
  {
    id: 'hw',
    group: 'approaches',
    tone: 'ok',
    name: { en: 'Hardware-assisted (HVM)', 'zh-TW': '硬體輔助（HVM）' },
    sub: { en: 'unmodified guest, CPU support', 'zh-TW': '不修改的客體，靠 CPU 支援' },
    a: {
      en: 'VT-x / AMD-V let an unmodified guest run privileged code natively and exit to the hypervisor on chosen events (previous lesson).',
      'zh-TW':
        'VT-x／AMD-V 讓未修改的客體原生執行特權程式碼，並在選定的事件上以 VM exit 進入 hypervisor（前一課）。',
    },
    b: {
      en: 'KVM, Hyper-V, ESXi and Xen’s HVM mode on current hardware.',
      'zh-TW': '目前硬體上的 KVM、Hyper-V、ESXi，以及 Xen 的 HVM 模式。',
    },
    c: {
      en: 'The default today. Emulating legacy devices (disk controllers, network cards) is still slow — which is where paravirtual drivers come back.',
      'zh-TW':
        '是目前的預設。模擬老舊裝置（磁碟控制器、網路卡）仍然很慢——這正是半虛擬化驅動程式再度登場的地方。',
    },
  },
  {
    id: 'pvhvm',
    group: 'approaches',
    tone: 'warn',
    name: {
      en: 'Hybrid: paravirtual drivers in an HVM guest',
      'zh-TW': '混合：HVM 客體中的半虛擬化驅動程式',
    },
    sub: { en: 'what almost everyone runs now', 'zh-TW': '現在幾乎所有人用的方式' },
    a: {
      en: 'An unmodified kernel runs under hardware virtualization, but it loads a few paravirtual *drivers* — for the network, disk, clock and memory balloon — that talk to the hypervisor directly.',
      'zh-TW':
        '未修改的核心在硬體虛擬化之下執行，但載入少數幾個半虛擬化的*驅動程式*——網路、磁碟、時鐘與記憶體 balloon——直接與 hypervisor 溝通。',
    },
    b: {
      en: 'Linux and Windows guests with virtio drivers on KVM, Xen’s PVHVM mode, Hyper-V “enlightenments”, VMware Tools. (Xen’s PVH is not this hybrid: it has no emulated devices, so the guest kernel itself must support PVH boot.)',
      'zh-TW':
        'KVM 上使用 virtio 驅動程式的 Linux 與 Windows 客體、Xen 的 PVHVM 模式、Hyper-V 的「enlightenment」、VMware Tools。（Xen 的 PVH 不屬於這種混合：它沒有模擬裝置，客體核心本身必須支援 PVH 開機。）',
    },
    c: {
      en: 'Gets most of the benefit of paravirtualization (fast I/O) without porting the whole kernel. Guest drivers must be installed.',
      'zh-TW':
        '取得半虛擬化大部分的好處（快速的 I/O），又不必移植整個核心。客體需要安裝這些驅動程式。',
    },
  },
  // -------------------------------------------------------- mechanisms
  {
    id: 'hypercall',
    group: 'mechanisms',
    tone: 'accent',
    name: { en: 'Hypercall', 'zh-TW': 'Hypercall' },
    sub: { en: 'a system call to the hypervisor', 'zh-TW': '對 hypervisor 的系統呼叫' },
    a: {
      en: 'A guest-to-hypervisor call, like a system call from a program to the kernel. The guest puts a call number and arguments in registers and executes a trap-like instruction.',
      'zh-TW':
        '從客體到 hypervisor 的呼叫，就像程式對核心的系統呼叫。客體把呼叫編號與參數放進暫存器，再執行會陷入 hypervisor 的指令。',
    },
    b: {
      en: 'Update a batch of page-table entries in one call, set a timer, yield the vCPU. Batching amortizes the cost of switching.',
      'zh-TW':
        '一次呼叫更新一批 page-table entry、設定計時器、讓出 vCPU。批次處理讓切換的成本被攤平。',
    },
    c: {
      en: 'Replaces many individual traps by one deliberate, efficient call; the hypervisor sees exactly what the guest means to do.',
      'zh-TW': '以一次刻意、有效率的呼叫取代許多零碎的 trap；hypervisor 能精確看出客體想做什麼。',
    },
  },
  {
    id: 'event',
    group: 'mechanisms',
    tone: 'ok',
    name: { en: 'Event channels', 'zh-TW': 'Event channel' },
    sub: { en: 'virtual interrupts', 'zh-TW': '虛擬中斷' },
    a: {
      en: 'An asynchronous notification from the hypervisor (or another domain) to a guest, delivered like an interrupt but through a simple bitmap and a single callback.',
      'zh-TW':
        '由 hypervisor（或另一個 domain）傳給客體的非同步通知，像中斷一樣遞送，但是透過簡單的 bitmap 與單一 callback。',
    },
    b: {
      en: 'The network backend signals “packet arrived”; the guest signals “new request in the ring”.',
      'zh-TW': '網路後端通知「封包到了」；客體通知「環中有新的要求」。',
    },
    c: {
      en: 'No device emulation and no interrupt controller to simulate: delivery is cheap and can be coalesced.',
      'zh-TW': '不必模擬裝置，也不必模擬中斷控制器：遞送很便宜，還能合併。',
    },
  },
  {
    id: 'ring',
    group: 'mechanisms',
    tone: 'warn',
    name: { en: 'Shared rings and grant tables', 'zh-TW': 'Shared ring 與 grant table' },
    sub: { en: 'zero-copy I/O between domains', 'zh-TW': 'Domain 之間的零複製 I/O' },
    a: {
      en: 'Two domains share a ring buffer of requests and responses in memory. A grant table is how one domain permits another to access specific pages of its memory — and nothing else.',
      'zh-TW':
        '兩個 domain 共用一個放在記憶體中的要求／回應環狀緩衝區。grant table 是一個 domain 允許另一個 domain 存取它記憶體中特定 page（而且只有那些）的方式。',
    },
    b: {
      en: 'A guest writes a block request into the ring and grants the driver domain access to the data page; the driver domain performs the I/O straight into or out of that page.',
      'zh-TW':
        '客體把區塊要求寫進環裡，並授權驅動程式 domain 存取資料 page；驅動程式 domain 直接對那個 page 做 I/O。',
    },
    c: {
      en: 'Avoids copying the data and keeps isolation: the other side can touch only what was explicitly granted (compare the capability idea of the protection chapter).',
      'zh-TW':
        '避免複製資料，又維持隔離：對方只能碰到明確授權的部分（與保護那一章的 capability（能力）概念相比）。',
    },
  },
  {
    id: 'split',
    group: 'mechanisms',
    tone: 'muted',
    name: { en: 'Split drivers and virtio', 'zh-TW': '分離式驅動程式與 virtio' },
    sub: { en: 'frontend in the guest, backend outside', 'zh-TW': '前端在客體、後端在外面' },
    a: {
      en: 'A paravirtual device has a *frontend* driver in the guest and a *backend* in the host (or a driver domain). They exchange requests through shared rings and notifications. virtio standardizes this interface with “virtqueues” and common device types.',
      'zh-TW':
        '半虛擬化裝置在客體中有一個*前端*驅動程式，在主機（或驅動程式 domain）中有一個*後端*。兩者透過 shared ring 與通知交換要求。virtio 以「virtqueue」與常見的裝置類型，把這個介面標準化。',
    },
    b: {
      en: 'virtio-net, virtio-blk and virtio-scsi on KVM/QEMU, and in many clouds; Xen’s netfront/netback and blkfront/blkback are the older equivalents.',
      'zh-TW':
        'KVM／QEMU 與許多雲端上的 virtio-net、virtio-blk 與 virtio-scsi；Xen 的 netfront／netback 與 blkfront／blkback 是較早的同類做法。',
    },
    c: {
      en: 'One driver works with any hypervisor that speaks virtio, so guests are less tied to a vendor. The hypervisor can also move the backend into the kernel or hardware for speed.',
      'zh-TW':
        '一個驅動程式能與任何支援 virtio 的 hypervisor 搭配，所以客體較不受廠商綁定。hypervisor 也能把後端移進核心或硬體以提升速度。',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'why-modify',
    question: {
      en: 'What does the guest kernel have to change to be paravirtualized?',
      'zh-TW': '客體核心要做什麼改變才算半虛擬化？',
    },
    group: 'approaches',
    select: 'para',
  },
  {
    id: 'today',
    question: {
      en: 'Why do guests on modern hardware still use “paravirtual” drivers?',
      'zh-TW': '為什麼在現代硬體上，客體仍然使用「半虛擬化」驅動程式？',
    },
    group: 'approaches',
    select: 'pvhvm',
  },
  {
    id: 'grant',
    question: {
      en: 'How can two guests share I/O buffers without losing isolation?',
      'zh-TW': '兩個客體如何在不失去隔離的前提下共用 I/O 緩衝區？',
    },
    group: 'mechanisms',
    select: 'ring',
  },
];
