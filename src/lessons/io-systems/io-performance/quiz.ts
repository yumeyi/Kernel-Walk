import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    unit: '%',
    prompt: {
      en: 'Using traditional `read() + write()` (`4` mode switches, `2` CPU copies) at `500 MB/s` in `4 KB` chunks (`125,000 ops/s`, `K = 1`) with `0.5 µs/switch`, `10 GB/s` memcpy, and `2 µs/IRQ`, what is the total 1-core I/O CPU load?',
      'zh-TW':
        '在傳統 `read() + write()`（`4` 次模式切換、`2` 次 CPU 複製）下，若每次 I/O 為 `4 KB`、傳輸 `500 MB/s`（`125,000 ops/s`、`K = 1`），且模式切換 `0.5 µs`、複製頻寬 `10 GB/s`、中斷處理 `2 µs`，單核心總 I/O CPU 負載為百分之多少？',
    },
    answer: 60,
    explanation: {
      en: 'Mode switches = `125,000 × 4 × 0.5 µs = 25%`; CPU copies = `2 × (500 / 10,000) = 10%`; IRQs (interrupt requests) = `125,000 × 2 µs = 25%`. Total = `25 + 10 + 25 = 60%`.',
      'zh-TW':
        '模式切換 `125,000 × 4 × 0.5 µs = 25%`，CPU 資料複製 `2 × (500 / 10,000) = 10%`，中斷處理 `125,000 × 2 µs = 25%`，合計 `25 + 10 + 25 = 60%`。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'How does `sendfile()` paired with scatter-gather DMA (direct memory access; `SG-DMA`) eliminate all CPU data copies when forwarding a file over a socket?',
      'zh-TW':
        '將 `sendfile()` 搭配分散—聚集 DMA（scatter-gather direct memory access，SG-DMA）使用時，作業系統如何把檔案送到網路卡而完全不需 CPU 複製資料？',
    },
    options: [
      {
        en: 'The kernel maps the page-cache pages into the process, which then writes them to the socket',
        'zh-TW': '核心把 page cache 中的 page 映射進行程，再由行程把它們寫進 socket',
      },
      {
        en: 'The kernel copies the file into the socket buffer once, instead of twice through user space',
        'zh-TW': '核心只把檔案複製進 socket 緩衝區一次，而不是經過使用者空間複製兩次',
      },
      {
        en: 'The kernel gives the NIC descriptors of the page-cache pages, and the NIC reads them by DMA',
        'zh-TW': '核心把 page cache 中 page 的描述子交給網路卡，由網路卡以 DMA 直接讀取',
      },
      {
        en: 'The disk controller sends the blocks straight to the NIC over PCIe, bypassing RAM',
        'zh-TW': '磁碟控制器透過 PCIe 把區塊直接送給網路卡，完全不經過 RAM',
      },
    ],
    answer: 2,
    explanation: {
      en: 'With scatter-gather hardware support, the kernel passes buffer descriptors (address + length) of the page-cache pages straight into the socket queue so the NIC (network interface card) reads payloads via DMA with 0 CPU copies.',
      'zh-TW':
        '只要網路卡支援分散—聚集，核心只需把 page cache（分頁快取）中各個 frame（頁框）的記憶體位址與長度傳入傳送佇列，讓網路卡自行以 DMA 讀取並組裝封包，達到 0 次 CPU 複製。',
    },
  },
  {
    kind: 'number',
    unit: 'µs',
    prompt: {
      en: 'In the `Coalesced 4 KB` preset (`250,000 ops/s`, so 1 I/O completes every `4 µs`), if interrupt coalescing batches `K = 16` completions per IRQ, what is the average added waiting latency `(K − 1) / (2 × ops/s)` in microseconds?',
      'zh-TW':
        '在「中斷合併 4 KB」範例（`250,000 ops/s`，相當於每 `4 µs` 完成一次 I/O）中，若設定 `K = 16` 次才發送 1 次中斷，平均會額外增加幾微秒（`µs`）的中斷合併（interrupt coalescing）等待延遲 `(K − 1) / (2 × ops/s)`？',
    },
    answer: 30,
    explanation: {
      en: '`(16 − 1) / (2 × 250,000) = 15 / 500,000 s = 30 µs` (with the oldest I/O in each batch waiting `15 × 4 = 60 µs`).',
      'zh-TW': '`15 / (2 × 250,000) = 30 µs`（批次裡最早完成的那筆請求最多等 `15 × 4 = 60 µs`）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'At high throughput with large 64 KB blocks (`Large 64 KB stream`, `2,000 MB/s`, `K = 8`), why does switching from `read()+write()` to `sendfile()+SG-DMA` slash CPU load far more than raising `K` further?',
      'zh-TW':
        '在每次傳輸量大的高速串流（`64 KB`、`2,000 MB/s`、`K = 8`）下，為何從 `read()+write()` 改用 `sendfile()+SG-DMA` 對降載的效果遠大於繼續調高 `K`？',
    },
    options: [
      {
        en: 'Because large chunks make interrupts grow with the square of the chunk size',
        'zh-TW': '因為每次 I/O 變大時，中斷次數會隨 I/O 大小的平方增加',
      },
      {
        en: 'Copying costs 40% of a core while interrupts are under 1%, so only removing copies helps',
        'zh-TW': '複製占掉 40% CPU，而中斷已不到 1%，只有去掉複製才有效',
      },
      {
        en: 'Because raising K past 8 doubles the mode switches per block, which cancels the saving',
        'zh-TW': '因為 K 超過 8 後每次 I/O 的模式切換會加倍，抵銷了節省',
      },
      {
        en: 'Because `sendfile()` lets the NIC skip checksums, which is where most CPU time goes',
        'zh-TW': '因為 `sendfile()` 讓網路卡略過檢查碼計算，而那才是 CPU 時間的主要去處',
      },
    ],
    answer: 1,
    explanation: {
      en: 'At `2,000 MB/s` with `64 KB` chunks and `K = 8`, IRQs are only `3,906/s` (`0.78%` CPU), whereas copying bytes twice via CPU eats `40%`. Zero-copy eliminates that `40%` bottleneck completely.',
      'zh-TW':
        '在 `2,000 MB/s` 與 `64 KB`、`K = 8` 下，中斷僅剩 `3,906/s`（`0.78%` CPU），但兩次 CPU 複製吃掉高達 `40%`；唯有零複製（zero-copy）能徹底消除這 40% 成本。',
    },
  },
];

export default quiz;
