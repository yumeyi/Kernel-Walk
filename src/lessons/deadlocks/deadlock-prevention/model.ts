import type { Localized } from '@/i18n/locales';

export type View = 'conditions' | 'order';
export const VIEWS: readonly View[] = ['conditions', 'order'];

/* ---------- the four conditions and how each one is attacked ---------- */

export type ConditionId = 'mutex' | 'holdWait' | 'noPreempt' | 'circular';
export const CONDITION_IDS: readonly ConditionId[] = ['mutex', 'holdWait', 'noPreempt', 'circular'];

export interface Condition {
  id: ConditionId;
  name: Localized;
  /** What the technique does. */
  technique: Localized;
  /** Why it is not always applicable. */
  cost: Localized;
  /** A real-world use. */
  used: Localized;
  /** Whether it is the one used in practice for general-purpose locks. */
  practical: boolean;
}

export const CONDITIONS: Record<ConditionId, Condition> = {
  mutex: {
    id: 'mutex',
    practical: false,
    name: { en: 'Mutual exclusion', 'zh-TW': '互斥' },
    technique: {
      en: 'Do not make the resource exclusive: share read-only data, or use lock-free and copy-on-write structures so that nobody has to hold anything.',
      'zh-TW':
        '不要讓資源變成獨占：共用唯讀資料，或使用無鎖與寫入時複製的結構，讓沒有人需要持有任何東西。',
    },
    cost: {
      en: 'Some resources are inherently exclusive (a printer, a writer’s lock, a mutable counter). Making them shareable is usually impossible without changing what they mean.',
      'zh-TW':
        '有些資源本質上就是獨占的（印表機、寫入者的鎖、可變的計數器）。要讓它們可共用，通常得改變它們的語意才行。',
    },
    used: {
      en: 'Read-copy-update (RCU) in the Linux kernel lets readers run with no lock at all.',
      'zh-TW': 'Linux 核心的 read-copy-update（RCU）讓讀取者完全不用鎖。',
    },
  },
  holdWait: {
    id: 'holdWait',
    practical: false,
    name: { en: 'Hold and wait', 'zh-TW': '持有並等待' },
    technique: {
      en: 'Request every resource at once before starting (all-or-nothing), or never wait while holding something: try the next lock without waiting (trylock) and, if it fails, release what you hold and start over.',
      'zh-TW':
        '開始前一次要求所有資源（全有或全無），或持有東西時絕不等待：對下一把鎖用 trylock（不等待），失敗就放掉手上的鎖重新開始。',
    },
    cost: {
      en: 'Low utilization (resources are reserved long before they are used), and a process that needs a popular resource may starve. You also must know every resource in advance. The trylock variant can livelock without a back-off.',
      'zh-TW':
        '使用率低（資源很早就被預約，卻很晚才用到），需要熱門資源的行程還可能飢餓。而且必須事先知道所有需要的資源。trylock 的變形若沒有退避，還可能造成活結。',
    },
    used: {
      en: 'Databases that take all locks of a transaction up front (conservative two-phase locking); trylock loops in kernel code when the lock order cannot be followed.',
      'zh-TW':
        '一開始就取得交易所需全部鎖的資料庫（保守式兩階段鎖定）；當無法遵守鎖順序時，核心程式碼中的 trylock 迴圈。',
    },
  },
  noPreempt: {
    id: 'noPreempt',
    practical: false,
    name: { en: 'No preemption', 'zh-TW': '不可搶占' },
    technique: {
      en: 'Allow resources to be taken away: when a request cannot be granted, the system preempts the holder, saving its state or rolling it back, and gives the resource to the requester.',
      'zh-TW':
        '允許資源被拿走：要求無法滿足時，系統搶占持有者（保存其狀態或讓它回復），把資源交給提出要求的行程。',
    },
    cost: {
      en: 'Only works for resources whose state can be saved and restored (CPU registers, memory pages). A half-updated data structure cannot be preempted safely, so ordinary locks cannot be preempted.',
      'zh-TW':
        '只適用於狀態可以保存再還原的資源，例如 CPU 暫存器與記憶體 page（分頁）。更新到一半的資料結構無法安全地搶占，所以一般的鎖不能被搶占。',
    },
    used: {
      en: 'Memory and CPU are preempted all the time; a database aborts one transaction of a conflict and restarts it later.',
      'zh-TW': '記憶體與 CPU 隨時都在被搶占；資料庫會中止衝突中的一筆交易，稍後再重新執行。',
    },
  },
  circular: {
    id: 'circular',
    practical: true,
    name: { en: 'Circular wait', 'zh-TW': '循環等待' },
    technique: {
      en: 'Give every resource a number and require that each thread acquires them in increasing order. A cycle would need some thread to wait for a lower number while holding a higher one, which the rule forbids.',
      'zh-TW':
        '替每個資源編號，並要求每個執行緒依遞增順序取得。環需要某個執行緒持有較大的編號、同時等待較小的編號，而規則禁止這件事。',
    },
    cost: {
      en: 'The programmer must know and follow the order everywhere, including across modules. Sometimes the second lock is only discovered after taking the first, so the order cannot be followed.',
      'zh-TW':
        '程式設計師必須處處知道並遵守順序，包含跨模組的情況。有時要在拿到第一把鎖之後才知道第二把鎖是哪一把，就沒辦法遵守順序。',
    },
    used: {
      en: 'The standard approach for ordinary locks. Linux’s lockdep checks the order at run time; many codebases document it (for example, by lock address).',
      'zh-TW':
        '一般鎖的標準做法。Linux 的 lockdep 在執行時期檢查順序；許多程式碼庫會把它寫進文件（例如依鎖的位址排序）。',
    },
  },
};

/* ---------- the lock-order graph ---------- */

export type LockName = 'a' | 'b' | 'c' | 'd';
export const LOCKS: readonly LockName[] = ['a', 'b', 'c', 'd'];
/** The global order used by the "apply the order" toggle: alphabetical. */
export const rank = (l: LockName): number => LOCKS.indexOf(l);

export interface OrderCase {
  id: string;
  title: Localized;
  note: Localized;
  /** Per thread: the locks it takes, nested, in this order (each is held until the end). */
  threads: LockName[][];
}

export const CASES: OrderCase[] = [
  {
    id: 'abba',
    title: { en: 'Opposite order (a→b and b→a)', 'zh-TW': '相反順序（a→b 與 b→a）' },
    note: {
      en: 'The classic two-lock deadlock. T1 takes a then b, T2 takes b then a.',
      'zh-TW': '經典的兩把鎖死結。T1 先 a 後 b，T2 先 b 後 a。',
    },
    threads: [
      ['a', 'b'],
      ['b', 'a'],
    ],
  },
  {
    id: 'ring',
    title: { en: 'Three-lock ring', 'zh-TW': '三把鎖的環' },
    note: {
      en: 'No pair of threads disagrees on its own, yet together a→b→c→a forms a cycle. Pairwise code review misses it.',
      'zh-TW':
        '任兩個執行緒單獨看並不矛盾，但合起來 a→b→c→a 形成了環。只看兩兩配對的程式碼審查看不出來。',
    },
    threads: [
      ['a', 'b'],
      ['b', 'c'],
      ['c', 'a'],
    ],
  },
  {
    id: 'consistent',
    title: { en: 'Everybody agrees', 'zh-TW': '大家意見一致' },
    note: {
      en: 'All threads take the locks in the same relative order, so the graph has no cycle.',
      'zh-TW': '所有執行緒取鎖的相對順序都一致，所以圖中沒有環。',
    },
    threads: [
      ['a', 'b'],
      ['a', 'c'],
      ['b', 'c'],
    ],
  },
  {
    id: 'nested',
    title: { en: 'Deep nesting with one bad path', 'zh-TW': '深層巢狀，其中一條路徑出錯' },
    note: {
      en: 'T1 takes a, b, c, d in order. T2 takes d and then a: one backward edge is enough for a cycle.',
      'zh-TW': 'T1 依序取 a、b、c、d。T2 先取 d 再取 a：一條反向的邊就足以形成環。',
    },
    threads: [
      ['a', 'b', 'c', 'd'],
      ['d', 'a'],
    ],
  },
];

export interface Edge {
  from: LockName;
  to: LockName;
  /** Thread index. */
  thread: number;
}

/**
 * Edge "x → y" for every thread that takes y while holding x. Holding x and then
 * waiting for y is exactly a wait-for relation between the locks.
 */
export function lockGraph(threads: LockName[][]): Edge[] {
  const edges: Edge[] = [];
  threads.forEach((locks, thread) => {
    locks.forEach((to, j) => {
      for (let i = 0; i < j; i++) {
        const from = locks[i]!;
        if (from !== to) edges.push({ from, to, thread });
      }
    });
  });
  return edges;
}

/** A cycle of lock names (first element not repeated at the end), or null. */
/**
 * The shortest cycle in the lock graph (breadth-first from every lock), so that a short real
 * deadlock such as a → d → a is reported instead of a long detour through one thread's own edges.
 */
export function findCycle(edges: Edge[]): LockName[] | null {
  const next = new Map<LockName, LockName[]>();
  for (const e of edges) next.set(e.from, [...(next.get(e.from) ?? []), e.to]);
  let best: LockName[] | null = null;
  for (const start of LOCKS) {
    const prev = new Map<LockName, LockName>();
    const queue: LockName[] = [start];
    const seen = new Set<LockName>([start]);
    let found: LockName | null = null;
    while (queue.length && found === null) {
      const n = queue.shift()!;
      for (const m of next.get(n) ?? []) {
        if (m === start) {
          found = n;
          break;
        }
        if (!seen.has(m)) {
          seen.add(m);
          prev.set(m, n);
          queue.push(m);
        }
      }
    }
    if (found === null) continue;
    const path: LockName[] = [found];
    while (path[0] !== start) path.unshift(prev.get(path[0]!)!);
    if (!best || path.length < best.length) best = path;
  }
  return best;
}

/** The "obey the global order" fix: every thread takes its locks in increasing rank. */
export function applyOrder(threads: LockName[][]): LockName[][] {
  return threads.map((t) => [...t].sort((x, y) => rank(x) - rank(y)));
}

/** Edges that go against the global order (the ones a lockdep-style checker would report). */
export function violations(edges: Edge[]): Edge[] {
  return edges.filter((e) => rank(e.from) > rank(e.to));
}
