import type { Localized } from '@/i18n/locales';

export type Mode = 'compile' | 'load' | 'exec';
export const MODES: readonly Mode[] = ['compile', 'load', 'exec'];
export type BoxId = 'source' | 'object' | 'memory' | 'cpu';
export const BOXES: readonly BoxId[] = ['source', 'object', 'memory', 'cpu'];

/** The address the compiler assumes when it must emit absolute code. */
export const ASSUMED_BASE = 1000;
/** Offset of variable x inside the module. */
export const OFFSET = 14;
export const LOAD_BASES = [1000, 2000] as const;

export interface Binding {
  /** What each box shows for the instruction LOAD x. */
  values: Record<BoxId, string>;
  /** Physical address the CPU finally accesses. */
  physical: number;
  /** Where x really is in memory. */
  actual: number;
  ok: boolean;
}

export function bind(mode: Mode, loadBase: number): Binding {
  const actual = loadBase + OFFSET;
  switch (mode) {
    case 'compile':
      return {
        values: {
          source: 'LOAD x',
          object: `LOAD ${ASSUMED_BASE + OFFSET}`,
          memory: `LOAD ${ASSUMED_BASE + OFFSET}`,
          cpu: String(ASSUMED_BASE + OFFSET),
        },
        physical: ASSUMED_BASE + OFFSET,
        actual,
        ok: ASSUMED_BASE + OFFSET === actual,
      };
    case 'load':
      return {
        values: {
          source: 'LOAD x',
          object: `LOAD +${OFFSET}`,
          memory: `LOAD ${actual}`,
          cpu: String(actual),
        },
        physical: actual,
        actual,
        ok: true,
      };
    case 'exec':
      return {
        values: {
          source: 'LOAD x',
          object: `LOAD ${OFFSET}`,
          memory: `LOAD ${OFFSET}`,
          cpu: `${OFFSET} + ${loadBase} = ${actual}`,
        },
        physical: actual,
        actual,
        ok: true,
      };
  }
}

export interface Box {
  id: BoxId;
  name: Localized;
}

export const BOX_NAMES: Record<BoxId, Localized> = {
  source: { en: 'Source', 'zh-TW': '原始碼' },
  object: { en: 'Object file (disk)', 'zh-TW': '目的檔（磁碟）' },
  memory: { en: 'Memory image', 'zh-TW': '記憶體映像' },
  cpu: { en: 'Bus address', 'zh-TW': '匯流排位址' },
};

/** Explanations for every (mode, box) pair. */
export const TEXT: Record<Mode, Record<BoxId, Localized>> = {
  compile: {
    source: {
      en: 'The program refers to the variable by name, x. Names are symbolic; no address exists yet.',
      'zh-TW': '程式用名稱 x 來指稱變數。名稱是符號，此時還沒有任何位址。',
    },
    object: {
      en: 'The compiler already knows where the program will be loaded (here 1000), so it writes the absolute address 1014 into the instruction. The file is only correct if the process starts at exactly that address.',
      'zh-TW':
        '編譯器事先就知道程式會載入哪裡（這裡是 1000），所以把絕對位址 1014 寫進指令。這個檔案只有在行程剛好從那個位址開始時才是正確的。',
    },
    memory: {
      en: 'The loader copies the image unchanged. If the memory at the assumed start is not free, the program cannot run until it is recompiled for another address.',
      'zh-TW':
        '載入器原封不動地複製映像。若假設的起點記憶體已被占用，程式就必須針對另一個位址重新編譯才能執行。',
    },
    cpu: {
      en: 'The CPU puts 1014 on the bus. With a different load address the variable is elsewhere, so the program reads the wrong location.',
      'zh-TW': 'CPU 把 1014 放到匯流排上。若載入位址不同，變數就在別處，程式會讀到錯誤的位置。',
    },
  },
  load: {
    source: {
      en: 'Still the symbolic name x. The compiler does not know the final address.',
      'zh-TW': '仍然是符號名稱 x。編譯器不知道最終的位址。',
    },
    object: {
      en: 'The compiler emits relocatable code: addresses are offsets from the start of the module (+14), and the object file lists which fields need fixing.',
      'zh-TW':
        '編譯器產生可重定位的程式碼：位址是相對於模組開頭的位移（+14），目的檔還會列出哪些欄位需要修正。',
    },
    memory: {
      en: 'The loader adds the actual start address to every listed field while it copies the image: 14 becomes base + 14. After loading, the image holds real physical addresses.',
      'zh-TW':
        '載入器在複製映像時，把實際的起始位址加到每個列出的欄位：14 變成 base + 14。載入完成後，映像中放的是真正的實體位址。',
    },
    cpu: {
      en: 'The CPU uses the physical address directly; no hardware translation is needed. But the image cannot be moved while it runs: it would have to be loaded (relocated) again.',
      'zh-TW':
        'CPU 直接使用實體位址，不需要硬體轉換。但映像在執行時不能搬移：必須重新載入（重新重定位）。',
    },
  },
  exec: {
    source: {
      en: 'Still the symbolic name x, and the same source as in the other modes: the binding time is chosen by the toolchain and the OS, not by the program.',
      'zh-TW':
        '仍然是符號名稱 x，原始碼與其他時期完全相同：綁定時期是由工具鏈與作業系統決定的，不是程式決定的。',
    },
    object: {
      en: 'The compiler (and linker) generate logical addresses starting from 0. They never depend on where the process will be placed.',
      'zh-TW': '編譯器（與連結器）產生從 0 開始的邏輯位址，完全不依賴行程會放在哪裡。',
    },
    memory: {
      en: 'The loader copies the image as is; it still contains logical addresses. Binding is delayed until the instruction actually runs.',
      'zh-TW': '載入器照原樣複製映像，裡面仍是邏輯位址。綁定被延後到指令真正執行的時候。',
    },
    cpu: {
      en: 'The CPU issues logical address 14; on every reference the MMU adds the base (relocation) register: 14 + base. Because the base is a register, the OS can move the process and just change it. Modern systems all bind at execution time (with paging rather than a single base register; see Address Spaces and the MMU).',
      'zh-TW':
        'CPU 發出的是邏輯位址 14；每次參照時，MMU 都把基底（重定位）暫存器加上去：14 + base。因為基底是暫存器，作業系統搬移行程時只要改它就行。現代系統都在執行時期綁定（用的是 paging，而不是單一基底暫存器；見「位址空間與 MMU」）。',
    },
  },
};

export interface Facts {
  movable: Localized;
  hardware: Localized;
  recompile: Localized;
  who: Localized;
}

export const FACTS: Record<Mode, Facts> = {
  compile: {
    who: { en: 'Compiler', 'zh-TW': '編譯器' },
    movable: { en: 'No: the address is fixed in the code', 'zh-TW': '不行：位址寫死在程式碼裡' },
    hardware: { en: 'None', 'zh-TW': '不需要' },
    recompile: {
      en: 'Needed whenever the start address changes',
      'zh-TW': '起始位址一改就要重新編譯',
    },
  },
  load: {
    who: { en: 'Loader', 'zh-TW': '載入器' },
    movable: { en: 'Only by reloading it', 'zh-TW': '只能靠重新載入' },
    hardware: { en: 'None', 'zh-TW': '不需要' },
    recompile: { en: 'Not needed; the loader relocates', 'zh-TW': '不需要；由載入器重定位' },
  },
  exec: {
    who: { en: 'MMU hardware, at every access', 'zh-TW': 'MMU 硬體，每次存取時' },
    movable: {
      en: 'Yes: copy it and change the base register',
      'zh-TW': '可以：複製過去再改基底暫存器',
    },
    hardware: {
      en: 'Required (base/limit, paging, …)',
      'zh-TW': '需要（基底／界限暫存器、paging……）',
    },
    recompile: { en: 'Not needed', 'zh-TW': '不需要' },
  },
};
