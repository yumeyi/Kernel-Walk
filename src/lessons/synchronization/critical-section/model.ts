import type { Localized } from '@/i18n/locales';

export type View = 'structure' | 'requirements' | 'interrupts';
export const VIEWS: readonly View[] = ['structure', 'requirements', 'interrupts'];

/* ---------- the four sections ---------- */

export type SectionId = 'entry' | 'critical' | 'exit' | 'remainder';
export const SECTION_IDS: readonly SectionId[] = ['entry', 'critical', 'exit', 'remainder'];

export interface Section {
  id: SectionId;
  name: Localized;
  detail: Localized;
  /** Marks in code.ts that this section highlights. */
  mark: SectionId;
}

export const SECTIONS: Record<SectionId, Section> = {
  entry: {
    id: 'entry',
    mark: 'entry',
    name: { en: 'Entry section', 'zh-TW': '進入區' },
    detail: {
      en: 'Code that asks permission to enter the critical section. This is where the synchronization protocol starts (taking a lock, waiting for a turn). A process may wait here for a long time.',
      'zh-TW':
        '詢問「能不能進入臨界區」的程式碼。同步協定從這裡開始（取得鎖、等待輪到自己）。行程可能在這裡等很久。',
    },
  },
  critical: {
    id: 'critical',
    mark: 'critical',
    name: { en: 'Critical section', 'zh-TW': '臨界區' },
    detail: {
      en: 'The code that reads and writes the shared data. Only one process at a time may be here. It should be short: everybody else is waiting.',
      'zh-TW':
        '讀寫共用資料的程式碼。同一時間只有一個行程可以在這裡。它應該盡量短，因為其他人都在等。',
    },
  },
  exit: {
    id: 'exit',
    mark: 'exit',
    name: { en: 'Exit section', 'zh-TW': '離開區' },
    detail: {
      en: 'Code that announces “I am done” (releasing the lock, passing the turn) so that a waiting process can enter.',
      'zh-TW': '宣告「我做完了」的程式碼（釋放鎖、把輪次交出去），讓等待中的行程可以進入。',
    },
  },
  remainder: {
    id: 'remainder',
    mark: 'remainder',
    name: { en: 'Remainder section', 'zh-TW': '剩餘區' },
    detail: {
      en: 'Everything else the process does. It does not touch the shared data, so it needs no synchronization, and a process may stay here for any length of time (or never leave).',
      'zh-TW':
        '行程做的其他所有事。它不碰共用資料，所以不需要同步，行程可以在這裡停留任意久（甚至永遠不離開）。',
    },
  },
};

/* ---------- the three requirements ---------- */

export type RequirementId = 'mutex' | 'progress' | 'bounded';
export const REQUIREMENT_IDS: readonly RequirementId[] = ['mutex', 'progress', 'bounded'];

export interface Requirement {
  id: RequirementId;
  name: Localized;
  rule: Localized;
  breaks: Localized;
  mark: SectionId | 'none';
}

export const REQUIREMENTS: Record<RequirementId, Requirement> = {
  mutex: {
    id: 'mutex',
    mark: 'critical',
    name: { en: 'Mutual exclusion', 'zh-TW': '互斥' },
    rule: {
      en: 'If a process is in its critical section, no other process may be in its critical section.',
      'zh-TW': '如果某個行程在它的臨界區內，其他行程就不可以在它們的臨界區內。',
    },
    breaks: {
      en: 'Two processes both read the old value and both enter: lost updates, as in the race-condition lesson.',
      'zh-TW': '兩個行程都讀到舊值而一起進入：更新遺失，就像「競爭條件」那一課一樣。',
    },
  },
  progress: {
    id: 'progress',
    mark: 'entry',
    name: { en: 'Progress', 'zh-TW': '前進性' },
    rule: {
      en: 'If no process is in its critical section and some want to enter, only the processes that are not in their remainder sections take part in deciding who enters next, and the decision cannot be postponed forever.',
      'zh-TW':
        '如果沒有行程在臨界區內、而有行程想進入，那麼只有不在剩餘區的行程可以參與「誰下一個進入」的決定，而且這個決定不能被無限期拖延。',
    },
    breaks: {
      en: 'A process sits idle in its remainder section and, by its mere position, blocks the other (strict alternation); or both wait for each other forever (deadlock).',
      'zh-TW':
        '某個行程閒置在剩餘區，單憑它所在的位置就擋住了另一個（嚴格輪替）；或兩者永遠互相等待（死結）。',
    },
  },
  bounded: {
    id: 'bounded',
    mark: 'entry',
    name: { en: 'Bounded waiting', 'zh-TW': '有限等待' },
    rule: {
      en: 'After a process has asked to enter, there is a limit on how many times other processes may enter before it does.',
      'zh-TW': '行程提出進入請求之後，其他行程在它之前進入的次數必須有上限。',
    },
    breaks: {
      en: 'An unlucky process is passed over again and again (starvation), for instance by a plain test-and-set spin lock where the same threads always win.',
      'zh-TW':
        '倒楣的行程一再被跳過（飢餓），例如單純的 test-and-set 自旋鎖，總是同樣的幾個執行緒搶贏。',
    },
  },
};

/* ---------- classic attempts (results are verified in the Peterson lesson's verifier) ---------- */

export type AttemptId = 'turn' | 'flag-first' | 'check-first' | 'peterson';
export const ATTEMPT_IDS: readonly AttemptId[] = ['turn', 'flag-first', 'check-first', 'peterson'];

export interface Attempt {
  id: AttemptId;
  name: Localized;
  idea: Localized;
  /** Why the verdict holds, in one sentence. */
  why: Localized;
  mutex: boolean;
  progress: boolean;
}

export const ATTEMPTS: Record<AttemptId, Attempt> = {
  turn: {
    id: 'turn',
    name: { en: 'Strict alternation', 'zh-TW': '嚴格輪替' },
    idea: { en: 'a turn variable', 'zh-TW': '用 turn 變數輪流' },
    why: {
      en: 'If P1 never wants to enter, P0 still has to wait for P1 to hand over the turn: a process outside its critical section blocks the other.',
      'zh-TW': '如果 P1 一直不想進入，P0 仍要等 P1 交出 turn：不在臨界區的行程擋住了另一個。',
    },
    mutex: true,
    progress: false,
  },
  'flag-first': {
    id: 'flag-first',
    name: { en: 'Raise flag, then wait', 'zh-TW': '先舉旗再等待' },
    idea: { en: 'announce first, then check the other', 'zh-TW': '先宣告，再檢查對方' },
    why: {
      en: 'If both raise their flags before either checks, each waits for the other forever.',
      'zh-TW': '如果兩者都先舉旗、還沒檢查對方，就會永遠互相等待。',
    },
    mutex: true,
    progress: false,
  },
  'check-first': {
    id: 'check-first',
    name: { en: 'Wait, then flag', 'zh-TW': '先等待再舉旗' },
    idea: { en: 'check the other first, then announce', 'zh-TW': '先檢查對方，再宣告' },
    why: {
      en: 'Both can see the other’s flag down before either raises its own, and both enter.',
      'zh-TW': '兩者都可能在對方舉旗前看到旗是放下的，於是一起進入。',
    },
    mutex: false,
    progress: true,
  },
  peterson: {
    id: 'peterson',
    name: { en: 'Peterson', 'zh-TW': 'Peterson' },
    idea: { en: 'flags plus a turn variable', 'zh-TW': '旗標加上 turn 變數' },
    why: {
      en: 'The flag says who wants to enter; turn breaks the tie when both do.',
      'zh-TW': '旗標表示誰想進入；兩者都想進入時由 turn 決定。',
    },
    mutex: true,
    progress: true,
  },
};

/* ---------- why not just disable interrupts? ---------- */

export type CaseId = 'user' | 'kernelUp' | 'smp' | 'long';
export const CASE_IDS: readonly CaseId[] = ['user', 'kernelUp', 'smp', 'long'];

export interface Case {
  id: CaseId;
  title: Localized;
  works: boolean;
  detail: Localized;
}

export const CASES: Record<CaseId, Case> = {
  user: {
    id: 'user',
    title: { en: 'In a user program', 'zh-TW': '在使用者程式中' },
    works: false,
    detail: {
      en: 'Disabling interrupts is a privileged operation: a user process may not turn the timer off, or it could keep the CPU forever.',
      'zh-TW': '關閉中斷是特權操作：使用者行程不能把計時器關掉，否則它就能永遠霸占 CPU。',
    },
  },
  kernelUp: {
    id: 'kernelUp',
    title: { en: 'Kernel on one CPU', 'zh-TW': '單一 CPU 上的核心' },
    works: true,
    detail: {
      en: 'Works: no interrupt means no preemption, so nothing can run in the middle of the critical section. Simple kernels (and single-CPU kernel builds) do this for very short sections.',
      'zh-TW':
        '可行：沒有中斷就沒有搶占，臨界區中間不會有別人插進來。簡單的核心（以及單 CPU 的核心）對非常短的區段會這樣做。',
    },
  },
  smp: {
    id: 'smp',
    title: { en: 'Kernel on several CPUs', 'zh-TW': '多顆 CPU 上的核心' },
    works: false,
    detail: {
      en: 'Fails: interrupts are disabled only on the local CPU. Another CPU keeps running and can enter the same critical section. Multiprocessor kernels need spinlocks (often combined with disabling local interrupts).',
      'zh-TW':
        '不可行：中斷只在本地的 CPU 上被關閉，另一顆 CPU 仍在執行，可以進入同一個臨界區。多處理器核心需要自旋鎖（通常再加上關閉本地中斷）。',
    },
  },
  long: {
    id: 'long',
    title: { en: 'For a long section', 'zh-TW': '用在很長的區段' },
    works: false,
    detail: {
      en: 'Costly: while interrupts are off the system cannot react to the timer, disks or the network, so latency grows and events can be lost. Only a handful of instructions should run with interrupts disabled.',
      'zh-TW':
        '代價高：中斷關閉期間，系統無法對計時器、磁碟或網路做出反應，延遲增加，事件也可能遺失。關閉中斷時只該執行寥寥幾行指令。',
    },
  },
};
