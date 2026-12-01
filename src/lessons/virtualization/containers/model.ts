import type { Localized } from '@/i18n/locales';
import type { StringKey } from './strings';

export type Group = 'parts' | 'compare';
export const GROUPS: Group[] = ['parts', 'compare'];

export interface Item {
  id: string;
  group: Group;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  name: Localized;
  sub: Localized;
  a: Localized;
  b: Localized;
  c: Localized;
  /** Column titles for a, b, c when this item does not fit its group's (an overview, not a part). */
  labels?: [StringKey, StringKey, StringKey];
}

/**
 * Fields — parts: what it separates or limits / how it works / example. compare: what it is /
 * advantage / limitation. Items with `labels` use their own titles.
 */
export const ITEMS: Item[] = [
  // ------------------------------------------------------------ parts
  {
    id: 'pidns',
    group: 'parts',
    tone: 'accent',
    name: { en: 'PID namespace', 'zh-TW': 'PID namespace' },
    sub: { en: 'its own process numbering', 'zh-TW': '自己的行程編號' },
    a: {
      en: 'Gives the container its own view of process IDs. The first process in it is PID 1, and it cannot see or signal processes outside.',
      'zh-TW':
        '讓容器擁有自己對行程 ID 的視野。容器中的第一個行程是 PID 1，而且看不到、也無法對外面的行程送訊號。',
    },
    b: {
      en: 'Created with the `CLONE_NEWPID` flag of `clone()` or `unshare()` (see the clone lesson). Each process has one PID per namespace level; the host sees the real one.',
      'zh-TW':
        '以 `clone()` 或 `unshare()` 的 `CLONE_NEWPID` 旗標建立（見 clone 那一課）。每個行程在每一層 namespace 各有一個 PID；主機看到的是真實的那個。',
    },
    c: {
      en: '`ps` inside the container lists only its own processes; on the host the same processes appear with other PIDs.',
      'zh-TW': '在容器內執行 `ps` 只會列出它自己的行程；在主機上，同樣的行程以別的 PID 出現。',
    },
  },
  {
    id: 'mntns',
    group: 'parts',
    tone: 'ok',
    name: { en: 'Mount namespace', 'zh-TW': 'Mount namespace' }, // term-ok: specific namespace type
    sub: { en: 'its own file-system tree', 'zh-TW': '自己的檔案系統樹' },
    a: {
      en: 'Gives the container its own set of mount points, so it can have a completely different root file system.',
      'zh-TW': '讓容器擁有自己的一組掛載點，所以它可以有完全不同的根檔案系統。',
    },
    b: {
      en: 'The runtime mounts the image as the new root and switches to it with `pivot_root()` (or `chroot()`); host paths are no longer reachable by name.',
      'zh-TW':
        '執行環境把映像檔掛載成新的根，並以 `pivot_root()`（或 `chroot()`）切換過去；主機的路徑就不能再用名稱到達。',
    },
    c: {
      en: 'The container sees `/bin`, `/etc` and `/usr` from its image, not the host’s. Mounted volumes are the deliberate holes.',
      'zh-TW':
        '容器看到的是自己映像檔裡的 `/bin`、`/etc` 與 `/usr`，不是主機的。掛載的 volume 則是刻意開的洞。',
    },
  },
  {
    id: 'netns',
    group: 'parts',
    tone: 'warn',
    name: {
      en: 'Network, UTS, IPC and user namespaces',
      'zh-TW': 'Network、UTS、IPC 與 user namespace',
    },
    sub: {
      en: 'network stack, hostname, IPC, user IDs',
      'zh-TW': '網路 stack、主機名稱、IPC、使用者 ID',
    },
    a: {
      en: 'Network: own interfaces, routing table and ports. UTS: own hostname. IPC: own System V IPC objects and POSIX message queues (POSIX shared memory and named semaphores are files in `/dev/shm`, which container runtimes give each container through its mount namespace). User: own user and group IDs — root inside can be an ordinary user outside.',
      'zh-TW':
        'Network：自己的網路介面、路由表與通訊埠（port）。UTS：自己的主機名稱。IPC：自己的 System V IPC 物件與 POSIX 訊息佇列（POSIX 共享記憶體與具名號誌是 `/dev/shm` 裡的檔案，容器 runtime 透過 mount namespace 給每個容器各自一份）。User：自己的使用者與群組 ID——裡面的 root，在外面可以只是一般使用者。',
    },
    b: {
      en: 'Each is another `CLONE_NEW*` flag; a virtual Ethernet pair and a bridge connect a network namespace to the outside. There are also cgroup and time namespaces. Namespaces change what a process can *see*. They are not security boundaries by themselves; see the sandboxing lesson for capabilities and seccomp.',
      'zh-TW':
        '每一種都是另一個 `CLONE_NEW*` 旗標；一對虛擬乙太網路介面與橋接器把 network namespace 連到外面。另外還有 cgroup 與 time namespace。namespace 改變的是行程能*看到*什麼。它們本身並不是安全邊界；Linux capabilities 與 seccomp 請見沙箱那一課。',
    },
    c: {
      en: 'Two containers can both listen on port 80, each in its own network namespace, and each can have its own hostname.',
      'zh-TW':
        '兩個容器可以各在自己的 network namespace 中都監聽 80 埠，也可以各有自己的主機名稱。',
    },
  },
  {
    id: 'cgroups',
    group: 'parts',
    tone: 'accent',
    name: { en: 'Control groups (cgroups)', 'zh-TW': 'Control group（cgroup）' },
    sub: { en: 'how much it may use', 'zh-TW': '它能用多少' },
    a: {
      en: 'Group processes in a hierarchy and attach controllers that limit and account for CPU time, memory, I/O bandwidth and the number of processes.',
      'zh-TW':
        '把行程組織成階層，並附上控制器，用來限制並統計 CPU 時間、記憶體、I/O 頻寬與行程數量。',
    },
    b: {
      en: 'Configured through a file-system interface (`/sys/fs/cgroup`), one directory per group; cgroup v2 has a single unified hierarchy. The controllers share resources fairly among containers (compare the CPU schedulers of the scheduling chapter).',
      'zh-TW':
        '透過檔案系統介面（`/sys/fs/cgroup`）設定，每個群組一個目錄；cgroup v2 只有單一整合的階層。控制器讓資源在容器之間公平地分配（比較排程那一章的 CPU 排程器）。',
    },
    c: {
      en: 'Writing `512M` to a group’s `memory.max` makes the kernel reclaim memory and, if needed, invoke the out-of-memory killer *inside that group*.',
      'zh-TW':
        '把 `512M` 寫進某個群組的 `memory.max`，核心就會回收記憶體，必要時在*該群組內*啟動 OOM killer。',
    },
  },
  {
    id: 'layers',
    group: 'parts',
    tone: 'ok',
    name: { en: 'Image layers', 'zh-TW': '映像檔分層' },
    sub: { en: 'read-only layers + a writable one', 'zh-TW': '唯讀的層，加上一層可寫的' },
    labels: ['detail.what', 'detail.how', 'detail.note'],
    a: {
      en: 'An image is a stack of read-only file-system layers. A union file system such as OverlayFS presents them as one tree and gives the container a thin writable layer on top.',
      'zh-TW':
        '映像檔是一疊唯讀的檔案系統層。像 OverlayFS 這樣的聯集檔案系統把它們呈現成一棵樹，並在最上面給容器一層很薄的可寫層。',
    },
    b: {
      en: 'Writing to a file from a lower layer first copies the whole file up into the writable layer (“copy-up”) — coarser than a copy-on-write file system such as Btrfs or ZFS, which copies only the changed blocks. Deleting one writes a “whiteout” marker. Many containers share the same lower layers on disk and in the page cache.',
      'zh-TW':
        '寫入下層的檔案時，會先把整個檔案複製到可寫層（copy-up），這比 Btrfs、ZFS 這類寫入時複製檔案系統只複製被修改的區塊要粗糙。刪除則寫入一個「whiteout」標記。許多容器在磁碟與 page cache（分頁快取）中共用相同的下層。',
    },
    c: {
      en: 'Starting a container does not copy an image: that is why it takes milliseconds, and why a hundred containers from one image cost little disk.',
      'zh-TW':
        '啟動容器並不會複製映像檔：這就是為什麼它只要幾毫秒，也是一百個來自同一映像檔的容器只占很少磁碟的原因。',
    },
  },
  {
    id: 'run',
    group: 'parts',
    tone: 'muted',
    name: { en: 'What “docker run” does', 'zh-TW': '「docker run」做了什麼' },
    sub: { en: 'assembling the pieces', 'zh-TW': '把各個零件組裝起來' },
    labels: ['detail.does', 'detail.example', 'detail.note'],
    a: {
      en: 'There is no “container” system call. A container runtime creates a process with new namespaces, puts it in a new cgroup, mounts the image layers as its root, drops capabilities, installs a seccomp filter and a security-module profile, and finally `exec`s the program.',
      'zh-TW':
        '並沒有「容器」這個系統呼叫。容器執行環境用新的 namespace 建立一個行程、把它放進新的 cgroup、把映像檔各層掛載成它的根、丟掉 Linux capabilities、安裝 seccomp 過濾器與安全模組設定檔，最後 `exec` 該程式。',
    },
    b: {
      en: 'The same kernel features work without Docker: `sudo unshare --pid --fork --mount-proc sh` starts a shell in a new PID namespace by hand, `systemd-nspawn` and Podman do the whole job, and the Open Container Initiative standardizes the image and runtime formats.',
      'zh-TW':
        '不用 Docker 也能用同樣的核心功能：`sudo unshare --pid --fork --mount-proc sh` 親手在新的 PID namespace 中啟動一個 shell，`systemd-nspawn` 與 Podman 則完成整套工作；Open Container Initiative 把映像檔與執行環境的格式標準化。',
    },
    c: {
      en: 'To the kernel a container is an ordinary process — which you can see in `ps` on the host.',
      'zh-TW': '對核心而言，容器就是一個一般的行程——你可以在主機的 `ps` 中看到它。',
    },
  },
  // --------------------------------------------------------- compare
  {
    id: 'stack-vm',
    group: 'compare',
    tone: 'accent',
    name: { en: 'Virtual machine stack', 'zh-TW': '虛擬機器的層級' },
    sub: { en: 'hardware → hypervisor → guest kernels', 'zh-TW': '硬體 → hypervisor → 客體核心' },
    a: {
      en: 'Each VM carries its own kernel and system libraries on top of virtual hardware provided by a hypervisor.',
      'zh-TW': '每台 VM 在 hypervisor 提供的虛擬硬體之上，各自帶著自己的核心與系統函式庫。',
    },
    b: {
      en: 'Strong isolation (a small interface to the hypervisor) and the freedom to run different operating systems side by side.',
      'zh-TW': '隔離性強（與 hypervisor 之間的介面很小），也能自由地並排執行不同的作業系統。',
    },
    c: {
      en: 'Heavier: every guest repeats a kernel and its memory, and boots in seconds to minutes.',
      'zh-TW': '比較重：每個客體都重複一份核心與它的記憶體，而且要花數秒到數分鐘開機。',
    },
  },
  {
    id: 'stack-ct',
    group: 'compare',
    tone: 'ok',
    name: { en: 'Container stack', 'zh-TW': '容器的層級' },
    sub: { en: 'hardware → one kernel → many containers', 'zh-TW': '硬體 → 一個核心 → 許多容器' },
    a: {
      en: 'All containers share the host’s kernel; each has its own isolated user-space environment (root file system, process tree, network).',
      'zh-TW':
        '所有容器共用主機的核心；每個容器有自己隔離的使用者空間環境（根檔案系統、行程樹、網路）。',
    },
    b: {
      en: 'Light and fast: no second kernel, so containers start in milliseconds and many fit on a host. Applications and their dependencies are packaged together.',
      'zh-TW':
        '輕巧而快速：沒有第二個核心，所以容器能在幾毫秒內啟動，一台主機上也能容納很多個。應用程式與它的相依套件被一起打包。',
    },
    c: {
      en: 'The shared kernel is the attack surface: a kernel bug can cross every container. A Linux container cannot run a Windows kernel, and vice versa.',
      'zh-TW':
        '共用的核心就是受攻擊面：一個核心漏洞可以穿過每個容器。Linux 容器無法執行 Windows 核心，反之亦然。',
    },
  },
  {
    id: 'startup',
    group: 'compare',
    tone: 'warn',
    name: { en: 'Start-up and density', 'zh-TW': '啟動與密度' },
    sub: { en: 'milliseconds vs seconds', 'zh-TW': '毫秒與秒的差別' },
    a: {
      en: 'A container start is “create some namespaces and exec a program”; a VM start boots a kernel and an init system.',
      'zh-TW':
        '啟動容器就是「建立幾個 namespace 然後 exec 一個程式」；啟動 VM 則要開機一個核心與一個 init 系統。',
    },
    b: {
      en: 'This is why containers fit short-lived, scalable services and why lightweight VMs (Firecracker, Kata Containers) try to close the gap.',
      'zh-TW':
        '這就是容器適合短命、可擴充的服務的原因，也是輕量 VM（Firecracker、Kata Containers）想拉近差距的原因。',
    },
    c: {
      en: 'Density is limited by memory and kernel resources, not by how many kernels can be loaded.',
      'zh-TW': '密度受限於記憶體與核心資源，而不是能載入多少個作業系統核心。',
    },
  },
  {
    id: 'strength',
    group: 'compare',
    tone: 'muted',
    name: { en: 'Isolation strength', 'zh-TW': '隔離強度' },
    sub: { en: 'choose by trust', 'zh-TW': '依信任程度選擇' },
    labels: ['detail.what', 'detail.practice', 'detail.con'],
    a: {
      en: 'Containers isolate *processes of one trust domain well*; virtual machines isolate *mutually untrusting tenants* better.',
      'zh-TW': '容器把*同一個信任範圍內的行程*隔離得很好；虛擬機器則更適合隔離*互不信任的租戶*。',
    },
    b: {
      en: 'Multi-tenant clouds that run strangers’ code usually put each tenant in a VM and run containers inside it, or wrap each container in its own micro-VM.',
      'zh-TW':
        '執行陌生人程式碼的多租戶雲端，通常把每個租戶放進一台 VM，再在裡面執行容器，或是把每個容器包進自己的 micro-VM。',
    },
    c: {
      en: 'The shared kernel stays the weak point: one kernel bug can expose every container on the host. Seccomp, capabilities and security modules (defense in depth) narrow that exposure but cannot remove it.',
      'zh-TW':
        '共用的核心始終是弱點：一個核心漏洞就可能讓主機上的所有容器失守。seccomp、Linux capabilities 與安全模組（縱深防禦）能縮小暴露的範圍，卻無法消除它。',
    },
  },
  {
    id: 'zones',
    group: 'compare',
    tone: 'accent',
    name: { en: 'Predecessors: jails, zones, WPARs', 'zh-TW': '前輩：jail、zone、WPAR' },
    sub: { en: 'OS-level virtualization', 'zh-TW': '作業系統層級虛擬化' },
    labels: ['detail.what', 'detail.linux', 'detail.note'],
    a: {
      en: 'Long before Docker, systems offered the same idea of several isolated user-space environments on one kernel: `chroot` (1979), FreeBSD jails (2000), Solaris zones (2005), AIX WPARs, and Linux-VServer and OpenVZ.',
      'zh-TW':
        '遠在 Docker 之前，各系統就提供了「一個核心上有數個隔離的使用者空間環境」的同樣想法：`chroot`（1979）、FreeBSD jail（2000）、Solaris zone（2005）、AIX WPAR，以及 Linux-VServer 與 OpenVZ。',
    },
    b: {
      en: 'Linux gained the pieces (namespaces from 2002, cgroups merged in Linux 2.6.24 in 2008) one by one; Docker (2013) made them easy to use with images and a registry.',
      'zh-TW':
        'Linux 一個一個地補齊這些零件（namespace 自 2002 年起、cgroup 自 2008 年的 Linux 2.6.24 起）；Docker（2013）則靠映像檔與倉庫讓它們變得容易使用。',
    },
    c: {
      en: 'These are OS-level virtualization — containers — not paravirtualization: the guest does not run its own kernel at all.',
      'zh-TW':
        '這些是作業系統層級的虛擬化——也就是容器——而不是半虛擬化：客體根本沒有執行自己的核心。',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'what',
    question: {
      en: 'What actually makes a process a “container”?',
      'zh-TW': '到底是什麼讓一個行程變成「容器」？',
    },
    group: 'parts',
    select: 'run',
  },
  {
    id: 'limit-memory',
    question: {
      en: 'How is a container’s memory capped?',
      'zh-TW': '容器的記憶體如何被限制上限？',
    },
    group: 'parts',
    select: 'cgroups',
  },
  {
    id: 'multitenant',
    question: {
      en: 'Why do clouds often put a VM around untrusted containers?',
      'zh-TW': '為什麼雲端常在不受信任的容器外面再包一層 VM？',
    },
    group: 'compare',
    select: 'strength',
  },
];
