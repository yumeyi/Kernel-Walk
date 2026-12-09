import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'presets.label': 'Presets',
    'mode.label': 'Linux fair scheduler',
    'mode.cfs': 'CFS (2.6.23–6.5)',
    'mode.eevdf': 'EEVDF (6.6+)',
    'stage.gantt': 'CPU timeline (1 ms per tick)',
    'stage.idle': 'Idle',
    'stage.cs': 'CS',
    'stage.rbTitle':
      'Runqueue when this tick was decided (CFS picks leftmost; EEVDF picks earliest-vd eligible)',
    'stage.vclkCfs': 'min_vruntime = {v}',
    'stage.vclkEevdf': 'Virtual clock V',
    'stage.eligible': 'Eligible',
    'stage.ineligible': 'Ineligible (lag < 0)',
    'stage.waiting': 'not arrived (t={t})',
    'stage.nextTag': 'picked',
    'stage.keptTag': 'mid-slice',
    'stage.rbTitleKept': 'Runqueue at this tick — no pick: {task} is still inside its slice',
    'step.cfs':
      't = {t}: leftmost {task} ran 1 ms; vruntime {vr0} → {vr} (min_vruntime {vclk0} → {vclk}).',
    'step.cfsWake':
      't = {t}: {woke} entered at min_vruntime = {vclk0}; {task} ran 1 ms (vruntime {vr0} → {vr}).',
    'step.eevdf':
      't = {t}: eligible {task} has the earliest vd = {vd} and starts its {slice} ms slice (vruntime {vr0} → {vr}, V {vclk0} → {vclk}).',
    'step.eevdfPickDone':
      't = {t}: eligible {task} has the earliest vd = {vd} and runs its whole {slice} ms slice; new deadline vd = {nvd} (V {vclk0} → {vclk}).',
    'step.eevdfKeep':
      't = {t}: {task} keeps the CPU until its slice ends ({used}/{slice} ms; vruntime {vr0} → {vr}, V {vclk0} → {vclk}).',
    'step.eevdfKeepDone':
      't = {t}: {task} finishes its {slice} ms slice; new deadline vd = {nvd}, so the next tick picks again (V {vclk0} → {vclk}).',
    'step.eevdfKeepWake':
      't = {t}: {woke} entered at V = {vclk0} but waits: {task} keeps the CPU until its slice ends ({used}/{slice} ms).',
    'step.eevdfWake':
      't = {t}: {woke} entered at V = {vclk0}; eligible {task} won (vd = {vd}) and starts its {slice} ms slice (V {vclk0} → {vclk}).',
    'step.eevdfWakeDone':
      't = {t}: {woke} entered at V = {vclk0}; eligible {task} won (vd = {vd}) and runs its whole {slice} ms slice; new deadline vd = {nvd} (V {vclk0} → {vclk}).',
    'step.eevdfKeepWakeDone':
      't = {t}: {woke} entered at V = {vclk0}; meanwhile {task} finishes its {slice} ms slice; new deadline vd = {nvd}, so the next tick picks again.',
    'step.idle': 't = {t}: no runnable task yet (CPU idle).',
    'step.done': 'Completed {ticks} ms. Compare run ticks against nice-weight shares.',
    'in.tasks': 'Tasks',
    'in.limit': '{min}–{max} tasks, nice −20..+19',
    'in.nice': 'nice',
    'in.arrival': 'arr',
    'in.slice': 'slice',
    'in.ticks': 'Simulation horizon (ms)',
    'in.add': '+ Add task',
    'in.remove': 'Remove',
    'in.removeOf': 'Remove {id}',
    'm.ticks': 'Total time',
    'm.vclk': 'Final V / min_vruntime',
    'm.task': 'Task',
    'm.weight': 'Weight',
    'm.actual': 'Actual',
    'm.target': 'Weight share',
    'm.vr': 'vruntime',
    'mark.wake': 'Arrival',
    'predict.q': 'At t = {t} ms, which runnable task will {mode} pick?',
  },
  'zh-TW': {
    'presets.label': '預設範例',
    'mode.label': 'Linux 公平排程器',
    'mode.cfs': 'CFS（2.6.23–6.5）',
    'mode.eevdf': 'EEVDF（6.6 起）',
    'stage.gantt': 'CPU 時間線（每個 tick 1 ms）',
    'stage.idle': '閒置',
    'stage.cs': '切換',
    'stage.rbTitle': '本 tick 挑選當下的紅黑樹就緒佇列（CFS 取最左側；EEVDF 取合格者中 vd 最小）',
    'stage.vclkCfs': 'min_vruntime = {v}',
    'stage.vclkEevdf': '虛擬時鐘 V',
    'stage.eligible': '合格',
    'stage.ineligible': '不合格（lag < 0）',
    'stage.waiting': '尚未到達（t={t}）',
    'stage.nextTag': '本次選中',
    'stage.keptTag': '續用配額中',
    'stage.rbTitleKept': '本 tick 的就緒佇列——不重新挑選：{task} 的配額還沒用完',
    'step.cfs':
      't = {t}：最左側 {task} 執行 1 ms；vruntime {vr0} → {vr}（min_vruntime {vclk0} → {vclk}）。',
    'step.cfsWake':
      't = {t}：{woke} 以 min_vruntime = {vclk0} 加入；{task} 執行 1 ms（vruntime {vr0} → {vr}）。',
    'step.eevdf':
      't = {t}：合格任務中 {task} 的 vd 最小（{vd}），開始執行它 {slice} ms 的配額（vruntime {vr0} → {vr}、V {vclk0} → {vclk}）。',
    'step.eevdfPickDone':
      't = {t}：合格任務中 {task} 的 vd 最小（{vd}），一次跑完 {slice} ms 配額；新的截止時間 vd = {nvd}（V {vclk0} → {vclk}）。',
    'step.eevdfKeep':
      't = {t}：{task} 繼續占用 CPU，直到配額用完（{used}/{slice} ms；vruntime {vr0} → {vr}、V {vclk0} → {vclk}）。',
    'step.eevdfKeepDone':
      't = {t}：{task} 用完 {slice} ms 配額；新的截止時間 vd = {nvd}，下一個 tick 重新挑選（V {vclk0} → {vclk}）。',
    'step.eevdfKeepWake':
      't = {t}：{woke} 以虛擬時鐘 V = {vclk0} 加入，但要等 {task} 用完配額（{used}/{slice} ms）。',
    'step.eevdfWake':
      't = {t}：{woke} 以虛擬時鐘 V = {vclk0} 加入；合格任務 {task} 勝出（vd = {vd}），開始執行它 {slice} ms 的配額（V {vclk0} → {vclk}）。',
    'step.eevdfWakeDone':
      't = {t}：{woke} 以虛擬時鐘 V = {vclk0} 加入；合格任務 {task} 勝出（vd = {vd}），一次跑完 {slice} ms 配額；新的截止時間 vd = {nvd}（V {vclk0} → {vclk}）。',
    'step.eevdfKeepWakeDone':
      't = {t}：{woke} 以虛擬時鐘 V = {vclk0} 加入；同時 {task} 用完 {slice} ms 配額，新的截止時間 vd = {nvd}，下一個 tick 重新挑選。',
    'step.idle': 't = {t}：目前尚無可執行任務（CPU 閒置）。',
    'step.done': '完成 {ticks} ms 模擬，比較實際取得時間與 nice 權重比例。',
    'in.tasks': '任務設定',
    'in.limit': '{min}–{max} 個任務，nice −20..+19',
    'in.nice': 'nice',
    'in.arrival': '到達',
    'in.slice': '配額',
    'in.ticks': '模擬總時間（ms）',
    'in.add': '+ 新增任務',
    'in.remove': '移除',
    'in.removeOf': '移除 {id}',
    'm.ticks': '總模擬時間',
    'm.vclk': '最終 V / min_vruntime',
    'm.task': '任務',
    'm.weight': '權重',
    'm.actual': '實際',
    'm.target': '權重比例',
    'm.vr': 'vruntime',
    'mark.wake': '任務到達',
    'predict.q': '在 t = {t} ms，{mode} 會選哪個就緒任務執行？',
  },
});

export type StringKey = keyof (typeof strings)['en'];
