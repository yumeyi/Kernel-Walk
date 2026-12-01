import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What triggers a thread switch in **coarse-grained** hardware multithreading?',
      'zh-TW':
        '在**粗粒度**硬體多執行緒中，什麼事件會觸發切換到另一條硬體執行緒（hardware thread）？',
    },
    options: [
      {
        en: 'A long-latency stall such as a last-level cache miss, paying a pipeline-flush cost to switch',
        'zh-TW': '較長延遲的停頓（例如快取未命中），切換時須付出清空管線的成本',
      },
      {
        en: 'Every clock cycle, rotating among the hardware threads whether or not anything stalls',
        'zh-TW': '每個時脈週期都輪流切換硬體執行緒，不論是否發生停頓',
      },
      {
        en: 'Only when the OS executes a `fork()` system call',
        'zh-TW': '只有作業系統呼叫 `fork()` 時才會切換',
      },
      {
        en: 'Simultaneous issue of two threads in every cycle without switching',
        'zh-TW': '不需要切換，每個週期同時執行兩條執行緒',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Coarse-grained multithreading runs one hardware thread until a long stall occurs, then flushes the pipeline and switches to another hardware thread.',
      'zh-TW':
        '粗粒度多執行緒會持續執行同一條執行緒直到發生長停頓（如記憶體未命中），再沖刷管線切換給另一條執行緒。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'How does **Simultaneous Multithreading (SMT)** differ from **fine-grained** multithreading?',
      'zh-TW': '**同時多執行緒（SMT）**與**細粒度多執行緒**的關鍵差別是什麼？',
    },
    options: [
      {
        en: 'SMT can issue instructions from several threads in the **same** cycle',
        'zh-TW': 'SMT 可以在**同一個**週期發出多個執行緒的指令',
      },
      {
        en: 'SMT requires flushing the pipeline on every cycle',
        'zh-TW': 'SMT 每個週期都必須沖刷一次管線',
      },
      {
        en: 'Fine-grained multithreading duplicates every ALU and L1 cache per thread',
        'zh-TW': '細粒度多執行緒會為每條執行緒複製整套 ALU 與 L1 快取',
      },
      {
        en: 'SMT switches threads only on long stalls, while fine-grained switches every cycle',
        'zh-TW': 'SMT 只在長時間停頓時切換，細粒度則每個週期都切換',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Fine-grained switches threads *between* cycles (one thread issues per cycle), whereas SMT shares a wide superscalar issue width across multiple hardware threads *within* a single cycle.',
      'zh-TW':
        '細粒度是在週期*之間*輪流切換（每週期仍只發射一條執行緒）；SMT 則在單一週期*之內*同時把不同執行緒的指令塞進多寬度發射槽。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'On a 4-core CPU where each physical core supports 2-way SMT (Hyper-Threading), how many logical CPUs does the OS scheduler see, and should it treat them identically to 8 physical cores?',
      'zh-TW':
        '在 4 顆實體核心且每核支援雙路 SMT（如 Hyper-Threading）的處理器上，作業系統排程器（scheduler）會看到幾顆邏輯 CPU？又該如何看待它們的算力？',
    },
    options: [
      {
        en: '8 logical CPUs, but siblings share a core’s execution units, so 2 tasks run better on separate cores',
        'zh-TW': '8 個邏輯 CPU；SMT sibling 共用執行單元，任務宜分到不同核心',
      },
      {
        en: '4 logical CPUs, because the OS hides SMT threads completely',
        'zh-TW': '4 顆邏輯 CPU，因為作業系統看不到 SMT 執行緒',
      },
      {
        en: '8 logical CPUs with 8 completely independent execution pipelines and double the peak compute throughput',
        'zh-TW': '8 顆邏輯 CPU 且擁有 8 套獨立管線，純運算吞吐量固定翻倍',
      },
      {
        en: '16 logical CPUs because each thread counts twice',
        'zh-TW': '16 顆邏輯 CPU，因為每條執行緒會被計算兩次',
      },
    ],
    answer: 0,
    explanation: {
      en: 'An SMT sibling provides its own architectural registers so the OS schedules onto it as a logical CPU, but it shares core pipelines and caches — topology-aware OS schedulers prefer idle physical cores first.',
      'zh-TW':
        '每條硬體執行緒都有自己的暫存器組，所以 OS 會看見 8 顆邏輯 CPU；但同一實體核心的 SMT sibling（SMT 兄弟執行緒）共用管線與快取，因此現代 OS 會優先把任務派往閒置的實體核心。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'When can fine-grained multithreading outperform coarse-grained multithreading?',
      'zh-TW': '什麼情況下細粒度多執行緒的表現會優於粗粒度多執行緒？',
    },
    options: [
      {
        en: 'When stalls are short and switching in coarse-grained mode pays high pipeline-flush overhead',
        'zh-TW': '當記憶體停頓較短、而粗粒度模式每次切換都要付出顯著的管線沖刷代價時',
      },
      {
        en: 'When only one software thread is runnable on the entire machine',
        'zh-TW': '當整台機器只有一條軟體執行緒可執行時',
      },
      {
        en: 'When the CPU has zero memory accesses at all',
        'zh-TW': '當程式完全沒有任何記憶體存取時',
      },
      {
        en: 'Only when stalls are long; with short stalls coarse-grained is always at least as fast',
        'zh-TW': '只有在記憶體停頓很長時；停頓很短時，粗粒度多執行緒一定至少一樣快',
      },
    ],
    answer: 0,
    explanation: {
      en: 'If a memory stall lasts only 2 cycles while flushing the pipeline also takes 2 cycles, coarse-grained pays the flush without saving cycles (here it is even slower than single-threaded); fine-grained switches at zero flush penalty.',
      'zh-TW':
        '若停頓只有 2 週期而管線沖刷也耗掉 2 週期，粗粒度付出沖刷成本卻沒省下週期（此例甚至比單執行緒更慢）；細粒度能在無沖刷代價下填補空檔。',
    },
  },
];

export default quiz;
