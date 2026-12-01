import type { Localized } from '@/i18n/locales';
import type { StringKey } from './strings';

export type Group = 'caps' | 'seccomp' | 'layers';
export const GROUPS: Group[] = ['caps', 'seccomp', 'layers'];

export interface Item {
  id: string;
  group: Group;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  name: Localized;
  sub: Localized;
  a: Localized;
  b: Localized;
  c: Localized;
  /** Column titles for a, b, c when this item does not fit its group's (a concept, not a tool). */
  labels?: [StringKey, StringKey, StringKey];
}

/**
 * Fields — caps: what it allows / example / keep in mind. seccomp: what it does / example / limits.
 * layers: what it limits / example / keep in mind. Items with `labels` use their own titles.
 */
export const ITEMS: Item[] = [
  // ---------------------------------------------------------- capabilities
  {
    id: 'split',
    group: 'caps',
    tone: 'accent',
    name: { en: 'Splitting root', 'zh-TW': '拆解 root' },
    sub: { en: 'about 40 separate privileges', 'zh-TW': '約 40 項各自獨立的特權' },
    labels: ['detail.what', 'detail.example', 'detail.caution'],
    a: {
      en: 'Traditionally uid 0 bypasses every permission check. Since Linux 2.2 that power is divided into capabilities, each a separate on/off privilege held by a thread.',
      'zh-TW':
        '傳統上 uid 0 繞過所有權限檢查。自 Linux 2.2 起，這份權力被拆成 Linux capabilities，每一項都是執行緒持有的、可單獨開關的特權。',
    },
    b: {
      en: 'A process can run as an ordinary user and still hold exactly one capability — or run as root and have all but one dropped.',
      'zh-TW':
        '行程可以用一般使用者身分執行，卻剛好持有一項 Linux capability；也可以是 root，但丟掉除了一項以外的全部。',
    },
    c: {
      en: 'Despite the name, these are privilege flags, not the object capabilities of the access-matrix lessons: they say *what kind* of operation is allowed, not on *which* object.',
      'zh-TW':
        '雖然名稱相同，它們是特權旗標，不是存取矩陣那幾課談的物件 capability：它們說明的是允許*哪一類*操作，而不是對*哪個*物件。',
    },
  },
  {
    id: 'bind',
    group: 'caps',
    tone: 'ok',
    name: { en: 'CAP_NET_BIND_SERVICE', 'zh-TW': 'CAP_NET_BIND_SERVICE' },
    sub: { en: 'bind ports below 1024', 'zh-TW': '綁定 1024 以下的埠' },
    a: {
      en: 'Allows binding to privileged TCP/UDP ports (below 1024).',
      'zh-TW': '允許綁定特權的 TCP／UDP 埠（1024 以下）。',
    },
    b: {
      en: 'A web server needs it to listen on port 80, and nothing else: `setcap cap_net_bind_service=+ep /usr/bin/server` lets it start without being root.',
      'zh-TW':
        '網頁伺服器要在 80 埠監聽就需要它，別的都不需要：`setcap cap_net_bind_service=+ep /usr/bin/server` 讓它不必是 root 就能啟動。',
    },
    c: {
      en: 'Since Linux 4.11 the sysctl `net.ipv4.ip_unprivileged_port_start` can lower the boundary for everyone, which is sometimes enough on its own.',
      'zh-TW':
        '自 Linux 4.11 起，sysctl `net.ipv4.ip_unprivileged_port_start` 可以為所有人降低這條界線，有時光靠它就夠了。',
    },
  },
  {
    id: 'raw',
    group: 'caps',
    tone: 'ok',
    name: { en: 'CAP_NET_RAW', 'zh-TW': 'CAP_NET_RAW' },
    sub: { en: 'raw and packet sockets', 'zh-TW': 'raw 與 packet socket' },
    a: {
      en: 'Allows opening raw and packet sockets: forging or sniffing packets below the TCP/UDP level.',
      'zh-TW': '允許開啟 raw 與 packet socket：在 TCP／UDP 之下偽造或擷取封包。',
    },
    b: {
      en: 'The classic `ping` was setuid root only to send ICMP. Granting it just `CAP_NET_RAW` removes the rest of root from a program that parses network input.',
      'zh-TW':
        '傳統的 `ping` 只為了送出 ICMP 就設成 setuid root。只授予它 `CAP_NET_RAW`，就讓這個處理網路輸入的程式不再帶有 root 的其他權力。',
    },
    c: {
      en: 'Many distributions now avoid even that: unprivileged ICMP echo sockets are enabled with `net.ipv4.ping_group_range`.',
      'zh-TW':
        '許多發行版現在連這個也不用：以 `net.ipv4.ping_group_range` 啟用非特權的 ICMP echo socket。',
    },
  },
  {
    id: 'dac',
    group: 'caps',
    tone: 'warn',
    name: { en: 'CAP_DAC_OVERRIDE', 'zh-TW': 'CAP_DAC_OVERRIDE' },
    sub: { en: 'ignore file permission bits', 'zh-TW': '無視檔案權限位元' },
    a: {
      en: 'Bypasses the read, write and execute permission checks on files (the DAC layer). This is most of what “root can read anything” means.',
      'zh-TW':
        '繞過檔案的讀取、寫入、執行權限檢查（DAC 那一層）。「root 什麼都能讀」大部分就是指這個。',
    },
    b: {
      en: 'A backup tool needs `CAP_DAC_READ_SEARCH` (read and traverse only) rather than this one, which also allows writing.',
      'zh-TW':
        '備份工具需要的是 `CAP_DAC_READ_SEARCH`（只能讀取與走訪），而不是這個連寫入都允許的。',
    },
    c: {
      en: 'Dropping it (together with `CAP_DAC_READ_SEARCH`) from a root process makes root obey file modes — a quick way to see how much of its power came from one flag.',
      'zh-TW':
        '從 root 行程丟掉它（連同 `CAP_DAC_READ_SEARCH`），root 就得遵守檔案模式——這是看出它有多少權力來自單一旗標的簡單方式。',
    },
  },
  {
    id: 'sysadmin',
    group: 'caps',
    tone: 'warn',
    name: { en: 'CAP_SYS_ADMIN', 'zh-TW': 'CAP_SYS_ADMIN' },
    sub: { en: 'the “new root”', 'zh-TW': '「新的 root」' },
    a: {
      en: 'A catch-all for mount, many namespace operations, swap, a large set of device `ioctl`s and more — it grew into the capability people reach for when no specific one fits.',
      'zh-TW':
        '一個包山包海的 Linux capability：mount、許多 namespace 操作、交換空間操作、大量裝置 `ioctl` 等等——當找不到合適的特定 Linux capability 時，大家就拿它來用。',
    },
    b: {
      en: 'Container runtimes refuse to grant it by default, because holding it is close to being root again.',
      'zh-TW': '容器執行環境預設不授予它，因為持有它幾乎等於又變回 root。',
    },
    c: {
      en: 'When a program asks for it, ask which narrower capability would do. Splitting a catch-all into finer ones is a recurring request in kernel development.',
      'zh-TW':
        '當程式要求它時，要問有沒有更窄的 Linux capability 可用。把包山包海的權力拆細，是核心開發中一再出現的需求。',
    },
  },
  {
    id: 'sets',
    group: 'caps',
    tone: 'muted',
    name: { en: 'Capability sets', 'zh-TW': 'Linux capability 集合' },
    sub: {
      en: 'permitted, effective, inheritable…',
      'zh-TW': 'permitted、effective、inheritable…',
    },
    labels: ['detail.what', 'detail.example', 'detail.caution'],
    a: {
      en: 'Each thread carries five sets — permitted, effective, inheritable, bounding and ambient. The kernel checks the *effective* set; the others control what can be gained or passed on across `execve()`.',
      'zh-TW':
        '每個執行緒帶有五個集合：permitted、effective、inheritable、bounding 與 ambient。核心檢查的是 *effective* 集合；其他集合控制在 `execve()` 之間能取得或傳遞什麼。',
    },
    b: {
      en: '`setcap cap_net_bind_service=+ep /usr/bin/server` stores the capability in the file’s extended attribute — the capability version of the setuid bit. On `execve()` it enters the new program’s permitted set, and with `+e` its effective set too.',
      'zh-TW':
        '`setcap cap_net_bind_service=+ep /usr/bin/server` 把 Linux capability 存進檔案的擴充屬性，也就是 setuid 位元的 Linux capability 版本。`execve()` 時它會進入新程式的 permitted 集合，有 `+e` 時也進入 effective 集合。',
    },
    c: {
      en: 'The bounding set is a ceiling on what exec can grant from file capabilities; to close the door completely, drop the capability from the inheritable set too (once out of the bounding set, it can never be added back there).',
      'zh-TW':
        'bounding 集合限制 exec 能從檔案的 Linux capability 取得的上限；要徹底關上，還得把該項從 inheritable 集合中一起移除（一旦離開 bounding 集合，就再也加不回 inheritable 集合）。',
    },
  },
  // ---------------------------------------------------------------- seccomp
  {
    id: 'strict',
    group: 'seccomp',
    tone: 'muted',
    name: { en: 'Strict mode', 'zh-TW': '嚴格模式' },
    sub: { en: 'Linux 2.6.12 (2005)', 'zh-TW': 'Linux 2.6.12（2005）' },
    a: {
      en: 'After enabling it, the process may call only `read`, `write`, `_exit` and `sigreturn` on descriptors it already has. Any other system call kills the calling thread with `SIGKILL` (the whole process when it has one thread).',
      'zh-TW':
        '啟用之後，行程只能對已經持有的描述子呼叫 `read`、`write`、`_exit` 與 `sigreturn`。其他任何系統呼叫都會以 `SIGKILL` 殺掉呼叫的執行緒（行程只有一個執行緒時就是整個行程）。',
    },
    b: {
      en: 'Meant for compute-only workers: open the input and output first, enter strict mode, and process untrusted data with no way to open or exec anything.',
      'zh-TW':
        '為只做運算的工作行程設計：先開好輸入與輸出，再進入嚴格模式，處理不受信任的資料，卻無法開啟或執行任何東西。',
    },
    c: {
      en: 'Too rigid for ordinary programs, which need `mmap`, `brk` and more — hence the filter mode.',
      'zh-TW': '對一般程式太僵硬，它們需要 `mmap`、`brk` 等等——所以才有過濾模式。',
    },
  },
  {
    id: 'filter',
    group: 'seccomp',
    tone: 'accent',
    name: { en: 'Filter mode (seccomp-bpf)', 'zh-TW': '過濾模式（seccomp-bpf）' },
    sub: { en: 'Linux 3.5 (2012)', 'zh-TW': 'Linux 3.5（2012）' },
    a: {
      en: 'The process installs a small classic-BPF program. For every system call the kernel runs it on the architecture, the call number and the six argument values, and acts on the verdict it returns.',
      'zh-TW':
        '行程安裝一小段 classic BPF 程式。每次系統呼叫，核心都會把架構、呼叫編號與六個參數值交給它執行，並依它回傳的結果動作。',
    },
    b: {
      en: 'A filter can allow `read` and `write` freely, allow `openat` only with read-only flags, and return an error for everything else.',
      'zh-TW':
        '過濾器可以讓 `read` 與 `write` 自由通過、讓 `openat` 只在唯讀旗標下通過，其餘一律回傳錯誤。',
    },
    c: {
      en: 'A filter can never be removed or loosened: children inherit it, and stacking another one only adds restrictions. The program must know every call it will ever need before it installs one.',
      'zh-TW':
        '過濾器無法移除也無法放寬：子行程會繼承它，再疊一個也只會增加限制。所以程式在安裝之前，就得知道自己以後會用到的每一個呼叫。',
    },
  },
  {
    id: 'actions',
    group: 'seccomp',
    tone: 'ok',
    name: { en: 'Verdicts', 'zh-TW': '處置結果' },
    sub: { en: 'allow, errno, trap, kill, log…', 'zh-TW': 'allow、errno、trap、kill、log…' }, // term-ok: seccomp action names
    a: {
      en: 'A filter returns one of: ALLOW, ERRNO (fail with a chosen error), TRAP (send `SIGSYS`), KILL_THREAD, KILL_PROCESS, LOG, TRACE (ask a tracer) or USER_NOTIF (ask a supervisor process).',
      'zh-TW':
        '過濾器會回傳其中之一：ALLOW、ERRNO（以指定的錯誤失敗）、TRAP（送出 `SIGSYS`）、KILL_THREAD、KILL_PROCESS、LOG、TRACE（詢問追蹤者）或 USER_NOTIF（詢問監督行程）。',
    },
    b: {
      en: 'ERRNO is friendly to legacy code that handles failures; KILL is for calls that should never happen, where continuing would be dangerous.',
      'zh-TW':
        'ERRNO 對會處理失敗的舊程式比較友善；KILL 則用於絕不應該發生的呼叫，繼續執行會很危險。',
    },
    c: {
      en: 'With several filters stacked, the most restrictive verdict wins, so a later filter cannot allow a call again. Older kernels know fewer verdicts: LOG, KILL_PROCESS and USER_NOTIF arrived only in Linux 4.14, 4.14 and 5.0.',
      'zh-TW':
        '疊了好幾個過濾器時，最嚴格的結果勝出，所以後裝的過濾器無法重新放行某個呼叫。舊核心認得的結果也比較少：LOG、KILL_PROCESS 與 USER_NOTIF 分別到 Linux 4.14、4.14 與 5.0 才加入。',
    },
  },
  {
    id: 'allowlist',
    group: 'seccomp',
    tone: 'warn',
    name: { en: 'Allowlist vs denylist', 'zh-TW': '允許清單與拒絕清單' },
    sub: { en: 'default-deny is safer', 'zh-TW': '預設拒絕比較安全' },
    a: {
      en: 'An allowlist names the calls a program needs and denies the rest. A denylist blocks known-dangerous calls and lets the rest through.',
      'zh-TW': '允許清單列出程式需要的呼叫，其餘一律拒絕。拒絕清單則擋下已知危險的呼叫，其餘放行。',
    },
    b: {
      en: 'New kernels add system calls over time. With a denylist each new one is allowed until someone notices; with an allowlist it is blocked by default.',
      'zh-TW':
        '核心會隨時間新增系統呼叫。用拒絕清單時，每個新呼叫在有人注意到之前都是放行的；用允許清單則預設被擋下。',
    },
    c: {
      en: 'A filter must also check the architecture field: the same number can mean a different call in 32-bit (compat) mode, a classic way to slip past a filter.',
      'zh-TW':
        '過濾器也必須檢查架構欄位：同一個編號在 32 位元（相容）模式下可能是另一個呼叫，這是繞過過濾器的經典手法。',
    },
  },
  {
    id: 'nnp',
    group: 'seccomp',
    tone: 'accent',
    name: { en: 'no_new_privs', 'zh-TW': 'no_new_privs' },
    sub: { en: 'prctl(PR_SET_NO_NEW_PRIVS)', 'zh-TW': 'prctl(PR_SET_NO_NEW_PRIVS)' },
    a: {
      en: 'A one-way switch: after it, `execve()` can no longer grant privileges through setuid bits or file capabilities.',
      'zh-TW':
        '單向開關：開啟之後，`execve()` 不能再透過 setuid 位元或檔案 Linux capabilities 授予特權。',
    },
    b: {
      en: 'An unprivileged process must set it before installing a seccomp filter. Otherwise it could run a setuid program under a filter that confuses it into misbehaving.',
      'zh-TW':
        '非特權的行程必須先設定它才能安裝 seccomp 過濾器。否則它可以在過濾器之下執行 setuid 程式，讓程式被弄糊塗而出錯。',
    },
    c: {
      en: 'It cannot be turned off again, and it holds for every descendant: from then on no program in that tree gains privileges through exec, so even `sudo` stops working there — which is why a sandboxed browser process cannot `sudo` its way out.',
      'zh-TW':
        '它無法再關掉，而且對所有子孫行程都有效：從此這棵行程樹中沒有程式能透過 exec 取得特權，連 `sudo` 都失效——這也是沙箱中的瀏覽器行程無法用 `sudo` 脫身的原因。',
    },
  },
  {
    id: 'limits',
    group: 'seccomp',
    tone: 'muted',
    name: { en: 'What a filter cannot do', 'zh-TW': '過濾器做不到的事' },
    sub: { en: 'it sees registers, not memory', 'zh-TW': '它看得到暫存器，看不到記憶體' },
    labels: ['detail.cannot', 'detail.instead', 'detail.caution'],
    a: {
      en: 'A filter sees the call number and the raw argument *values*. It cannot follow a pointer: it never reads the path string passed to `open`.',
      'zh-TW':
        '過濾器看得到呼叫編號與參數的原始*數值*。它無法跟隨指標：永遠讀不到傳給 `open` 的路徑字串。',
    },
    b: {
      en: 'Even if it could, another thread might change the string between the check and the use — a time-of-check to time-of-use race. Path decisions belong to mount namespaces or security modules instead.',
      'zh-TW':
        '就算它讀得到，另一個執行緒也可能在檢查與使用之間改掉字串——檢查時到使用時（TOCTOU）的競爭條件。路徑相關的決定要交給 mount namespace 或安全模組。',
    },
    c: {
      en: 'So seccomp narrows the kernel’s attack surface; it is not a complete sandbox on its own.',
      'zh-TW': '所以 seccomp 縮小的是核心的受攻擊面；它本身不是完整的沙箱。',
    },
  },
  // ----------------------------------------------------------------- layers
  {
    id: 'ns',
    group: 'layers',
    tone: 'accent',
    name: { en: 'Namespaces', 'zh-TW': 'Namespace' },
    sub: { en: 'what the process can see', 'zh-TW': '行程能看到什麼' },
    a: {
      en: 'Give a process its own view of a global resource such as process IDs, mount points or the network stack.',
      'zh-TW': '讓行程擁有自己對全域資源（例如行程 ID、掛載點或網路 stack）的視野。',
    },
    b: {
      en: 'A container gets its own PID namespace, so its first process is PID 1 and the host’s processes are invisible to it; its own mount namespace gives it its own root file system. (The kinds of namespaces are covered in the Containers lesson.)',
      'zh-TW':
        '容器有自己的 PID namespace，所以它的第一個行程是 PID 1，看不到主機的行程；自己的 mount namespace 則給它自己的根檔案系統。（namespace 的種類見「容器」那一課。）',
    },
    c: {
      en: 'Namespaces hide things; they do not forbid operations. A process that can see a file still needs permission to open it.',
      'zh-TW':
        'namespace 負責「藏起來」，不負責「禁止」：看得到某個檔案的行程，仍需要權限才能開啟它。',
    },
  },

  {
    id: 'cgroups',
    group: 'layers',
    tone: 'ok',
    name: { en: 'Control groups', 'zh-TW': 'cgroup（control group）' },
    sub: { en: 'how much it can use', 'zh-TW': '行程能用多少' },
    a: {
      en: 'Limit and account for the CPU, memory, I/O and number of processes a group of processes may use.',
      'zh-TW': '限制並統計一群行程能使用的 CPU、記憶體、I/O 與行程數量。',
    },
    b: {
      en: '`docker run --memory 512m --pids-limit 100` caps the container’s memory (past the limit the kernel reclaims, then OOM-kills inside the group) and stops a fork bomb at 100 processes. (Controllers and limits are covered in the Containers lesson.)',
      'zh-TW':
        '`docker run --memory 512m --pids-limit 100` 限制容器的記憶體（超過上限時核心先回收，再在群組內啟動 OOM killer），並讓 fork 炸彈停在 100 個行程。（控制器與限制見「容器」那一課。）',
    },
    c: {
      en: 'Cgroups protect against resource exhaustion, not against reading or writing things — that is the job of the other layers.',
      'zh-TW': 'cgroup 防的是資源耗盡，不是讀寫東西——那是其他層的工作。',
    },
  },

  {
    id: 'caps-layer',
    group: 'layers',
    tone: 'warn',
    name: { en: 'Capabilities', 'zh-TW': 'Linux capabilities' },
    sub: { en: 'which privileged operations', 'zh-TW': '哪些特權操作' },
    a: {
      en: 'Strip the process of the privileged operations it does not need, even if it runs as root inside its container.',
      'zh-TW': '即使行程在容器內是 root，也剝除它用不到的特權操作。',
    },
    b: {
      en: 'Docker starts containers with a reduced default set of capabilities, and `--cap-drop ALL --cap-add NET_BIND_SERVICE` follows least privilege to the letter.',
      'zh-TW':
        'Docker 啟動容器時使用縮減過的預設 Linux capabilities，而 `--cap-drop ALL --cap-add NET_BIND_SERVICE` 則是忠實遵守最小權限。',
    },
    c: {
      en: 'Root inside a container still holds every capability it was not stripped of, so the default set matters. What each capability allows is in the Capabilities group of this explorer.',
      'zh-TW':
        '容器內的 root 仍持有每一項沒被剝除的 Linux capability，所以預設集合很重要。各項 Linux capability 允許什麼，見本探索器的「Linux capabilities」組。',
    },
  },
  {
    id: 'seccomp-layer',
    group: 'layers',
    tone: 'warn',
    name: { en: 'seccomp', 'zh-TW': 'seccomp' },
    sub: { en: 'which system calls', 'zh-TW': '哪些系統呼叫' },
    a: {
      en: 'Shrinks the kernel interface the process can touch, so a kernel bug in a rarely used call is out of reach.',
      'zh-TW': '縮小行程能碰到的核心介面，讓罕用呼叫中的核心漏洞無從下手。',
    },
    b: {
      en: 'Docker’s default profile blocks dozens of the several hundred system calls; browsers and `systemd` services (`SystemCallFilter=`) install their own.',
      'zh-TW':
        'Docker 的預設設定檔從數百個系統呼叫中擋下數十個；瀏覽器與 `systemd` 服務（`SystemCallFilter=`）則安裝自己的過濾器。',
    },
    c: {
      en: 'A filter sees call numbers and argument values only, so it cannot decide about paths or objects; that is left to the security-module layer. Details are in the seccomp group of this explorer.',
      'zh-TW':
        '過濾器只看得到呼叫編號與參數值，無法針對路徑或物件做決定，那要交給安全模組這一層。細節見本探索器的「seccomp」組。',
    },
  },
  {
    id: 'lsm',
    group: 'layers',
    tone: 'muted',
    name: { en: 'Security modules', 'zh-TW': '安全模組' },
    sub: { en: 'which objects, by policy', 'zh-TW': '依政策決定哪些物件' },
    a: {
      en: 'Which files, sockets and other objects a process may use, by a policy the process cannot change. Linux Security Modules (LSM) hook into the kernel after the normal permission check on operations such as opening a file, connecting a socket or loading a module, and can only deny what the ordinary checks would allow.',
      'zh-TW':
        '行程可以使用哪些檔案、socket 與其他物件，由行程自己改不了的政策決定。Linux 安全模組（LSM）掛在核心裡，在一般的權限檢查之後被呼叫，涵蓋開啟檔案、連線 socket、載入模組等操作，而且只能拒絕一般檢查原本會允許的事。',
    },
    b: {
      en: 'SELinux labels every process and object and enforces a mandatory policy over the labels; AppArmor attaches path-based profiles to programs; Landlock (since Linux 5.13) lets an unprivileged program restrict its own file access, much like `unveil()`.',
      'zh-TW':
        'SELinux 為每個行程與物件加上標籤，並依標籤執行強制性政策；AppArmor 為程式附上以路徑為準的設定檔；Landlock（Linux 5.13 起）讓非特權的程式也能限制自己的檔案存取，類似 `unveil()`。',
    },
    c: {
      en: 'This layer covers what seccomp cannot: decisions about *which* path or object. Mandatory policies themselves are the subject of the previous lesson.',
      'zh-TW':
        '這一層補上 seccomp 做不到的事：針對*哪一個*路徑或物件的決定。強制性政策本身是前一課的主題。',
    },
  },

  {
    id: 'vm',
    group: 'layers',
    tone: 'accent',
    name: { en: 'Virtual machine', 'zh-TW': '虛擬機器' },
    sub: { en: 'a harder boundary', 'zh-TW': '更硬的邊界' },
    a: {
      en: 'Which kernel the code can reach. Containers share one kernel, so a kernel bug can cross the boundary; a virtual machine puts a hypervisor and a separate guest kernel in between.',
      'zh-TW':
        '程式碼碰得到哪一個核心。容器共用同一個核心，所以核心漏洞可以越過邊界；虛擬機器則在中間放了一個 hypervisor 和各自獨立的客體核心。',
    },
    b: {
      en: 'Cloud services that run untrusted code often wrap containers in lightweight VMs (for example Firecracker or Kata Containers).',
      'zh-TW':
        '執行不受信任程式碼的雲端服務，常把容器包在輕量虛擬機器裡（例如 Firecracker 或 Kata Containers）。',
    },
    c: {
      en: 'Stronger isolation costs memory and start-up time — the trade-off between the layers is a design choice.',
      'zh-TW': '更強的隔離要付出記憶體與啟動時間的代價——各層之間的取捨是一種設計選擇。',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'port80',
    question: {
      en: 'How can a web server listen on port 80 without running as root?',
      'zh-TW': '網頁伺服器如何不必是 root 就能在 80 埠監聽？',
    },
    group: 'caps',
    select: 'bind',
  },
  {
    id: 'allowlist',
    question: {
      en: 'Why should a seccomp filter be an allowlist?',
      'zh-TW': '為什麼 seccomp 過濾器應該用允許清單？',
    },
    group: 'seccomp',
    select: 'allowlist',
  },
  {
    id: 'container',
    question: {
      en: 'A container is not one feature. Which layer limits what it can see?',
      'zh-TW': '容器不是單一功能。哪一層限制它能看到什麼？',
    },
    group: 'layers',
    select: 'ns',
  },
];
