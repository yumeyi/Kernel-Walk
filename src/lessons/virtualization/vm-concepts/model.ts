import type { Localized } from '@/i18n/locales';

export type Group = 'types' | 'benefits';
export const GROUPS: Group[] = ['types', 'benefits'];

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

/** Fields — types: how it works / examples / trade-off. benefits: what it means / example / caution. */
export const ITEMS: Item[] = [
  // ------------------------------------------------------------ types
  {
    id: 'type0',
    group: 'types',
    tone: 'muted',
    name: { en: 'Type 0: in firmware', 'zh-TW': 'Type 0：在韌體中' },
    sub: { en: 'partitions built into the hardware', 'zh-TW': '內建在硬體中的分割區' },
    a: {
      en: 'The hypervisor is part of the machine’s firmware. It divides the hardware into logical partitions, each of which boots its own operating system.',
      'zh-TW':
        'hypervisor 是機器韌體的一部分。它把硬體切成邏輯分割區，每個分割區各自開機執行自己的作業系統。',
    },
    b: {
      en: 'IBM mainframe logical partitions (PR/SM) and IBM Power LPARs; Oracle SPARC logical domains.',
      'zh-TW':
        'IBM 大型主機的邏輯分割區（PR/SM）與 IBM Power 的 LPAR；Oracle SPARC 的 logical domain。',
    },
    c: {
      en: 'Very efficient and isolated, but tied to specific hardware and fixed partition features.',
      'zh-TW': '非常有效率且隔離性強，但綁定特定硬體，分割區的功能也固定。',
    },
  },
  {
    id: 'type1',
    group: 'types',
    tone: 'accent',
    name: { en: 'Type 1: bare metal', 'zh-TW': 'Type 1：裸機' },
    sub: { en: 'runs directly on the hardware', 'zh-TW': '直接在硬體上執行' },
    a: {
      en: 'The hypervisor is a small operating system of its own (or a kernel turned into one) that runs on the hardware and hosts the guests. It schedules the CPUs, manages memory and multiplexes devices among the guests.',
      'zh-TW':
        'hypervisor 是一個自成一格的小型作業系統（或被改造成它的核心），直接在硬體上執行並承載客體。它排程 CPU、管理記憶體，並讓各客體共用裝置。',
    },
    b: {
      en: 'VMware ESXi, Xen, Microsoft Hyper-V (its management Windows runs as a privileged partition above the hypervisor), and KVM, which turns the Linux kernel itself into a hypervisor with QEMU in user space.',
      'zh-TW':
        'VMware ESXi、Xen、Microsoft Hyper-V（它的管理用 Windows 是在 hypervisor 之上的特權分割區中執行），以及 KVM——它把 Linux 核心本身變成 hypervisor，使用者空間則是 QEMU。',
    },
    c: {
      en: 'Best performance and isolation; the data-center default. Needs dedicated hardware and administration. Some classify KVM as type 1, others as hosted — the boundary is blurry.',
      'zh-TW':
        '效能與隔離性最佳，是資料中心的預設選擇。需要專用的硬體與管理。有人把 KVM 歸為 type 1、有人歸為 hosted——界線其實很模糊。',
    },
  },
  {
    id: 'type2',
    group: 'types',
    tone: 'ok',
    name: { en: 'Type 2: hosted', 'zh-TW': 'Type 2：寄居式' },
    sub: { en: 'an application on a host OS', 'zh-TW': '在主機作業系統上的應用程式' },
    a: {
      en: 'The hypervisor runs as an ordinary application (and a helper driver) on a normal host operating system. Guest I/O often passes through the host’s drivers and file system.',
      'zh-TW':
        'hypervisor 以一般應用程式（加上輔助驅動程式）的形式，在一般的主機作業系統上執行。客體的 I/O 常要經過主機的驅動程式與檔案系統。',
    },
    b: {
      en: 'VMware Workstation and Fusion, Oracle VirtualBox, Parallels Desktop. VMware ESXi, in contrast, is type 1.',
      'zh-TW':
        'VMware Workstation 與 Fusion、Oracle VirtualBox、Parallels Desktop。相對地，VMware ESXi 是 type 1。',
    },
    c: {
      en: 'Easy to install on a laptop and handy for testing; an extra layer costs some performance, and the guest is only as safe as the host.',
      'zh-TW': '很容易裝在筆電上、方便測試；多一層會損失一些效能，而且客體的安全程度取決於主機。',
    },
  },
  // ---------------------------------------------------------- benefits
  {
    id: 'isolation',
    group: 'benefits',
    tone: 'accent',
    name: { en: 'Isolation', 'zh-TW': '隔離' },
    sub: { en: 'a crash or breach stays inside', 'zh-TW': '當機或入侵被限制在裡面' },
    a: {
      en: 'Each guest has its own virtual hardware and kernel. A bug, a crash or a compromise in one guest does not directly touch another.',
      'zh-TW': '每個客體有自己的虛擬硬體與核心。某個客體的錯誤、當機或遭入侵，不會直接影響另一個。',
    },
    b: {
      en: 'A cloud provider runs customers’ untrusted code side by side on one server. The boundary is the hypervisor’s small interface to the guest, a much smaller attack surface than a general-purpose kernel’s system calls.',
      'zh-TW':
        '雲端業者讓客戶不受信任的程式碼並排在同一台伺服器上執行。邊界是 hypervisor 對客體的小介面，攻擊面比一般用途核心的系統呼叫小得多。',
    },
    c: {
      en: 'Strong, not absolute: hypervisor bugs and hardware side channels (such as speculative-execution leaks) have crossed it.',
      'zh-TW':
        '很強，但不是絕對：hypervisor 的漏洞與硬體旁路（例如推測執行的洩漏）都曾突破這道邊界。',
    },
  },
  {
    id: 'consolidation',
    group: 'benefits',
    tone: 'ok',
    name: { en: 'Consolidation', 'zh-TW': '整併' },
    sub: { en: 'many lightly used servers → few', 'zh-TW': '許多低使用率的伺服器 → 少數幾台' },
    a: {
      en: 'Many workloads that each used a fraction of a server are packed onto fewer physical machines, raising utilization and cutting hardware, power and space.',
      'zh-TW':
        '許多各只用到一台伺服器一小部分的工作負載，被塞進較少的實體機器，提高使用率，並減少硬體、電力與空間。',
    },
    b: {
      en: 'Memory can even be overcommitted — the guests are promised more than the host has — because they rarely use it all at once.',
      'zh-TW': '記憶體甚至可以超額配置——承諾給客體的比主機實際擁有的還多——因為它們很少同時全用上。',
    },
    c: {
      en: 'Neighbors compete for CPU, memory and I/O (“noisy neighbor”), so limits and monitoring are needed.',
      'zh-TW': '鄰居會競爭 CPU、記憶體與 I/O（「吵鬧的鄰居」），所以需要上限與監控。',
    },
  },
  {
    id: 'snapshot',
    group: 'benefits',
    tone: 'warn',
    name: { en: 'Snapshots and cloning', 'zh-TW': '快照與複製' },
    sub: { en: 'a machine is just state', 'zh-TW': '一台機器就只是一份狀態' },
    a: {
      en: 'A virtual machine is a set of files and a block of memory, so its whole state can be saved, restored, copied or rolled back.',
      'zh-TW': '虛擬機器就是一組檔案加上一塊記憶體，所以它的完整狀態可以儲存、還原、複製或回復。',
    },
    b: {
      en: 'Snapshot before an upgrade and roll back if it fails; clone a prepared image to start a hundred identical machines; analyze malware in a throwaway guest.',
      'zh-TW':
        '升級前先做快照，失敗就回復；複製一個準備好的映像檔，啟動一百台一模一樣的機器；在用完即丟的客體中分析惡意軟體。',
    },
    c: {
      en: 'Snapshots are not backups: a long chain of them slows the disk, and they live next to the original data.',
      'zh-TW': '快照不是備份：一長串快照會拖慢磁碟，而且它們和原始資料放在一起。',
    },
  },
  {
    id: 'migration',
    group: 'benefits',
    tone: 'muted',
    name: { en: 'Migration', 'zh-TW': '遷移' },
    sub: { en: 'move a running machine', 'zh-TW': '搬移執行中的機器' },
    a: {
      en: 'Because the machine is only state, a running guest can be moved from one host to another with almost no interruption.',
      'zh-TW': '因為機器只是狀態，執行中的客體可以在幾乎不中斷的情況下，從一台主機搬到另一台。',
    },
    b: {
      en: 'Evacuate a server for maintenance, balance load, or follow cheaper power, all without telling the application.',
      'zh-TW': '為了維護而騰空一台伺服器、平衡負載，或跟著較便宜的電力走，都不必通知應用程式。',
    },
    c: {
      en: 'Needs shared storage or storage migration and a fast network, and compatible hardware.',
      'zh-TW': '需要共享儲存（或儲存遷移）、高速網路與相容的硬體。',
    },
  },
  {
    id: 'legacy',
    group: 'benefits',
    tone: 'accent',
    name: { en: 'Development, testing and legacy', 'zh-TW': '開發、測試與舊系統' },
    sub: { en: 'any OS on one machine', 'zh-TW': '一台機器上跑任何作業系統' },
    a: {
      en: 'Developers run several operating systems and versions side by side; old software keeps running on a virtual copy of its old environment after the hardware is gone.',
      'zh-TW':
        '開發人員可以並排執行多種作業系統與版本；老軟體在硬體已淘汰後，仍能在舊環境的虛擬副本上繼續執行。',
    },
    b: {
      en: 'Try an operating-system change in a guest, with a debugger attached to the “hardware” itself.',
      'zh-TW': '在客體中試驗作業系統的改動，還能把除錯器接到「硬體」本身上。',
    },
    c: {
      en: 'A guest of a different instruction set needs emulation, not virtualization — see the emulation lesson.',
      'zh-TW': '指令集不同的客體需要的是模擬，而不是虛擬化——見模擬那一課。',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'esxi',
    question: {
      en: 'Is VMware ESXi a type 1 or a type 2 hypervisor?',
      'zh-TW': 'VMware ESXi 是 type 1 還是 type 2 hypervisor？',
    },
    group: 'types',
    select: 'type1',
  },
  {
    id: 'laptop',
    question: {
      en: 'Which type would you install on a laptop to try another OS?',
      'zh-TW': '想在筆電上試用另一個作業系統，會裝哪一種？',
    },
    group: 'types',
    select: 'type2',
  },
  {
    id: 'cloud',
    question: {
      en: 'Why do cloud providers put many customers on one server with VMs?',
      'zh-TW': '為什麼雲端業者用 VM 把許多客戶放在同一台伺服器上？',
    },
    group: 'benefits',
    select: 'consolidation',
  },
];
