import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'In Windows, a thread in `HIGH_PRIORITY_CLASS` (`base = 13`) finishes waiting for keyboard input (`+6` dynamic boost). What is its new current priority?',
      'zh-TW':
        '在 Windows 中，`HIGH_PRIORITY_CLASS` 的執行緒（`base = 13`）等待鍵盤輸入完成後獲得 `+6` 動態提升，它新的目前優先權是多少？',
    },
    answer: 15,
    tolerance: 0,
    explanation: {
      en: 'Variable-class boosts are capped strictly at `15` so dynamic user threads can never enter the real-time band (`16–31`).',
      'zh-TW':
        '可變優先權區間（`1–15`）的動態提升上限嚴格鎖在 `15`，絕不會跨越進入即時層級（`16–31`）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which rule distinguishes Windows’ **Real-time** priority band (`16–31`) from its **Variable** band (`1–15`)?',
      'zh-TW': 'Windows 的**即時層**（`16–31`）與**可變層**（`1–15`）之間最關鍵的規則差異是什麼？',
    },
    options: [
      {
        en: 'Real-time priorities stay fixed — Windows never boosts or lowers them dynamically',
        'zh-TW': '即時層執行緒的優先權完全固定，Windows 絕不會動態提升或降低',
      },
      {
        en: 'Real-time threads drop by 1 priority level every quantum until reaching `16`',
        'zh-TW': '即時執行緒每用完一個配額就會降 1 級直到 `16`',
      },
      {
        en: 'Real-time threads get a longer quantum, but the same priority boosts as variable threads',
        'zh-TW': '即時執行緒的時間配額較長，但優先權提升和可變範圍的執行緒相同',
      },
      {
        en: 'Variable-band threads always preempt real-time threads after I/O wait',
        'zh-TW': '可變層執行緒在 I/O 等待結束後永遠能搶占即時執行緒',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Threads in `16–31` maintain deterministic fixed priority (`REALTIME_PRIORITY_CLASS`), whereas variable threads (`1–15`) decay back to their base priority.',
      'zh-TW':
        '`16–31` 的即時執行緒維持固定優先權不會衰減或提升；`1–15` 的可變執行緒則依 I/O 與時間配額（time quantum）動態調整，最低退回基底值。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In Solaris’s Time-Sharing (`TS`) dispatch table, how do **priority** and **time quantum** relate across rows `0` to `59`?',
      'zh-TW':
        '在 Solaris 的分時（`TS`）派送表中，優先權 `0` 到 `59` 與時間配額大小之間有什麼關係？',
    },
    options: [
      {
        en: 'Higher priorities get **shorter** quanta (20 ms at 59); lower ones get longer (200 ms at 0)',
        'zh-TW': '優先權越高時間配額**越短**（59：20 ms；0：200 ms）',
      },
      {
        en: 'Higher priorities get longer time quanta and lower priorities get shorter quanta',
        'zh-TW': '優先權越高獲得越長配額，優先權越低獲得越短配額',
      },
      {
        en: 'Every row has the same quantum; only the new priority after sleeping or using it up differs',
        'zh-TW': '每一列的時間配額長度都相同，只有睡眠返回或用完時間配額後的新優先權不同',
      },
      {
        en: 'Sleeping threads drop to priority `0` so they wait behind CPU hogs',
        'zh-TW': '剛睡醒的執行緒會掉到優先權 `0`，排在純運算工作之後',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Solaris rewards interactive I/O sleepers with high priority (`50–59`) and short bursts (`20–40 ms`), while CPU hogs sink to `0` and run in rare, long `200 ms` slices.',
      'zh-TW':
        'Solaris 讓剛從睡眠醒來的互動工作跳上 `50–59` 快速回應（配額短、`20–40 ms`）；長期占用 CPU 的工作沉到底部，輪到時則給較長配額（`200 ms`）以減少切換成本。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In Solaris’s 170-level global priority hierarchy (`0–169`), which band sits at the very top?',
      'zh-TW': '在 Solaris 總計 170 級的全域優先權（`0–169`）中，哪一個優先權區段位居最頂層？',
    },
    options: [
      { en: 'Interrupt threads (`160–169`)', 'zh-TW': '中斷執行緒（`160–169`）' },
      { en: 'Real-time threads (`100–159`)', 'zh-TW': '即時執行緒（`100–159`）' },
      { en: 'System threads (`60–99`)', 'zh-TW': '系統執行緒（`60–99`）' },
      { en: 'Time-sharing and Interactive (`0–59`)', 'zh-TW': '分時與互動類別（`0–59`）' },
    ],
    answer: 0,
    explanation: {
      en: 'Solaris ranks global bands from lowest to highest as time-sharing (`TS`), interactive (`IA`), fair-share (`FSS`) and fixed (`FX`) classes (`0–59`) < System (`60–99`) < Real-Time (`100–159`) < Interrupt (`160–169`).',
      'zh-TW':
        'Solaris 由低到高依序為分時（`TS`）、互動（`IA`）、公平分享（`FSS`）與固定（`FX`）類別（`0–59`）< 系統（`60–99`）< 即時（`100–159`）< 中斷（`160–169`）。',
    },
  },
];

export default quiz;
