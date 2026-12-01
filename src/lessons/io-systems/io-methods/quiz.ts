import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'When can polling use less total CPU time than byte-by-byte interrupt-driven I/O?',
      'zh-TW':
        '什麼情況下，輪詢（polling）消耗的 CPU 時間會比逐位元組中斷驅動（interrupt-driven）I/O 更少？',
    },
    options: [
      {
        en: 'When the device completes each unit faster than the interrupt handling overhead',
        'zh-TW': '當裝置完成每個單位的速度快於中斷處理的成本時',
      },
      {
        en: 'When the device is slow, because polling then wakes the CPU less often than interrupts do',
        'zh-TW': '當裝置很慢時，因為輪詢喚醒 CPU 的次數比中斷還少',
      },
      {
        en: 'Whenever the device controller exposes memory-mapped registers',
        'zh-TW': '只要裝置控制器提供記憶體映射暫存器就會如此',
      },
      {
        en: 'Only when the system has a single CPU core and no scheduler',
        'zh-TW': '只有在系統只有單一 CPU 核心且沒有排程器時',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Polling burns the device time for each byte, while interrupts cost one ISR (interrupt service routine) overhead per byte. When the device time per byte is below the ISR overhead, waiting briefly costs less CPU than taking an interrupt; try the “Fast device” preset.',
      'zh-TW':
        '輪詢每個位元組都要耗掉裝置時間，中斷則每個位元組付出一次 ISR（interrupt service routine，中斷處理常式）成本。裝置每位元組時間低於 ISR 成本時，短暫等待反而比進入中斷更省 CPU；可載入「高速裝置」範例驗證。',
    },
  },
  {
    kind: 'number',
    unit: 'µs',
    prompt: {
      en: 'In the “Classic 4-byte transfer” preset (4 bytes, device time 10 µs per byte, register write 1 µs, ISR overhead 4 µs, DMA (direct memory access) setup 3 µs), how many microseconds of CPU time does DMA spend on the I/O?',
      'zh-TW':
        '在「經典 4 位元組傳送」範例（4 位元組、裝置每位元組 10 µs、寫入暫存器 1 µs、ISR 成本 4 µs、DMA（direct memory access，直接記憶體存取）設定 3 µs）中，DMA 總共占用多少微秒的 CPU 時間？',
    },
    answer: 7,
    explanation: {
      en: 'The CPU works only for the DMA setup (3 µs) and the single completion interrupt (4 µs): 3 + 4 = 7 µs, whatever the number of bytes.',
      'zh-TW':
        'CPU 只需要做 DMA 設定（3 µs）與最後一次完成中斷（4 µs），合計 3 + 4 = 7 µs，與位元組數無關。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'In the “Bulk 12-byte transfer” preset, how many interrupts does byte-by-byte interrupt-driven I/O raise?',
      'zh-TW': '在「大量 12 位元組傳送」範例中，逐位元組中斷驅動 I/O 會觸發幾次中斷？',
    },
    answer: 12,
    explanation: {
      en: 'Without DMA or a controller FIFO (first in, first out) batching bytes, the device raises one IRQ (interrupt request) after each byte finishes (`12` interrupts), whereas DMA raises only `1` interrupt at the end.',
      'zh-TW':
        '若沒有 DMA 或控制器（controller）FIFO（first in, first out，先進先出）批次緩衝，裝置每完成一個位元組就會發出一次 IRQ（共 `12` 次中斷），而 DMA 只會在整批完成時發出 `1` 次中斷。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why must user-space buffer pages be pinned in physical memory before starting a DMA transfer?',
      'zh-TW':
        '為什麼在啟動 DMA 傳送前，必須先把使用者空間緩衝區（buffer）的 page（分頁）釘選在實體記憶體（physical memory）中？',
    },
    options: [
      {
        en: 'Because the device uses physical (or IOMMU-mapped) addresses and cannot wait for a page fault to be serviced',
        'zh-TW': '因為裝置用實體位址（或 IOMMU 映射位址），無法等待 page fault 處理',
      },
      {
        en: 'Because the DMA controller asks the CPU to translate each byte’s address, which fails for a missing page',
        'zh-TW': '因為 DMA 控制器每搬一個位元組都要請 CPU 轉譯位址，page 不在記憶體中就會失敗',
      },
      {
        en: 'Because pinning turns off all hardware interrupts until the transfer completes',
        'zh-TW': '因為釘選 page 會關閉所有硬體中斷，直到傳送結束為止',
      },
      {
        en: 'Because unpinned pages cause the CPU to fall back to programmed I/O polling',
        'zh-TW': '因為未釘選的 page 會讓 CPU 自動退回程式化 I/O 輪詢',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A device works with physical addresses, or bus addresses that an IOMMU (I/O memory-management unit) maps, and it cannot wait while a page fault is serviced. If the OS paged out or relocated a buffer frame mid-transfer, DMA would read stale memory or corrupt another process’s page. Pinning (I/O interlock) keeps those frames locked until `dma_isr()` completes.',
      'zh-TW':
        '裝置使用的是實體位址，或由 IOMMU（I/O memory-management unit，I/O 記憶體管理單元）映射的匯流排位址，而且無法等待 page fault 處理。若作業系統在傳送途中把緩衝區 frame（頁框）換出（swap out）或移動，DMA 就會讀到舊資料或破壞其他行程的 page。釘選（I/O 互鎖）會鎖定這些 frame，直到 `dma_isr()` 完成才解除。',
    },
  },
];

export default quiz;
