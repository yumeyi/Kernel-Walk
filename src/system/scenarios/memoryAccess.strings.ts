/** Narration for the memory-access scenario. */
export const memoryAccessStrings = {
  en: {
    'scenario.memory-access': 'Access memory',
    'variant.tlbHit': 'TLB hit',
    'variant.tlbMiss': 'TLB miss',
    'variant.fault': 'Page fault (page in swap)',
    'mem.start':
      'The browser (P1) executes `mov rax, [rdi]` with RDI = 0x7f3a1c2a1008: load 8 bytes from a virtual address. Every memory access of a user program goes through the path below, up to billions of times per second.',
    'mem.tlbHit':
      'The core hands the virtual address to the MMU. The TLB already holds the translation of page 0x7f3a1c2a1 → frame 0x2a5, so the physical address 0x2a5008 is known within a cycle.',
    'mem.cacheHit':
      'The L1 data cache holds that line, so the value 42 reaches rax a few cycles later. Nothing left the CPU: no bus traffic, no kernel.',
    'mem.done.hit':
      'Done in about a nanosecond. The common case has to be this fast, which is why TLBs and caches exist at all.',
    'mem.tlbMiss':
      'The core hands the virtual address to the MMU. The TLB has no entry for page 0x7f3a1c2a1: a TLB miss.',
    'mem.walk':
      'The MMU’s page walker reads the four levels of the page table, starting at the address in CR3. Each read goes through the caches and, if it misses, over the interconnect to RAM. The OS is not involved.',
    'mem.fill':
      'The last entry says frame 0x2a5, present, readable by user code. The MMU checks the permission bits and stores the translation in the TLB for next time.',
    'mem.cacheMiss':
      'The physical address 0x2a5008 misses in L1 and L2, so the cache requests the 64-byte line that contains it from RAM.',
    'mem.line': 'The line arrives and is kept in the cache; the 8 bytes (value 42) go to rax.',
    'mem.done.miss':
      'Done in very roughly 100 ns — about a hundred times slower than the hit, yet still handled entirely by hardware.',
    'mem.notPresent':
      'The page walk finds the entry marked not present: the page was swapped out to make room. The MMU raises a page fault; the CPU saves P1’s state, switches to kernel mode and runs the page-fault handler with the faulting address in CR2.',
    'mem.check':
      'The handler looks the address up in P1’s memory regions: it is valid, and the page-table entry records where the page sits in the swap area. The kernel takes a free frame — if none were free, page replacement would first evict a page — and asks the SSD to read the swap slot.',
    'mem.sleep.1':
      'P1 sleeps (Waiting) until the read completes. The scheduler runs P2 on CPU 0 meanwhile.',
    'mem.sleep.2':
      'P1 sleeps (Waiting) until the read completes. CPU 0 has nothing else to run and idles; P2 keeps running on CPU 1.',
    'mem.dma': 'The SSD copies the page into the new frame by DMA.',
    'mem.irq':
      'The completion interrupt reaches CPU 0; the NVMe driver finishes the request and wakes P1 (Waiting → Ready).',
    'mem.update.1':
      'Waking P1 usually preempts P2, so the scheduler switches back to P1, which is still inside the page-fault handler. The handler writes the new frame 0x3c1 into the page-table entry, marks it present, and returns from the exception.',
    'mem.update.2':
      'CPU 0 runs P1 again, still inside the page-fault handler. The handler writes the new frame 0x3c1 into the page-table entry, marks it present, and returns from the exception.',
    'mem.retry':
      'Back in user mode the same instruction runs again: TLB miss, a walk that now succeeds, the line comes from RAM, and rax receives 42. The program never notices it was interrupted.',
    'mem.done.fault':
      'Done after tens of microseconds — several hundred times the TLB-miss path, and milliseconds on a hard disk. This is why the page-fault rate must stay tiny for memory to feel fast.',
    'obs.mem.0': 'Counts TLB misses, cache misses and page faults of a program.',
    'obs.mem.1': 'How much of a process is in RAM and how much is swapped out.',
    'obs.mem.2':
      'The si / so columns show the memory swapped in and out per second (in KiB by default).',
    'obs.mem.3': 'Cache sizes of this CPU (L1d, L1i, L2, L3).',
  },
  'zh-TW': {
    'scenario.memory-access': '存取記憶體',
    'variant.tlbHit': 'TLB 命中',
    'variant.tlbMiss': 'TLB 未命中',
    'variant.fault': 'Page fault（page 在交換空間）',
    'mem.start':
      '瀏覽器（P1）執行 `mov rax, [rdi]`（RDI = 0x7f3a1c2a1008）：從一個虛擬位址載入 8 個位元組。使用者程式的每一次記憶體存取都走下面這條路，每秒可達數十億次。',
    'mem.tlbHit':
      'CPU 核心把虛擬位址交給 MMU。TLB 已有 page（分頁）0x7f3a1c2a1 → frame（頁框）0x2a5 的轉換，一個時脈週期內就得到實體位址 0x2a5008。',
    'mem.cacheHit':
      'L1 資料快取裡就有這一行，值 42 在幾個週期後送進 rax。完全沒有離開 CPU：沒有匯流排傳輸，也沒有用到核心。',
    'mem.done.hit': '大約一奈秒就完成。最常見的情況必須這麼快，這正是 TLB 與快取存在的原因。',
    'mem.tlbMiss':
      'CPU 核心把虛擬位址交給 MMU。TLB 裡沒有 page（分頁）0x7f3a1c2a1 的項目：TLB 未命中（TLB miss）。',
    'mem.walk':
      'MMU 的查表硬體（page walker）從 CR3 記錄的位址開始，依序讀取四層 page table（頁表）。每次讀取都先經過快取，未命中時再經由互連到 RAM。整個過程作業系統都沒有參與。',
    'mem.fill':
      '最後一層的項目寫著：frame 0x2a5、在記憶體中、使用者可讀。MMU 檢查權限位元後，把這個轉換存進 TLB 供下次使用。',
    'mem.cacheMiss':
      '實體位址 0x2a5008 在 L1 與 L2 都未命中，快取向 RAM 要求包含它的那一行 64 位元組。',
    'mem.line': '這一行送到並存進快取；其中 8 個位元組（值 42）送進 rax。',
    'mem.done.miss': '大約 100 奈秒完成，比命中慢了約一百倍，但仍完全由硬體處理。',
    'mem.notPresent':
      '查表時發現項目標示為不在記憶體：這一頁先前為了騰出空間被換出到交換空間。MMU 引發 page fault（分頁錯誤）；CPU 保存 P1 的狀態、切換到核心模式，執行 page fault 處理常式，出錯的位址放在 CR2。',
    'mem.check':
      '處理常式在 P1 的記憶體區域中查這個位址：它是合法的，page-table entry（頁表項目）記錄了這一頁在交換空間中的位置。核心取一個 free frame（若沒有 free frame，會先由 page replacement 逐出一頁），再請 SSD 讀出那個交換槽（swap slot）。',
    'mem.sleep.1': 'P1 睡眠（等待狀態）直到讀取完成。這段期間排程器在 CPU 0 上執行 P2。',
    'mem.sleep.2':
      'P1 睡眠（等待狀態）直到讀取完成。CPU 0 沒有其他工作可執行而閒置；P2 繼續在 CPU 1 上執行。',
    'mem.dma': 'SSD 以 DMA 把這一頁複製到新的 frame。',
    'mem.irq': '完成中斷送到 CPU 0；NVMe 驅動程式結束這個請求並喚醒 P1（等待 → 就緒）。',
    'mem.update.1':
      '喚醒 P1 通常會搶占 P2，排程器因此切回 P1，它仍在 page fault 處理常式中。處理常式把新 frame 0x3c1 寫進 page-table entry、標示為在記憶體中，然後從例外返回。',
    'mem.update.2':
      'CPU 0 再次執行 P1，它仍在 page fault 處理常式中。處理常式把新 frame 0x3c1 寫進 page-table entry、標示為在記憶體中，然後從例外返回。',
    'mem.retry':
      '回到使用者模式後，同一道指令重新執行：TLB 未命中、這次查表成功、資料從 RAM 送來，rax 得到 42。程式完全不知道自己被中斷過。',
    'mem.done.fault':
      '花了數十微秒才完成，是 TLB 未命中路徑的數百倍；若是硬碟則要數毫秒。所以 page fault 率必須非常低，記憶體才會感覺很快。',
    'obs.mem.0': '統計程式的 TLB 未命中、快取未命中與 page fault 次數。',
    'obs.mem.1': '一個行程有多少在 RAM、多少被換出到交換空間。',
    'obs.mem.2': 'si／so 欄位顯示每秒換入與換出的記憶體量（預設單位為 KiB）。',
    'obs.mem.3': '這顆 CPU 的各級快取大小（L1d、L1i、L2、L3）。',
  },
};
