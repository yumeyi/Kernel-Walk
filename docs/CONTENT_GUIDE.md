# 課程內容撰寫指南

給撰寫課程的人（或 AI）。技術規範見 [ARCHITECTURE.md](ARCHITECTURE.md)，正確性陷阱見 [CONTENT_REVIEW.md](CONTENT_REVIEW.md)，範例見 `src/lessons/cpu-scheduling/cpu-scheduler/`。
每個概念只在一課主講，其他課以 `<LessonLink>` 連過去（見 [CURRICULUM.md](CURRICULUM.md)）。

## 1. 課文結構（`content.*.mdx`）
互動區塊已經在課文上方，課文負責「為什麼」。建議段落（可依主題增減，中英文段落必須一一對應）：

1. **概念**：這個機制要解決什麼問題（2–4 段）。
2. **運作方式**：演算法或流程，配合模擬器中看得到的元素說明。
3. **評估／取捨**：優缺點、適用情境，表格優先。
4. **動手試試**：`<Note kind="tip" title="動手試試">`（英文 `title="Try this"`）指向某個 preset，告訴讀者要觀察什麼。寫到步號、tick 或時間（「第 2 步」「時間 10」「six steps」）時，同一個 commit 要加跑引擎核對的測試（`quoted(file, phrase)`，見 ARCHITECTURE §10 `stepClaims`）；測驗詳解也一樣。課程頁會自動在每個提示框下方加上「↑ 到上方操作」按鈕，捲回互動區並把焦點移過去，所以課文不必寫「回到上方」。
5. **實際系統**（英文 `## On real systems`）：Linux／Windows／macOS 怎麼做，註明版本。

「實際系統」標題與「動手試試」提示框標題必須照寫，且中英文同時出現（`registry.test.ts` 檢查）。

### 本課約定（`conventions.*.mdx`）
模擬器、流程演示、互動圖或計算器所依據的規則，寫在同一資料夾的 `conventions.en.mdx`／`conventions.zh-TW.mdx`，
顯示在互動區右側最後一個「約定」（Conventions）頁籤，讓讀者對照畫面時隨手可查。內容是教科書間有差異的細節
（平手規則、時間點順序、簡化假設、單位與計算口徑），通常是一段引言加條列。**Sim 類型必備**；其他類型在畫面數字取決於某個假設時才加。

- 不寫標題（頁籤本身就是標題），也不放「動手試試」（留在課文）。兩種語言必須同時存在。
- 頁籤可單獨閱讀：課文不要寫「見下方約定」；需要的術語在頁籤中照樣用 `<Term first />`。
- 課文不再有「本課程採用的約定」一節（`registry.test.ts` 會拒絕）。規則必須與 `engine.ts` 一致。

長度：每語言約 500–1200 字。不要重複畫面上已顯示的數字。

## 2. 文字風格
- 句子短、主動語態；先講結論再講細節；課文不用驚嘆號。
- 英文用美式拼字；中文用台灣教科書用語，以 `src/i18n/glossary.ts` 為準。每課第一次出現的術語附另一種語言，優先在 MDX 中用 `<Term id="deadlock" first />`；`content` 與 `conventions` 各自算第一次，測驗在每份測驗的題目或解析中第一次出現時附（選項不附），strings／model 不必附。`glossary.ts` 的 `zh-TW` 值不可自帶括號以免重複。
  - **中文術語**第一次附英文：`<Term first />` 顯示「死結（deadlock）」；沒有 glossary 條目時寫 `**硬連結**（hard link）`。
  - `<Term first />` 後面不再接第二組括號：縮寫寫成 `<Term id="dma" first also="DMA" />`（「直接記憶體存取（direct memory access，DMA）」），其他補充改寫成子句或移到句尾。
  - **保留英文的術語**：`zh-TW` 值寫英文、`zhGloss` 寫中文，`first` 顯示「page fault（分頁錯誤）」。page 家族：page（分頁）、paging（記憶體分頁，與 page 區分）、page table（頁表）、page-table entry（頁表項目，之後可寫 PTE）、frame（頁框）、page fault（分頁錯誤）、virtual page（虛擬分頁）、dirty page（髒分頁）、page number、frame number、page size、huge page（大頁）、page cache（分頁快取）、page replacement（分頁置換）、demand paging（需求分頁）、prepaging（預先分頁）、frame allocation（頁框配置）、page file（分頁檔）、shared page、nested paging（巢狀分頁）等；另有 segment（段）、segmentation（分段）、segment table（段表）、metadata（中繼資料）、thrashing（輾轉現象）、seek time（尋軌時間）、write-through（寫通）、write-back（寫回）、log-structured 檔案系統（日誌結構檔案系統）、multiprogramming（多元程式）、degree of multiprogramming、context switch（內容切換）、store／load／store buffer、tick、hypervisor（虛擬機器監視器）、socket（通訊端）、shell（殼層）、stub（樁）；以及 stack（堆疊）、heap（堆積）、stack frame（堆疊框）、kernel stack（核心堆疊）、stack pointer、CPU burst／burst（CPU 爆發）、CPU-bound／I/O-bound（CPU／I/O 密集）、overhead（額外負擔）、CPU context、cache line（快取行）、bitmap（位元圖）、dirty block、syndrome（症狀值）、wrapper、flush、padding、hook、descriptor ring、bytecode、profiling、payload、salt、frame pointer、raw partition、shadow stack、SMT sibling、OOM killer、CRDT、trap（陷阱，名詞；動詞寫「陷入」）、trap-and-emulate（陷入並模擬）、protection domain／domain（保護域）、protection ring／ring（保護環）、call gate／gate（呼叫閘）、capability／capability list（能力／能力串列）、monitor（監視器）、spooling／spool file／spooler（多工緩衝）、session／session semantics（工作階段語意）、callback（回呼）、marshaling（動詞 marshal，編組）、fork-join（分叉–會合）、namespace（命名空間）、failover（故障轉移）、pipe／named pipe（管道／具名管道）。縮寫照寫，第一次附全名與中文：ISR（interrupt service routine，中斷處理常式）、ACL（access-control list，存取控制串列）、RCU（read-copy-update，讀－複製－更新）。英文頁同樣在第一次寫「全名（ACR）」或「ACR（全名）」（`acronymFirstUse.test.ts`）。
  - page 家族的例外（維持中文）：量詞（一頁、每頁、第 *i* 頁、頁數）、快閃記憶體的 flash page（快閃頁）、網頁、課程頁、UI 的 tab＝頁籤（不寫「分頁」）。「寫回」當一般動詞（「把 dirty page 寫回磁碟」）、「段」當量詞或文章段落、ELF 的 segment／section（區段）、非記憶體模型語境的「載入」「儲存」也維持中文。
  - 寫法：英文術語用與 `en` 相同的詞，單數、小寫（縮寫與專有名詞照原樣），中文句中不用英文複數（「三個 page」）。中文與英文術語之間加一個半形空格，緊鄰全形標點時不加（「這個 page 被逐出」「…的 frame。」）。標題、課名、按鈕、圖例、preset 標籤等以英文術語開頭的短標籤，第一個字母大寫（「Page table 與 TLB」，MDX 可用 `cap`）；句中一律小寫。`「」` 引用介面標籤時照畫面文字寫，不另附中文。
- 同一概念全站只用一種寫法。容易分歧的約定：swap＝交換（交換空間、交換分割區、交換檔；swap out＝換出）、evict＝逐出（由置換演算法挑選時可寫「置換」）、replacement＝置換、allocation＝配置（「分配」只用於把 CPU 時間或工作分給多方）、memory layout＝記憶體布局、CPU core＝CPU 核心（「核心」只指 kernel）、critical section＝臨界區、round-robin＝循環排程（RR）、mutex＝互斥鎖、hard link＝硬連結、symbolic link＝符號連結、memory barrier＝記憶體屏障、barrier＝屏障、spin＝自旋、starvation＝飢餓、blocked＝阻塞中、back off＝退避、sleep＝睡眠、zombie＝殭屍行程、SMT＝同時多執行緒、copy-on-write＝寫入時複製、cache miss＝快取未命中、privilege level＝特權等級、shared＝共享（術語：共享記憶體、共享函式庫；一般動詞用「共用」）、UNIX signal＝訊號、signal handler＝訊號處理常式、pending＝待處理、dispatcher＝派送器、bootloader＝開機載入程式、daemon＝常駐程式、mapping＝映射、linked list＝鏈結串列、free list＝空閒串列、utilization＝使用率、雜湊表的 bucket＝桶（動作稱「分桶」）、空閒空間管理的 grouping＝分組、counting＝計數；backed 不直譯「支撐」：記憶體寫「配置實體記憶體」，file-backed 寫「有對應檔案的」；「占」不寫「佔」。「陷阱」只指 pitfall（「常見陷阱」）；「負擔得起」、「快取行為」（behavior）等非術語用法維持中文。其他詞以 glossary 為準。`zhTerms.test.ts` 依本節攔截舊寫法（規則表在 `zhTerms.scan.ts`）；確實要用時，`.ts` 在該行或上一行寫 `// term-ok: <理由>`，MDX 則列入 `zhTerms.allow.ts` 並寫理由。
- 除了 glossary 術語，重要、專有、可能有歧義（如 並行／平行、阻塞、一致性）或只看中文不易理解的詞，也在該課第一次出現時附英文（測驗題則在每份測驗的題目或解析中第一次出現時附，選項不加，以免影響選項長度平衡）；放在 `「」` 引用的介面標籤內則不加，以免與畫面上的文字不符。
- 跨課引用一律使用 `<LessonLink id="demand-paging" />`（或帶自訂文字 `<LessonLink id="demand-paging">需求分頁</LessonLink>`），不可手寫 `#/en/...` 路徑；測試會自動驗證 id 有效，未實作課程會自動降級為純文字。
- 中英文 MDX 的 `##` 標題數量必須一致（`registry.test.ts` 自動驗證）。
- 中文粗體／斜體不可在全形標點後結束：寫 `**派送器**（dispatcher）`，不寫 `**派送器（dispatcher）**` 或 `*派送器（dispatcher）*`（測試對粗體與斜體皆會攔截）。
- **英文單複數**：不寫 `block(s)`、`{n} step(s)`。字串寫複數，數量可能是 1 時另給單數鍵 `<key>.one`（如 `'n.freed': 'Freed {n} frames.'`、`'n.freed.one': 'Freed 1 frame.'`）；全站 `t` 與課程 `useLessonStrings` 的 `t` 在 `params.n === 1`（數字）時自動改用 `.one`。數量參數必須叫 `{n}`，`.one` 只能用基本鍵有的參數；中文通常不需要 `.one`，沒有就沿用基本鍵（`registry.test.ts`、`messages.test.ts` 檢查，`pluralHedge.test.ts` 擋英文的 `(s)`）。
- **依語言而變的標點**：標籤後接值時不在 JSX 或樣板字串硬寫 `: `，改用 `withColon(label)`（`useI18n()`；英文「Mode: 」、中文「模式：」）；讀者看得到的名稱清單不寫 `join(', ')`，view 用 `joinList(items)`（「P1, P2」／「P1、P2」），引擎則直接把陣列放進旁白參數（`{ set: ['P1', 'P2'] }`），`t` 依語言串接。座標、向量 `(3, 2, 1)` 與輸入框內容維持半形逗號，在該行或上一行註明 `i18n-ok: <理由>`（`punctuation.test.ts` 檢查；共用元件用 `usePunctuation()`）。
- 中文純文字的跨課引用（quiz、strings、model 的「見「交換」」）要寫該課目前的中文標題（或「：」前的短標題），`lessonLinkText.test.ts` 檢查。
- 數字、程式碼、單位用半形；英文術語與中文之間的空格見上；數字與中文之間不強制加空格，但同一課保持一致。
- 公式用純文字或 Unicode（τₙ₊₁ = αtₙ + (1−α)τₙ），不引入數學排版套件。

## 3. 互動設計
- **Presets**：至少 2 個——經典範例（讓讀者對照課本）＋邊界或反例（飢餓、異常、碎片…）。標籤要說明「看什麼」，不只寫「範例 2」。使用 `useLessonParam` 將 preset／scenario／mode 同步至網址，並於 preset 按鈕標示 `aria-pressed`。
- **互動操作型模擬器**：手動交錯執行緒、依序配置／釋放記憶體等課程，請複製 `_templates/interactive/` 並使用 `buildActionTrace` 將動作序列歸約成標準 `Trace`，不可在 View 內寫演算法狀態。
- **每一步的說明**（narration）：說「發生了什麼、為什麼」，一步 1–3 句。不要只重述畫面上的數字。
- **程式碼面板**：C／組語／虛擬碼、教學用、20–60 行（組語可傳 `lang="asm"`）；標記（`//@mark`）放在真正做出該決定的那一行，不同函式／分支不可共用同名標記（例如 `eoi-kbd`／`eoi-disk` 分開）。Sim／Step 課程的側欄預設顯示「程式碼」頁籤，把範例／演算法切換放在舞台頂部。若是可編譯的完整 C 範例，在 `code.ts` 加上 `/* Compile: gcc -Wall -Wextra ... */` 註解頭，`npm run lint`（`scripts/check-c.mjs`）會自動驗證。
- **指標與公式**：只顯示能幫助比較的數字並標示單位；`FormulaView` 的不等式／備註列必須傳 `op`（如 `op: '≤'` 或 `op: ''`），不可寫進 `rhs`。
- 輸入要有上下限並在畫面上說明（例如「最多 8 個行程」），程式自動新增的項目（如新增行程）也要 clamp 在 `LIMITS` 內，且引擎在所有合法上限組合下皆不可拋出例外或算出負指標。

## 4. 練習題（`quiz.ts`）
- 2–5 題；至少一題可用模擬器驗證的數值題（可設 `unit` 顯示單位，題目／選項／解析皆支援反引號程式碼）。
- 每題都要有解析，說明推導過程，必要時指向 preset。
- 選項長度相近、只有一個正確答案；避免「以上皆是」。`src/lessons/quizBalance.test.ts` 會檢查：正確選項不得超過最長錯誤選項的 1.3 倍（中英文各自計算），且全站「正確選項恰好最長」的題目比例不超過 40%。
- 錯誤選項要寫成學習者真的可能相信的誤解（例如把 FIFO 與 LRU 的性質弄反、把 Mesa 當成 Hoare 語意），不要放「為了省電」「它很簡單」這類一眼就能排除的選項；推理細節放在解析，不要塞進正確選項。
- 題目與選項使用介面上看得到的標籤（「裝置每位元組時間」），不要用模擬器的變數名（`deviceTime`）；測試會擋反引號內的 camelCase 名稱。

## 5. 著作權與引用
- **自己寫**：所有文字、程式碼、圖都必須是原創。不可複製教科書、網站或他人教材的段落與圖片，也不可只做同義改寫；先理解再用自己的方式解釋。
- **事實與演算法不受著作權保護**，可以自由說明，並在 `meta.references` 註明出處。
- **引用以原始來源為主**：`meta.references` 依序列出原始論文、官方文件（POSIX、Linux kernel documentation、man-pages、Intel SDM／ARM ARM、規格書）、其他教材，*Operating System Concepts* 只在該課內容確實大量依循此書的章節安排時才列出（例如排程演算法、分頁、檔案配置方法；死結、I/O、大量儲存、保護、安全、虛擬化、分散式與以 Linux 實作為主的課不列），放在最後當輔助，每課最多一筆，只寫書名與版次（`Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.`），不標章節編號（避免隨版本失準與維護負擔）。每課至少要有一項不是 *Operating System Concepts* 的來源（優先原始論文或官方文件，`registry.test.ts` 會檢查這點與排序）；引用前確認文件或頁面確實存在，書目資料（作者、期刊或會議、年份）要正確。
- **Wikipedia 與其他 CC BY-SA 內容只能用來查證事實**：不可改寫或翻譯其段落，否則衍生內容必須以 CC BY-SA 釋出，與本站課程內容的 CC BY 4.0 不相容。OSTEP 等免費線上教材同樣保留著作權，只能引用。
- **範例數值優先自訂**：預設範例、題目與內文使用本專案自己設計的數值，保留原範例想示範的性質（例如安全序列存在、周轉時間非單調），並在 `engine.test.ts` 與 CONTENT_REVIEW.md §2 驗證。不要整組照搬教科書的矩陣、佇列或表格；只有極小且普及到無法指認單一來源的例子（例如 FCFS 的 24／3／3、Belady 異常的經典參照字串）才可沿用，題目文字仍要自己寫。
- **不可**放入任何未授權的圖片、圖表、截圖或字型。圖一律以 SVG 自行繪製。
- 引用外部資料時只引用事實並註明來源（書名＋章節、官方文件或論文；*Operating System Concepts* 例外，見上）；直接引文需極短且有必要。
- 新增第三方套件、字型或圖示前確認授權（MIT、BSD、Apache-2.0、ISC、OFL 等相容授權可用），並確保建置產物保留所需授權聲明。

## 6. 完成前自我檢查
- [ ] 中英文段落對應、術語一致、沒有簡體字
- [ ] presets 都能跑完、說明與畫面一致
- [ ] engine 測試含經典數值
- [ ] 鍵盤可操作、手機版無水平捲動、深淺色都看得清楚
- [ ] `npm run lint && npm run test && npm run build`、`npm run test:e2e` 通過
