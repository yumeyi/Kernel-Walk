import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.batch':
      'Batch: the operator runs one job at a time to completion. While the running job waits for I/O the CPU simply sits idle.',
    'init.multi':
      'Multiprogramming: several jobs are kept in memory. When the running job starts waiting for I/O, the OS switches to another ready job, so the CPU is kept busy. A job keeps the CPU until it blocks.',
    'init.timeshare':
      'Time-sharing: like multiprogramming, but the OS also preempts a running job after a time slice of {n} units, so every job gets frequent turns and users see quick responses.',
    'init.timeshare.one':
      'Time-sharing: like multiprogramming, but the OS also preempts a running job after a time slice of 1 unit, so every job gets frequent turns and users see quick responses.',
    'tick.run': 'Time {s}–{t}: job {job} computes.',
    'tick.switch':
      'Time {s}–{t}: job {prev} started I/O, so the CPU has moved to job {job}, which computes.',
    'tick.switchQuantum':
      'Time {s}–{t}: job {prev} used up its {q}-unit slice and went to the back of the queue; the CPU has moved to job {job}.',
    'tick.switchDone': 'Time {s}–{t}: job {prev} has finished, so the CPU has moved to job {job}.',
    'tick.requeue':
      'Time {s}–{t}: job {job}’s slice ran out, but no other job was ready, so it was picked again and computes.',
    'tick.requeueAhead':
      'Time {s}–{t}: job {job}’s slice ran out and it went to the back of the queue, but the jobs that finished their I/O at the same moment were queued after it, so it was picked again and computes.',
    'tick.idle': 'Time {s}–{t}: the CPU is idle — every unfinished job is waiting for I/O.',
    'tick.idleBatch':
      'Time {s}–{t}: the CPU is idle — the current job waits for its I/O, and in batch order no other job may run meanwhile.',
    'tick.finish': 'Time {s}–{t}: job {job} reaches the end of its last burst and finishes at {t}.',
    'tick.requeueFinish':
      'Time {s}–{t}: job {job}’s slice ran out, but the jobs whose I/O finished at the same moment were queued after it, so it ran again and finished at {t}.',
    'tick.finishSwitch':
      'Time {s}–{t}: the CPU has moved from job {prev} to job {job}, and job {done} finishes at {t}.',
    'tick.end': 'All jobs are done at time {t}. The CPU was busy {util}% of the time.',
    'tick.truncated':
      'Simulation stopped at {t} ticks (cap reached). The CPU was busy {util}% of the time.',
    'mode.label': 'System type',
    'mode.batch': 'Batch',
    'mode.multi': 'Multiprogramming',
    'mode.timeshare': 'Time-sharing',
    'row.cpu': 'CPU',
    'timeline.label': 'Timeline: the CPU and every job, one cell per time unit',
    'legend.run': 'running',
    'legend.ready': 'waiting for CPU',
    'legend.io': 'doing I/O',
    'legend.idle': 'CPU idle',
    'in.quantum': 'Time slice (time-sharing)',
    'in.preset': 'Workload',
    'stat.whole': 'These figures are for the whole run, not the current step.',
    'stat.util': 'CPU utilization',
    'stat.makespan': 'Total time',
    'stat.turnaround': 'Avg turnaround',
    'stat.response': 'Avg time to first CPU',
    'panel.compare': 'All three',
    'cmp.mode': 'System',
    'cmp.note':
      'Turnaround = finish time (all jobs arrive at 0). “Time to first CPU” is a response-time proxy: how long a job waits before it first runs.',
  },
  'zh-TW': {
    'init.batch':
      '批次：操作員一次執行一個工作，直到完成。執行中的工作在等待 I/O 時，CPU 就只能閒置。',
    'init.multi':
      'Multiprogramming：記憶體中同時放著好幾個工作。執行中的工作開始等待 I/O 時，作業系統就切換到另一個就緒的工作，讓 CPU 保持忙碌。工作會一直握著 CPU，直到它阻塞為止。',
    'init.timeshare':
      '分時：和 multiprogramming 相似，但作業系統還會在時間配額（{n} 單位）用完後搶占執行中的工作，所以每個工作都能頻繁輪到，使用者看到的回應也很快。',
    'tick.run': '時間 {s}–{t}：工作 {job} 在運算。',
    'tick.switch': '時間 {s}–{t}：工作 {prev} 開始做 I/O，所以 CPU 換到工作 {job}，由它運算。',
    'tick.switchQuantum':
      '時間 {s}–{t}：工作 {prev} 用完 {q} 單位的時間配額，排到佇列尾端；CPU 換到工作 {job}。',
    'tick.switchDone': '時間 {s}–{t}：工作 {prev} 已完成，所以 CPU 換到工作 {job}。',
    'tick.requeue':
      '時間 {s}–{t}：工作 {job} 的時間配額用完了，但沒有其他工作就緒，所以它又被選中繼續運算。',
    'tick.requeueAhead':
      '時間 {s}–{t}：工作 {job} 的時間配額用完，排到佇列尾端；但同一時刻做完 I/O 的工作排在它後面，所以它又被選中繼續運算。',
    'tick.idle': '時間 {s}–{t}：CPU 閒置：每個還沒完成的工作都在等待 I/O。',
    'tick.idleBatch':
      '時間 {s}–{t}：CPU 閒置：目前的工作在等它的 I/O，而批次順序下其他工作這時不能執行。',
    'tick.finish': '時間 {s}–{t}：工作 {job} 跑完最後一段，在時間 {t} 完成。',
    'tick.requeueFinish':
      '時間 {s}–{t}：工作 {job} 的時間配額用完了，但同一時刻做完 I/O 的工作排在它後面，所以它又被選中，並在時間 {t} 完成。',
    'tick.finishSwitch':
      '時間 {s}–{t}：CPU 已從工作 {prev} 換到工作 {job}；工作 {done} 在時間 {t} 完成。',
    'tick.end': '所有工作在時間 {t} 完成。CPU 有 {util}% 的時間在忙。',
    'tick.truncated': '模擬在時間 {t} 達到上限並停止。CPU 有 {util}% 的時間在忙。',
    'mode.label': '系統類型',
    'mode.batch': '批次',
    'mode.multi': 'Multiprogramming',
    'mode.timeshare': '分時',
    'row.cpu': 'CPU',
    'timeline.label': '時間軸：CPU 與每個工作，每格一個時間單位',
    'legend.run': '執行中',
    'legend.ready': '等 CPU',
    'legend.io': '做 I/O',
    'legend.idle': 'CPU 閒置',
    'in.quantum': '時間配額（分時）',
    'in.preset': '工作負載',
    'stat.whole': '以上數字是整段模擬的結果，不是目前這一步的值。',
    'stat.util': 'CPU 使用率',
    'stat.makespan': '總時間',
    'stat.turnaround': '平均周轉時間',
    'stat.response': '平均首次取得 CPU 的時間',
    'panel.compare': '三種並排',
    'cmp.mode': '系統',
    'cmp.note':
      '周轉時間 = 完成時間（所有工作在 0 到達）。「首次取得 CPU 的時間」是回應時間的替代指標：工作在第一次執行之前要等多久。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
