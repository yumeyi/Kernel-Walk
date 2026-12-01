import type { Localized } from '@/i18n/locales';

export type Mode = 'where' | 'map' | 'when';
export const MODES: readonly Mode[] = ['where', 'map', 'when'];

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
  /** Perpendicular offset so a pair of opposite arrows does not overlap (same sign for both). */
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
  // ---- where
  n(
    'where',
    'w-ram',
    20,
    110,
    { en: 'RAM: anonymous pages', 'zh-TW': 'RAM：匿名 page' },
    {
      en: 'Pages of the heap, stack and other memory that has no file behind it. When RAM runs short, the kernel may move the least-used of them to swap space.',
      'zh-TW':
        'heap、stack 與其他背後沒有檔案的記憶體 page。RAM 吃緊時，核心可能把其中最少用的搬到交換空間。',
    },
    {
      en: 'The page table entry of a swapped-out page is marked not-present and records where in swap space the page is. A later access is a page fault that reads it back (see page replacement).',
      'zh-TW':
        '被換出的 page，其 page-table entry 會被標為不存在，並記下該 page 在交換空間中的位置。之後存取時會發生 page fault，把它讀回來（見 page replacement）。',
    },
    {
      en: 'Swap space extends memory, but it is far slower than RAM, so heavy use is a sign of too little memory.',
      'zh-TW': '交換空間延伸了記憶體，但比 RAM 慢很多，大量使用就表示記憶體太少了。',
    },
  ),
  n(
    'where',
    'w-part',
    235,
    20,
    { en: 'Swap partition', 'zh-TW': '交換分割區' },
    {
      en: 'A raw disk partition used only for swapping, with no file system. It is divided into page-sized slots by a swap manager that is much simpler and faster than a file system.',
      'zh-TW':
        '只用於交換的原始磁碟分割區，沒有檔案系統。由交換管理程式把它切成與 page 等大的槽，這比檔案系統簡單、也快得多。',
    },
    {
      en: 'Slots are allocated and freed with a simple scheme that favors speed over space efficiency: swap space is accessed often while it is in use, and its data is short-lived (it is reinitialized at boot), so some fragmentation does not matter. The size is fixed when the partition is created; changing it means repartitioning.',
      'zh-TW':
        '槽的配置與釋放採用簡單的方案，偏重速度而不是空間使用效率：交換空間在使用時存取頻繁，而且資料壽命短（開機時會重新初始化），所以有些碎片無妨。大小在建立分割區時就固定了；要改大小就得重新分割。',
    },
    {
      en: 'Fast and predictable, but inflexible.',
      'zh-TW': '快而且可預測，但不夠彈性。',
    },
  ),
  n(
    'where',
    'w-file',
    235,
    200,
    { en: 'Swap file', 'zh-TW': '交換檔' },
    {
      en: 'An ordinary file inside a file system, used as swap space. It can be created, grown or removed at run time without repartitioning (swapon / swapoff on Linux; pagefile.sys on Windows, which can grow on demand).',
      'zh-TW':
        '檔案系統中的一個普通檔案，被當成交換空間使用。可以在執行時建立、加大或移除，不必重新分割（Linux 用 swapon／swapoff；Windows 的 pagefile.sys 可依需求成長）。',
    },
    {
      en: 'Access goes through the file system’s allocation structures, so it is a little slower, unless the kernel maps the file’s blocks once and then writes to them directly, as Linux does. The file must not have holes.',
      'zh-TW':
        '存取要經過檔案系統的配置結構，所以稍慢，除非核心把該檔案的區塊映射一次、之後直接寫入（Linux 就是如此）。這個檔案不可以有洞。',
    },
    {
      en: 'Flexibility is the reason many desktop systems prefer files; some administrators prefer partitions for predictability.',
      'zh-TW': '彈性是許多桌上型系統偏好用檔案的原因；有些管理者則因為可預測性而偏好分割區。',
    },
  ),
  n(
    'where',
    'w-fs',
    450,
    200,
    { en: 'File system', 'zh-TW': '檔案系統' },
    {
      en: 'The file system that holds the swap file. It is normally consulted only to find where the file’s blocks are.',
      'zh-TW': '存放交換檔的檔案系統。通常只用來找出該檔案的區塊在哪裡。',
    },
    {
      en: 'Once the swap file is activated, the kernel records its block map and bypasses the file system for the actual swap I/O.',
      'zh-TW': '交換檔一旦啟用，核心就記下它的區塊映射，實際的交換 I/O 不再經過檔案系統。',
    },
    {
      en: 'A swap file on a copy-on-write file system needs special handling: Btrfs supports one since Linux 5.0 only if the file is NOCOW, uncompressed, on a single device and not snapshotted; ZFS does not support swap files.',
      'zh-TW':
        '放在寫入時複製檔案系統上的交換檔需要特別處理：Btrfs 自 Linux 5.0 起支援，但檔案必須是 NOCOW、不壓縮、位於單一裝置、且不能做快照；ZFS 不支援交換檔。',
    },
  ),
  n(
    'where',
    'w-disk',
    450,
    20,
    { en: 'Disk or SSD', 'zh-TW': '磁碟或 SSD' },
    {
      en: 'The device that holds the slots. Putting swap on the fastest device available matters; a separate disk avoids competing with file I/O.',
      'zh-TW':
        '存放這些槽的裝置。把交換空間放在可用的最快裝置上很重要；放在另一顆磁碟上，則可避免與檔案 I/O 互相爭用。',
    },
    {
      en: 'On an SSD, constant swapping wears the flash (see SSDs); many systems compress memory first.',
      'zh-TW': '在 SSD 上，持續的交換會磨損快閃記憶體（見 SSD）；許多系統會先壓縮記憶體。',
    },
    {
      en: 'Linux can use several swap areas at once, with priorities.',
      'zh-TW': 'Linux 可以同時使用多個交換區，並設定優先權。',
    },
  ),
  // ---- map
  n(
    'map',
    'm-pte',
    20,
    110,
    { en: 'Page table entry', 'zh-TW': 'Page-table entry' },
    {
      en: 'For a page that is swapped out, the entry is marked not-present and holds a swap location: which swap area and which slot.',
      'zh-TW': '對被換出的 page，項目會被標為不存在，並存放一個交換位置：哪一個交換區、第幾個槽。',
    },
    {
      en: 'The page fault handler reads the location from the entry, finds the slot and reads the page into a free frame (see demand paging).',
      'zh-TW':
        'page fault 處理常式從項目讀出位置、找到那個槽，把 page 讀進一個 free frame（見 demand paging）。',
    },
    {
      en: 'No separate lookup table from page to slot is needed: the information lives in the page table entry itself.',
      'zh-TW': '不需要另一張從 page 到槽的查詢表：資訊就放在 page-table entry 本身。',
    },
  ),
  n(
    'map',
    'm-map',
    235,
    110,
    { en: 'Swap map', 'zh-TW': '交換映射表' },
    {
      en: 'An array with one counter per slot of the swap area. 0 means the slot is free; a positive number says how many page table entries refer to the slot.',
      'zh-TW':
        '一個陣列，交換區的每個槽對應一個計數器。0 表示槽是空閒的；正數表示有幾個 page-table entry 指向這個槽。',
    },
    {
      en: 'A slot can have more than one user, for example after fork() while the page is still shared copy-on-write. The count says when the slot may be reused. Through Linux 7.0 this was swap_map, an array of small counters with a few special values (such as “bad slot”); since 7.1 the count lives in each cluster’s swap table entry.',
      'zh-TW':
        '一個槽可以有多個使用者，例如 fork() 之後該 page 仍以寫入時複製共用時。計數告訴我們何時可以重用這個槽。到 Linux 7.0 為止這是 swap_map，一個小型計數器陣列，另有幾個特殊值（例如「壞槽」）；7.1 起計數改存在每個叢集的 swap table 條目中。',
    },
    {
      en: 'Finding a free slot is a scan for a counter of 0 (Linux searches in clusters to keep writes sequential).',
      'zh-TW': '找空閒槽就是掃描計數為 0 的項目（Linux 以叢集為單位搜尋，讓寫入保持循序）。',
    },
  ),
  n(
    'map',
    'm-slot',
    450,
    110,
    { en: 'Swap slot on the device', 'zh-TW': '裝置上的交換槽' },
    {
      en: 'One page-sized area of the swap partition or swap file that holds the contents of one swapped-out page.',
      'zh-TW': '交換分割區或交換檔中與 page 等大的一塊區域，存放一個被換出 page 的內容。',
    },
    {
      en: 'The start of the swap area holds a header (a signature and the size), then slots follow. Swapping out writes a page there; swapping in reads it back.',
      'zh-TW':
        '交換區的開頭放著標頭（簽章與大小），接著是各個槽。換出時把 page 寫到這裡；換入時再讀回來。',
    },
    {
      en: 'After a swap-in the old copy stays valid as long as the page is not modified, so the kernel may keep the slot (in the swap cache, which holds its own reference) and avoid writing again if the page is evicted unchanged.',
      'zh-TW':
        '換入之後，只要 page 沒被修改，舊的副本就仍然有效，所以核心可以保留這個槽（由持有自己一份參照的交換快取保留）；若該 page 沒被改過就又被逐出，就不必再寫一次。',
    },
  ),
  n(
    'map',
    'm-fork',
    235,
    20,
    { en: 'fork(): the page is shared', 'zh-TW': 'fork()：page 被共用' },
    {
      en: 'A swapped-out page that is shared by a parent and a child after fork() has two page table entries pointing at the same slot.',
      'zh-TW':
        'fork() 之後，父行程與子行程共享的被換出 page，有兩個 page-table entry 指向同一個槽。',
    },
    {
      en: 'The swap map counter for the slot is 2. Each time one process faults the page back in (or exits), the counter goes down.',
      'zh-TW': '該槽的交換映射表計數是 2。每當有一個行程把 page 換回來（或結束），計數就減一。',
    },
    {
      en: 'The same reference-count idea you saw with copy-on-write frames.',
      'zh-TW': '與你在寫入時複製的 frame 所見到的參照計數，是同一個概念。',
    },
  ),
  n(
    'map',
    'm-free',
    450,
    20,
    { en: 'Counter reaches 0', 'zh-TW': '計數降到 0' },
    {
      en: 'When no page table entry refers to the slot any more and the swap cache has dropped its copy (for example because the page was modified, or swap is running low), the counter is 0 and the slot is free again.',
      'zh-TW':
        '當沒有任何 page-table entry 再指向這個槽，而且交換快取也放掉了它的副本（例如 page 被修改，或交換空間快用完）時，計數就是 0，槽又變成空閒。',
    },
    {
      en: 'This is how swap space is reclaimed when a process exits or the page is swapped back in and modified.',
      'zh-TW': '行程結束，或 page 被換回並修改之後，交換空間就是這樣被回收的。',
    },
    {
      en: 'Leaked slots (counters that never reach 0) would slowly fill swap space; the count must be maintained carefully.',
      'zh-TW': '洩漏的槽（計數永遠降不到 0）會慢慢填滿交換空間；計數必須小心維護。',
    },
  ),
  // ---- when
  n(
    'when',
    'p-anon',
    20,
    110,
    { en: 'Anonymous pages', 'zh-TW': '匿名 page' },
    {
      en: 'Heap, stack and other memory with no file behind it, plus shared memory and tmpfs pages, which sit in the page cache but have no disk file. The only copy lives in RAM, so evicting one means writing it to swap space first.',
      'zh-TW':
        'heap、stack 與其他背後沒有檔案的記憶體，加上共享記憶體與 tmpfs 的 page（它們在 page cache 中，但沒有磁碟檔案）。唯一的副本在 RAM 中，所以要逐出它，必須先寫到交換空間。',
    },
    {
      en: 'Without swap space, anonymous pages can never be evicted: the kernel can only drop file pages, and once those run out the OOM killer must end a process.',
      'zh-TW':
        '沒有交換空間時，匿名 page 永遠無法被逐出：核心只能丟棄檔案 page，等那些用完，OOM killer 就必須結束某個行程。',
    },
    {
      en: 'On Linux, hibernation also saves the contents of RAM to swap space (Windows uses a separate hiberfil.sys).',
      'zh-TW':
        '在 Linux 上，休眠（hibernation）時 RAM 的內容也是存到交換空間（Windows 另外使用 hiberfil.sys）。',
    },
  ),
  n(
    'when',
    'p-file',
    235,
    20,
    { en: 'Clean file-backed pages', 'zh-TW': '乾淨的檔案 page' },
    {
      en: 'Pages that mirror a file’s contents (program code, mapped files, the page cache) and have not been modified.',
      'zh-TW': '與檔案內容相同的 page（程式碼、映射檔案、page cache），而且沒被修改過。',
    },
    {
      en: 'They are simply dropped: the file is the backing store, so they can be read again later. File pages that were not privately modified never need swap space.',
      'zh-TW':
        '直接丟棄就好：檔案本身就是後援，之後可以再讀回來。沒有被私有修改過的檔案 page 永遠不需要交換空間。',
    },
    {
      en: 'This is why an executable’s unmodified code pages are not written to swap.',
      'zh-TW': '這就是為什麼執行檔沒被修改的程式碼 page 不會被寫到交換空間。',
    },
  ),
  n(
    'when',
    'p-dirty',
    235,
    200,
    { en: 'Dirty file-backed pages', 'zh-TW': '髒的檔案 page' },
    {
      en: 'File-backed pages that were modified, for example a mapped file that was written to.',
      'zh-TW': '被修改過的檔案 page，例如被寫入的映射檔案。',
    },
    {
      en: 'They are written back to their own file (see memory-mapped files), not to swap space.',
      'zh-TW': '它們被寫回自己的檔案（見記憶體映射檔案），而不是交換空間。',
    },
    {
      en: 'Private, copy-on-write modified pages of a mapped file are different: they have no file to go back to and are treated like anonymous pages.',
      'zh-TW':
        '映射檔案中私有、被寫入時複製修改過的 page 就不同了：它們沒有可寫回的檔案，會被當成匿名 page 處理。',
    },
  ),
  n(
    'when',
    'p-reclaim',
    450,
    110,
    { en: 'Memory reclaim', 'zh-TW': '記憶體回收' },
    {
      en: 'When free memory is low, the kernel scans the pages and decides what to drop, write back or swap out (see the Linux and Windows case studies).',
      'zh-TW':
        '空閒記憶體偏低時，核心掃描 page，決定要丟棄、寫回，還是換出（見 Linux 與 Windows 實例）。',
    },
    {
      en: 'Cheap choices come first (clean file pages), then writes. The swappiness setting on Linux biases the balance between file pages and anonymous pages.',
      'zh-TW':
        '便宜的選擇優先（乾淨的檔案 page），其次才是寫出。Linux 的 swappiness 設定會調整檔案 page 與匿名 page 之間的平衡。',
    },
    {
      en: 'Older systems allocated swap space when virtual memory was created. Solaris allocates a slot only when a page is actually forced out of memory, which performs better on machines with plenty of RAM that rarely page.',
      'zh-TW':
        '較舊的系統在建立虛擬記憶體時就配置交換空間。Solaris 則只在 page 真的被迫離開記憶體時才配置一個槽，這在 RAM 充裕、很少發生 paging 的機器上效能較好。',
    },
  ),
];

export const EDGES: Edge[] = [
  {
    id: 'w1',
    mode: 'where',
    from: 'w-ram',
    to: 'w-part',
    label: {
      en: 'a swapped-out page is written to a slot in a swap partition…',
      'zh-TW': '被換出的 page 寫到交換分割區的一個槽……',
    },
  },
  {
    id: 'w2',
    mode: 'where',
    from: 'w-ram',
    to: 'w-file',
    label: { en: '…or to a block of a swap file', 'zh-TW': '……或寫到交換檔的一個區塊' },
  },
  {
    id: 'w3',
    mode: 'where',
    from: 'w-part',
    to: 'w-disk',
    label: {
      en: 'the partition is a range of blocks on the device',
      'zh-TW': '分割區是裝置上的一段區塊範圍',
    },
  },
  {
    id: 'w4',
    mode: 'where',
    from: 'w-file',
    to: 'w-fs',
    label: {
      en: 'the file lives in a file system, consulted once to find its blocks',
      'zh-TW': '檔案放在檔案系統中，只在找出它的區塊時查詢一次',
    },
  },
  {
    id: 'w5',
    mode: 'where',
    from: 'w-fs',
    to: 'w-disk',
    label: {
      en: 'the file system sits on the same or another device',
      'zh-TW': '檔案系統放在同一個或另一個裝置上',
    },
  },
  {
    id: 'm1',
    mode: 'map',
    from: 'm-pte',
    to: 'm-map',
    label: {
      en: 'the entry names a slot; its counter says who else uses it',
      'zh-TW': '項目指出一個槽；它的計數說明還有誰在使用',
    },
  },
  {
    id: 'm2',
    mode: 'map',
    from: 'm-map',
    to: 'm-slot',
    label: {
      en: 'a counter of 0 means the slot is free to receive a page',
      'zh-TW': '計數為 0 表示這個槽空閒，可接收一個 page',
    },
  },
  {
    id: 'm3',
    mode: 'map',
    from: 'm-fork',
    to: 'm-map',
    label: {
      en: 'two page tables share one slot: counter 2',
      'zh-TW': '兩個 page table 共用一個槽：計數為 2',
    },
  },
  {
    id: 'm4',
    mode: 'map',
    from: 'm-map',
    to: 'm-free',
    label: {
      en: 'each swap-in or exit decrements; once it is 0 and no cached copy is kept, the slot is free',
      'zh-TW': '每次換入或結束就減一；降到 0 且沒有保留快取副本時，槽就空閒',
    },
  },
  {
    id: 'p1',
    mode: 'when',
    from: 'p-reclaim',
    to: 'p-anon',
    label: {
      en: 'anonymous pages must be written to swap before the frame is reused',
      'zh-TW': '匿名 page 必須先寫到交換空間，frame 才能重用',
    },
  },
  {
    id: 'p2',
    mode: 'when',
    from: 'p-reclaim',
    to: 'p-file',
    label: { en: 'clean file pages are just dropped', 'zh-TW': '乾淨的檔案 page 直接丟棄' },
  },
  {
    id: 'p3',
    mode: 'when',
    from: 'p-reclaim',
    to: 'p-dirty',
    label: {
      en: 'dirty file pages go back to their file, not to swap',
      'zh-TW': '髒的檔案 page 寫回自己的檔案，不進交換空間',
    },
  },
];

export const nodeOf = (id: string) => NODES.find((x) => x.id === id)!;
