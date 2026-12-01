import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.start':
      'Process P owns physical addresses {base} to {end}: the kernel loaded the base register with {base} and the limit register with {limit}. The OS sits at the bottom of memory and another process Q at the top. P only ever uses logical addresses starting at 0.',
    'step.done': 'No more operations.',
    'step.issue': 'P issues logical address {a} (a load, store or instruction fetch).',
    'step.compareOk':
      'The MMU compares {a} with the limit register ({limit}): {a} < {limit}, so the address is legal.',
    'step.compareBad':
      'The MMU compares {a} with the limit register ({limit}): {a} ≥ {limit}, so the address is outside P’s space.',
    'step.ok':
      'Relocation: physical address = base + logical = {base} + {a} = {p}. The access goes to memory; P never saw the base.',
    'step.trap':
      'Addressing error: the hardware traps to the kernel before memory is touched. Q and the OS are protected, because no address can get past the size check; the kernel normally terminates P.',
    'step.move':
      'The OS moves P (in kernel mode): it copies {size} units from {from} to {to} and loads the base register with {to}. No program address changes: P does not notice.',
    'step.moveOne':
      'The OS moves P (in kernel mode): it copies {size} unit from {from} to {to} and loads the base register with {to}. No program address changes: P does not notice.',
    'step.sameBase': 'The base register already holds {base}, so nothing moves.',
    'diagram.label':
      'Physical memory from 0 to 999: the operating system, process P from base to base + limit − 1, and process Q. A marker shows the translated address.',
    'mem.os': 'OS',
    'mem.p': 'P',
    'mem.q': 'Q',
    'dp.title': 'Translation hardware',
    'dp.logical': 'Logical (from CPU)',
    'dp.limit': 'Limit register',
    'dp.base': 'Base register',
    'dp.physical': 'Physical (to memory)',
    'dp.none': '—',
    'dp.trap': 'TRAP',
    'mem.attempted':
      'Dashed line: without the check, base + logical = {p} would have reached memory that P does not own.',
    'mem.attemptedOut':
      'Without the check, base + logical = {p} would point past the end of physical memory.',
    'st.ok': 'Legal accesses',
    'st.traps': 'Traps',
    'st.moves': 'Process moves',
    'preset.label': 'Examples',
    'in.base': 'Base register (initial)',
    'in.limit': 'Limit register',
    'in.ops':
      'Accesses (max {max}): logical addresses and “base N” moves, e.g. 0, 150, 200, base 600, 50',
    'in.apply': 'Apply',
  },
  'zh-TW': {
    'step.start':
      '行程 P 擁有實體位址 {base} 到 {end}：核心把基底暫存器設成 {base}、界限暫存器設成 {limit}。作業系統在記憶體最底部，另一個行程 Q 在最上方。P 永遠只使用從 0 開始的邏輯位址。',
    'step.done': '沒有更多操作了。',
    'step.issue': 'P 發出邏輯位址 {a}（一次載入、儲存或指令擷取）。',
    'step.compareOk': 'MMU 把 {a} 與界限暫存器（{limit}）比較：{a} < {limit}，所以位址合法。',
    'step.compareBad':
      'MMU 把 {a} 與界限暫存器（{limit}）比較：{a} ≥ {limit}，所以位址超出 P 的空間。',
    'step.ok':
      '重定位：實體位址 = base + 邏輯位址 = {base} + {a} = {p}。這次存取送到記憶體；P 從頭到尾沒看到 base。',
    'step.trap':
      '定址錯誤：硬體在碰到記憶體之前就陷入核心。Q 與作業系統因此受到保護，因為沒有任何位址能越過大小檢查；核心通常會終止 P。',
    'step.move':
      '作業系統（在核心模式下）搬移 P：把 {size} 個單位從 {from} 複製到 {to}，並把基底暫存器載入 {to}。程式中的位址完全不變：P 毫無感覺。',
    'step.moveOne':
      '作業系統（在核心模式下）搬移 P：把 {size} 個單位從 {from} 複製到 {to}，並把基底暫存器載入 {to}。程式中的位址完全不變：P 毫無感覺。',
    'step.sameBase': '基底暫存器已經是 {base}，所以什麼也不用搬。',
    'diagram.label':
      '從 0 到 999 的實體記憶體：作業系統、從 base 到 base + limit − 1 的行程 P，以及行程 Q。標記顯示轉換後的位址。',
    'mem.os': 'OS',
    'mem.p': 'P',
    'mem.q': 'Q',
    'dp.title': '位址轉換硬體',
    'dp.logical': '邏輯位址（來自 CPU）',
    'dp.limit': '界限暫存器',
    'dp.base': '基底暫存器',
    'dp.physical': '實體位址（送往記憶體）',
    'dp.none': '—',
    'dp.trap': 'TRAP',
    'mem.attempted': '虛線：若沒有檢查，base + 邏輯位址 = {p} 會碰到不屬於 P 的記憶體。',
    'mem.attemptedOut': '若沒有檢查，base + 邏輯位址 = {p} 會超出實體記憶體的範圍。',
    'st.ok': '合法存取',
    'st.traps': 'Trap 次數',
    'st.moves': '行程搬移次數',
    'preset.label': '範例',
    'in.base': '基底暫存器（初始值）',
    'in.limit': '界限暫存器',
    'in.ops': '存取（最多 {max} 個）：邏輯位址與「base N」搬移，例如 0, 150, 200, base 600, 50',
    'in.apply': '套用',
  },
});

export type StringKey = keyof (typeof strings)['en'];
