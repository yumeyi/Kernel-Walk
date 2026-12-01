import type { Localized } from '@/i18n/locales';

export type Mode = 'bus' | 'regs' | 'addr';
export const MODES: readonly Mode[] = ['bus', 'regs', 'addr'];

export interface Node {
  id: string;
  mode: Mode;
  x: number;
  y: number;
  w: number;
  h: number;
  name: Localized;
  what: Localized;
  how: Localized;
  watch: Localized;
}

export interface Edge {
  id: string;
  mode: Mode;
  from: string;
  to: string;
  label: Localized;
  /** Perpendicular offset so a pair of opposite arrows does not overlap (same sign for both). */
  off?: number;
}

export const NODE_W = 170;
export const NODE_H = 60;
export const VIEW = { w: 640, h: 380 };

const L = (en: string, zh: string): Localized => ({ en, 'zh-TW': zh });

const n = (
  mode: Mode,
  id: string,
  x: number,
  y: number,
  name: Localized,
  what: Localized,
  how: Localized,
  watch: Localized,
): Node => ({ id, mode, x, y, w: NODE_W, h: NODE_H, name, what, how, watch });

const e = (mode: Mode, id: string, from: string, to: string, label: Localized): Edge => ({
  id,
  mode,
  from,
  to,
  label,
});

export const NODES: Node[] = [
  // ── Mode "bus": from CPU to device ────────────────────────────────────────────────
  n(
    'bus',
    'b-cpu',
    20,
    30,
    L('CPU', 'CPU'),
    L(
      'The processor that runs the driver code. It never talks to a disk or a network card directly; it only reads and writes addresses.',
      '執行驅動程式碼的處理器。它不會直接和磁碟或網路卡溝通，只會讀寫位址。',
    ),
    L(
      'A load, a store or (on x86) an IN/OUT instruction leaves the CPU and travels over the bus. Whichever component recognizes the address answers.',
      'load、store 或（x86 上的）IN/OUT 指令離開 CPU 後經由匯流排傳送，認得該位址的元件就會回應。',
    ),
    L(
      'To the CPU, “talking to a device” is only a memory-like access with side effects.',
      '對 CPU 而言，「和裝置溝通」只是一次帶有副作用、類似記憶體的存取。',
    ),
  ),
  n(
    'bus',
    'b-bus',
    235,
    30,
    L('System bus / interconnect', '系統匯流排／互連'),
    L(
      'The set of wires and protocol that carries addresses, data and control signals between the CPU, memory and I/O controllers.',
      '在 CPU、記憶體與 I/O 控制器之間傳送位址、資料與控制訊號的線路與協定。',
    ),
    L(
      'Old PCI was a shared parallel bus. Today PCI Express is a set of point-to-point serial links (lanes) joined by switches, but software still sees the PCI-style configuration space and addresses.',
      // term-ok: point-to-point interconnect
      '早期的 PCI 是共用的平行匯流排；現在的 PCI Express 是由交換器連接的點對點序列連結（lane），但軟體看到的仍是 PCI 風格的設定空間與位址。',
    ),
    L(
      'Slow devices hang off further buses (USB, SATA) behind a bridge or controller; the hierarchy keeps fast and slow traffic apart.',
      '慢速裝置掛在橋接器或控制器後面的其他匯流排（USB、SATA）上；階層式結構讓快、慢流量彼此隔開。',
    ),
  ),
  n(
    'bus',
    'b-mem',
    450,
    30,
    L('Main memory', '主記憶體'),
    L(
      'The RAM that holds code and data, including the buffers the controller reads from or writes to.',
      '存放程式碼與資料的 RAM，包括控制器要讀出或寫入的緩衝區。',
    ),
    L(
      'The CPU reaches it through the memory controller; I/O controllers with DMA also reach it, so the two can move data without the CPU copying every word.',
      'CPU 經由記憶體控制器存取它；具有 DMA 的 I/O 控制器也能存取，因此不必由 CPU 搬每一個字。',
    ),
    L(
      'This picture is simplified: real machines connect memory over a dedicated memory bus and the I/O interconnect meets it through the memory controller or a root complex.',
      '這張圖是簡化版：實際機器以專用記憶體匯流排連接記憶體，I/O 互連則經由記憶體控制器或 root complex 與它相接。',
    ),
  ),
  n(
    'bus',
    'b-ctrl',
    235,
    160,
    L('Device controller', '裝置控制器'),
    L(
      'The electronics that operate a port, a bus or a device: a chip or a card (a host adapter) that understands the device’s wire protocol and offers the CPU a small set of registers.',
      '負責操作埠、匯流排或裝置的電子線路：一顆晶片或一張卡（主機配接器），懂得裝置的傳輸協定，並向 CPU 提供一小組暫存器。',
    ),
    L(
      'The driver writes commands into the controller’s registers; the controller does the device-specific work and reports back through a status register and an interrupt.',
      '驅動程式把命令寫進控制器的暫存器；控制器做完與裝置有關的工作，再透過狀態暫存器與中斷回報。',
    ),
    L(
      'Some controllers are simple (a serial port); some are complex computers themselves (a disk or NVMe controller with its own firmware and cache).',
      '有些控制器很簡單（序列埠）；有些本身就是複雜的電腦（有自己韌體與快取的磁碟或 NVMe 控制器）。',
    ),
  ),
  n(
    'bus',
    'b-irq',
    20,
    160,
    L('Interrupt line', '中斷線'),
    L(
      'The signal path by which a controller tells the CPU that something finished or needs attention.',
      '控制器用來通知 CPU「有事完成了」或「需要處理」的訊號路徑。',
    ),
    L(
      'Legacy devices raise a pin read by an interrupt controller; PCI Express devices send a message-signaled interrupt (MSI/MSI-X), which is a write to a special address. See the interrupts lesson.',
      '傳統裝置拉起一條由中斷控制器讀取的接腳；PCI Express 裝置則送出訊息式中斷（MSI/MSI-X），本質上是對特殊位址的一次寫入。見中斷那一課。',
    ),
    L(
      'It carries only “something happened”; the data and the details are in the controller’s registers.',
      '它只傳達「有事發生了」；資料與細節都在控制器的暫存器裡。',
    ),
  ),
  n(
    'bus',
    'b-cable',
    235,
    290,
    L('Device bus / cable', '裝置匯流排／連接線'),
    L(
      'The link between the controller and the device itself: a SATA cable, a USB port, an Ethernet link, or the flash channels inside an SSD.',
      '控制器與裝置本體之間的連結：SATA 連接線、USB 埠、乙太網路連線，或 SSD 內的快閃通道。',
    ),
    L(
      'It has its own protocol and speed, independent of the CPU’s bus; the controller translates between the two.',
      '它有自己的協定與速度，和 CPU 的匯流排無關；由控制器在兩者之間轉譯。',
    ),
    L(
      'A shared topology (an SCSI daisy chain or a USB hub tree) puts several devices behind one controller link, so each device needs an address on it.',
      '共用拓撲（例如 SCSI 菊鍊或 USB hub 樹狀結構）讓多個裝置共用控制器後方的連結，所以每個裝置在上面都需要一個位址。',
    ),
  ),
  n(
    'bus',
    'b-dev',
    450,
    290,
    L('Device', '裝置'),
    L(
      'The disk, keyboard, display or network card that actually does something in the physical world.',
      '真正在實體世界做事的磁碟、鍵盤、顯示器或網路卡。',
    ),
    L(
      'The OS never sees its mechanics: it sees only the controller’s registers and a driver that knows what to write into them.',
      '作業系統看不到它的機械細節：只看得到控制器的暫存器，以及知道該寫什麼進去的驅動程式。',
    ),
    L(
      'Devices differ enormously in speed, from a keyboard (bytes per second) to NVMe storage (gigabytes per second); that is why the OS needs a uniform driver layer.',
      '裝置的速度差異極大，從鍵盤（每秒數個位元組）到 NVMe 儲存（每秒數 GB）；所以作業系統需要統一的驅動程式層。',
    ),
  ),

  // ── Mode "regs": the controller's registers and the handshake ──────────────────────
  n(
    'regs',
    'r-driver',
    20,
    160,
    L('Device driver (CPU)', '裝置驅動程式（CPU）'),
    L(
      'Kernel code that knows one controller’s register layout and the order in which to use the registers.',
      '認得某個控制器的暫存器配置，以及使用順序的核心程式碼。',
    ),
    L(
      'To send a byte, it waits until the controller is not busy, writes the byte to data-out, sets the write and command-ready bits in control, and waits for completion (by polling or by interrupt).',
      '要送出一個位元組時，它先等控制器不忙，把位元組寫進 data-out，在控制暫存器設定寫入與 command-ready 位元，再等完成（以輪詢或中斷）。',
    ),
    L(
      'The handshake is a protocol: skipping the “not busy” check overwrites data the controller has not consumed yet.',
      '交握是一套協定：略過「不忙」的檢查，就會蓋掉控制器還沒取走的資料。',
    ),
  ),
  n(
    'regs',
    'r-status',
    235,
    10,
    L('Status register', '狀態暫存器'),
    L(
      'Read by the host. Bits tell whether a command is finished, whether a byte is ready to be read from data-in, and whether an error occurred.',
      '由主機讀取。各位元表示命令是否完成、data-in 是否有位元組可讀，以及是否發生錯誤。',
    ),
    L(
      'A driver that polls reads this register in a loop until the busy bit clears; a driver that uses interrupts reads it in the interrupt handler to find out why the interrupt came.',
      '採輪詢的驅動程式會在迴圈中讀這個暫存器，直到 busy 位元清除；採中斷的驅動程式則在 ISR（interrupt service routine，中斷處理常式）裡讀它，以得知中斷的原因。',
    ),
    L(
      'Reading a status register can itself have a side effect: some controllers clear their error or interrupt bits when it is read.',
      '讀取狀態暫存器本身可能有副作用：有些控制器在被讀取時會清除錯誤或中斷位元。',
    ),
  ),
  n(
    'regs',
    'r-control',
    235,
    110,
    L('Control register', '控制暫存器'),
    L(
      'Written by the host to start a command or to change the device mode: for example the command-ready bit, a read/write select, or the baud rate of a serial port.',
      '由主機寫入，用來啟動命令或改變裝置模式：例如 command-ready 位元、讀／寫選擇，或序列埠的鮑率。',
    ),
    L(
      'Setting the “go” bit is the last step of the handshake; the controller notices it, sets busy and starts working.',
      '設定「開始」位元是交握的最後一步；控制器發現後會設定 busy 並開始工作。',
    ),
    L(
      'Bit layouts are device-specific and documented in the controller’s datasheet; a driver is mostly the careful use of such tables.',
      '位元配置因裝置而異，記載在控制器的資料手冊裡；驅動程式的大部分工作就是小心地運用這類表格。',
    ),
  ),
  n(
    'regs',
    'r-dout',
    235,
    210,
    L('Data-out register', 'Data-out 暫存器'),
    L(
      'Written by the host: the byte or word that the device should output (to a screen, a wire, a disk).',
      '由主機寫入：裝置要輸出的位元組或字（輸出到螢幕、線路、磁碟）。',
    ),
    L(
      'The driver writes it only while the controller is not busy; the controller then copies the value out and clears its command-ready bit.',
      '驅動程式只在控制器不忙時寫入；控制器接著把值取走，並清除 command-ready 位元。',
    ),
    L(
      'Typically one to four bytes wide, sometimes backed by a small FIFO; bulk data does not go through it but through DMA.',
      '通常只有一到四個位元組寬，有時有一小段 FIFO；大量資料不經過它，而是走 DMA。',
    ),
  ),
  n(
    'regs',
    'r-din',
    235,
    310,
    L('Data-in register', 'Data-in 暫存器'),
    L(
      'Read by the host: the byte or word the device has produced (a key code, a received byte).',
      '由主機讀取：裝置產生的位元組或字（按鍵碼、收到的位元組）。',
    ),
    L(
      'The controller sets the data-ready bit when the value is valid; the host reads the register to take the value.',
      '值有效時控制器會設定 data-ready 位元；主機讀這個暫存器來取得值。',
    ),
    L(
      'Reading it usually consumes the value (a FIFO pops), so a driver must not read it twice “just to check”.',
      '讀取通常就會消耗掉這個值（FIFO 會彈出），所以驅動程式不能為了「確認一下」而讀兩次。',
    ),
  ),
  n(
    'regs',
    'r-device',
    450,
    160,
    L('Controller logic', '控制器邏輯'),
    L(
      'The hardware inside the controller that watches the control register and drives the actual device.',
      '控制器內部監看控制暫存器、並驅動實際裝置的硬體。',
    ),
    L(
      'It sets busy, takes the byte from data-out, performs the operation, then clears busy and updates status; for input it fills data-in and sets data-ready.',
      '它設定 busy、從 data-out 取走位元組、執行操作，再清除 busy 並更新狀態；輸入時則填入 data-in 並設定 data-ready。',
    ),
    L(
      'It runs concurrently with the CPU: while it is busy, the CPU is free to do other work if the driver does not spin.',
      '它與 CPU 同時運作：忙碌期間，只要驅動程式不自旋，CPU 就可以做別的事。',
    ),
  ),

  // ── Mode "addr": port-mapped vs memory-mapped I/O ────────────────────────────────
  n(
    'addr',
    'a-cpu',
    20,
    160,
    L('CPU issues an access', 'CPU 發出存取'),
    L(
      'The driver wants to read or write one controller register. The question is which kind of instruction and which address space it uses.',
      '驅動程式要讀或寫某個控制器暫存器；問題在於使用哪一種指令、哪一個位址空間。',
    ),
    L(
      'Architectures choose: x86 offers both; ARM, RISC-V and most other designs have only memory-mapped I/O.',
      '各架構自行選擇：x86 兩者都有；ARM、RISC-V 與多數其他設計只有記憶體映射 I/O。',
    ),
    L(
      'A single machine often uses both: legacy PC serial ports sit in port space, while a PCIe device’s registers sit in memory space (and one PCI device can even expose both I/O and memory BARs).',
      '同一台機器常同時並用兩者：舊式 PC 序列埠位於埠空間，PCIe 裝置的暫存器則位於記憶體空間（單一 PCI 裝置甚至能同時公開 I/O 與記憶體 BAR）。',
    ),
  ),
  n(
    'addr',
    'a-pio',
    235,
    30,
    L('IN / OUT instructions', 'IN/OUT 指令'),
    L(
      'Special x86 instructions that move a byte, word or doubleword between a CPU register and an I/O port selected by a 16-bit number.',
      'x86 的專用指令，在 CPU 暫存器與由 16 位元編號指定的 I/O 埠之間搬移位元組、字或雙字。',
    ),
    L(
      'They are not ordinary loads and stores: the CPU asserts a separate “I/O” signal so memory ignores the access. In Linux drivers they appear as inb() and outb().',
      '它們不是一般的 load/store：CPU 會送出獨立的「I/O」訊號，讓記憶體忽略這次存取。在 Linux 驅動程式裡就是 inb() 與 outb()。',
    ),
    L(
      'They are privileged: in user mode they fault unless the kernel granted access (the I/O privilege level or a per-port permission bitmap).',
      '它們是特權指令：在使用者模式下會觸發錯誤，除非核心授予權限（I/O 特權等級或逐埠的權限 bitmap）。',
    ),
  ),
  n(
    'addr',
    'a-pspace',
    450,
    30,
    L('I/O port space', 'I/O 埠空間'),
    L(
      'A separate, small address space of 65,536 ports on x86 (numbers 0 to 0xFFFF), independent of the memory addresses.',
      'x86 上獨立的小型位址空間，共 65,536 個埠（編號 0 到 0xFFFF），與記憶體位址無關。',
    ),
    L(
      'Classic PC examples: the keyboard controller at ports 0x60 and 0x64, the first serial port (COM1) at 0x3F8–0x3FF.',
      'PC 的經典例子：鍵盤控制器在埠 0x60 與 0x64，第一個序列埠（COM1）在 0x3F8–0x3FF。',
    ),
    L(
      'It costs no physical memory addresses, but it needs special instructions and cannot be used from C without inline assembly or intrinsics.',
      '它不占用實體記憶體位址，但需要專用指令，在 C 裡面不用內嵌組合語言或 intrinsic 就沒辦法使用。',
    ),
  ),
  n(
    'addr',
    'a-mmio',
    235,
    290,
    L('Ordinary load / store', '一般 load/store'),
    L(
      'The same instructions used for memory (mov, ldr, sw) reach a device register when the address falls in a region assigned to a device.',
      '當位址落在指派給裝置的區域時，用來存取記憶體的同樣指令（mov、ldr、sw）就能到達裝置暫存器。',
    ),
    L(
      'No new instructions are needed, so C code can use a pointer to a volatile integer. The page tables decide which processes may touch the region, which gives per-device protection for free.',
      '不需要新指令，C 程式可以用指向 volatile 整數的指標。page table 決定哪些行程能碰這個區域，免費得到逐裝置的保護。',
    ),
    L(
      'In Linux, drivers obtain the pointer with ioremap() and use readl()/writel() rather than raw dereferences.',
      '在 Linux 中，驅動程式用 ioremap() 取得指標，並使用 readl()/writel()，而不是直接解參考。',
    ),
  ),
  n(
    'addr',
    'a-mspace',
    450,
    290,
    L('Physical address space', '實體位址空間'),
    L(
      'One address space shared by RAM and device registers; firmware or the PCI configuration (the BARs) places each device’s window at some address range.',
      'RAM 與裝置暫存器共用的同一個位址空間；由韌體或 PCI 設定（BAR）把每個裝置的視窗放在某段位址範圍。',
    ),
    L(
      'An access to a RAM address goes to memory; an access to a device window goes to the controller. Graphics frame buffers are also mapped this way, so the CPU can write pixels directly.',
      '存取 RAM 位址會到記憶體；存取裝置視窗則到控制器。圖形的畫面緩衝區也是這樣映射，CPU 可以直接寫入像素。',
    ),
    L(
      'Device windows use up address space, which is one reason 32-bit systems with large video cards had “holes” in usable RAM.',
      '裝置視窗會占用位址空間，這是配備大型顯示卡的 32 位元系統可用 RAM 出現「空洞」的原因之一。',
    ),
  ),
  n(
    'addr',
    'a-guard',
    235,
    160,
    L('Uncached, ordered access', '不快取、保持順序'),
    L(
      'Because a device register is not memory, the usual optimizations of the CPU and the compiler can break a driver.',
      '由於裝置暫存器不是記憶體，CPU 與編譯器的一般最佳化可能把驅動程式弄壞。',
    ),
    L(
      'The mapping must be uncacheable (a cached read would return stale status), the pointer must be volatile (the compiler may not drop or merge accesses), and barriers keep writes in order.',
      '映射必須設為不可快取（快取的讀取會得到過時的狀態）、指標必須是 volatile（編譯器不能省略或合併存取），並用屏障保持寫入的順序。',
    ),
    L(
      'A polling loop on a normal variable can be compiled into an infinite loop that reads the register only once.',
      '對一般變數做的輪詢迴圈，可能被編譯成只讀暫存器一次的無窮迴圈。',
    ),
  ),
  n(
    'addr',
    'a-dev',
    450,
    160,
    L('Controller registers', '控制器暫存器'),
    L(
      'The status, control and data registers of one controller: the same registers whichever way they were reached.',
      '同一個控制器的狀態、控制與資料暫存器：不論經由哪一種方式到達，都是同一組暫存器。',
    ),
    L(
      'The controller decodes the address or port it is assigned and ignores all others; reads and writes can have side effects that plain memory never has.',
      '控制器只解碼指派給它的位址或埠，忽略其他；讀寫可能有一般記憶體不會有的副作用。',
    ),
    L(
      'Port-mapped and memory-mapped I/O differ in how the CPU reaches the registers, not in what the registers mean.',
      '埠映射與記憶體映射 I/O 的差別在於 CPU 如何到達暫存器，而不在暫存器的意義。',
    ),
  ),
];

export const EDGES: Edge[] = [
  e(
    'bus',
    'b1',
    'b-cpu',
    'b-bus',
    L(
      'loads, stores and I/O instructions go out on the bus',
      'load、store 與 I/O 指令經由匯流排送出',
    ),
  ),
  e(
    'bus',
    'b2',
    'b-bus',
    'b-mem',
    L('ordinary memory accesses reach RAM', '一般記憶體存取到達 RAM'),
  ),
  e(
    'bus',
    'b3',
    'b-bus',
    'b-ctrl',
    L('accesses to the controller’s registers are routed here', '對控制器暫存器的存取被導到這裡'),
  ),
  e(
    'bus',
    'b4',
    'b-ctrl',
    'b-mem',
    L(
      'DMA: moves data to or from memory over the interconnect without the CPU (drawn directly here for clarity)',
      'DMA：不經 CPU，經由互連在記憶體進出資料（圖中為求清晰簡化為直線）',
    ),
  ),
  e(
    'bus',
    'b5',
    'b-ctrl',
    'b-irq',
    L('when work finishes the controller raises an interrupt', '工作完成時，控制器發出中斷'),
  ),
  e(
    'bus',
    'b6',
    'b-irq',
    'b-cpu',
    L(
      'the interrupt makes the CPU run the driver’s handler',
      '中斷讓 CPU 去執行驅動程式的處理常式',
    ),
  ),
  e(
    'bus',
    'b7',
    'b-ctrl',
    'b-cable',
    L(
      'the controller speaks the device’s own protocol on its link',
      '控制器在連結上使用裝置自己的協定',
    ),
  ),
  e('bus', 'b8', 'b-cable', 'b-dev', L('the link ends at the device', '連結的終點是裝置')),

  e(
    'regs',
    'r3',
    'r-status',
    'r-driver',
    L(
      '1. reads busy, data-ready and error bits (polling until busy clears, or in the handler)',
      '1. 讀取 busy、data-ready 與 error 位元（輪詢直到 busy 清除，或在處理常式中）',
    ),
  ),
  e(
    'regs',
    'r2',
    'r-driver',
    'r-dout',
    L('2. writes the byte to send (only while not busy)', '2. 寫入要送出的位元組（只在不忙時）'),
  ),
  e(
    'regs',
    'r1',
    'r-driver',
    'r-control',
    L(
      '3. writes the command: read/write select and the command-ready (“go”) bit',
      '3. 寫入命令：讀／寫選擇與 command-ready（「開始」）位元',
    ),
  ),
  e(
    'regs',
    'r5',
    'r-control',
    'r-device',
    L('4a. the controller sees the command and sets busy', '4a. 控制器發現命令並設定 busy'),
  ),
  e(
    'regs',
    'r6',
    'r-dout',
    'r-device',
    L('4b. the controller takes the byte to output', '4b. 控制器取走要輸出的位元組'),
  ),
  e(
    'regs',
    'r7',
    'r-device',
    'r-status',
    L(
      '4c. when done, the controller clears busy and updates data-ready or error',
      '4c. 完成後控制器清除 busy，並更新 data-ready 或 error',
    ),
  ),
  e(
    'regs',
    'r8',
    'r-device',
    'r-din',
    L('Input: the controller fills the data-in register', '輸入：控制器填入 data-in 暫存器'),
  ),
  e(
    'regs',
    'r4',
    'r-din',
    'r-driver',
    L('Input: reads the byte the device produced', '輸入：讀取裝置產生的位元組'),
  ),

  e(
    'addr',
    'a1',
    'a-cpu',
    'a-pio',
    L('port-mapped: use the special I/O instructions', '埠映射：使用專用的 I/O 指令'),
  ),
  e(
    'addr',
    'a2',
    'a-pio',
    'a-pspace',
    L(
      'the 16-bit port number selects a port, not a memory address',
      '16 位元的埠號選的是埠，不是記憶體位址',
    ),
  ),
  e(
    'addr',
    'a3',
    'a-pspace',
    'a-dev',
    L('the port decodes to one controller register', '這個埠被解碼成某個控制器暫存器'),
  ),
  e(
    'addr',
    'a4',
    'a-cpu',
    'a-mmio',
    L('memory-mapped: use ordinary loads and stores', '記憶體映射：使用一般的 load 與 store'),
  ),
  e(
    'addr',
    'a5',
    'a-mmio',
    'a-mspace',
    L('the address is looked up in the physical address space', '在實體位址空間中查這個位址'),
  ),
  e(
    'addr',
    'a6',
    'a-mspace',
    'a-dev',
    L(
      'an address inside a device window reaches the controller, not RAM',
      '落在裝置視窗內的位址會到達控制器，而不是 RAM',
    ),
  ),
  e(
    'addr',
    'a7',
    'a-mmio',
    'a-guard',
    L('the access must bypass caches and keep its order', '這次存取必須繞過快取並保持順序'),
  ),
  e(
    'addr',
    'a8',
    'a-guard',
    'a-dev',
    L('only then does the device see every read and write, in order', '裝置才能依序看到每一次讀寫'),
  ),
];

export const nodeOf = (id: string) => NODES.find((x) => x.id === id)!;

/** Start and end coordinates on box borders (2px clear of each node rect). */
export function edgeEndpoints(edge: Edge): { sx: number; sy: number; ex: number; ey: number } {
  const a = nodeOf(edge.from);
  const b = nodeOf(edge.to);
  const ax = a.x + NODE_W / 2;
  const ay = a.y + NODE_H / 2;
  const bx = b.x + NODE_W / 2;
  const by = b.y + NODE_H / 2;
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // Shift sideways first, then find where the shifted line leaves/enters each box, so the
  // arrowhead always ends on the border (never under the box that is drawn on top).
  const nx = -uy * (edge.off ?? 0);
  const ny = ux * (edge.off ?? 0);
  const exit = (dirx: number, diry: number) => {
    const tx = dirx === 0 ? Infinity : ((dirx > 0 ? 1 : -1) * (NODE_W / 2) - nx) / dirx;
    const ty = diry === 0 ? Infinity : ((diry > 0 ? 1 : -1) * (NODE_H / 2) - ny) / diry;
    return Math.min(tx, ty) + 2;
  };
  const ts = exit(ux, uy);
  const te = exit(-ux, -uy);
  return {
    sx: ax + nx + ux * ts,
    sy: ay + ny + uy * ts,
    ex: bx + nx - ux * te,
    ey: by + ny - uy * te,
  };
}

/** Rough text width in px at the box font size: CJK and full-width characters are about 1 em wide. */
export function textWidth(s: string): number {
  let w = 0;
  for (const ch of s) w += /[\u2e80-\uffff]/.test(ch) ? 13 : 7.4;
  return w;
}

/**
 * Wraps a long box title onto two balanced lines. Breaks only at a space or just before an opening
 * bracket; CJK-only text may break anywhere between two characters; never inside an ASCII word.
 */
export function splitName(name: string): string[] {
  if (textWidth(name) <= 150) return [name];
  const breaks: number[] = [];
  for (let i = 1; i < name.length; i++) {
    const c = name[i]!;
    const prev = name[i - 1]!;
    if (c === ' ' || /[（(]/.test(c)) breaks.push(i);
    else if (/[\u2e80-\uffff]/.test(c) && /[\u2e80-\uffff]/.test(prev)) breaks.push(i);
  }
  if (breaks.length === 0) return [name];
  const mid = name.length / 2;
  const at = breaks.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
  return [name.slice(0, at).trimEnd(), name.slice(at).trimStart()];
}
