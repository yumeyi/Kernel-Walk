import type { Localized } from '@/i18n/locales';
import type { StringKey } from './strings';

export type Group = 'emulation' | 'jvm';
export const GROUPS: Group[] = ['emulation', 'jvm'];

export interface Item {
  id: string;
  group: Group;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  name: Localized;
  sub: Localized;
  a: Localized;
  b: Localized;
  c: Localized;
  /** Field titles when the group's do not fit this box. */
  labels?: [StringKey, StringKey, StringKey];
}

/**
 * Fields — emulation: how it works / examples / trade-off. jvm: what it does / compared with an OS /
 * keep in mind. Items with `labels` use their own titles.
 */
export const ITEMS: Item[] = [
  // --------------------------------------------------------- emulation
  {
    id: 'vs',
    group: 'emulation',
    tone: 'accent',
    name: { en: 'Emulation vs virtualization', 'zh-TW': '模擬與虛擬化' },
    sub: { en: 'same instruction set, or a different one?', 'zh-TW': '指令集相同，還是不同？' },
    a: {
      en: 'Virtualization runs a guest whose instruction set matches the host’s, so almost all instructions execute natively. Emulation runs code written for a *different* CPU (or device) by reproducing its behavior in software.',
      'zh-TW':
        '虛擬化執行的客體指令集與主機相同，所以幾乎所有指令都以原生方式執行。模擬則是以軟體重現另一種 CPU（或裝置）的行為，來執行為它寫的程式碼。',
    },
    b: {
      en: 'x86 guest on x86 host: virtualization (KVM). ARM program on an x86 PC, or a retro console game on a laptop: emulation.',
      'zh-TW':
        'x86 客體在 x86 主機上：虛擬化（KVM）。ARM 程式在 x86 電腦上，或老遊戲機的遊戲在筆電上：模擬。',
    },
    c: {
      en: 'Emulation is more flexible but slower, because every foreign instruction has to be interpreted or translated.',
      'zh-TW': '模擬比較有彈性，但比較慢，因為每條外來指令都必須被直譯或翻譯。',
    },
  },
  {
    id: 'interp',
    group: 'emulation',
    tone: 'muted',
    name: { en: 'Interpretation', 'zh-TW': '直譯' },
    sub: { en: 'fetch, decode, execute in software', 'zh-TW': '在軟體中取指、解碼、執行' },
    a: {
      en: 'A loop reads each guest instruction, decodes it and performs its effect on a software model of the guest CPU’s registers and memory.',
      'zh-TW':
        '一個迴圈讀取每條客體指令、解碼，並在客體 CPU 的暫存器與記憶體的軟體模型上執行它的效果。',
    },
    b: {
      en: 'Simple emulators and debuggers, early game-console emulators, interpreters inside many virtual machines.',
      'zh-TW': '簡單的模擬器與除錯器、早期的遊戲機模擬器，以及許多虛擬機器內的直譯器。',
    },
    c: {
      en: 'Easy to write, portable and exact, but typically tens of times slower than native execution, because each instruction costs many host instructions.',
      'zh-TW': '容易撰寫、可攜且精確，但通常比原生執行慢數十倍，因為每條指令要花許多條主機指令。',
    },
  },
  {
    id: 'dbt',
    group: 'emulation',
    tone: 'ok',
    name: { en: 'Dynamic binary translation', 'zh-TW': '動態二進位翻譯' },
    sub: { en: 'translate blocks once, run them fast', 'zh-TW': '區塊只翻譯一次，之後快速執行' },
    a: {
      en: 'The emulator translates blocks of guest code into host machine code on the fly and caches them, so a hot loop is translated once and then runs at host speed. It is the technique of the binary-translation lesson applied across instruction sets.',
      'zh-TW':
        '模擬器即時把客體程式碼的區塊翻譯成主機機器碼並快取起來，所以熱門迴圈只翻譯一次，之後以主機速度執行。這就是二進位翻譯那一課的技術，只是跨越了指令集。',
    },
    b: {
      en: 'QEMU’s Tiny Code Generator (TCG) when it emulates another architecture; many console and PC emulators.',
      'zh-TW': 'QEMU 在模擬另一種架構時使用的 Tiny Code Generator（TCG）；許多遊戲機與電腦模擬器。',
    },
    c: {
      en: 'Within a small factor of native speed for compute-heavy code. Needs to handle self-modifying code, different memory models and exact flags, which makes it intricate.',
      'zh-TW':
        '對運算密集的程式碼，速度在原生速度的幾倍之內。必須處理自我修改的程式碼、不同的記憶體模型與精確的旗標，所以相當複雜。',
    },
  },
  {
    id: 'rosetta',
    group: 'emulation',
    tone: 'warn',
    name: { en: 'Ahead-of-time translation (Rosetta 2)', 'zh-TW': '事先翻譯（Rosetta 2）' },
    sub: { en: 'translate when installed, JIT the rest', 'zh-TW': '安裝時翻譯，其餘用 JIT' },
    a: {
      en: 'Translate the whole program once, ahead of time (when it is installed or first launched), and save the result; fall back to just-in-time translation only for code generated at run time.',
      'zh-TW':
        '事先（安裝或第一次啟動時）把整個程式翻譯一次並存下結果；只有執行時才產生的程式碼，才退回使用即時（JIT）翻譯。',
    },
    b: {
      en: 'Apple’s Rosetta 2 runs x86-64 Mac applications on Apple Silicon (since 2020); the original Rosetta (2006), a dynamic translator rather than an ahead-of-time one, ran PowerPC applications on Intel Macs.',
      'zh-TW':
        'Apple 的 Rosetta 2 讓 x86-64 的 Mac 應用程式在 Apple Silicon 上執行（自 2020 年起）；最早的 Rosetta（2006）則是動態翻譯器，不是事先翻譯，讓 PowerPC 應用程式在 Intel Mac 上執行。',
    },
    c: {
      en: 'Fast start-up after the first translation and good speed, helped by hardware that can follow x86’s stricter memory ordering. Rosetta 2 does not run kernel extensions or virtual-machine software that virtualizes x86-64 computers; it translates AVX and AVX2 instructions only since macOS 15, and AVX-512 not at all.',
      'zh-TW':
        '第一次翻譯之後啟動很快，速度也好；還得益於能遵守 x86 較嚴格記憶體順序的硬體。Rosetta 2 不能執行核心擴充，也不能執行虛擬化 x86-64 電腦的虛擬機器軟體；AVX 與 AVX2 指令到 macOS 15 才能翻譯，AVX-512 則完全不支援。',
    },
  },
  {
    id: 'usermode',
    group: 'emulation',
    tone: 'accent',
    name: { en: 'User-mode vs full-system emulation', 'zh-TW': '使用者模式與全系統模擬' },
    sub: {
      en: 'translate just the program, or the whole machine',
      'zh-TW': '只翻譯程式，還是整台機器',
    },
    a: {
      en: 'User-mode emulation translates one program’s instructions and maps its system calls onto the host kernel. Full-system emulation also emulates the MMU, interrupts and devices, so a whole foreign operating system can boot.',
      'zh-TW':
        '使用者模式模擬只翻譯一個程式的指令，並把它的系統呼叫對應到主機核心。全系統模擬還要模擬 MMU、中斷與裝置，所以能開機執行整個外來的作業系統。',
    },
    b: {
      en: 'QEMU’s `qemu-aarch64` runs a single ARM64 Linux binary on x86; `qemu-system-aarch64` boots a full ARM64 machine.',
      'zh-TW':
        'QEMU 的 `qemu-aarch64` 在 x86 上執行單一 ARM64 的 Linux 執行檔；`qemu-system-aarch64` 則啟動一整台 ARM64 機器。',
    },
    c: {
      en: 'User mode is lighter but only works when the host and guest kernels offer compatible system calls; full-system is general but needs more emulation.',
      'zh-TW':
        '使用者模式較輕量，但只在主機與客體核心提供相容的系統呼叫時才行得通；全系統模擬較通用，但需要模擬更多東西。',
    },
  },
  // -------------------------------------------------------------- jvm
  {
    id: 'bytecode',
    group: 'jvm',
    tone: 'accent',
    name: { en: 'Bytecode', 'zh-TW': 'Bytecode' },
    sub: { en: 'one program for every host', 'zh-TW': '一份程式，適用所有主機' },
    a: {
      en: 'The Java compiler turns source into class files of bytecode — instructions for an abstract stack machine, the JVM. The same file runs wherever a JVM exists.',
      'zh-TW':
        'Java 編譯器把原始碼變成含 bytecode 的 class 檔——給一台抽象 stack 機器（JVM）的指令。同一個檔案在任何有 JVM 的地方都能執行。',
    },
    b: {
      en: 'An application virtual machine is a process-level VM: it virtualizes the *runtime environment*, not a whole computer, and defines its own instruction set, memory model and library interface.',
      'zh-TW':
        '應用程式虛擬機器是行程層級的 VM：它虛擬化的是*執行環境*，而不是整台電腦，並自行定義指令集、記憶體模型與函式庫介面。',
    },
    c: {
      en: 'Other languages target it too (Kotlin, Scala, Clojure). .NET’s CLR works the same way with its own intermediate language.',
      'zh-TW':
        '其他語言也以它為目標（Kotlin、Scala、Clojure）。.NET 的 CLR 以自己的中介語言，採用同樣的做法。',
    },
  },
  {
    id: 'loader',
    group: 'jvm',
    tone: 'ok',
    name: { en: 'Class loading and linking', 'zh-TW': '類別載入與連結' },
    sub: { en: 'load on demand, in stages', 'zh-TW': '依需求分階段載入' },
    a: {
      en: 'Class loaders find class files (from the file system, a JAR, the network), load them on first use, and link them: verify, prepare static storage and resolve references.',
      'zh-TW':
        'class loader 尋找 class 檔（來自檔案系統、JAR、網路），在第一次使用時載入，並加以連結：驗證、準備靜態儲存區並解析參照。',
    },
    b: {
      en: 'Like the OS’s dynamic loader and linker (see the linking and loading lesson), but with loaders arranged in a hierarchy (bootstrap, platform, application) and names kept per loader, which gives a form of isolation between components.',
      'zh-TW':
        '像作業系統的動態載入器與連結器（見連結與載入那一課），但 loader 排成階層（bootstrap、platform、application），名稱以每個 loader 各自保存，這提供了元件之間某種形式的隔離。',
    },
    c: {
      en: 'Lazy loading keeps start-up fast; custom loaders enable plug-ins and application servers.',
      'zh-TW': '延遲載入讓啟動很快；自訂的 loader 能支援外掛與應用程式伺服器。',
    },
  },
  {
    id: 'verifier',
    group: 'jvm',
    tone: 'warn',
    name: { en: 'Bytecode verifier', 'zh-TW': 'Bytecode 驗證器' },
    sub: { en: 'safety checked before running', 'zh-TW': '執行之前先檢查安全性' },
    a: {
      en: 'Before a class runs, the verifier checks that its bytecode obeys the rules: types match, the stack is used consistently, jumps stay inside the method, and field and method accesses are well formed. (Access rules such as private are enforced when references are resolved during linking.)',
      'zh-TW':
        '類別執行之前，驗證器檢查它的 bytecode 是否遵守規則：型別相符、stack 使用一致、跳躍留在方法內部，以及欄位與方法的存取格式正確。（private 這類存取規則是在連結時解析參照才檢查的。）',
    },
    b: {
      en: 'An example of language-based protection: safety comes from the language runtime, not from the hardware’s memory protection. Verified code cannot forge a pointer, and the runtime checks every array index, so an out-of-range write throws `ArrayIndexOutOfBoundsException` instead of overwriting the stack as in the buffer-overflow lesson. Type safety (the verifier) and bounds checks (at run time) work together.',
      'zh-TW':
        '這是以語言為基礎的保護的一個例子：安全來自語言的執行環境，而不是硬體的記憶體保護。通過驗證的程式碼無法偽造指標，而執行環境會檢查每一次陣列索引，所以越界寫入會丟出 `ArrayIndexOutOfBoundsException`，而不會像緩衝區溢位那一課一樣蓋掉 stack。型別安全（驗證器）與邊界檢查（執行時期）相輔相成。',
    },
    c: {
      en: 'The JVM and native libraries it calls (JNI) are still ordinary programs with ordinary bugs. Java’s Security Manager sandbox for untrusted code was deprecated for removal in Java 17 and permanently disabled in Java 24.',
      'zh-TW':
        'JVM 與它呼叫的原生函式庫（JNI）仍是帶有一般漏洞的一般程式。Java 用來限制不受信任程式碼的 Security Manager 沙箱，已在 Java 17 被標為預定移除，並自 Java 24 起永久停用。',
    },
  },
  {
    id: 'jit',
    group: 'jvm',
    tone: 'accent',
    name: { en: 'Interpreter and JIT compiler', 'zh-TW': '直譯器與 JIT 編譯器' },
    // the second field compares the JIT with binary translation, not with an OS
    labels: ['detail.what', 'detail.vsEmulation', 'detail.note'],
    sub: { en: 'start interpreting, compile what is hot', 'zh-TW': '先直譯，把熱門的部分編譯' },
    a: {
      en: 'The JVM starts by interpreting bytecode, counts how often methods and loops run, and compiles the hot ones to native machine code at run time (just-in-time compilation). HotSpot has tiers: a fast C1 compiler first, then the optimizing C2 for the hottest code.',
      'zh-TW':
        'JVM 一開始直譯 bytecode，統計方法與迴圈執行的頻率，並在執行時把熱門的編譯成原生機器碼（即時編譯）。HotSpot 有多個層級：先是快速的 C1 編譯器，最熱門的程式碼再交給會做最佳化的 C2。',
    },
    b: {
      en: 'Dynamic binary translation again, but from bytecode: translate once, cache, run fast. Profile information lets it inline and speculate, and it can “deoptimize” back to the interpreter if an assumption fails.',
      'zh-TW':
        '又是動態二進位翻譯，只是來源是 bytecode：翻譯一次、快取、快速執行。profiling 資訊讓它能內嵌與推測，而假設失敗時還能「去最佳化」退回直譯器。',
    },
    c: {
      en: 'Programs are slow at first and speed up (“warm-up”). Ahead-of-time compilation (GraalVM Native Image) trades peak speed for fast start-up.',
      'zh-TW':
        '程式一開始較慢，之後才變快（「暖機」）。事先編譯（GraalVM Native Image）以尖峰速度換取快速啟動。',
    },
  },
  {
    id: 'gc',
    group: 'jvm',
    tone: 'muted',
    name: { en: 'Garbage collection', 'zh-TW': '垃圾回收' },
    sub: { en: 'the runtime manages memory', 'zh-TW': '由執行環境管理記憶體' },
    a: {
      en: 'Objects live on a heap managed by the JVM. A garbage collector finds objects that are no longer reachable and reclaims them, so programs never free memory by hand.',
      'zh-TW':
        '物件放在由 JVM 管理的 heap 上。垃圾回收器找出不再被存取到的物件並回收，所以程式不必手動釋放記憶體。',
    },
    b: {
      en: 'It plays the role of malloc/free and removes use-after-free and double-free bugs. The JVM itself still asks the OS for memory pages and relies on virtual memory, like any process.',
      'zh-TW':
        '它扮演 malloc/free 的角色，並消除 use-after-free 與 double-free 這類錯誤。JVM 自己仍像任何行程一樣，向作業系統要記憶體 page（分頁）並倚賴虛擬記憶體。',
    },
    c: {
      en: 'Collections cost time and memory: pauses, heap sizing and the interaction with the OS (swapping a heap is disastrous) matter for performance.',
      'zh-TW':
        '回收要花時間與記憶體：暫停、heap 大小，以及與作業系統的互動（把 heap 交換出去會是災難）對效能都很重要。',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'qemu',
    question: {
      en: 'How does QEMU run an ARM program on an x86 PC at a usable speed?',
      'zh-TW': 'QEMU 如何讓 ARM 程式在 x86 電腦上以堪用的速度執行？',
    },
    group: 'emulation',
    select: 'dbt',
  },
  {
    id: 'verify',
    question: {
      en: 'Why can Java code not overflow a buffer like C code can?',
      'zh-TW': '為什麼 Java 程式碼不會像 C 程式碼那樣讓緩衝區溢位？',
    },
    group: 'jvm',
    select: 'verifier',
  },
  {
    id: 'warmup',
    question: {
      en: 'Why does a Java program get faster after it has been running for a while?',
      'zh-TW': '為什麼 Java 程式執行一陣子之後會變快？',
    },
    group: 'jvm',
    select: 'jit',
  },
];
