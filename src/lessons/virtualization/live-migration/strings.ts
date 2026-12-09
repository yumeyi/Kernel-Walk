import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'A running VM with {mem} MB of memory is to be moved to another host over a network that carries {bw} MB/s. The guest keeps running and dirties memory at about {dirty} MB/s while we copy (the dirty rate you set, after any auto-converge throttling). The hypervisor tracks which pages change (dirty-page logging).',
    'step.round1':
      'Round 1: copy all {sent} MB while the guest runs ({secs} s). During those seconds the guest dirties {dirty} MB of what was already copied; those pages are now stale on the destination.',
    'step.round':
      'Round {n}: copy only the {sent} MB dirtied during the previous round ({secs} s). The guest dirties another {dirty} MB meanwhile.',
    'step.stop':
      'Only {dirty} MB are still dirty — at or below the {thr} MB threshold after {n} rounds. Time to pause the guest and copy the rest together with the CPU and device state. This is the only period when the VM is not running: the downtime.',
    'step.stop.one':
      'Only {dirty} MB are still dirty — at or below the {thr} MB threshold after 1 round. Time to pause the guest and copy the rest together with the CPU and device state. This is the only period when the VM is not running: the downtime.',
    'step.stall':
      'Pre-copy stops: round {n} did not shrink the dirty set — the guest dirties memory at least as fast as it is copied, so another round cannot catch up. The migration gives up on pre-copy and pauses the guest to copy all {dirty} MB.',
    'step.limit':
      'Pre-copy stops at the round limit: {n} rounds have run and {dirty} MB are still dirty, above the {thr} MB threshold. Each round shrank the dirty set to {pct} % of the previous one. The guest is paused to copy those {dirty} MB.',
    'step.limit.one':
      'Pre-copy stops at the round limit: 1 round has run and {dirty} MB are still dirty, above the {thr} MB threshold. The guest is paused to copy those {dirty} MB.',
    'step.switch':
      'The guest resumes on the destination and the network is redirected. Downtime: {ms} ms. The source copy can be released.',
    'step.result':
      'Migrated in {total} s, sending {sent} MB for a {mem} MB guest. The guest was paused only {ms} ms, whereas stopping it and copying everything would have meant {stopcopy} s of downtime.',
    'step.resultStall':
      'Migrated in {total} s, sending {sent} MB for a {mem} MB guest, but the downtime was {ms} ms — pre-copy helped little. Possible remedies: more bandwidth, throttling the guest (auto-converge), compressing pages, or post-copy.',
    'step.resultLimit':
      'Migrated in {total} s with a downtime of {ms} ms, against {stopcopy} s for stopping and copying everything. Hitting the round limit has a price: the downtime is set by whatever was still dirty, not by the threshold, and the migration is long and heavy: {sent} MB, {ratio} × the {mem} MB of guest memory. Throttling the guest (auto-converge) would converge sooner.',
    'step.resultLimitLight':
      'Migrated in {total} s with a downtime of {ms} ms, against {stopcopy} s for stopping and copying everything. Hitting the round limit has a price: the downtime is set by whatever was still dirty, not by the threshold. It sent {sent} MB, {ratio} × the {mem} MB of guest memory. Throttling the guest (auto-converge) would converge sooner.',
    'in.title': 'Migration parameters',
    'in.memory': 'Guest memory',
    'in.bandwidth': 'Network bandwidth',
    'in.dirty': 'Dirty rate of the guest',
    'in.threshold': 'Stop-and-copy threshold',
    'in.rounds': 'Maximum pre-copy rounds',
    'in.throttle': 'Auto-converge throttle',
    'unit.mb': 'MB',
    'unit.mbps': 'MB/s',
    'unit.pct': '%',
    'unit.rounds': 'rounds',
    'col.rounds': 'Pre-copy rounds (bar width = data sent)',
    'round.label': 'Round {n}',
    'round.detail': '{sent} MB · {secs} s · dirtied {dirty} MB',
    'stop.label': 'Stop-and-copy',
    'vm.where': 'The guest runs on',
    'vm.source': 'the source host',
    'vm.nowhere': 'neither host (paused)',
    'vm.destination': 'the destination host',
    'metric.total': 'Total time',
    'metric.down': 'Downtime',
    'metric.sent': 'Data sent',
    'metric.rounds': 'Pre-copy rounds',
    'metric.stopcopy': 'Stop-and-copy alone would pause for',
    'unit.s': 's',
    'unit.ms': 'ms',
    'panel.presets': 'Scenarios',
    'panel.inputs': 'Inputs',
  },
  'zh-TW': {
    'step.init':
      '要把一台記憶體為 {mem} MB 的執行中 VM，透過每秒可傳 {bw} MB 的網路搬到另一台主機。複製的同時客體繼續執行，並以約每秒 {dirty} MB 的速度改寫記憶體（你設定的改寫速率，扣除 auto-converge 節流之後的值）。hypervisor 追蹤哪些 page 被改過（dirty page 記錄）。',
    'step.round1':
      '第 1 輪：在客體執行的同時複製全部 {sent} MB（{secs} 秒）。這幾秒中，客體又改寫了 {dirty} MB 已經複製過的內容；這些 page 在目的地現在已經過時了。',
    'step.round':
      '第 {n} 輪：只複製上一輪被改過的 {sent} MB（{secs} 秒）。客體同時又改寫了 {dirty} MB。',
    'step.stop':
      '經過 {n} 輪之後，只剩 {dirty} MB 還是髒的——小於或等於 {thr} MB 的門檻。是時候暫停客體，並把其餘部分連同 CPU 與裝置狀態一起複製。這是 VM 唯一沒有在執行的期間：停機時間。',
    'step.stall':
      'pre-copy 停止：第 {n} 輪沒有讓髒集合縮小——客體改寫記憶體的速度不低於複製速度，再多一輪也追不上。遷移放棄 pre-copy，暫停客體並複製全部 {dirty} MB。',
    'step.limit':
      'pre-copy 在輪數上限停止：已經跑了 {n} 輪，仍有 {dirty} MB 是髒的，高於 {thr} MB 的門檻。每一輪都把髒集合縮小到前一輪的 {pct} %。暫停客體並複製這 {dirty} MB。',
    'step.switch':
      '客體在目的地繼續執行，網路也被導向目的地。停機時間：{ms} ms。來源端的副本可以釋放。',
    'step.result':
      '遷移花了 {total} 秒，為 {mem} MB 的客體傳送了 {sent} MB。客體只被暫停了 {ms} ms；若改成把它停下來再複製全部，停機時間會是 {stopcopy} 秒。',
    'step.resultStall':
      '遷移花了 {total} 秒，為 {mem} MB 的客體傳送了 {sent} MB，但停機時間達 {ms} ms——pre-copy 幫助不大。可能的對策：更多頻寬、讓客體慢下來（auto-converge）、壓縮 page，或 post-copy。',
    'step.resultLimit':
      '遷移花了 {total} 秒，停機時間 {ms} ms；若把客體停下來再複製全部，要停 {stopcopy} 秒。撞到輪數上限是有代價的：停機時間由當時還剩下的髒記憶體決定，而不是門檻；遷移時間也很長、流量很大：{sent} MB，是 {mem} MB 客體記憶體的 {ratio} 倍。讓客體慢下來（auto-converge）可以更早收斂。',
    'step.resultLimitLight':
      '遷移花了 {total} 秒，停機時間 {ms} ms；若把客體停下來再複製全部，要停 {stopcopy} 秒。撞到輪數上限是有代價的：停機時間由當時還剩下的髒記憶體決定，而不是門檻。共傳送 {sent} MB，是 {mem} MB 客體記憶體的 {ratio} 倍。讓客體慢下來（auto-converge）可以更早收斂。',
    'in.title': '遷移參數',
    'in.memory': '客體記憶體',
    'in.bandwidth': '網路頻寬',
    'in.dirty': '客體的改寫速率',
    'in.threshold': '停止並複製的門檻',
    'in.rounds': 'Pre-copy 的最大輪數',
    'in.throttle': 'Auto-converge 的節流',
    'unit.mb': 'MB',
    'unit.mbps': 'MB/s',
    'unit.pct': '%',
    'unit.rounds': '輪',
    'col.rounds': 'Pre-copy 各輪（長條寬度＝傳送的資料量）',
    'round.label': '第 {n} 輪',
    'round.detail': '{sent} MB · {secs} 秒 · 被改寫 {dirty} MB',
    'stop.label': '停止並複製',
    'vm.where': '客體目前在',
    'vm.source': '來源主機',
    'vm.nowhere': '兩台主機都不在（已暫停）',
    'vm.destination': '目的主機',
    'metric.total': '總時間',
    'metric.down': '停機時間',
    'metric.sent': '傳送的資料量',
    'metric.rounds': 'Pre-copy 輪數',
    'metric.stopcopy': '單純停止並複製會暫停',
    'unit.s': '秒',
    'unit.ms': 'ms',
    'panel.presets': '情境',
    'panel.inputs': '輸入',
  },
});

export type StringKey = keyof (typeof strings)['en'];
