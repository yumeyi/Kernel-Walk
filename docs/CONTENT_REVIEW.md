# 內容正確性筆記（撰寫與測試參考）

撰寫課程時要避免的常見錯誤與過時說法，以及 engine 單元測試的基準數值。
這些問題是從常見教科書、作業系統教學與實務文件中歸納的，網站內容一律直接寫正確版本。
依據：*Operating System Concepts*（10th ed.）、*OSTEP*、POSIX／Linux man pages、Linux kernel 文件。

## 1. 常見錯誤與正確寫法（依課程 id）

| 課程 id | 容易寫錯的說法 | 正確內容 |
|---|---|---|
| computing-environments | GPGPU 的發佈年份與規格混用不同世代 | CUDA 於 2007 年發佈；引用規格時要標明型號 |
| os-case-studies | 「Mac OS 使用 PowerPC」 | Mac 於 2006 年改用 x86，2020 年起使用 Apple Silicon（ARM） |
| interrupts | 「處理中斷時停用所有中斷」 | 現代系統以中斷優先權遮蔽同級或較低優先權，並允許巢狀中斷 |
| storage-hierarchy | SRAM 存取 10–30 ns | 現代 L1/L2 約 1–4 ns；舊數據要標成歷史值 |
| api-vs-syscall | 「malloc/free 都用 brk()」 | glibc 對大配置（預設 ≥128 KiB）用 `mmap()`；`free()` 不一定觸發 syscall |
| vm-concepts, trap-and-emulate | 「VM 因 critical instruction 難以實作」，且未提硬體輔助 | x86 的 sensitive-but-unprivileged 指令問題由 binary translation，以及後來的 VT-x/AMD-V 解決 |
| vm-concepts | 「VMware 以應用程式方式在 user mode 執行」 | 這只是 type 2（Workstation）；ESXi 是 type 1 |
| containers, paravirtualization | 把 Solaris zones 放在 paravirtualization 下 | zones 是 OS 層級虛擬化（容器），與 paravirtualization 無關 |
| context-switch | context switch 需 1–1000 ms | 單位是 µs，現代系統通常為數 µs |
| scheduling-queues | medium-term scheduler「Ready → Wait」 | swap out／in：ready ⇄ ready-suspended，blocked ⇄ blocked-suspended |
| process-lifecycle | fork 後「透過共享變數溝通」 | 父子行程的位址空間各自獨立（COW），要溝通必須用 IPC |
| process-lifecycle | fork 範例使用 `void main`、未宣告 `status`、缺 header | 使用 `int main`，`#include <unistd.h>`、`<sys/wait.h>`，`int status;` |
| process-lifecycle | 「父行程結束時，所有子行程連帶終止（cascading termination）」 | UNIX/Linux 預設不會；孤兒行程由 init/systemd（或 subreaper）收養 |
| shared-memory | 把 `shmget/shmat` 稱為 POSIX，且 `char* id = shmget(...)`、`shmctl(shared_memory, ...)` | `shmget` 屬 System V，回傳 `int`；`shmctl(id, IPC_RMID, NULL)`。POSIX 版為 `shm_open` + `ftruncate` + `mmap` |
| rpc | 「exact once」 | exactly-once |
| pthreads | `static_cast <long*> threadId`；傳 `&tid`（迴圈變數）給每個執行緒 | `static_cast<long*>(arg)`；傳 `&tid` 會造成資料競爭，且迴圈結束後 `tid` 生命週期已過 → 改用每個執行緒獨立的陣列元素，或把值轉型後直接傳 |
| linux-clone | 「Linux 不支援多執行緒」 | 自 2.6（NPTL）起 Linux 以 `clone()` 實作 1:1 核心執行緒；核心統一以 task 表示行程與執行緒 |
| scheduling-basics | 「Mac OS X 8 採 preemptive scheduling」 | Mac OS X（Mac OS 8/9 是協同式多工） |
| linux-cfs | 把 O(1) 排程器當成 Linux 現況：優先權 100–140、只有 user mode 可被搶占 | O(1) 只用於 2.6.0–2.6.22；2.6.23 起是 CFS，6.6 起是 EEVDF。一般任務優先權為 100–139（nice −20..19），核心自 2.6 起可被搶占 |
| real-time-scheduling | 只講 RM／EDF 規則，沒有可排程性判斷 | RM 充分條件：U ≤ n(2^{1/n}−1)；EDF：U ≤ 1 |
| mutex-spinlock | `pthread_mutex mutex;`、`pthread_mutex_destory` | `pthread_mutex_t`、`pthread_mutex_destroy` |
| semaphores | `sem_init(&sem)`、`sem_destory` | `sem_init(&sem, 0, 1)`、`sem_destroy` |
| semaphores | 「binary semaphore 就是 mutex lock」 | mutex 有擁有者，只能由上鎖者解鎖；binary semaphore 沒有 |
| software-mutual-exclusion, memory-barriers | 證明完 Peterson 演算法，卻沒說明實際硬體的限制 | 現代 CPU 會做 store→load 重排序、編譯器也會最佳化，所以必須加 memory barrier 或使用 `atomic` |
| monitors | condition variable 以 `if` 判斷後就 `wait` | Mesa 語意加上 spurious wakeup，必須用 `while` |
| linking-loading | `desym()`；「靜態連結由 loader 完成」 | `dlsym()`；靜態連結由 linker 完成 |
| swapping, demand-paging | 「midterm scheduler」 | medium-term scheduler |
| hierarchical-paging | 「Linux 使用三層分頁」；64-bit 範例使用 4-byte PTE | Linux 使用 4 層（2.6.11 起）／5 層（4.14 起）。x86-64 為 48-bit VA、每層 9 bits、8-byte PTE |
| segmentation | 「段表映射二維實體位址」 | 段表把二維**邏輯**位址 (seg, offset) 映射到一維實體位址 |
| page-replacement | 只列出 LRU 近似演算法的名稱 | 需完整說明並模擬 additional-reference-bits、second-chance（clock）、enhanced second-chance |
| file-permissions | owner=7、group=6、others=4，指令卻寫 `chmod 664` | 應為 `chmod 764` |
| file-permissions | 「為每個使用者建立 ACL」 | ACL 附在**每個檔案**上，列出各使用者／群組的權限 |
| links | 用 `ln -s` 當例子，卻討論參照計數 | 參照計數屬於 hard link；刪除 symlink 的目標會留下 dangling link |
| journaling | 「只記錄中繼資料的日誌一律能保護檔案內容」；重做時把資料區塊也寫回 | 只有 `data=ordered`（提交前先寫資料）能保證；`data=writeback` 當機後可能露出區塊的舊內容。重做只能複製日誌裡有的區塊 |
| fs-open-read-path | 冷快取的路徑查找要讀根目錄 inode | 教科書（OSTEP 式）計數如此；Linux 在掛載時就把根 dentry／inode 固定在記憶體中，所以真正全冷時少一次 |
| allocation-methods, fs-case-studies | 「FAT32 用於 MS-DOS 與 OS/2」 | FAT32 隨 Windows 95 OSR2（1996）推出；MS-DOS／OS/2 主要使用 FAT12/16 |
| signals | `SIGPIPE` 列為非同步訊號 | `write()` 到讀取端已關閉的 pipe，由寫入的執行緒自己引發，送給該執行緒：屬同步訊號 |
| vm-considerations | 逐欄走訪的 page fault 是逐列的「列數」倍 | 每列一頁、frame 不足時，逐列 R 次、逐欄 R×C 次：倍率是**欄數**；方陣範例看不出差別 |
| implicit-threading | fork-join 加速比把 combine 步驟算進工作量 | 以循序迴圈的工作量 ÷ 時間計算；否則切得越細（combine 越多）反而顯示越高的加速比 |
| vm-memory | double paging 是「宿主逐出客體已換出的 page」 | 宿主先換出某頁，客體之後也選中同一頁要寫到自己的交換空間，宿主得先把它讀回來（Waldspurger 2002） |
| atomic-instructions | 有限等待 test-and-set 進入後沒有清 `waiting[i]` | 進入後要設 `waiting[i] = false`，否則之後的釋放可能把鎖交給已不在等待的執行緒，鎖從此沒人釋放 |
| os-case-studies | Windows 能跨 x86／ARM／Itanium 是 HAL 的功勞 | HAL 只隱藏同一架構下的晶片組差異；換指令集要移植核心。x64 自 Windows 10 2004 起 HAL 在核心內，`hal.dll` 只是轉呼叫的空殼 |
| raid | RAID 6 兩顆故障，重建一顆後就「恢復完整備援」 | 仍有磁碟故障時陣列仍是降級狀態 |
| vm-case-studies | Windows 把最舊的 standby page 先移到 free list 再清零 | standby page 不降級；free 與 zeroed 串列都用完時才直接挪用最低優先權 standby 串列（Vista 起分 0–7 共 8 條）中最舊的 page |
| cow-log-structured-fs | 引擎與 `code.ts` 的清理順序不同（先寫回 vs 先釋放） | 本站模型先把存活區塊讀進記憶體、釋放 segment 再寫回（全滿也能清）；真實 LFS 保留乾淨 segment，先寫到那裡再釋放 |
| glossary | page fault 是 trap（同檔又把 trap 定義為軟體觸發） | page fault 是 CPU 產生的例外（fault）；trap 的定義註明許多教科書也把例外統稱 trap |
| glossary | page fault 只寫「page 未映射到有效 frame」 | 也包括已映射但違反保護位元的存取（寫入唯讀 page、從 NX page 取指令；COW 就靠這個） |
| nvm-ssd | 「25% over-provisioning」不說分母 | 規格書通常以邏輯容量為分母：(16 − 12) / 12 = 33%；以實體容量為分母才是 25%，要寫明 |
| critical-section、scheduling-basics | 「Linux 可編成 none／voluntary／full 搶占」不標版本 | lazy 自 6.13 起；7.0 起支援 lazy 的架構（x86、arm64、RISC-V 等）只剩 full 與 lazy（預設 lazy），`preempt=` 也一樣受限 |
| atomic-instructions | 「RISC-V 只有 LL/SC」 | Zacas（2023 批准）提供原生 CAS；ARM 自 v8.1 有 CAS |
| deadlock-conditions、deadlock-prevention | 把「trylock 失敗就放掉」歸類當成錯誤 | 本站歸在打破持有並等待（約定已寫）；OSTEP 第 32 章與 OSC 10th §8.5.3 歸在不可搶占——兩者並陳，不是錯 |
| mutex-spinlock、kernel-synchronization | 「Windows `CRITICAL_SECTION` 先自旋」 | 只有設定 spin count 才自旋 |
| readers-writers | 「glibc 可選偏好寫者」 | glibc 忽略 `PTHREAD_RWLOCK_PREFER_WRITER_NP`；只有 `…_NONRECURSIVE_NP` 真的偏好寫者 |
| memory-barriers | 「Intel SDM §8.2」不寫版本 | Memory Ordering 在 080 版（2023-06）是 Vol. 3A §9.2，更早版本是 §8.2 |
| lock-free | 「Arm TME 曾支援」 | TME 是已撤回的規格 |
| linux-cfs | 新任務「lag 為 0，與 Linux 相同」 | Linux 只給新 fork 的任務半個 slice 當第一個 deadline（`PLACE_DEADLINE_INITIAL`） |
| sockets | 「6.5 起前 4 次 SYN 相隔 1 秒，6 次後失敗」 | `tcp_syn_linear_timeouts`＝4 表示前 5 次相隔 1 秒；線性次數加在 `tcp_syn_retries`（6）之上，共 10 次、約 131 s |
| pipes | 「pipe 預設 64 KiB」 | 2.6.11 起是 16 個 page（4 KiB page 時才是 64 KiB）；描述子也能用 `SCM_RIGHTS` 傳，不是只能繼承 |
| system-call-path | 組語 `call *sys_call_table` 配 `__x64_sys_write` | 4.15 以前組語直接查表；4.16 起 `call do_syscall_64`；`__x64_sys_*` 是 4.17 起；6.9 起是 `switch`（`x64_sys_call`）。不要混寫版本 |
| boot-process | 「Windows 執行 `bootmgr`、`winload.exe`」 | 那是 BIOS 路徑；UEFI 上是 `bootmgfw.efi`、`winload.efi` |
| boot-process、storage-management | MBR 開機碼 440 與 446 B 混用 | 傳統版面 446 B；現今版面 440 B 程式碼＋4 B 磁碟簽章＋2 B 保留，寫明是哪一種 |
| io-request-lifecycle | EOI 寫進裝置暫存器；NVMe 驅動用 `irq_poll` | EOI 送給中斷控制器（讀狀態暫存器才是向裝置確認）；nvme-pci 不用 `irq_poll`，在 MSI-X 處理常式批次完成，另有輪詢佇列；`blk_rq_map_sg()` 用到 6.16 |
| io-performance | 「NIC／NVMe 常超過記憶體匯流排」 | 單一裝置頻寬遠低於每插槽 DRAM 頻寬；瓶頸通常是 CPU 核心 |
| file-locking | 強制式鎖「拒絕」衝突存取 | Linux（到 5.15 移除）沒設 `O_NONBLOCK` 時讓呼叫阻塞，設了才回 EAGAIN；「拒絕」是 Windows `LockFileEx` |
| directory-structures、links | 「UNIX 絕不允許對目錄建硬連結」 | `.`／`..` 就是核心維護的目錄硬連結；POSIX 允許實作讓特權行程這麼做，Linux 一律 EPERM |
| fs-structures | 「NTFS 改把名稱放在 MFT 記錄」 | NTFS 目錄是檔名的 B-tree 索引，指向 MFT 記錄；記錄的 `$FILE_NAME` 也存名稱 |
| fs-performance | 「偵測到循序模式之後才預讀」 | Linux 從檔案第一頁讀起就直接設初始預讀視窗 |
| cow-log-structured-fs | 「WAFL 是 LFS 的後代」 | WAFL 是受 LFS 啟發的 COW 設計，沒有 segment 與 cleaner |
| raid | MTTDL ≈ MTTF²/(2·MTTR) 不寫前提 | 假設故障獨立且 MTTR ≪ MTTF，實務上偏樂觀（同批出廠、重建負載） |
| page-protection-sharing | 「沒有 MMU 支援只可寫入的 page」 | MIPS 的 RI／XI 做得到；只能說 x86-64、RISC-V 沒有 |
| tlb | 「TLB 同時比較所有項目」；「較舊的 SPARC 用軟體管理 TLB」 | 集合關聯式只比一組；軟體管理 TLB 是 SPARC V9（UltraSPARC），V8 是硬體走訪 |
| paging-translation、hierarchical-paging | 「x86-64 page number 36 位元」；P4D 全名亂寫 | 36 位元的前提是 48 位元、4 層 paging（LA57 是 45 位元）；P4D＝page level 4 directory |
| vm-considerations | 「逐欄錯誤是逐列的欄數倍」 | 倍率＝min(欄數, 每頁元素數) |
| vm-case-studies | 把 Windows working set 當成 Denning 的定義；flusher 一定負責寫回 | Windows working set 是目前映射的 page；kswapd 在大量 dirty 時也可能親自寫回，要寫「通常」 |
| revocation | 「Windows 權杖會到期」；BSD `revoke()` 可用於任何檔案 | Windows access token 不支援到期，跟著登入 session；`revoke()` 只用於字元裝置（OpenBSD 只限 tty） |
| authentication | 「NIST 建議 memory-hard 雜湊」不標版本 | SP 800-63B rev 3 有寫；-4（2025）只要求加 salt 並帶成本參數；Argon2id／scrypt 是 OWASP 的建議 |
| security-threats | 「Secure Boot 擋可移除媒體開機」 | 只擋未簽章的開機程式；保護被偷磁碟裡資料的是全碟加密 |
| containers | 「cgroups 2007」 | 2.6.24（2008-01）併入主線 |
| distributed-file-systems | 「OpenAFS chunk 預設 64 KB」 | 記憶體快取 8 KB，磁碟快取 256 KB–1 MB |
| hardware-virtualization | EPT violation「把錯誤轉給客體」 | 通常是延遲配置 frame 或模擬 MMIO |
| multiprocessor-scheduling | 大小核感知配置「最省能」 | 大核每單位工作較耗能；感知配置是用能耗換完成時間 |
| 測驗與旁白 | 講一般規則時用畫面上的事件名（a、b）；「暴增」「約三分之一」這類定量詞 | 一般規則用 x、y；定量說法寫成具體數字並加 claims 測試 |
| process-lifecycle | 子行程 `printf` 後直接 `_exit()` | `_exit()` 不清空 stdio：導向檔案或 pipe 時輸出遺失，要先 `fflush(stdout)`；有 fork 的範例要用 `./a.out \| cat` 跑一次 |
| pipes、io-interface | `fcntl(fd, F_SETFL, O_NONBLOCK)` | `F_SETFL` 整組取代狀態旗標，要寫 `fcntl(fd, F_SETFL, fcntl(fd, F_GETFL) \| O_NONBLOCK)` |
| process-memory-layout | text「唯讀、可執行」，含字串常值 | 現代 GNU ld 把 `.rodata` 放在唯讀、不可執行的段 |
| interrupts | 8259「IRQ 編號越小優先權越高」 | 兩顆串接後是 IRQ 0、1、8–15、3–7 |
| kernel-modules | 「非 GPL 授權」會污染核心 | 只有與 GPL 不相容的授權（Dual BSD/GPL 不算） |
| threading-models、boot-process | 「kernel thread」只有一種意思 | 承載使用者執行緒的核心排程實體 vs Linux 只在核心執行的 kthread（kthreadd 的後代）；`gettid()` 回傳 TID |
| mutex-spinlock、kernel-synchronization | `spinlock_t` 一律關閉搶占 | 只在未啟用 PREEMPT_RT 的核心；PREEMPT_RT 下是會睡眠的 rt_mutex，只有 `raw_spinlock_t` 自旋 |
| atomic-instructions、kernel-synchronization | qspinlock「每個等待者在自己的 cache line 上自旋」 | 佇列頭（與 pending 等待者）在鎖字組上自旋，其餘在各自的 per-CPU MCS 節點上 |
| liveness | Pathfinder 由看門狗重新啟動、只對那把鎖開 PI | `bc_sched` 發現錯過截止時間而重設；修正是 `selectLib` 全域選項 |
| bankers-algorithm | 安全狀態「不可能死結」 | 「一定能避免死結」（作業系統之後只核准安全的請求），與 glossary safe-state 一致 |
| cpu-scheduler | 切換期間的搶占者一律「在切換期間到達」 | 也可能是切換期間被老化提升（reason `switch-aging`） |
| linux-cfs | 新任務從 `min_vruntime` 起算 | 2.6.23–6.5 的 CFS 有 `START_DEBIT`：新 fork 的任務再加一個 `sched_vslice` |
| page-protection-sharing、copy-on-write | 保護錯誤與 page fault 是兩種例外 | x86 同為 #PF（錯誤碼 bit 0）；ARM64 同一 abort、FSC 不同 |
| hierarchical-paging、segmentation-paging | 非正規位址一律 #GP；描述子不存在一律 #NP | 經由 SS（以 RSP／RBP 為基底，或 push／pop、call／ret 等 stack 操作）是 #SS；載入 SS 時不存在是 #SS；載入 CS／DS／ES／FS／GS，或 LLDT、LTR、使用 gate／TSS 時遇到不存在，才是 #NP |
| linking-loading | 延遲綁定是預設 | Ubuntu 的 gcc 預設 `-z now`（BIND_NOW），Fedora 套件也如此；看延遲綁定要 `-Wl,-z,lazy` |
| vm-case-studies | zswap 把壓不小的 page 送到磁碟 | 6.17 以前如此；6.18 起原樣存入池中（writeback 關閉時拒收、留在 RAM） |
| memory-mapped-files、vm-considerations | `msync()` 一律強制寫回；`mlock()` 可當 DMA 釘住 | 只有 `MS_SYNC` 等待寫回（`MS_ASYNC` 在 Linux 不做事）；`mlock` 不防遷移，DMA 用 `pin_user_pages()` |
| io-methods | NVMe「只要數微秒」 | NAND 讀取數十 µs；只有 Optane 這類媒體不到 10 µs |
| io-interface、kernel-io-subsystem | 模擬用 ms 級系統呼叫／複製時間不加說明 | 約定寫明是示意值（真實系統呼叫約數百 ns） |
| file-permissions | 寫入檔案一律清 setuid／setgid | 只在寫入者沒有 `CAP_FSETID` 時；不要寫「setgid 只在 g+x 時才清」 |
| links | 目錄連結數＝2＋子目錄數 | ext4 等傳統檔案系統如此；Btrfs 一律 1 |
| allocation-methods、fs-case-studies | COW 檔案系統「從不就地覆寫」 | 根指標（superblock／uberblock）就地改寫；Btrfs 可用 `chattr +C` 關閉 COW |
| journaling | ext4 三種日誌模式並列 | `data=journal` 自 7.3 起棄用，預計 2028-01 移除 |
| trap-and-emulate | 「早期 x86」的 `pushf`／`popf` 不是特權指令 | 至今仍不是；VT-x 靠 non-root 模式與 shadow eflags 避開 |
| distributed-coordination | ZooKeeper 用 Paxos／Raft | 用 Zab |
| authentication | 慢速雜湊每次登入「幾毫秒」 | OWASP 最低參數約數十到數百毫秒 |
| liveness、trap-and-emulate、fs-performance、storage-hierarchy | code.ts 或引擎的語句順序和真實核心、畫面步驟不一致 | 依程式順序寫：優先權繼承在 `block()` 之前；`cli` 在讀共享變數之前；命中與未命中兩條路徑都先 free-behind 再預讀；先騰出 L1 空間再放進 L2。改了順序要逐步 dump 每個 preset，確認結尾數字 |
| beladys-anomaly | 單一步「只有大記憶體出錯」說成異常 | 異常看整串總錯誤數；單步只是「較大記憶體多出的錯誤」 |
| kernel-io-subsystem 等測驗 | 只核對答案數字 | 解析的算式也要重算，並套到其他 preset 驗證（Q2：5×6＋3＋3＝36） |
| tlb | x86 shootdown 只能用 IPI | AMD `INVLPGB`，Linux 6.15 起用於核心映射與同時在 4 顆以上 CPU 執行的行程 |
| linux-cfs、cpu-scheduler | 模擬每 tick 重選 vruntime 最小者而不標簡化；剛切入就被搶占仍說「正在執行」 | 約定寫明簡化（真實 CFS 用完 `sched_slice` 才換）；依狀態判斷剛切入，不依 index |
| resource-allocation-graph | 「有多實例資源時環不充分」 | 看的是環上的資源；每個資源只有一個實例的環仍是死結 |
| liveness | CFS／EEVDF 避免飢餓 | 只在公平類別內；即時工作仍優先（6.12 起 fair deadline server） |
| revocation | Linux 只在 `open()` 檢查權限 | 只對 DAC 權限位元成立；SELinux 等 LSM 在 read／write 時重新檢查 |
| exploit-mitigations | W^X 是 MMU 規則 | 建立在 NX 之上的 OS 政策；Linux 預設仍允許 RWX `mmap` |
| sandboxing | bounding set 遮罩所有 capability 集合 | 只限制可取得的 permitted 集合，不遮罩 inheritable |
| containers | IPC namespace 隔離所有共享記憶體 | 只隔離 System V IPC 與 POSIX 訊息佇列；`/dev/shm` 靠 mount namespace |
| live-migration | post-copy 只怕目的地失效 | 任一端主機失效都會失去 VM |
| sockets、linux-clone、context-switch、system-call-path | 真實工具或函式的名稱、層次照記憶寫 | `ss` 印 `ESTAB`；glibc 2.34 起 `clone3()`；`switch_mm_irqs_off()`；syscall 編號在 C 的 `do_syscall_64` 檢查 |
| cow-log-structured-fs 等 preset | preset 名稱說「填滿」但引擎沒到 | 用引擎確認名稱描述的狀態真的發生 |
| mount namespace、GOT 等「預設」說法 | 沒分清核心預設與發行版／工具預設 | systemd 把掛載設為 shared；Ubuntu／Fedora 預設 full RELRO |

### 1.1 系統運作模擬（`src/system/`）

| 情境 | 容易寫錯的說法 | 正確內容 |
|---|---|---|
| 讀取檔案、存取記憶體 | NVMe 完成中斷「經由 I/O APIC 送到 CPU」 | MSI／MSI-X 是經 PCIe 直接寫到目標 CPU local APIC 的記憶體寫入，不經過 I/O APIC；I/O APIC 只處理傳統的 IRQ 線（例如 PS/2 鍵盤的 IRQ 1） |
| 執行程式 | 「`waitpid()` 回傳結束狀態」 | 回傳子行程 PID；結束狀態經由 `int *status` 寫回 |
| 開機 | 「核心建立頁表後開啟分頁」 | x86-64 的 64 位元模式一定開著分頁，UEFI 韌體也已在分頁下執行；核心是改用自己的頁表並把自己對應到高位址 |
| 按下鍵盤 | 行規範與回顯在中斷處理程式中完成 | i8042 中斷處理程式只讀掃描碼、排入佇列；`flush_to_ldisc` 在 kworker 中執行行規範與回顯 |
| 計時器中斷 | 內容切換「先存暫存器，再載入 CR3」 | `context_switch()` 先 `switch_mm_irqs_off()`（CR3），再 `switch_to()`（存／取暫存器與堆疊指標） |
| 執行程式 | 動態連結程式的第一道指令在 `_start` | 動態連結時第一道指令在動態載入器（ld.so）；要讓 `_start` 成為第一道指令須用靜態連結 |
| 計時器中斷 | `scheduler_tick()` | Linux 6.10 起改名為 `sched_tick()` |
| 計時器中斷 | 「時間片還沒用完，所以繼續跑」（行程已跑滿一個 4 ms tick） | EEVDF 預設 base slice 是 0.70 ms（6.6–6.14 為 0.75 ms）×（1 + log2 min(CPU 數, 8)），預設值最多約 3 ms（6.15 起 2.8 ms；6.12 起可用 `sched_setattr` 要求更長的 slice），所以 250 Hz（4 ms）以下的 tick 跑滿一個必定用完；1000 Hz（Arch、Fedora、openSUSE、Ubuntu）的多核機器上 1 ms tick 可能比配額短，旁白要寫明 4 ms／250 Hz 的前提，所以繼續執行的情境也要設 need_resched、呼叫 `schedule()` 再選回原行程（面板亮 flag、check、pick，不亮 switch）；繼續執行的理由應是對方不符合資格（vruntime 高於平均，lag < 0） |
| 鎖競爭 | futex mutex 解鎖時「寫回 0（store-release）後發現有等待者」 | 普通寫入無從得知有沒有人在等；解鎖必須用原子交換（`xchg`）取回舊值，舊值為 2 才呼叫 `FUTEX_WAKE(1)` |
| 鎖競爭 | 被喚醒的等待者「重試 CAS 0 → 1」 | 必須寫入 2（glibc 以 `xchg` 換入 2）；寫 1 會讓其他仍在睡的等待者在下次解鎖時永遠不被喚醒 |
| 鎖競爭 | `LOCK CMPXCHG`／`XCHG` 失敗後兩核快取行都是 S | 帶 LOCK 的讀改寫（即使 CAS 失敗）都要獨占快取行：執行者 M、其他核心 I；自旋鎖寫入 0 時也是把快取行搶回並讓對方失效，值留在快取而非直接寫進 RAM |
| 容器與虛擬機 | VM Exit 計為例外／分頁錯誤；KVM「經 EPT 轉換並模擬 virtio 請求」 | VM Exit 不是例外，也不是使用者↔核心的模式切換；virtio 通知通常由 ioeventfd 交給 QEMU 的 I/O 執行緒處理，QEMU 以自己的位址空間對應客體 RAM，不靠 EPT 走訪 |
| 容器與虛擬機 | 客體核心程式碼以宿主使用者模式（CPL 3）、宿主位址執行 | 客體在 VMX non-root 模式下以自己的特權等級與客體虛擬位址執行；CR3 是客體自己的頁表根，EPT 根在 VMCS；QEMU 的使用者狀態存在 vCPU 執行緒（`ioctl(KVM_RUN)`）的 pt_regs |
| 執行程式、開機 | `execve()` 之後 CR3、位址空間不變；「execve 在新程式中返回」 | `execve()` 建立新的 mm（新頁表根、新 CR3）；成功時不返回，而是從新映像的進入點開始執行 |
| 接收網路封包 | `tcp_recvmsg()` 虛擬碼 `return len;`；「幾乎什麼都不做」的硬中斷比做完 IP/TCP 的 softirq 還久 | 回傳實際複製的位元組數（請求 4096、收到 1460）；硬中斷只排定 NAPI，耗時要比 softirq 短 |
| 各情境的 pt_regs | 系統呼叫存下的使用者 RIP 是「呼叫 `read()` 的那一行」 | `syscall` 把下一道指令（glibc 包裝函式內、`syscall` 之後）存入 RCX，`sysret` 正是回到那裡；被搶占而在就緒佇列的行程、睡在核心裡的行程也都有 pt_regs |
| 執行程式 | `/dev/pts/N` 的輸出「由主控台驅動程式畫到螢幕」 | pty 的輸出交給終端機模擬器；直接由主控台驅動程式畫的是 `/dev/ttyN` 虛擬主控台 |
| 按下鍵盤、讀取檔案 | CPU 從閒置被中斷喚醒時「切換到核心模式」 | 閒置任務本來就在核心模式，沒有使用者↔核心模式切換（計數器也不計） |
| 開機 | 「systemd 呼叫 `fork()` 與 `execve()`」 | `fork()` 由 systemd 呼叫，`execve()` 由子行程呼叫 |
| 開機 | 上電到第一道指令 1 ms；寫出 `login: ` 1 ms | 電源穩定（power-good）約需 0.1 秒以上；寫 7 個字元到主控台只需數十微秒 |
| 鎖競爭（單核 spinlock） | T1 解鎖後 T2 立刻（約 1 µs）重試成功 | T1 解鎖後繼續使用 CPU，T2 要等之後的計時器中斷才會再被排程，約多等一個 tick |
| 存取記憶體 | 記憶體存取「每秒數百萬次」 | 一顆核心每秒可達數十億次 |
| 計數器（引擎） | 行程因阻塞型系統呼叫（如 `epoll_wait()`）讓出 CPU 時，把「切換」再算一次進出核心 | 那次系統呼叫就是讓出 CPU 的入口，不另計；在其他 CPU 上的額外系統呼叫用 `syscallsOn` 指定 |
| 各情境的暫存器 | CPU 切到閒置或其他行程時 CR2 歸零 | CR2 不隨工作保存或恢復，一直保留上一次 page fault 的位址；切到閒置用 `IDLE_SWITCH`（不含 CR2） |
| 接收網路封包 | `skb_copy_datagram_iter()` 的 RSI 是目的緩衝區、RDX 是長度 | 簽章為 `(skb, offset, to, len)`：RSI＝offset、RDX＝`&msg->msg_iter`、長度在 RCX（核心內的 RDI／RSI／RDX 不加註記，見「核心內暫存器」） |
| 按下鍵盤 | `echo_char()` 的 RDI 是 tty、RSI 是字元（照抄 `n_tty_receive_char(tty, c)`） | 簽章是 `echo_char(c, tty)`：RDI＝字元、RSI＝tty；暫存器的值要照每個函式自己的簽章（核心內不加註記，見「核心內暫存器」） |
| 各情境的使用者緩衝區 | stack 上的 `buf` 位址低於 `read()` 內的 RSP | stack 向下長，呼叫者的區域變數在 RSP 之上；整塊緩衝區（含長度）都要在 RSP 之上、stack VMA 之內 |
| 開機、執行程式 | `execve()` 後剛到 `_start` 的 RFLAGS 是 `0x246` | `start_thread()` 只設 IF：`0x202`（`IF_START`）；`userSaved()` 預設 `IF_ON`，新映像要傳 `IF_START` |
| 計時器中斷 | 「繼續執行」情境的 tick 不設 need_resched | 見上一列：仍設旗標、呼叫 `schedule()` 再選回原行程；tick 處理常式 6.9 起是 `tick_nohz_handler`（`sched_tick` 自 6.10），不要和 `tick_sched_timer`（到 6.6）混用 |
| 系統呼叫入口 | RIP 在 `entry_SYSCALL_64+0` 時 RSP 已是核心 stack；`push rcx` 在 `push r11` 前 | SYSCALL 不換 stack，`+0` 時 RSP 仍是使用者的；序言先存使用者 RSP、換 stack，再依序推 R11（RFLAGS）、RCX（RIP） |
| 執行程式 | 已在 page cache 的讀取 fault 走 `filemap_fault` | 走 `do_read_fault` → `filemap_map_pages`（fault-around，順便映射鄰近頁） |
| 記憶體存取 | 走訪時 miss 的是 PML4E；換入的匿名頁一律唯讀 | 上層由分頁結構快取命中，miss 的是最下層 PTE 那條 line；6.11 起獨占的匿名頁讀取 fault 也映射成可寫（RW、不設 D） |
| 雙核情境 | 把任務放到停在 `hlt` 的 CPU 上不算中斷；兩顆 CPU 的 idle 共用一個 stack | 喚醒停在 `hlt` 的 CPU 要 IPI（fork 是 reschedule IPI，futex／SIGCHLD 走 function-call IPI）；每顆 CPU 的 idle task 有自己的 stack |
| 開機 | UEFI 開機服務期間 RFLAGS＝0x2；「之後所有行程都是 PID 1 的後代」 | boot services 期間 IF＝1（UEFI 2.10 §2.3.4），只有 reset 是 0x2；核心執行緒來自 PID 2 的 `kthreadd` |
| 核心內暫存器 | 在核心步驟替 RDI／RSI／RDX 加使用者端或別的函式的註記 | 核心與 idle 模式下 RDI／RSI／RDX 不加註記（引擎 `kernelArgsPlain()` 統一處理） |
| 計時器中斷 | 計時器「倒數到零」 | 現代 x86 用 TSC-deadline 模式 |
| 讀取檔案、disk-scheduling、nvm-ssd | NVMe 不用 I/O 排程器「因為沒有 seek」 | 核心依硬體佇列數決定；單一佇列裝置（含 SATA SSD）預設 mq-deadline |
| 開機 | reset 時 RIP＝0xFFFFFFF0；GRUB 呼叫 `ExitBootServices()`；systemd 用 `fork()` | EIP＝0xFFF0、CS base 0xFFFF0000；核心 EFI stub 呼叫；systemd 255+ 用 `posix_spawn()`＋`systemd-executor` |
| 執行程式 | 先丟掉舊位址空間再讀 ELF 標頭 | `load_elf_binary()` 先檢查標頭與程式標頭，才 `begin_new_exec()` |
| 存取記憶體 | RIP 位移與 listing 的指令長度不符 | 依編碼計算（`mov rax,[rdi]` 3 bytes） |
| 鎖競爭 | glibc `pthread_spin_unlock` 存入 0 | x86-64 存入 1（1＝空閒）；示範 xchg 0/1 迴圈要用自寫的 `spin_lock` |
| 容器與虛擬機 | syscall 返回後使用者 RDI／RSI 變回 C 引數 | `syscall` 只改 RAX、RCX、R11；`open()` 以 `openat(AT_FDCWD, …)` 進入 |
| 存取記憶體、網路封包 | 單核喚醒「一定」搶占使用者任務 | 只是「通常」（EEVDF wakeup preemption） |
| 按下鍵盤 | 行規範先入隊再回顯；Enter 送 `\n` | n_tty 先回顯、再入隊、換行後才更新 canon_head 並喚醒；Enter 送 `\r`，靠 `ICRNL` 轉成 `\n` |
| 開機 | 動態連結程式 `execve()` 後保存的 RIP 指向程式自己的 `_start` | 指向 ld.so 的 `_start`；這時位址空間還沒有 libc |
| 執行程式（雙核） | 結束的行程切到 idle 後 PGD 立即釋放 | idle 以 lazy TLB 接手它的 mm；PGD 要等這顆 CPU 切到使用者任務才釋放 |
| 各情境的暫存器 | 暫存器值和被高亮的指令不符 | `__switch_to_asm` 進入時 RDI／RSI＝prev／next；`spin_lock+N` 時 EAX 要符合已執行的指令 |
| 計時器中斷 | EEVDF slice「最多約 2.8 ms」不分版本 | 只對預設 slice：6.6–6.14 約 3.0 ms，6.15 起 2.8 ms |
| 容器與虛擬機 | KVM listing 由 `vmx_vcpu_run()` 呼叫 `vmx_vmenter()` 與 `handle_exit()`；`do_filp_open()` 標在 `fs/open.c` | `vmx_vmenter` 6.1 前已併入 `__vmx_vcpu_run`；`vcpu_enter_guest()`（x86.c）先呼叫廠商的 `vcpu_run`、再呼叫 `handle_exit`（`vmx_handle_exit` → `handle_io`）；`do_filp_open`／`path_openat` 在 `fs/namei.c`（7.0 起改名 `do_file_open`，本站標 6.x 保留舊名） |

### 1.2 個別課程的細節要點

- 分頁保護（13.4）：x86 項目沒有獨立的讀位元（存在即可讀；R/W + NX）；PTLR 是教科書單層頁表的概念，現代多層 MMU 沒有；ARM64 以 AP／UXN／PXN 編碼；Linux 對未對應與權限違規都送 SIGSEGV，但 si_code 分別為 SEGV_MAPERR 與 SEGV_ACCERR。
- 需求分頁（14.1）：有效位元為 0 不等於非法——合法性記在作業系統自己的記錄；磁碟 I/O 完成後行程先進入就緒態，再回到執行；髒犧牲者的寫回也會讓行程等待；major fault 需要磁碟 I/O、minor fault 不需要（分頁快取、交換快取、填零頁）；故障成本在 SSD 上是數十微秒，仍約為記憶體存取的數百倍。
- 寫入時複製（14.3）：第二次 fork 時，仍帶 COW 旗標的分頁也要計入「立即複製會複製」；Windows 沒有 `fork()`（只有對應區段的 copy-on-write 檢視）；`MAP_SHARED` 不是 COW；`vfork()` 會暫停父行程；清零頁的主因是不洩漏其他行程的資料；Linux 讀取未觸碰的匿名分頁時對應共用零頁。
- 分頁緩衝（14.6）：用「soft page fault（軟性分頁錯誤）」而不是「軟錯誤」（易與 soft error 混淆）；free-frame pool 搭配 LRU、不預先分頁時，硬性分頁錯誤與讀取次數不變（使用中加 free list 的 page正好是最近使用的那些），好處只在等待時間；VAX/VMS 是每行程 FIFO，另有已修改串列；預讀只用空的或空閒的 frame；Linux 對檔案映射的 page fault 用 read-around，非循序存取會讓預讀停止或重設；`vm.page-cluster` 是對數。

## 2. 經典數值範例（engine 測試基準，已驗算）

| 課程 id | 輸入 | 預期結果 |
|---|---|---|
| cpu-scheduler | FCFS：P1=24, P2=3, P3=3（同時到達） | AWT = 17；順序改為 P2, P3, P1 時 AWT = 3 |
| cpu-scheduler | 到達/burst：P1 0/9, P2 1/4, P3 3/1, P4 5/3（本專案自訂數值）；non-preemptive SJF | 執行順序 P1, P3, P4, P2；AWT = 5.75；回應時間 0/12/6/5 |
| cpu-scheduler | 同上，SRTF | P1 0–1, P2 1–3, P3 3–4, P2 4–6, P4 6–9, P1 9–17；AWT = 2.5；回應時間 0/0/0/1 |
| cpu-scheduler | 優先權（數字小者優先，同時到達）：burst/優先權 P1 6/2, P2 3/4, P3 8/1, P4 2/5, P5 4/3（本專案自訂數值）；non-preemptive | 順序 P3, P1, P5, P2, P4；等待 8/18/0/21/14，AWT = 12.2（同一組用 SJF 為 6.2） |
| cpu-scheduler | 飢餓：P1 0/3/1、P2 0/2/5，之後每 3 單位到達一個 burst 3、優先權 1 的工作（到 18；本專案自訂數值），優先權（可搶占或不可搶占） | 老化 0 時 P2 等待 21；老化 2 時 P2 在 t = 8 升到 1、等待 9 |
| burst-prediction | α=1/2、τ₀=12，t = 4,6,3,5,15,16,15（本專案自訂數值） | τ = 12, 8, 7, 5, 5, 10, 13, 14 |
| quantum-tradeoff | RR，burst 5,2,8,3（同時到達，cs = 0；本專案自訂數值） | 平均周轉時間 q=1…8：12.25, 12.25, 11.75, 12.75, 11.25, 11.5, 11.75, 11.25；最低在 q = 5 |
| real-time-scheduling | RM：T1=(3,1), T2=(4,1), T3=(12,4)（週期, 執行時間；本專案自訂數值） | U = 11/12 ≈ 0.917 > 3(2^{1/3}−1) ≈ 0.780，不符合充分條件，但 T3 最差反應時間 11 ≤ 12，hyperperiod 12 內不會錯過 deadline |
| scheduling-evaluation | 確定性模型：burst 16, 2, 7, 26, 4（同時到達）、q = 4；Little's law：λ = 6／s、W = 3 s（本專案自訂數值） | 平均等待 FCFS 22、SJF 10、RR 18；n = 18 |
| scheduler-case-studies | Solaris TS 派送表（illumos `usr/src/uts/common/disp/ts_dptbl.c` 預設值，配額單位為 tick，hz = 100） | 每 5 列：0、5 → 200 ms／tqexp 0／slpret 50；10、15 → 160／0、5／51；20、25 → 120／10、15／52；30、35 → 80／20、25／53、54；40、45 → 40／30、35／55、56；50、55 → 40／40、45／58；59 → 20／49／59（40 列 slpret 是 55，不是 54） |
| process-lifecycle | `for (i=0;i<3;i++) fork();` | 共 8 個行程（新建 7 個） |
| contiguous-allocation | 空洞 200, 600, 350, 250, 700 KB（間隔 50 KB 已占用），請求 349, 515, 155, 429 KB（本專案自訂數值） | first fit 與 worst fit 放不下 429；best fit 全部放下（349 → 350 KB 洞，剩 1 KB） |
| paging-translation | 頁大小 1 KB，page 2 → frame 6，邏輯位址 2348 = (2, 300)（本專案自訂數值） | 實體位址 6444 |
| page-size | ARMv7-A LPAE：32-bit 虛擬、40-bit 實體位址，4 KB 頁、8-byte 項目 | 2²⁰ 頁、2²⁸ frames；page number 20 bits、frame number 28 bits、offset 12 bits；單層表 8 MB |
| page-size | 最佳頁大小 P = √(2·s·e)：s = 2 MB、e = 4 B（本專案自訂數值） | P = √2²⁴ = 4 KB |
| tlb | TLB 10 ns、記憶體 80 ns（本專案自訂數值） | hit ratio 75% → EMAT 110 ns；98% → 91.6 ns |
| paging-performance | ma = 100 ns、pft = 5 ms（本專案自訂數值） | p = 1/2000 → EAT ≈ 2.6 µs（約 26 倍）；要讓降速 < 10% 需 p < 1/499,990 |
| segmentation | 段表 (base, limit)：0 (2400, 700)、1 (500, 300)、2 (5200, 900)、3 (3600, 1200)、4 (6600, 800)（本專案自訂數值） | (2, 75) → 5275；(3, 1040) → 4640；(0, 815) 超出界限；(4, 799) → 7399；(5, 0) 段號無效 |
| frame-allocation | 50 個頁框分給 8 頁與 115 頁的行程；74 個頁框平均分給 5 個行程（本專案自訂數值） | 比例：⌊3.25⌋ = 3、⌊46.75⌋ = 46，池內剩 1；平均：每個 14，剩 4 |
| kernel-memory-allocation | buddy：256 KB 區域、最小 4 KB；alloc A 9、B 45、C 12，再依序釋放 A、C、B（本專案自訂數值） | A → 16 KB @0（256→128→64→32→16，內部碎片 7 KB）、B → 64 KB @64、C → 16 KB @16（A 的夥伴）；釋放 A 時不能合併；全部釋放後合併回一個 256 KB |
| page-replacement | 參照字串 1,2,3,4,1,2,5,1,2,3,4,5 | FIFO 3 frames = 9、4 frames = 10（Belady 異常）；OPT 4 frames = 6；LRU 4 frames = 8 |
| page-replacement、beladys-anomaly | 參照字串 6 3 6 1 2 1 6 4 1 5 6 5 6 4 6 3 2 6 3 4（本專案自訂數值） | 3 frames：FIFO 14、LRU 11、OPT 9；FIFO 1–7 frames = 20, 15, 14, 10, 8, 6, 6（沒有異常） |
| race-condition | `counter` 初值 7，T1 `counter++`、T2 `counter--`，各 3 步（load、compute、store；本專案自訂數值） | 20 種交錯：2 種得 7、9 種得 6、9 種得 8；加 mutex 後只有 7 |
| swapping | 換出與換入各 300 MB，傳輸 200 MB/s，忽略尋軌（本專案自訂數值） | 1.5 s + 1.5 s = 3 s |
| bankers-algorithm | Allocation (1,0,1) (2,1,0) (0,2,1) (3,0,2) (1,1,0)；Max (5,3,3) (3,2,2) (2,4,4) (6,1,4) (3,3,2)；Available (2,2,3)（本專案自訂數值） | 安全序列（編號小者優先）P1, P0, P2, P3, P4；P2 請求 (0,2,1) 核准；P3 請求 (2,0,0) 不安全；Available = (1,1,1) 時不安全 |
| deadlock-detection | Allocation (1,1,2) (1,2,0) (0,2,1) (1,1,2) (1,0,1)；Request (2,2,2) (1,1,0) (2,0,1) (0,0,0) (0,2,1)；Available 0（本專案自訂數值） | 無死結，完成順序 P3, P1, P0, P2, P4；P1 改為請求 (2,1,0) 時 P0、P1、P2、P4 死結，犧牲者 P0（4 單位），中止一個即可 |
| disk-scheduling | 200 磁柱，磁頭 85，佇列 130, 41, 176, 62, 104, 19, 151, 90（本專案自訂數值） | FCFS 703；SSTF 248；先往下：SCAN 261、LOOK 223；先往上：C-SCAN 375（不含返回 176）、C-LOOK 291（不含返回 134） |
| free-space | 16 TiB 磁碟、4 KiB 區塊（本專案自訂數值） | bitmap = 2³² 位元 = 512 MiB |
| hierarchical-paging | 32-bit、4 KB 頁、4-byte PTE | 單層頁表 2²⁰ 項 = 4 MB；兩層時為 10 + 10 + 12 bits |
| inode | 4 KiB 區塊、4-byte 指標、12 個直接指標，位移量 100,000,000（本專案自訂數值） | 落在邏輯區塊 24,414（單層之後的雙層間接）；到此為止的檔案 24,415 個資料區塊需要 25 個索引區塊（1 單層 + 1 雙層根 + 23），約 0.102%；2-byte 指標、512 B 區塊、10 個直接指標時，資料加索引區塊共用 65,536 個編號，最大檔案 65,280 個資料區塊 + 256 個索引區塊 |
| journaling | 附加一個區塊（inode、點陣圖、資料），在第 k 步之後當機 | 完整日誌（9 步）與 ordered（8 步）只有「舊」或「新」，提交是第 5 步；writeback（8 步）在第 4–6 步之後當機，重做中繼資料後檔案指向舊內容（garbage），第 7 步寫完資料後才是「新」 |

## 3. 會隨版本移動的參考章節編號

*Operating System Concepts* 只列書名與版次、不標章節（CONTENT_GUIDE.md §5）。其他來源的章節編號請在引用前對照目錄核對。

已核對的編號（2026-11-25）：Intel SDM Vol. 3A 依 253668-084US（2024-06）——第 7 章新增 User Interrupts 後，Memory Ordering 是 §9.2（舊版 §8.2）、Cache Control Protocol（MESI）是 §12.4（舊版 §11.4）；ch. 2–6 與 §4.10（Caching Translation Information）不變；Vol. 1 Input/Output 是 ch. 19。Stallings 第 9 版 I/O Buffering 是 §11.4（§11.5 是 Disk Scheduling）。Levy《Capability-Based Computer Systems》第 3 章沒有談撤銷，引用時不要標章。
