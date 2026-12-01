import type { Localized } from '@/i18n/locales';

export type Mode = 'linux' | 'windows' | 'compress';
export const MODES: readonly Mode[] = ['linux', 'windows', 'compress'];

export interface Node {
  id: string;
  mode: Mode;
  x: number;
  y: number;
  w: number;
  h: number;
  name: Localized;
  what: Localized;
  how: Localized;
  watch: Localized;
}

export interface Edge {
  id: string;
  mode: Mode;
  from: string;
  to: string;
  label: Localized;
  /** Perpendicular offset so a pair of opposite arrows does not overlap. */
  off?: number;
}

export const NODE_W = 170;
export const NODE_H = 60;
export const VIEW = { w: 640, h: 280 };

const n = (
  mode: Mode,
  id: string,
  x: number,
  y: number,
  name: Localized,
  what: Localized,
  how: Localized,
  watch: Localized,
): Node => ({ id, mode, x, y, w: NODE_W, h: NODE_H, name, what, how, watch });

export const NODES: Node[] = [
  // ---- Linux
  n(
    'linux',
    'l-free',
    20,
    110,
    { en: 'Free pages', 'zh-TW': 'Free frame' },
    {
      en: 'Frames the buddy allocator can hand out immediately. Every page fault and every kernel allocation takes from here.',
      'zh-TW': '夥伴配置器可以立刻發放的 frame。每次 page fault 與每次核心配置都從這裡拿。',
    },
    {
      en: 'Each memory zone has three watermarks: min, low and high. When the free count falls below low, the kswapd thread wakes up; it sleeps again once the count is back above high. If an allocation finds the count below min, the allocating process reclaims memory itself (direct reclaim) and waits.',
      'zh-TW':
        '每個記憶體區域有三條水位線：min、low、high。空閒數低於 low 時喚醒 kswapd 執行緒，回到 high 以上才再睡。若配置時發現已低於 min，配置者自己要先回收記憶體（直接回收，direct reclaim）並等待。',
    },
    {
      en: 'Linux uses otherwise idle memory as page cache, so “free” near zero is normal. Look at MemAvailable (the available column of free), not free memory.',
      'zh-TW':
        'Linux 把閒置的記憶體拿去當 page cache，所以「free」接近零是正常的。要看的是 MemAvailable（free 指令的 available 欄），而不是 free。',
    },
  ),
  n(
    'linux',
    'l-active',
    235,
    20,
    { en: 'Active list', 'zh-TW': '活躍串列' },
    {
      en: 'Pages that were referenced recently. A new page that is touched more than once ends up here.',
      'zh-TW': '最近被參照過的 page。被多次存取的新 page 最後會待在這裡。',
    },
    {
      en: 'Pages are only demoted from the tail of the active list to the inactive list when the inactive list becomes too small. The aim is an approximation of LRU that only needs the hardware accessed bit, not a timestamp on every access (compare the second-chance algorithm).',
      'zh-TW':
        '只有非活躍串列變得太小時，才會把活躍串列尾端的 page 降級到非活躍串列。目標是用硬體的參照位元（accessed bit）近似 LRU，而不必在每次存取時記錄時間戳記（可比較第二次機會演算法）。',
    },
    {
      en: 'Linux keeps separate lists for anonymous pages and file-backed pages (and an unevictable list), per node and per memory cgroup. Since 6.1 the optional multi-generational LRU (MGLRU) replaces the two lists with several generations.',
      'zh-TW':
        'Linux 把匿名 page 與有對應檔案的 page 分開放在不同串列（另有一個不可逐出串列），依節點與記憶體 cgroup 區分。自 6.1 起，可選的多世代 LRU（MGLRU）以多個世代取代這兩個串列。',
    },
  ),
  n(
    'linux',
    'l-inactive',
    235,
    200,
    { en: 'Inactive list', 'zh-TW': '非活躍串列' },
    {
      en: 'Reclaim candidates: pages not referenced for a while. New file pages (and, since 5.9, new anonymous pages) start here; a recently evicted page that faults back in may go straight to the active list.',
      'zh-TW':
        '回收的候選者：一陣子沒被參照的 page。新的檔案 page（以及自 5.9 起新的匿名 page）從這裡開始；剛被逐出又因 page fault 載回的 page，可能直接放進活躍串列。',
    },
    {
      en: 'kswapd scans from the tail. A page found referenced again is promoted back to the active list; an unreferenced clean page is dropped immediately; a dirty anonymous page is written to swap (or the compressed store) first, while a dirty file page is usually handed to the flusher threads and reclaimed once it is clean.',
      'zh-TW':
        'kswapd 從尾端開始掃描。再次被參照的 page 會升級回活躍串列；沒被參照的乾淨 page 立刻丟棄；匿名的 dirty page 要先寫到交換空間（或壓縮儲存區）；檔案的 dirty page 則通常交給 flusher 執行緒，等它變乾淨後再回收。',
    },
    {
      en: 'A page that is touched once (a file read once) never leaves the inactive list, so a big sequential scan cannot flush the working set out of the active list.',
      'zh-TW':
        '只被碰過一次的 page（例如只讀一次的檔案）不會離開非活躍串列，所以大型循序掃描無法把工作集從活躍串列擠出去。',
    },
  ),
  n(
    'linux',
    'l-kswapd',
    450,
    110,
    { en: 'kswapd', 'zh-TW': 'kswapd' },
    {
      en: 'The kernel thread that reclaims memory in the background (one per NUMA node).',
      'zh-TW': '在背景回收記憶體的核心執行緒（每個 NUMA 節點一個）。',
    },
    {
      en: 'It works until the free count is above the high watermark, then sleeps. Running ahead of demand keeps most page faults from having to wait for reclaim. It is the system-wide counterpart of the free-frame pool of page buffering.',
      'zh-TW':
        '它會一直做到空閒數超過 high 水位線，然後睡眠。先於需求回收，大多數 page fault 就不用等回收。它是 page buffering 的 free-frame pool 在系統層級的對應物。',
    },
    {
      en: 'When allocations come faster than kswapd can free pages, processes fall into direct reclaim and stall. If reclaim fails entirely, the out-of-memory (OOM) killer picks a process to kill.',
      'zh-TW':
        '配置速度比 kswapd 釋放速度快時，行程會進入直接回收並停頓。若回收完全失敗，記憶體不足（OOM）殺手會選一個行程殺掉。',
    },
  ),
  n(
    'linux',
    'l-disk',
    450,
    200,
    { en: 'Swap / file on disk', 'zh-TW': '交換空間／磁碟上的檔案' },
    {
      en: 'Where reclaimed dirty pages go: the backing file for file pages, swap space for anonymous pages.',
      'zh-TW': '被回收的 dirty page 的去處：檔案 page 寫回原檔案，匿名 page 寫到交換空間。',
    },
    {
      en: 'Clean file pages need no write: they can simply be read again from the file. Anonymous pages have no other copy, so without swap they can never be reclaimed, only killed.',
      'zh-TW':
        '乾淨的檔案 page 不需要寫出：之後從檔案重新讀入即可。匿名 page 沒有其他副本，沒有交換空間時只能被殺掉，無法被回收。',
    },
    {
      en: 'The swappiness setting biases reclaim between file pages and anonymous pages.',
      'zh-TW': 'swappiness 設定會讓回收偏向檔案 page 或匿名 page。',
    },
  ),
  // ---- Windows
  n(
    'windows',
    'w-ws',
    20,
    110,
    { en: 'Process working sets', 'zh-TW': '行程工作集' },
    {
      en: 'The physical pages currently mapped into a process’s page tables. Each process has a minimum and a maximum working-set size.',
      'zh-TW': '目前映射在行程 page table 中的 frame。每個行程有最小與最大工作集大小。',
    },
    {
      en: 'When a working set is at its maximum and free memory is short (the maximum is a soft limit unless a hard limit is set), Windows replaces pages within that working set, and it trims working sets (reduces them toward the minimum, taking the pages that were not accessed recently) when memory becomes scarce. Trimming does not write anything to disk by itself.',
      'zh-TW':
        '工作集達到上限且空閒記憶體不足時（上限是軟性限制，除非設定了硬性上限），Windows 在該工作集內做區域置換；記憶體吃緊時則修剪（trim）工作集，把它減向最小值，拿走最近沒被存取的 page。修剪本身不會寫任何東西到磁碟。',
    },
    {
      en: 'This is the working-set idea of the thrashing lesson made concrete, applied by the OS rather than measured per reference: Windows counts the pages that are mapped, not the pages used in the last Δ references.',
      'zh-TW':
        '這是 thrashing 那一課工作集概念的具體作法，由作業系統套用，而不是逐次參照去量測：Windows 計算的是已映射的 page，而不是最近 Δ 次參照用到的 page。',
    },
  ),
  n(
    'windows',
    'w-standby',
    235,
    20,
    { en: 'Standby list', 'zh-TW': 'Standby 串列' },
    {
      en: 'Pages trimmed from a working set that are clean (identical to their copy on disk). They stay in memory with their contents.',
      'zh-TW':
        '從工作集修剪下來、而且是乾淨的（與磁碟上的副本相同）page。它們的內容仍留在記憶體中。',
    },
    {
      en: 'If the process touches such a page again, it takes a soft fault: the page goes straight back into the working set with no disk I/O. When the free and zeroed lists are empty, the oldest, lowest-priority standby pages are repurposed directly. Together with the modified list, standby pages are roughly what Task Manager reports as “cached”.',
      'zh-TW':
        '若行程再次碰到這樣的 page，只會發生 soft page fault（軟性分頁錯誤）：page 直接回到工作集，不需要磁碟 I/O。空閒與已清零串列都用完時，最舊、優先權最低的 standby page 會被直接挪用。工作管理員顯示的「快取」大致包含 standby 與 modified page。',
    },
    {
      en: 'Standby pages have priorities (0–7), so important data is kept longer than, for example, a file that was read once.',
      'zh-TW': 'Standby page 有優先權（0–7），所以重要資料會比例如只讀一次的檔案停留更久。',
    },
  ),
  n(
    'windows',
    'w-modified',
    235,
    200,
    { en: 'Modified list', 'zh-TW': 'Modified 串列' },
    {
      en: 'Pages trimmed from a working set that are dirty: their contents must reach the page file or the mapped file before the frame can be reused.',
      'zh-TW':
        '從工作集修剪下來的 dirty page：frame 重用之前，內容必須先寫到 page file 或被映射的檔案。',
    },
    {
      en: 'The modified page writer thread (for private memory; a separate mapped page writer handles mapped files) writes them out in large batches and, once written, moves each page to the standby list. A page here can still be soft-faulted back into a working set.',
      'zh-TW':
        'Modified page writer 執行緒（處理私有記憶體；映射檔案另有 mapped page writer）會成批寫出它們，寫完後把每一頁移到 standby 串列。放在這裡的 page 仍可用 soft page fault 收回工作集。',
    },
    {
      en: 'Batching turns many random writes into a few large ones; it is the same idea as writing back dirty pages in the background pool.',
      'zh-TW':
        '成批寫出把許多隨機寫入變成少數大型寫入；這與在背景空閒池中寫回 dirty page 是同一個想法。',
    },
  ),
  n(
    'windows',
    'w-free',
    450,
    20,
    { en: 'Free list', 'zh-TW': '空閒串列' },
    {
      en: 'Pages with no useful contents (for example from a process that exited). Not yet zeroed.',
      'zh-TW': '沒有有用內容的 page（例如結束的行程留下的）。尚未清零。',
    },
    {
      en: 'A page given to a process must never expose another process’s old data: it is either zeroed (a demand-zero page) or completely overwritten by data read from disk. Free-list pages serve the disk reads and kernel uses that do not need zeroing.',
      'zh-TW':
        '交給行程的 page 絕不能露出別的行程的舊資料：它要不是先被清零（需求填零的 page），就是被從磁碟讀入的資料整頁覆寫。空閒串列的 page 用於不必清零的磁碟讀取與核心用途。',
    },
    {
      en: 'Pages a process releases when it exits arrive here first; the zero-page thread later zeroes them in the background and moves them to the zeroed list.',
      'zh-TW':
        '行程結束時釋放的 page 會先進入這裡；之後由清零執行緒在背景清零，再移到 Zeroed 串列。',
    },
  ),
  n(
    'windows',
    'w-zero',
    450,
    110,
    { en: 'Zeroed list', 'zh-TW': 'Zeroed 串列' },
    {
      en: 'Free pages that have been filled with zeros and are ready for demand-zero page faults.',
      'zh-TW': '已填滿零、隨時可供「需求填零」page fault 使用的空閒 page。',
    },
    {
      en: 'A low-priority zero-page thread converts free pages into zeroed pages when the CPU is otherwise idle, so the page fault handler does not have to zero a page while the program waits. This is zero-fill-on-demand with the work moved off the critical path.',
      'zh-TW':
        '優先權很低的清零執行緒會在 CPU 閒置時把空閒 page 轉成已清零的 page，所以 page fault 處理常式不必在程式等待時才去清零。這就是需求填零，只是把工作移出關鍵路徑。',
    },
    {
      en: 'It is the first place a demand-zero fault looks; if empty, the system takes a free page and zeroes it on the spot, and failing that repurposes a standby page.',
      'zh-TW':
        '需求填零的錯誤會先看這裡；若是空的，系統就取一個空閒 page 並當場清零，再不行就挪用 standby page。',
    },
  ),
  n(
    'windows',
    'w-disk',
    450,
    200,
    { en: 'Page file / mapped files', 'zh-TW': 'Page file／映射檔案' },
    {
      en: 'Where modified pages are written: pagefile.sys for private memory, the file itself for mapped file pages.',
      'zh-TW':
        '修改過的 page 的寫出位置：私有記憶體寫到 pagefile.sys，映射檔案的 page 寫回檔案本身。',
    },
    {
      en: 'The page file backs private (anonymous) memory: without it, Windows cannot reclaim modified private pages, which limits how much memory can be committed.',
      'zh-TW':
        'page file 是私有（匿名）記憶體的後援：沒有它，Windows 就無法回收被修改過的私有 page，能提交（commit）的記憶體量也因此受限。',
    },
    {
      en: 'Commit charge (what is promised) and physical memory (what is present) are different numbers; the commit limit is roughly RAM plus the current page-file size (it grows if the page file is system-managed).',
      'zh-TW':
        '提交量（commit charge，已承諾的）與實體記憶體（實際存在的）是兩個不同的數字；提交上限大致是 RAM 加上目前的 page file 大小（系統管理的 page file 會成長）。',
    },
  ),
  // ---- Compression
  n(
    'compress',
    'c-ram',
    20,
    110,
    { en: 'RAM: uncompressed pages', 'zh-TW': 'RAM：未壓縮的 page' },
    {
      en: 'Normal pages that programs read and write directly.',
      'zh-TW': '程式直接讀寫的一般 page。',
    },
    {
      en: 'When reclaim picks a page, it can go to the compressor instead of straight to disk. Accessing a page that was compressed raises a page fault; the kernel decompresses it into a free frame and maps it again.',
      'zh-TW':
        '回收挑中某個 page 後，可以把它交給壓縮器，而不是直接寫到磁碟。存取已被壓縮的 page 會發生 page fault；核心把它解壓縮到 free frame，再重新映射。',
    },
    {
      en: 'Compression trades CPU time for memory: a decompression takes microseconds, compared with tens of microseconds on an SSD and milliseconds on a hard disk.',
      'zh-TW': '壓縮是用 CPU 時間換記憶體：解壓縮花微秒，相較之下 SSD 要數十微秒、硬碟要數毫秒。',
    },
  ),
  n(
    'compress',
    'c-policy',
    235,
    20,
    { en: 'Compressor', 'zh-TW': '壓縮器' },
    {
      en: 'Compresses a victim page and checks how small it became.',
      'zh-TW': '壓縮犧牲者 page，並檢查它變小了多少。',
    },
    {
      en: 'Pages that compress well (zero-filled pages, text, sparse data) are kept in the compressed store. Pages that barely shrink (already compressed media, encrypted data) are not worth the space: zswap up to 6.17 sends them straight to swap; since 6.18 it keeps them uncompressed in its pool and writes them back in LRU order (with writeback disabled it rejects them and they stay in RAM), while zram keeps them uncompressed.',
      'zh-TW':
        '壓縮效果好的 page（全零 page、文字、稀疏資料）放進壓縮儲存區；幾乎壓不小的 page（已壓縮的媒體、加密資料）不值得占空間：zswap 在 6.17 以前直接把它們送到交換空間；自 6.18 起以未壓縮形式留在池中，之後依 LRU 順序寫回（關閉 writeback 時則拒收，page 留在 RAM）；zram 則以未壓縮形式保留。',
    },
    {
      en: 'Fast algorithms (LZ4, zstd at low levels, LZO) are used: the point is speed, not the best ratio.',
      'zh-TW': '使用快速的演算法（LZ4、低等級的 zstd、LZO）：重點是速度，而不是最佳壓縮率。',
    },
  ),
  n(
    'compress',
    'c-store',
    235,
    200,
    { en: 'Compressed store (in RAM)', 'zh-TW': '壓縮儲存區（在 RAM 內）' },
    {
      en: 'A pool of memory that holds compressed pages. On Linux it is zswap (a cache in front of swap) or zram (a compressed RAM disk used as swap); Windows 10 and later keep a compression store in a dedicated Memory Compression process (part of the System process in the first release); macOS has a similar compressor.',
      'zh-TW':
        '一塊存放壓縮 page 的記憶體池。Linux 上是 zswap（放在交換空間前面的快取）或 zram（當作交換空間用的壓縮 RAM 磁碟）；Windows 10 之後在專用的 Memory Compression 行程中有壓縮儲存區（最初版本是 System 行程的一部分）；macOS 也有類似的壓縮器。',
    },
    {
      en: 'The store itself uses memory, so the net gain is the original size minus the compressed size. When the pool reaches its limit, zswap writes the oldest entries to swap on disk; zram without a writeback device has no further tier.',
      'zh-TW':
        '儲存區本身也占記憶體，所以淨收益是原始大小減去壓縮後大小。池子達到上限時，zswap 會把最舊的項目寫到磁碟上的交換空間；沒有設定 writeback 裝置的 zram 則沒有下一層。',
    },
    {
      en: 'It helps most on systems without fast storage (phones, small devices), and it reduces SSD writes, which saves flash lifetime.',
      'zh-TW':
        '它對沒有高速儲存裝置的系統（手機、小型裝置）幫助最大，也能減少對 SSD 的寫入，節省快閃記憶體的壽命。',
    },
  ),
  n(
    'compress',
    'c-disk',
    450,
    110,
    { en: 'Swap / page file on disk', 'zh-TW': '磁碟上的交換空間／page file' },
    {
      en: 'The last tier: slow, large, persistent.',
      'zh-TW': '最後一層：慢、容量大、不揮發。',
    },
    {
      en: 'Only entries written back from the compressed store (and, before 6.18, pages zswap could not compress) ever reach it, so far fewer page faults need disk I/O.',
      'zh-TW':
        '只有從壓縮儲存區寫回的項目（以及 6.17 以前 zswap 壓不小的 page）才會到這裡，因此需要磁碟 I/O 的 page fault 少很多。',
    },
    {
      en: 'The memory hierarchy gains one more level: RAM → compressed RAM → disk, with each level at least about 10× slower than the previous one (decompression takes microseconds, a hard-disk access milliseconds).',
      'zh-TW':
        '記憶體階層多了一層：RAM → 壓縮的 RAM → 磁碟，每一層至少比上一層慢約 10 倍（解壓縮花微秒，硬碟存取花毫秒）。',
    },
  ),
];

export const EDGES: Edge[] = [
  {
    id: 'l1',
    mode: 'linux',
    from: 'l-free',
    to: 'l-inactive',
    off: 8,
    label: {
      en: 'page fault: a free frame is allocated; the new page starts on the inactive list',
      'zh-TW': 'Page fault：配置一個 free frame，新 page 從非活躍串列開始',
    },
  },
  {
    id: 'l2',
    mode: 'linux',
    from: 'l-inactive',
    to: 'l-active',
    off: 8,
    label: { en: 'referenced again: promoted to active', 'zh-TW': '再次被參照：升級到活躍串列' },
  },
  {
    id: 'l3',
    mode: 'linux',
    from: 'l-active',
    to: 'l-inactive',
    off: 8,
    label: {
      en: 'inactive list too short: tail of active is demoted',
      'zh-TW': '非活躍串列太短：活躍串列的尾端被降級',
    },
  },
  {
    id: 'l4',
    mode: 'linux',
    from: 'l-kswapd',
    to: 'l-inactive',
    label: {
      en: 'below low watermark: kswapd scans the inactive tail',
      'zh-TW': '低於 low 水位線：kswapd 掃描非活躍串列的尾端',
    },
  },
  {
    id: 'l5',
    mode: 'linux',
    from: 'l-inactive',
    to: 'l-disk',
    label: {
      en: 'dirty page: written back to its file or to swap',
      'zh-TW': 'Dirty page：寫回檔案或交換空間',
    },
  },
  {
    id: 'l6',
    mode: 'linux',
    from: 'l-inactive',
    to: 'l-free',
    off: 8,
    label: {
      en: 'clean page or written-back page: frame returns to the free pool',
      'zh-TW': '乾淨或已寫回的 page：frame 回到空閒池',
    },
  },
  {
    id: 'w1',
    mode: 'windows',
    from: 'w-ws',
    to: 'w-standby',
    off: 8,
    label: {
      en: 'trim: clean page leaves the working set',
      'zh-TW': '修剪：乾淨的 page 離開工作集',
    },
  },
  {
    id: 'w2',
    mode: 'windows',
    from: 'w-standby',
    to: 'w-ws',
    off: 8,
    label: {
      en: 'soft fault: page returns, no disk I/O',
      'zh-TW': 'Soft page fault：page 回來，沒有磁碟 I/O',
    },
  },
  {
    id: 'w3',
    mode: 'windows',
    from: 'w-ws',
    to: 'w-modified',
    off: 8,
    label: {
      en: 'trim: dirty page leaves the working set',
      'zh-TW': '修剪：dirty page 離開工作集',
    },
  },
  {
    id: 'w9',
    mode: 'windows',
    from: 'w-modified',
    to: 'w-ws',
    off: 8,
    label: {
      en: 'soft fault: the still-dirty page returns, no disk I/O',
      'zh-TW': 'Soft page fault：dirty page 回來，沒有磁碟 I/O',
    },
  },
  {
    id: 'w4',
    mode: 'windows',
    from: 'w-modified',
    to: 'w-disk',
    label: { en: 'modified page writer writes it out', 'zh-TW': 'Modified page writer 把它寫出' },
  },
  {
    id: 'w5',
    mode: 'windows',
    from: 'w-modified',
    to: 'w-standby',
    label: { en: 'after the write the page becomes standby', 'zh-TW': '寫完後變成 standby page' },
  },
  {
    id: 'w6',
    mode: 'windows',
    from: 'w-standby',
    to: 'w-free',
    label: {
      en: 'when the free and zeroed lists run dry, the oldest lowest-priority standby page is repurposed (simplified: shown as becoming free)',
      'zh-TW':
        '空閒與已清零串列用完時，最舊、優先權最低的 standby page 被挪用（簡化：圖中畫成變成空閒）',
    },
  },
  {
    id: 'w7',
    mode: 'windows',
    from: 'w-free',
    to: 'w-zero',
    label: { en: 'zero-page thread clears free pages', 'zh-TW': '清零執行緒把空閒 page 清零' },
  },
  {
    id: 'w8',
    mode: 'windows',
    from: 'w-zero',
    to: 'w-ws',
    label: {
      en: 'demand-zero fault takes a zeroed page',
      'zh-TW': '需求填零的錯誤取用已清零的 page',
    },
  },
  {
    id: 'c1',
    mode: 'compress',
    from: 'c-ram',
    to: 'c-policy',
    label: { en: 'reclaim chooses a victim page', 'zh-TW': '回收挑中一個犧牲者 page' },
  },
  {
    id: 'c2',
    mode: 'compress',
    from: 'c-policy',
    to: 'c-store',
    label: {
      en: 'compresses well: kept in the compressed store',
      'zh-TW': '壓縮效果好：放進壓縮儲存區',
    },
  },
  {
    id: 'c3',
    mode: 'compress',
    from: 'c-policy',
    to: 'c-disk',
    label: {
      en: 'barely shrinks: sent to disk (zswap before 6.18)',
      'zh-TW': '幾乎壓不小：送到磁碟（6.17 以前的 zswap）',
    },
  },
  {
    id: 'c4',
    mode: 'compress',
    from: 'c-store',
    to: 'c-disk',
    label: {
      en: 'store full: oldest entries are written to disk',
      'zh-TW': '儲存區已滿：最舊的項目寫到磁碟',
    },
  },
  {
    id: 'c5',
    mode: 'compress',
    from: 'c-store',
    to: 'c-ram',
    off: 8,
    label: {
      en: 'page fault: decompressed into a free frame (microseconds)',
      'zh-TW': 'Page fault：解壓縮到 free frame（微秒等級）',
    },
  },
];

export const nodeOf = (id: string) => NODES.find((x) => x.id === id)!;
