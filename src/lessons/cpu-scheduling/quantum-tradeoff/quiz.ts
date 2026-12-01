import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'Processes with CPU bursts `[5, 2, 8, 3]` all arrive at time 0 under Round Robin (`cs = 0`). What is the average turnaround time at `q = 5`?',
      'zh-TW':
        'CPU burst（CPU 爆發）為 `[5, 2, 8, 3]` 的四個行程皆在時間 0 到達，採用循環排程（RR）且 `cs = 0`。當 `q = 5` 時，平均周轉時間（turnaround time）是多少？',
    },
    answer: 11.25,
    tolerance: 0.05,
    explanation: {
      en: 'P1 runs 0–5, P2 5–7, P3 7–12 (3 units left), P4 12–15, then P3 15–18. Completion times are P1 = 5, P2 = 7, P3 = 18, P4 = 15. Average turnaround = (5 + 7 + 18 + 15) / 4 = 45 / 4 = 11.25.',
      'zh-TW':
        'P1 執行 0–5、P2 5–7、P3 7–12（剩 3 單位）、P4 12–15，最後 P3 15–18。完成時間分別為 P1 = 5、P2 = 7、P3 = 18、P4 = 15。平均周轉時間 = (5 + 7 + 18 + 15) / 4 = 45 / 4 = 11.25。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'For `[24, 3, 3]` arriving at time 0 under Round Robin with `q = 4` (`cs = 0`), how many context switches occur?',
      'zh-TW':
        'burst（爆發）為 `[24, 3, 3]` 的行程皆在時間 0 到達，使用 RR 與 `q = 4`（`cs = 0`），總共會發生幾次 context switch（內容切換）？',
    },
    answer: 3,
    tolerance: 0,
    explanation: {
      en: 'P1 runs 0–4, switches to P2 (4–7), switches to P3 (7–10), and switches back to P1 (10–30). That is 3 switches in total.',
      'zh-TW':
        'P1 先執行 0–4，切換給 P2（4–7）、切換給 P3（7–10），最後再切回 P1（10–30）跑完，共 3 次 context switch。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'How does increasing the time quantum `q` generally affect average turnaround time?',
      'zh-TW': '把時間配額（time quantum） `q` 調大時，平均周轉時間通常會怎麼變化？',
    },
    options: [
      {
        en: 'It does not change monotonically: some quanta finish short bursts earlier than others',
        'zh-TW': '不是單調變化：某些時間配額長度能讓短 burst 更早完成',
      },
      {
        en: 'It always decreases monotonically until `q` reaches infinity',
        'zh-TW': '在 `q` 趨近無窮大前永遠單調遞減',
      },
      {
        en: 'It always increases, because longer quanta make short jobs wait behind long ones',
        'zh-TW': '一定會增加，因為時間配額越長，短工作越要排在長工作後面',
      },
      {
        en: 'It stays constant regardless of `q` as long as `cs = 0`',
        'zh-TW': '只要 `cs = 0`，無論 `q` 多大都維持常數',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Average turnaround can oscillate as `q` grows (e.g. `[5, 2, 8, 3]` rises from `11.75` at `q=3` to `12.75` at `q=4`, then drops to `11.25` at `q=5`).',
      'zh-TW':
        '平均周轉時間會隨 `q` 出現非單調起伏（例如 `[5, 2, 8, 3]` 在 `q=3` 為 `11.75`、`q=4` 升至 `12.75`，到 `q=5` 又降回 `11.25`）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the practical rule of thumb textbooks suggest when choosing a Round Robin time quantum?',
      'zh-TW': '教科書針對選擇 RR 時間配額提出的實務經驗法則是什麼？',
    },
    options: [
      {
        en: 'About 80% of CPU bursts should fit in one quantum, with `q` much larger than the switch time',
        'zh-TW': '約 80% 的 CPU burst 應能在一個時間配額內完成，且 `q` 遠大於切換時間',
      },
      {
        en: 'Choose `q` equal to the context-switch time so CPU utilization reaches 100%',
        'zh-TW': '將 `q` 設成等於 context switch 耗時，讓 CPU 使用率達到 100%',
      },
      {
        en: 'Choose `q` larger than the longest CPU burst in the system',
        'zh-TW': '將 `q` 設得比系統中最長的 CPU burst 還大',
      },
      {
        en: 'Pick the smallest possible `q` regardless of context-switch overhead',
        'zh-TW': '忽略 context switch 成本，選擇越小的 `q` 越好',
      },
    ],
    answer: 0,
    explanation: {
      en: 'If ~80% of CPU bursts finish within one quantum, interactive bursts rarely suffer preemption overhead, and keeping `q ≫ cs` keeps switch overhead small.',
      'zh-TW':
        '讓約 80% 的 CPU burst 在單一配額內結束，多數互動工作就不會多等一輪；同時讓 `q ≫ cs` 可避免太多時間消耗在 context switch。',
    },
  },
];

export default quiz;
