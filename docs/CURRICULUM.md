# 課程大綱

8 個 Part、22 章、152 課（Sim 85、Step 23、Exp 32、Calc 12）。課程依作業系統概念本身的相依性組織（參考 *Operating System Concepts*、*OSTEP*、Linux 文件與標準規範）。

## 組織原則
- **依概念相依性排序**：先硬體與保護機制（OS 存在的理由），再依「虛擬化（CPU、記憶體）→ 並行 → 持久性（儲存、檔案）」，最後是跨領域的保護安全、虛擬化與分散式系統。
- **每個概念只在一課主講**，其他課以 `<LessonLink>` 連過去（例：COW 在 14.3、memory-mapped file 在 14.9、大頁在 14.11、開機結構在 2.5）。
- 第 9 章「同步基礎」與第 12 章「主記憶體基礎」是後續章節的先備，排在使用者之前；先備課程不得晚於本課。
- 畫面編號（如 8.2）由 `meta.order` 與 `src/lessons/catalog.ts` 產生，網址只用 id。本檔的課程清單與 `catalog.ts` 由 `src/lessons/registry.test.ts` 檢查同步。

## 課程清單

類型：**Sim** 模擬器、**Step** 流程演示、**Exp** 互動圖、**Calc** 計算器。難度：★ 基礎、★★ 核心、★★★ 進階。括號內為課程 id。

### Part I 基礎（Foundations）

#### Ch1 作業系統概觀（overview）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 1.1 | 什麼是作業系統 (what-is-an-os) | Exp | ★ | 使用者／應用程式／OS／硬體分層圖，點選各層看職責；OS 作為資源配置者、控制程式、抽象層 |
| 1.2 | 系統演進 (system-evolution) | Sim | ★ | 同一組工作在 batch、multiprogramming、time-sharing 下的時間線，比較 CPU 使用率與回應時間；各模式的派工迴圈虛擬碼 |
| 1.3 | 計算環境與系統類型 (computing-environments) | Exp | ★ | 單／多處理器、cluster、distributed、real-time（hard/soft）、嵌入式、行動、雲端；情境題：替應用選系統類型 |
| 1.4 | 作業系統服務與「機制／政策」分離 (os-services) | Exp | ★ | 服務地圖；同一個 timer 機制搭配不同 quantum 政策的效果 |

#### Ch2 硬體基礎（hardware）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 2.1 | 計算機系統組織 (system-organization) | Step | ★ | CPU、bus、device controller、local buffer 之間的資料流動畫 |
| 2.2 | 中斷、trap 與例外 (interrupts) | Step | ★★ | 裝置發 IRQ → 存 PC/狀態 → 查 interrupt vector → ISR → 返回；中斷優先權與巢狀中斷；divide-by-zero fault 與 system call trap 對照；實作：向量表（函式指標陣列）與 dispatch |
| 2.3 | 儲存階層與快取 (storage-hierarchy) | Sim | ★ | 延遲階梯（可切換「人類時間」比例）；多層快取讀寫 hit/miss；同一資料在多層的一致性問題 |
| 2.4 | 多處理器架構與快取一致性 (multiprocessor-architecture) | Sim | ★★ | SMP/AMP、多核心、UMA vs NUMA 存取延遲；簡化 MESI 協定：兩核心讀寫同一 cache line 的狀態轉換 |
| 2.5 | 開機流程 (boot-process) | Step | ★ | 韌體 BIOS/UEFI → bootloader（GRUB）→ 核心初始化 → init/systemd → 登入 |

#### Ch3 保護機制與系統呼叫（kernel-interface）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 3.1 | 雙模式與特權等級 (dual-mode) | Step | ★ | mode bit／x86 rings 隨 syscall、中斷切換；user mode 執行特權指令（如 `hlt`、改 timer）→ trap |
| 3.2 | 計時器與 CPU 保護 (timer-protection) | Sim | ★ | 無窮迴圈的程式被 timer 中斷搶回 CPU；設定 timer 為特權指令 |
| 3.3 | System call 執行路徑 (system-call-path) | Step | ★★ | `printf` → libc → `write()` → `syscall` 指令 → syscall table → handler → 返回；實作：x86-64 Linux 呼叫慣例（rax 編號、rdi/rsi/rdx 參數） |
| 3.4 | 參數傳遞與系統呼叫分類 (syscall-parameters) | Exp | ★ | 暫存器／記憶體區塊／堆疊三種傳參方式切換；六類系統呼叫（行程、檔案、裝置、資訊、通訊、保護）與對應 POSIX／Win32 範例 |
| 3.5 | API、函式庫與系統呼叫 (api-vs-syscall) | Sim | ★ | 選擇函式（`printf`、小／大 `malloc`、`abs`、`fopen`），以 strace 風格顯示觸發的 syscall（`write`、`brk`、`mmap`、無） |

#### Ch4 核心設計（os-structure）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 4.1 | 核心架構比較 (kernel-architectures) | Sim | ★★ | Monolithic、layered、microkernel、modular、hybrid：同一個「讀檔」請求經過的路徑與 user/kernel 切換次數；訊息傳遞 vs 函式呼叫 |
| 4.2 | 可載入核心模組 (kernel-modules) | Step | ★★ | `insmod` → 符號解析 → 註冊 → 被呼叫 → `rmmod`；實作：最小 Linux 核心模組 |
| 4.3 | 實例：Linux、Windows、macOS、Android (os-case-studies) | Exp | ★ | 各系統架構圖互動比較 |

### Part II 行程管理（Process Management）

#### Ch5 行程（processes）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 5.1 | 行程概念與記憶體布局 (process-memory-layout) | Step | ★ | program vs process；逐行執行小程式，看 text/data/bss/heap/stack 變化 |
| 5.2 | 行程狀態 (process-states) | Sim | ★ | 觸發事件（admit/dispatch/interrupt/I-O wait/I-O done/exit/swap），含 suspended 狀態；非法轉換會被拒絕並說明 |
| 5.3 | PCB 與 context switch (context-switch) | Step | ★★ | 逐步把暫存器存入 PCB、載入下一個 PCB；顯示 overhead；實作：精簡版 `task_struct` |
| 5.4 | 排程佇列與排程器層級 (scheduling-queues) | Sim | ★ | job／ready／device 佇列動畫；long-term、short-term、medium-term（swap out/in）各自的作用 |
| 5.5 | 行程建立與終止 (process-lifecycle) | Sim | ★★ | 編輯 `fork()` 迴圈產生行程樹（2ⁿ）；輸出交錯；`exec()` 替換映像；`wait()`/`exit()`；zombie 與 orphan（被 init 收養）；實作：可編譯的 C 範例 |
| 5.6 | Signals (signals) | Step | ★★ | `kill`、SIGINT、SIGSEGV、SIGCHLD；預設動作、自訂 handler、遮罩與 pending |

#### Ch6 行程間通訊（ipc）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 6.1 | 共享記憶體與環狀緩衝區 (shared-memory) | Sim | ★★ | producer/consumer 的 `in`/`out` 指標動畫，說明為何最多 B−1 個項目；實作：POSIX `shm_open` + `mmap` |
| 6.2 | 訊息傳遞 (message-passing) | Sim | ★★ | direct／indirect（mailbox）、blocking／non-blocking、容量 0／有限／無限，看 sender/receiver 何時阻塞 |
| 6.3 | Pipes (pipes) | Step | ★ | `pipe()` + `fork()` 繼承 fd、關閉不用的端點；named pipe（FIFO） |
| 6.4 | Sockets (sockets) | Step | ★ | client/server 系統呼叫序列：`socket`/`bind`/`listen`/`accept`/`connect`/`read`/`write` |
| 6.5 | RPC (rpc) | Sim | ★★ | stub、marshalling、endianness；在丟包／重送情境下比較 at-most-once 與 exactly-once 語意 |

#### Ch7 執行緒（threads）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 7.1 | 執行緒概念 (thread-concept) | Exp | ★ | 位址空間圖：共享 code/data/heap/files，私有 stack/registers/TLS；建立成本比較 |
| 7.2 | 多核心程式設計與 Amdahl's law (multicore-programming) | Calc | ★★ | concurrency vs parallelism 時間線；data vs task parallelism；拖曳序列比例與核心數看加速比曲線 |
| 7.3 | 多執行緒模型 (threading-models) | Sim | ★★ | user vs kernel threads；M:1、1:1、M:M、two-level；某執行緒發出 blocking syscall 時誰會被阻塞、能否多核平行 |
| 7.4 | Pthreads (pthreads) | Step | ★★ | `pthread_create`/`join`/`detach`；示範傳遞 `&i` 造成的競爭錯誤與正確寫法 |
| 7.5 | 隱式執行緒 (implicit-threading) | Sim | ★★ | thread pool（pool 大小 vs 請求到達率）、fork-join、OpenMP `parallel for` |
| 7.6 | 執行緒議題 (threading-issues) | Step | ★★ | 多執行緒下的 `fork`/`exec` 語意、非同步 vs 延遲取消、signal 遞送對象、TLS、scheduler activations |
| 7.7 | Linux tasks 與 `clone()` (linux-clone) | Exp | ★★★ | 勾選 `CLONE_VM/FS/FILES/SIGHAND/THREAD`，看結果像行程還是執行緒 |

#### Ch8 CPU 排程（cpu-scheduling）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 8.1 | 排程基本概念 (scheduling-basics) | Exp | ★ | CPU-I/O burst cycle；preemptive vs non-preemptive 的決策時機；dispatcher latency；評估指標定義 |
| 8.2 | 排程演算法模擬器 (cpu-scheduler) | Sim | ★★ | 自訂行程（到達、burst、優先權）→ FCFS、SJF、SRTF、Priority（可選 aging）、RR、MLQ、MLFQ 的 Gantt chart；等待／周轉／回應時間、throughput、CPU 使用率；context switch 成本；多演算法並排比較；實作：各演算法的 pick-next 函式 |
| 8.3 | Convoy effect 與 RR quantum 取捨 (quantum-tradeoff) | Calc | ★ | quantum 滑桿 vs 平均周轉時間與 context switch 次數 |
| 8.4 | Burst 長度預測 (burst-prediction) | Calc | ★ | 指數平均 τₙ₊₁ = αtₙ + (1−α)τₙ，拖曳 α 看預測曲線 |
| 8.5 | 比例分享排程 (proportional-share) | Sim | ★★ | lottery、stride、fair-share；長期下 CPU 分配比例 |
| 8.6 | 執行緒排程 (thread-scheduling) | Exp | ★★ | process-contention scope vs system-contention scope；`pthread_attr_setscope` |
| 8.7 | 多處理器排程 (multiprocessor-scheduling) | Sim | ★★ | 共用 vs 每核佇列、processor affinity（soft/hard）、push/pull load balancing、NUMA、異質處理器（big.LITTLE） |
| 8.8 | 硬體多執行緒 (hardware-multithreading) | Sim | ★★★ | memory stall 時 coarse-grained vs fine-grained 切換；SMT 的兩層排程 |
| 8.9 | 即時排程 (real-time-scheduling) | Sim | ★★ | interrupt／dispatch latency；Rate-Monotonic vs EDF 週期任務時間線、deadline 錯過標記；可排程性上限 n(2^{1/n}−1) 與 EDF ≤ 1；POSIX `SCHED_FIFO`/`SCHED_RR` |
| 8.10 | Linux CFS 與 EEVDF (linux-cfs) | Sim | ★★★ | vruntime、nice 權重、紅黑樹（以排序清單呈現）、EEVDF 的 eligible／virtual deadline；實作：精簡 pick-next |
| 8.11 | Windows 與 Solaris 排程 (scheduler-case-studies) | Exp | ★★ | Windows 32 級優先權與動態提升；Solaris 排程類別與 dispatch table |
| 8.12 | 演算法評估 (scheduling-evaluation) | Calc | ★★ | deterministic modeling、Little's law（n = λ × W）、模擬與 trace |

### Part III 並行（Concurrency）

#### Ch9 同步基礎（synchronization）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 9.1 | Race condition (race-condition) | Sim | ★ | 手動交錯 `counter++`/`counter--` 的 load/add/store 指令，得到 6／7／8（初值 7） |
| 9.2 | Critical-section 問題 (critical-section) | Exp | ★ | entry/critical/exit/remainder 結構；mutual exclusion、progress、bounded waiting；關中斷為何不適用多處理器 |
| 9.3 | 軟體解法 (software-mutual-exclusion) | Sim | ★★ | 嚴格輪替、Peterson、Bakery：逐步控制各行程，自動檢查三條件並產生反例排程；Bakery 去掉 `choosing` 的錯誤 |
| 9.4 | 記憶體模型與記憶體屏障 (memory-barriers) | Sim | ★★★ | store buffer 造成 store→load 重排序，Peterson 在現代 CPU 上失效；加入 barrier 或 `atomic` 修正 |
| 9.5 | 硬體原子指令 (atomic-instructions) | Sim | ★★ | test-and-set、swap、compare-and-swap、bounded-waiting test-and-set、atomic variables；誰可能飢餓 |
| 9.6 | Mutex 與 spinlock (mutex-spinlock) | Calc | ★★ | 自旋 vs 阻塞的成本取決於持鎖時間與 context switch 成本；adaptive mutex |
| 9.7 | Semaphores (semaphores) | Sim | ★★ | counting/binary；busy-waiting vs 阻塞佇列（value 為負 = 等待數）；以 semaphore 控制執行順序（precedence graph 自動產生程式） |
| 9.8 | Monitors 與 condition variables (monitors) | Sim | ★★ | entry queue 與 condition queues；Hoare vs Mesa 語意；為何 `wait` 要放在 `while` 中（spurious wakeup）；Pthreads 與 Java `synchronized` |
| 9.9 | Liveness (liveness) | Sim | ★★ | deadlock、starvation、priority inversion 時間線與 priority inheritance 修正 |
| 9.10 | Lock-free 與 transactional memory (lock-free) | Sim | ★★★ | CAS 實作的 lock-free stack 與 ABA 問題；transactional memory 概念 |

#### Ch10 經典同步問題（classic-problems）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 10.1 | Bounded buffer (bounded-buffer) | Sim | ★★ | `empty`/`full`/`mutex` 三個 semaphore 動畫；調換 `wait` 順序造成死結 |
| 10.2 | Readers-writers (readers-writers) | Sim | ★★ | 第一類（讀者優先）與第二類（寫者優先）；讀者持續到達時 writer 飢餓；`pthread_rwlock` |
| 10.3 | Dining philosophers (dining-philosophers) | Sim | ★★ | 圓桌動畫；naive 版可觸發死結；資源排序、最多 4 人上桌、monitor 解法（仍可能飢餓） |
| 10.4 | Barrier (barrier) | Sim | ★★ | 以 mutex + condition variable 實作可重複使用的 barrier |
| 10.5 | 核心中的同步 (kernel-synchronization) | Exp | ★★★ | Linux spinlock／`preempt_disable`／futex 快慢路徑；Windows dispatcher objects |

#### Ch11 死結（deadlocks）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 11.1 | 系統模型與四個必要條件 (deadlock-conditions) | Sim | ★ | 兩執行緒以相反順序取兩把鎖，逐步重現死結；四條件逐一標示 |
| 11.2 | 資源配置圖 (resource-allocation-graph) | Sim | ★★ | 拖曳建立 RAG，自動偵測 cycle；單一實例 vs 多實例時 cycle 的意義 |
| 11.3 | 死結預防 (deadlock-prevention) | Exp | ★★ | 打破四條件各自的方法與代價；實作：lock ordering |
| 11.4 | 死結避免與 Banker's algorithm (bankers-algorithm) | Sim | ★★ | 編輯 Allocation/Max/Available，逐步 safety 檢查並輸出安全序列；送出 request 判斷是否核准；單一實例時的 claim edge |
| 11.5 | 偵測與復原 (deadlock-detection) | Sim | ★★ | wait-for graph；多實例偵測演算法；終止行程或資源搶占（受害者選擇、rollback） |
| 11.6 | Livelock (livelock) | Sim | ★ | 兩執行緒不斷禮讓的時間線；隨機退避修正 |

### Part IV 記憶體管理（Memory Management）

#### Ch12 主記憶體基礎（memory-basics）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 12.1 | 位址空間與 MMU (address-spaces) | Sim | ★ | 邏輯 vs 實體位址；relocation register 與 base/limit 檢查，越界 → trap |
| 12.2 | Address binding (address-binding) | Exp | ★ | compile / load / execution time 綁定下的磁碟映像與記憶體內容 |
| 12.3 | Linking 與 loading (linking-loading) | Step | ★★ | 編譯 → 連結 → 載入；ELF sections；static vs dynamic linking（PLT/GOT 延遲綁定）；dynamic loading（`dlopen`/`dlsym`）；共享函式庫只有一份 |
| 12.4 | Swapping (swapping) | Sim | ★ | 整個行程 swap vs 以頁為單位 swap；行動裝置為何不 swap |
| 12.5 | 連續配置 (contiguous-allocation) | Sim | ★★ | 配置／釋放序列 → 記憶體條動畫；first/best/worst/next fit；內部 vs 外部碎片量化；50% rule；compaction |

#### Ch13 Paging 與 segmentation（paging）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 13.1 | Paging 位址轉換 (paging-translation) | Sim | ★★ | 可設定位址位元數與頁大小；輸入位址 → p/d 位元切分 → 查頁表 → 實體位址；frame table |
| 13.2 | Page size 與 page table 大小 (page-size) | Calc | ★★ | 頁大小對內部碎片、頁表大小、I/O 的影響；計算頁數、frame 數、各欄位元數 |
| 13.3 | TLB 與有效存取時間 (tlb) | Sim | ★★ | 參照序列的 TLB hit/miss、替換；context switch 時 flush vs ASID；EMAT 計算 |
| 13.4 | 保護與共享頁 (page-protection-sharing) | Sim | ★★ | valid-invalid bit、R/W/X、PTLR；兩個行程共享 reentrant code page |
| 13.5 | 階層式頁表 (hierarchical-paging) | Step | ★★ | 32-bit 兩層頁表走訪；x86-64 四層（48-bit VA、每層 9 bits、8-byte PTE）；五層分頁 |
| 13.6 | Hashed 與 inverted page table (hashed-inverted-page-tables) | Sim | ★★★ | hash 鏈結搜尋；clustered page table；inverted table 以 (pid, page) 搜尋並用 hash 加速 |
| 13.7 | Segmentation (segmentation) | Sim | ★★ | 二維邏輯位址 (seg, offset) → 段表 → 一維實體位址；limit 檢查；段共享 |
| 13.8 | Segmentation + paging：IA-32 (segmentation-paging) | Step | ★★★ | 邏輯位址 → 段單元 → 線性位址 → 兩層分頁 → 實體位址 |

#### Ch14 虛擬記憶體（virtual-memory）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 14.1 | Demand paging 與 page fault (demand-paging) | Step | ★★ | trap → 檢查合法 → 找空 frame → 讀入 → 更新頁表 → 重啟指令；pure demand paging；實作：page-fault handler 虛擬碼 |
| 14.2 | 分頁效能 (paging-performance) | Calc | ★ | 有效存取時間 EAT = (1−p)·ma + p·pft；page fault 率滑桿與減速倍數 |
| 14.3 | Copy-on-Write (copy-on-write) | Sim | ★★ | `fork()` 後共享唯讀頁，寫入時觸發 fault 並複製；zero-fill-on-demand |
| 14.4 | Page replacement 模擬器 (page-replacement) | Sim | ★★ | 參照字串 × frame 數 → FIFO、OPT、LRU（counter／stack 實作）、additional-reference-bits、second-chance（clock）、enhanced second-chance、LFU、MFU；dirty bit 寫回成本；多演算法並排 |
| 14.5 | Belady 異常與 stack algorithm (beladys-anomaly) | Sim | ★★ | 畫出 frames 1..N 的 fault 曲線；自動搜尋會產生異常的參照字串；為何 LRU/OPT 不會異常 |
| 14.6 | Page buffering 與 prepaging (page-buffering) | Sim | ★★★ | 空閒 frame 池、背景寫回 dirty pages；prepaging 的命中率取捨 |
| 14.7 | Frame 配置 (frame-allocation) | Calc | ★★ | 最少 frame 數；equal / proportional / priority 配置；global vs local 置換 |
| 14.8 | Thrashing、working set 與 PFF (thrashing) | Sim | ★★ | 多道程式度 vs CPU 使用率曲線；Δ 視窗滑動計算 WSS；PFF 上下界控制 |
| 14.9 | Memory-mapped files (memory-mapped-files) | Sim | ★★ | 檔案頁映射到位址空間；兩個行程映射同一檔案共享頁；與 `read()` 的比較 |
| 14.10 | 核心記憶體配置：夥伴系統與 slab (kernel-memory-allocation) | Sim | ★★★ | buddy system 分割與合併動畫；slab cache 中物件的 full/partial/empty |
| 14.11 | 其他考量 (vm-considerations) | Sim | ★★★ | TLB reach 與 huge pages；陣列以列／行順序走訪造成的 page fault 差異；I/O interlock 與 page locking |
| 14.12 | 實例：Linux 與 Windows (vm-case-studies) | Exp | ★★★ | Linux active/inactive LRU 清單與 kswapd；Windows working set 修剪；記憶體壓縮 |

### Part V 儲存與 I/O（Storage & I/O）

#### Ch15 儲存裝置（mass-storage）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 15.1 | 硬碟結構與存取時間 (hdd) | Calc | ★ | 磁軌／磁區／磁柱動畫；access time = seek + rotational latency + transfer |
| 15.2 | SSD 與 NVM (nvm-ssd) | Sim | ★★ | 頁寫入／區塊抹除限制、FTL 映射、garbage collection、wear leveling、TRIM |
| 15.3 | 磁碟排程 (disk-scheduling) | Sim | ★★ | FCFS、SSTF、SCAN、C-SCAN、LOOK、C-LOOK 的磁頭軌跡圖與總移動距離；Linux mq-deadline 與 NVMe 的 none |
| 15.4 | 儲存裝置管理 (storage-management) | Exp | ★ | 低階格式化、分割、volume、boot block、bad block 處理 |
| 15.5 | Swap 空間管理 (swap-space) | Exp | ★★ | swap 分割區 vs swap 檔；swap map 計數 |
| 15.6 | RAID (raid) | Sim | ★★ | RAID 0/1/5/6/10 的資料與 parity 分佈；寫入一個區塊需幾次 I/O；壞一顆後以 XOR 重建 |
| 15.7 | 錯誤偵測與更正 (error-detection) | Sim | ★★ | parity、CRC；Hamming code 修正單一位元錯誤 |

#### Ch16 裝置 I/O（io-systems）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 16.1 | I/O 硬體 (io-hardware) | Exp | ★ | bus、controller、狀態／控制／資料暫存器；port-mapped vs memory-mapped I/O |
| 16.2 | Polling、Interrupt 與 DMA (io-methods) | Sim | ★★ | 三條時間線比較 CPU 參與度；busy-wait 輸出迴圈與 ISR 實作 |
| 16.3 | 應用程式 I/O 介面 (io-interface) | Sim | ★★ | block／character／network 裝置；blocking、non-blocking、asynchronous I/O 時間線；vectored I/O |
| 16.4 | 核心 I/O 子系統 (kernel-io-subsystem) | Sim | ★★ | I/O 排程；single / double buffering；caching；spooling；錯誤處理 |
| 16.5 | I/O 請求的生命週期 (io-request-lifecycle) | Step | ★★ | `read()` 從使用者 → 核心 → 驅動程式 → 控制器 → 中斷 → 返回的完整路徑 |
| 16.6 | I/O 效能 (io-performance) | Calc | ★★★ | context switch 與資料複製次數；減少中斷（interrupt coalescing）與 zero-copy |

### Part VI 檔案系統（File Systems）

#### Ch17 檔案與目錄（fs-interface）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 17.1 | 檔案概念 (file-concept) | Exp | ★ | 屬性、類型、內部結構；`stat` 輸出對照 |
| 17.2 | 檔案操作與 open-file tables (open-file-tables) | Sim | ★★ | 兩行程開同一檔：per-process fd 表 → system-wide 表 → inode；open count；`fork` 後共享 offset |
| 17.3 | 檔案鎖定 (file-locking) | Sim | ★★ | shared vs exclusive、advisory vs mandatory；`flock`/`fcntl` |
| 17.4 | 存取方法 (access-methods) | Sim | ★ | sequential、direct、indexed：讀第 k 筆記錄所需操作 |
| 17.5 | 目錄結構 (directory-structures) | Sim | ★★ | 單層、兩層、樹狀、無環圖、一般圖；絕對／相對路徑；一般圖的 mark-and-sweep 回收 |
| 17.6 | 硬連結與符號連結 (links) | Sim | ★★ | hard link 的參照計數 vs symlink 的 dangling；`ln`/`ln -s`/`rm` 操作 |
| 17.7 | 掛載 (mounting) | Sim | ★ | 掛載到 mount point 後原內容被遮蔽；卸載還原 |
| 17.8 | 共享與一致性語意 (consistency-semantics) | Sim | ★★ | UNIX、session（AFS）、immutable-shared-files：兩個使用者何時看見對方的寫入 |
| 17.9 | 權限與 ACL (file-permissions) | Calc | ★ | rwx 位元 ↔ 八進位 ↔ `ls -l` 互轉；以不同使用者／群組測試存取；setuid、sticky bit；POSIX ACL |

#### Ch18 檔案系統內部（fs-implementation）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 18.1 | 分層架構與資料結構 (fs-structures) | Exp | ★★ | 應用 → 邏輯 FS → file-organization → basic FS → I/O control → 裝置；on-disk（boot block、superblock、inode/FCB、目錄）與 in-memory 結構 |
| 18.2 | `open()` 與 `read()` 的路徑 (fs-open-read-path) | Step | ★★ | 路徑解析逐層查目錄、載入 inode、建立表項、讀資料塊 |
| 18.3 | 虛擬檔案系統 VFS (vfs) | Step | ★★ | 同一 `read()` 經由 function pointer table 分派到 ext4／FAT／NFS；superblock、inode、dentry、file 四種物件 |
| 18.4 | 目錄實作 (directory-implementation) | Sim | ★★ | 線性串列 vs hash table vs B-tree 的搜尋次數 |
| 18.5 | 配置方法 (allocation-methods) | Sim | ★★ | 磁碟方格：contiguous、extent、linked、FAT、indexed 下建立／刪除／擴充檔案；隨機讀第 k 塊需幾次磁碟存取 |
| 18.6 | UNIX inode 與多層索引 (inode) | Calc | ★★ | 調整區塊大小、指標大小、直接指標數 → 最大檔案大小；第 k 塊位於 direct／single／double／triple indirect 哪一層 |
| 18.7 | 空閒空間管理 (free-space) | Sim | ★★ | 同一磁碟狀態的 bit vector、linked list、grouping、counting 表示；bitmap 大小計算 |
| 18.8 | 效能：快取 (fs-performance) | Sim | ★★★ | buffer cache vs unified page cache；read-ahead、free-behind；同步 vs 非同步寫入 |
| 18.9 | 一致性與復原 (journaling) | Sim | ★★ | 寫入中途當機：無保護、fsck 檢查、journaling（write-ahead log、commit、checkpoint、undo/redo） |
| 18.10 | 寫入時複製與 log-structured 檔案系統 (cow-log-structured-fs) | Sim | ★★★ | ZFS/Btrfs 的 copy-on-write 樹與快照；log-structured 寫入與 segment cleaning |
| 18.11 | 實例：ext4、FAT、NTFS (fs-case-studies) | Exp | ★★ | 三者的 on-disk 結構對照 |

### Part VII 保護與安全（Protection & Security）

#### Ch19 保護（protection）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 19.1 | 保護原則 (protection-principles) | Exp | ★ | 機制 vs 政策、最小權限原則、compartmentalization |
| 19.2 | Protection rings 與 domain (protection-domains) | Sim | ★★ | ring 0–3 的呼叫門；domain 切換（setuid） |
| 19.3 | Access matrix (access-matrix) | Sim | ★★ | 編輯矩陣；domain switch、copy、owner、control 權限的效果 |
| 19.4 | Access matrix 的實作 (access-matrix-implementation) | Exp | ★★ | 同一矩陣以 global table、ACL、capability list、lock-key 呈現的差異 |
| 19.5 | 權限撤銷 (revocation) | Sim | ★★★ | 立即／延遲、選擇性／全面；capability 撤銷方法 |
| 19.6 | RBAC 與強制存取控制 (rbac-mac) | Sim | ★★ | 角色指派；SELinux 型別強制的允許／拒絕判斷 |
| 19.7 | Sandboxing 與 Linux capabilities (sandboxing) | Exp | ★★★ | root 權限拆分為 capabilities；seccomp 過濾 syscall |

#### Ch20 安全（security）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 20.1 | 威脅與攻擊面 (security-threats) | Exp | ★ | 機密性、完整性、可用性；程式、系統、網路層級威脅 |
| 20.2 | Buffer overflow (buffer-overflow) | Step | ★★ | stack frame 視覺化：輸入過長字串覆寫 saved return address，控制流程被劫持 |
| 20.3 | 防禦機制 (exploit-mitigations) | Sim | ★★ | stack canary、NX/DEP、ASLR 對 20.2 攻擊的效果逐一切換 |
| 20.4 | 使用者驗證 (authentication) | Sim | ★ | 密碼雜湊與 salt；彩虹表為何失效；多因素驗證 |
| 20.5 | 密碼學基礎 (cryptography-basics) | Exp | ★★ | 對稱 vs 非對稱加密、數位簽章、憑證鏈 |
| 20.6 | 惡意程式 (malware) | Exp | ★ | trojan、virus、worm、rootkit、ransomware 的傳播與作用方式 |

### Part VIII 虛擬化與分散式系統（Virtualization & Distributed Systems）

#### Ch21 虛擬機器（virtualization）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 21.1 | VM 概念與 hypervisor 類型 (vm-concepts) | Exp | ★ | type 0／1／2 hypervisor 的層級圖；好處與用途 |
| 21.2 | Trap-and-emulate 與二進位翻譯 (trap-and-emulate) | Step | ★★ | guest 在 user mode 執行特權指令 → trap → VMM 模擬；無法 trap 的 sensitive 指令改用 binary translation |
| 21.3 | 硬體輔助虛擬化 (hardware-virtualization) | Step | ★★★ | VT-x/AMD-V 的 VM entry/exit；EPT／nested paging 的二維頁表走訪 |
| 21.4 | Paravirtualization (paravirtualization) | Exp | ★★ | 修改過的 guest 以 hypercall 取代特權指令（Xen） |
| 21.5 | VM 記憶體管理 (vm-memory) | Sim | ★★★ | overcommit、ballooning、相同頁合併（KSM） |
| 21.6 | Live migration (live-migration) | Sim | ★★★ | pre-copy 迭代複製 dirty pages、停機切換 |
| 21.7 | 模擬器與應用程式 VM (emulation-jvm) | Exp | ★ | 跨 ISA 指令轉譯；JVM 的 class loader、verifier、直譯與 JIT |
| 21.8 | Containers (containers) | Exp | ★★ | namespaces（pid、mnt、net…）與 cgroups 限制資源；與 VM 的層級比較 |

#### Ch22 分散式系統（distributed-systems）
| # | 課程 (id) | 類型 | 難度 | 互動演示與實作 |
|---|---|---|---|---|
| 22.1 | 分散式架構 (distributed-architectures) | Sim | ★ | client-server（單點故障）、peer-to-peer、cluster（對稱／非對稱 failover） |
| 22.2 | 網路 OS 與分散式 OS (network-vs-distributed-os) | Exp | ★ | 遠端登入／檔案傳輸 vs 資料、計算、行程遷移 |
| 22.3 | 分散式檔案系統 (distributed-file-systems) | Sim | ★★ | NFS（stateless）vs AFS（session、callback）；client 快取一致性 |
| 22.4 | 邏輯時鐘 (logical-clocks) | Sim | ★★ | Lamport timestamp 與 happened-before；事件排序 |
| 22.5 | 分散式互斥與選舉 (distributed-coordination) | Sim | ★★★ | 集中式、Ricart-Agrawala、token ring；bully 選舉演算法 |

