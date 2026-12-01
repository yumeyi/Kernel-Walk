import type { Localized } from '@/i18n/locales';

export const MODES = ['pcs', 'scs'] as const;
export type ScopeMode = (typeof MODES)[number];

export const REGIONS = ['user-threads', 'pcs-sched', 'lwps', 'kernel-sched', 'cpus'] as const;
export type RegionId = (typeof REGIONS)[number];

export interface ContentionSummary {
  mode: ScopeMode;
  procAThreads: number;
  procALwps: number;
  procBThreads: number;
  procBLwps: number;
  t1UserPeers: number;
  t1KernelPeers: number;
  procShareA: number;
  procShareB: number;
}

/**
 * Compute contention peers and theoretical equal-weight CPU share between Process A and Process B:
 * - PCS (M:1 or M:M): kernel only sees each process's LWPs (Process B has 1 LWP here).
 * - SCS (1:1): kernel schedules every user thread directly as a kernel thread.
 */
export function contentionSummary(
  mode: ScopeMode,
  procAThreads = 3,
  procALwps = 2,
  procBThreads = 1,
): ContentionSummary {
  const procBLwps = 1;
  if (mode === 'pcs') {
    const totalKernel = procALwps + procBLwps;
    return {
      mode,
      procAThreads,
      procALwps,
      procBThreads,
      procBLwps,
      t1UserPeers: Math.max(0, procAThreads - 1),
      t1KernelPeers: totalKernel,
      procShareA: procALwps / totalKernel,
      procShareB: procBLwps / totalKernel,
    };
  }
  const totalKernel = procAThreads + procBThreads;
  return {
    mode,
    procAThreads,
    procALwps: procAThreads,
    procBThreads,
    procBLwps: procBThreads,
    t1UserPeers: 0,
    t1KernelPeers: totalKernel,
    procShareA: procAThreads / totalKernel,
    procShareB: procBThreads / totalKernel,
  };
}

export interface RegionInfo {
  title: Localized;
  badge: Localized;
  body: Localized;
  detail: Localized;
  marks: string[];
}

export const REGION_INFO: Record<ScopeMode, Record<RegionId, RegionInfo>> = {
  pcs: {
    'user-threads': {
      title: { en: 'User-space threads (T1–T3 vs T4)', 'zh-TW': '使用者層級執行緒（T1–T3 與 T4）' },
      badge: { en: 'PCS boundary', 'zh-TW': 'PCS 邊界' },
      body: {
        en: 'T1, T2, and T3 live inside Process A and compete only against one another for Process A’s LWPs. T4 lives in Process B and never contends at the user level with T1–T3.',
        'zh-TW':
          'T1、T2 與 T3 位於行程 A 內部，只在彼此之間競爭行程 A 擁有的 LWP；T4 位於行程 B，在使用者層級不會與 T1–T3 直接競爭。',
      },
      detail: {
        en: 'Raising T1’s user-level priority beats T2 and T3 inside Process A, but cannot steal CPU time from Process B.',
        'zh-TW':
          '提高 T1 的使用者層級優先權能贏過同行程的 T2 與 T3，但無法搶走行程 B 的 CPU 時間。',
      },
      marks: ['pcs-branch', 'create'],
    },
    'pcs-sched': {
      title: {
        en: 'User-level thread library scheduler (PCS)',
        'zh-TW': '使用者層級執行緒排程器（PCS）',
      },
      badge: { en: 'PTHREAD_SCOPE_PROCESS', 'zh-TW': 'PTHREAD_SCOPE_PROCESS' },
      body: {
        en: 'The thread library multiplexes Process A’s runnable user threads onto its pool of LWPs using Process-Contention Scope (local priority / round-robin).',
        'zh-TW':
          '執行緒函式庫採用行程競爭範圍（PCS），依行程內部的優先權或循環排程（RR），將就緒的使用者執行緒多工分派到該行程的 LWP 池。',
      },
      detail: {
        en: 'PCS switches happen purely in user space (fast), unless an underlying LWP blocks in the kernel.',
        'zh-TW': 'PCS 的切換完全在使用者空間完成（速度極快），除非底層的 LWP 在核心阻塞。',
      },
      marks: ['getscope', 'pcs-branch'],
    },
    lwps: {
      title: { en: 'Lightweight processes (LWPs / kernel bindings)', 'zh-TW': '輕量級行程（LWP）' },
      badge: { en: 'Kernel visibility', 'zh-TW': '核心可見單元' },
      body: {
        en: 'Each LWP is backed by a schedulable kernel thread. In M:1, Process A has 1 LWP (so A vs B splits CPU 50/50); in M:M with 2 LWPs vs 1 LWP, A can use both CPUs and earn ~2/3.',
        'zh-TW':
          '每個 LWP 都對應一個可由核心排程的核心執行緒。M:1 下行程 A 只有 1 個 LWP（A 與 B 各拿 50%）；M:M 若有 2 個 LWP 對 1 個，A 可同時跑在兩顆 CPU 核心上並取得約 2/3。',
      },
      detail: {
        en: 'If Process A only creates 1 LWP, adding more user threads does not give Process A extra kernel scheduling slots.',
        'zh-TW': '若行程 A 只有 1 個 LWP，使用者執行緒開得再多也無法向核心爭取額外排程名額。',
      },
      marks: ['create'],
    },
    'kernel-sched': {
      title: { en: 'Global kernel CPU scheduler (SCS)', 'zh-TW': '全域核心 CPU 排程器（SCS）' },
      badge: { en: 'PTHREAD_SCOPE_SYSTEM', 'zh-TW': 'PTHREAD_SCOPE_SYSTEM' },
      body: {
        en: 'Even in M:M systems, the kernel still uses System-Contention Scope to schedule every LWP / kernel thread globally across all processes onto physical CPUs.',
        'zh-TW':
          '即使在 M:M 系統中，核心本身依然使用系統競爭範圍（SCS），在全系統所有行程的 LWP／核心執行緒之間競爭實體 CPU。',
      },
      detail: {
        en: 'Notice the two-step hierarchy: user library schedules threads onto LWPs (PCS); kernel schedules LWPs onto CPUs (SCS).',
        'zh-TW':
          '注意這兩層結構：使用者函式庫將執行緒排上 LWP（PCS），核心再將 LWP 排上 CPU（SCS）。',
      },
      // PCS mode is an M:M system: the default scope is PROCESS, so the SCS else-branch never runs.
      marks: ['setscope'],
    },
    cpus: {
      title: { en: 'Physical CPU cores (CPU 0, CPU 1)', 'zh-TW': '實體 CPU 核心（CPU 0、CPU 1）' },
      badge: { en: 'Hardware execution', 'zh-TW': '硬體執行' },
      body: {
        en: 'Process A can run in parallel on up to as many CPUs as it has active LWPs: 1 CPU with 1 LWP (M:1), 2 CPUs with 2 LWPs (M:M).',
        'zh-TW':
          '行程 A 最多只能同時使用與其活躍 LWP 數量相等的 CPU：1 個 LWP（M:1）只能用 1 顆，2 個 LWP（M:M）可用 2 顆。',
      },
      detail: {
        en: 'Compare against SCS mode where all 3 threads of Process A are independent kernel entities.',
        'zh-TW':
          '可切換到 SCS 模式比較：在 1:1 模型下，行程 A 的 3 條執行緒全都是獨立的核心排程單元。',
      },
      marks: ['create', 'join'],
    },
  },
  scs: {
    'user-threads': {
      title: {
        en: '1:1 threads (T1–T3 in A, T4 in B)',
        'zh-TW': '1:1 執行緒（A 有 T1–T3，B 有 T4）',
      },
      badge: { en: 'No user-level multiplexing', 'zh-TW': '無使用者層多工' },
      body: {
        en: 'Every user thread created via pthread_create() has its own dedicated kernel thread. There is no separate user-space ready queue.',
        'zh-TW':
          '每個透過 pthread_create() 建立的使用者執行緒都直接對應一條核心執行緒，不再有獨立的使用者空間就緒佇列。',
      },
      detail: {
        en: 'On Linux (NPTL) and macOS, requesting PTHREAD_SCOPE_PROCESS returns ENOTSUP because only 1:1 SCS exists.',
        'zh-TW':
          '在 Linux（NPTL）與 macOS 上，請求 PTHREAD_SCOPE_PROCESS 會回傳 ENOTSUP，因為系統僅提供 1:1 的 SCS。',
      },
      marks: ['scs-branch', 'enotsup'],
    },
    'pcs-sched': {
      title: {
        en: 'Direct 1:1 pass-through (no PCS queue)',
        'zh-TW': '1:1 直接對應（無 PCS 排程器）',
      },
      badge: { en: 'SCS only', 'zh-TW': '僅採用 SCS' },
      body: {
        en: 'Because every user thread is bound permanently to one kernel thread, PCS multiplexing disappears: scheduling happens entirely in the kernel.',
        'zh-TW':
          '由於每條使用者執行緒固定綁定一條核心執行緒，使用者層多工排程器不再需要，所有排程決策都交由核心執行。',
      },
      detail: {
        en: 'POSIX allows implementations to support only PTHREAD_SCOPE_SYSTEM; pthread_attr_setscope() must check its return code.',
        'zh-TW':
          'POSIX 允許實作僅支援 PTHREAD_SCOPE_SYSTEM，呼叫 pthread_attr_setscope() 時應檢查回傳碼。',
      },
      marks: ['setscope', 'enotsup'],
    },
    lwps: {
      title: { en: 'Kernel threads (K1, K2, K3, K4)', 'zh-TW': '核心執行緒（K1、K2、K3、K4）' },
      // term-ok: kernel (作業系統核心) scheduling entities, not CPU cores
      badge: { en: '1:1 kernel entities', 'zh-TW': '1:1 核心實體' },
      body: {
        en: 'Process A exposes 3 equal kernel threads and Process B exposes 1. Under default equal-weight thread scheduling, Process A competes as 3 entities vs B’s 1 (75% vs 25%).',
        'zh-TW':
          '行程 A 在核心中有 3 個對等的排程單元，行程 B 只有 1 個。若採預設同權重執行緒排程，行程 A 會取得約 3/4（75%）的 CPU 時間。',
      },
      detail: {
        en: 'This is why process-level fairness requires cgroups / fair-share groups rather than relying on thread count.',
        'zh-TW': '這也是為什麼需要 cgroups 或公平分享群組，才能避免多開執行緒的行程搶走過度算力。',
      },
      marks: ['create'],
    },
    'kernel-sched': {
      title: {
        en: 'System-Contention Scope (SCS) kernel scheduler',
        'zh-TW': '系統競爭範圍（SCS）核心排程器',
      },
      badge: { en: 'PTHREAD_SCOPE_SYSTEM', 'zh-TW': 'PTHREAD_SCOPE_SYSTEM' },
      body: {
        en: 'T1 competes directly against T2, T3, and T4 across the entire system for CPU cores.',
        'zh-TW': 'T1 直接在全系統範圍內與 T2、T3 以及行程 B 的 T4 一同競爭實體 CPU 核心。',
      },
      detail: {
        en: 'A higher priority on T1 now competes globally against other processes’ threads too (subject to privilege limits).',
        'zh-TW': '現在調高 T1 的優先權，將會直接與全系統其他行程的執行緒比較（受限於權限設定）。',
      },
      marks: ['getscope', 'scs-branch', 'setscope'],
    },
    cpus: {
      title: { en: 'Physical CPU cores (CPU 0, CPU 1)', 'zh-TW': '實體 CPU 核心（CPU 0、CPU 1）' },
      badge: { en: 'Full multi-core parallelism', 'zh-TW': '完整多核心平行' },
      body: {
        en: 'Any two of K1–K4 can run simultaneously on CPU 0 and CPU 1; blocking one thread in a syscall never stalls the others.',
        'zh-TW':
          'K1–K4 中任兩條都可以同時在 CPU 0 與 CPU 1 上平行執行；任一條執行緒在系統呼叫阻塞也不會拖累其他條。',
      },
      detail: {
        en: 'Modern Linux, Windows, and macOS all standardize on this 1:1 SCS model.',
        'zh-TW': '現代 Linux、Windows 與 macOS 皆全面採用此 1:1 SCS 模型。',
      },
      marks: ['create', 'join'],
    },
  },
};
