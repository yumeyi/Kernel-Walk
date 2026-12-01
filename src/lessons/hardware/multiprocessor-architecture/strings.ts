import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'Two cores, each with a private cache, share one memory over a bus. Both caches start with the line Invalid. Every cache snoops (watches) the bus. Click read/write for either core.',
    'read.hitM': 'Core {core} reads its own Modified copy (version {v}): a hit, no bus traffic.',
    'read.hitE': 'Core {core} reads its Exclusive copy (version {v}): a hit, no bus traffic.',
    'read.hitS': 'Core {core} reads its Shared copy (version {v}): a hit, no bus traffic.',
    'read.missM':
      'Core {core} misses and broadcasts BusRd. Core {other} holds the line Modified, so it writes the data back and supplies it; both copies become Shared (version {v}).',
    'read.missShared':
      'Core {core} misses and broadcasts BusRd. Core {other} has a clean copy, so both caches end up Shared (version {v}).',
    'read.missAlone':
      'Core {core} misses; no other cache has the line, so it loads version {v} from memory and holds it Exclusive.',
    'write.hitM':
      'Core {core} writes its Modified copy (version {v}): already the only owner, so no bus traffic.',
    'write.hitE':
      'Core {core} writes its Exclusive copy: it is the only holder, so it silently becomes Modified (version {v}) — no bus traffic needed.',
    'write.hitS':
      'Core {core} writes a Shared copy: it must broadcast an upgrade so that other copies become Invalid, then becomes Modified (version {v}).',
    'write.missInvalidate':
      'Core {core} write-misses and broadcasts a read-for-ownership (BusRdX). Core {other}’s copy becomes Invalid (written back first if it was Modified). Core {core} now holds the only copy, Modified (version {v}).',
    'write.missAlone':
      'Core {core} write-misses and loads the line to modify it. No other cache had it. Now Modified (version {v}).',
    'core.title': 'Core {n}',
    'core.act': 'Core {n}: {act}',
    'core.cache': 'Private cache',
    'memory.title': 'Main memory',
    'memory.version': 'version {v}',
    'state.M': 'Modified',
    'state.E': 'Exclusive',
    'state.S': 'Shared',
    'state.I': 'Invalid',
    'state.M.note': 'only copy, newer than memory',
    'state.E.note': 'only copy, same as memory',
    'state.S.note': 'may be in several caches, same as memory',
    'state.I.note': 'no valid data',
    'bus.title': 'Bus (snooped by every cache)',
    'bus.idle': 'idle',
    'stat.traffic': 'Bus transactions',
    'act.read': 'read',
    'act.write': 'write',
    'act.undo': 'Undo',
    'act.clear': 'Clear',
    'act.limit': 'Action limit reached ({n}). Undo or clear to continue.',
    'panel.numa': 'UMA vs NUMA',
    'numa.intro':
      'In UMA every CPU reaches all memory at the same cost. In NUMA each CPU socket has local memory that is faster than memory attached to another socket, so where the OS places pages and threads matters.',
    'numa.local': 'Local access',
    'numa.remote': 'Remote access',
    'numa.uma': 'UMA (all equal)',
    'numa.fraction': 'Accesses that hit local memory',
    'numa.average': 'Average NUMA latency',
    'numa.note':
      'The UMA value is an assumed single latency for comparison, so a NUMA average below it does not mean NUMA is faster. Illustrative orders of magnitude; real remote/local ratios on current servers are roughly 1.3–2×. NUMA-aware schedulers keep a thread near its memory (see Multiprocessor Scheduling).',
    'legend.title': 'MESI states',
  },
  'zh-TW': {
    'step.init':
      '兩個 CPU 核心各有一個私有快取，經由匯流排共用同一份記憶體。兩個快取一開始這條 cache line 都是 Invalid。每個快取都會窺探（snoop）匯流排。請對任一個 CPU 核心按「讀取」或「寫入」。',
    'read.hitM': 'CPU 核心 {core} 讀取自己 Modified 的副本（版本 {v}）：命中，沒有匯流排流量。',
    'read.hitE': 'CPU 核心 {core} 讀取自己 Exclusive 的副本（版本 {v}）：命中，沒有匯流排流量。',
    'read.hitS': 'CPU 核心 {core} 讀取自己 Shared 的副本（版本 {v}）：命中，沒有匯流排流量。',
    'read.missM':
      'CPU 核心 {core} 未命中並廣播 BusRd。CPU 核心 {other} 的這條 cache line 是 Modified，所以它先寫回並提供資料；兩份副本都變成 Shared（版本 {v}）。',
    'read.missShared':
      'CPU 核心 {core} 未命中並廣播 BusRd。CPU 核心 {other} 有乾淨的副本，所以兩個快取最後都是 Shared（版本 {v}）。',
    'read.missAlone':
      'CPU 核心 {core} 未命中；沒有其他快取有這條 cache line，所以它從記憶體載入版本 {v}，並以 Exclusive 持有。',
    'write.hitM':
      'CPU 核心 {core} 寫入自己 Modified 的副本（版本 {v}）：它已經是唯一的擁有者，所以不需要匯流排流量。',
    'write.hitE':
      'CPU 核心 {core} 寫入自己 Exclusive 的副本：它是唯一持有者，所以悄悄變成 Modified（版本 {v}），不需要匯流排流量。',
    'write.hitS':
      'CPU 核心 {core} 寫入 Shared 的副本：它必須廣播升級要求，讓其他副本變成 Invalid，然後自己變成 Modified（版本 {v}）。',
    'write.missInvalidate':
      'CPU 核心 {core} 寫入未命中，廣播 read-for-ownership（BusRdX）。CPU 核心 {other} 的副本變成 Invalid（若是 Modified 會先寫回）。CPU 核心 {core} 現在持有唯一的副本，狀態為 Modified（版本 {v}）。',
    'write.missAlone':
      'CPU 核心 {core} 寫入未命中，載入這條 cache line 來修改。沒有其他快取有它。現在是 Modified（版本 {v}）。',
    'core.title': 'CPU 核心 {n}',
    'core.act': 'CPU 核心 {n}：{act}',
    'core.cache': '私有快取',
    'memory.title': '主記憶體',
    'memory.version': '版本 {v}',
    'state.M': 'Modified',
    'state.E': 'Exclusive',
    'state.S': 'Shared',
    'state.I': 'Invalid',
    'state.M.note': '唯一的副本，比記憶體新',
    'state.E.note': '唯一的副本，與記憶體相同',
    'state.S.note': '可能在多個快取中，與記憶體相同',
    'state.I.note': '沒有有效的資料',
    'bus.title': '匯流排（每個快取都在窺探）',
    'bus.idle': '閒置',
    'stat.traffic': '匯流排交易數',
    'act.read': '讀取',
    'act.write': '寫入',
    'act.undo': '復原',
    'act.clear': '清除',
    'act.limit': '已達動作上限（{n}）。請復原或清除後繼續。',
    'panel.numa': 'UMA 與 NUMA',
    'numa.intro':
      'UMA 中，每顆 CPU 存取所有記憶體的成本都相同。NUMA 中，每個 CPU 插槽有自己的本地記憶體，比接在另一個插槽上的記憶體快，所以作業系統如何放置 page（分頁）與執行緒很重要。',
    'numa.local': '本地存取',
    'numa.remote': '遠端存取',
    'numa.uma': 'UMA（全部相同）',
    'numa.fraction': '命中本地記憶體的存取比例',
    'numa.average': 'NUMA 平均延遲',
    'numa.note':
      'UMA 的數值是為了比較而假設的單一延遲，所以 NUMA 平均值低於它並不代表 NUMA 比較快。僅為說明用的數量級；目前伺服器上遠端與本地的實際比值大約是 1.3–2 倍。具 NUMA 意識的排程器會讓執行緒靠近它的記憶體（見「多處理器排程」）。',
    'legend.title': 'MESI 狀態',
  },
});

export type StringKey = keyof (typeof strings)['en'];
