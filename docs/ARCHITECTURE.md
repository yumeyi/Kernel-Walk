# Kernel Walk — 系統架構

作業系統核心概念的互動式學習網站（English／繁體中文）。每個概念都能「看見它怎麼運作」：逐步播放、可調參數、同步顯示實作程式碼。

相關文件：[CURRICULUM.md](CURRICULUM.md)（課程大綱）、[CONTENT_GUIDE.md](CONTENT_GUIDE.md)（撰寫指南）、[CONTENT_REVIEW.md](CONTENT_REVIEW.md)（正確性筆記）、[CONTRIBUTING.md](../CONTRIBUTING.md)（英文入口、程式風格與 Git 規範）。

## 1. 範圍

- 每個概念都有「實作演示」：模擬器依真實演算法逐步執行，程式碼面板同步標示當前行。
- 使用者可自訂輸入（行程、參照字串、位址、資源矩陣…），並能一鍵載入經典範例。
- 雙語、深淺色主題、鍵盤操作、手機可用。
- 新增一課＝新增一個資料夾，不需改動框架程式碼；調整順序只改 `order`，不影響網址。
- **不做**：執行真實 C 程式或模擬整台機器（模擬器是演算法層級的確定性模型）；帳號、後端或成績系統（純靜態網站）；勘誤頁（內容直接以正確版本呈現）。

## 2. 技術選型

| 項目 | 選擇 | 理由 |
|---|---|---|
| 語言 | TypeScript 5.8（strict） | 模擬器狀態複雜；i18n key 可做型別檢查 |
| 框架 | React 18 + Vite 6 | 「模擬器 + 播放器 + 面板」適合元件化 |
| 路由 | React Router 7（hash router） | GitHub Pages 沒有 SPA fallback |
| 樣式 | Tailwind CSS 3 + CSS 變數 tokens | 深淺色只需切換變數 |
| 動畫 | 手寫 SVG + CSS transition | 不引入動畫函式庫 |
| 課文 | MDX 3 + remark-gfm | 課文可嵌入互動元件 |
| 程式碼高亮 | 自寫 tokenizer `highlightC.ts`（C／組語／純文字） | 以 `//@mark` 標記行，與播放步驟同步 |
| 測試 | Vitest 4、Testing Library、Playwright 1.60 + `@axe-core/playwright` | 引擎結果必須與教科書數值一致 |
| 部署 | GitHub Actions → GitHub Pages | 推送 `main` 自動部署 |

執行期依賴只有 `react`、`react-dom`、`react-router-dom`。字型以 `@fontsource-variable/*`（SIL OFL 1.1）自架，不向外部發出請求。

## 3. 核心觀念：Engine → Trace → Player → View

```
輸入參數 ──► Engine（純函式，無 React）──► Trace = Step[] ──► Player（播放控制）──► View（SVG／面板）
                                             │
                                             └─ 每個 Step：{ state 快照, narration{key, params}, marks（要高亮的程式碼標記） }
```

- **Engine**（`lessons/**/engine.ts`）：`simulate(input) → Trace`，純 TypeScript、確定性（不用 `Date.now()`／`Math.random()`，亂數用 `src/engine/rng.ts` 的 seeded RNG）、在 UI 允許的任何 `LIMITS` 組合下不拋例外（以 `truncated` 旗標截斷，截斷時 `metrics()` 不可算出負值或灌水的吞吐量）、不修改先前步驟的狀態（巢狀狀態用 `src/engine/freeze.ts` 的 `deepFreeze`；只會附加的欄位如 `segments` 用結構共享，大型 Trace 才不會變慢）。
- **互動型模擬器**（手動交錯、Banker's、malloc/free、ln/rm 等）：使用者動作存成可附加的 `Action[]`，以 `buildActionTrace`（`src/engine/actionTrace.ts`）純函式歸約成標準 Trace；演算法狀態**不可**放在 React `useState`。`useActionLog` 包辦動作日誌、復原、preset 與網址同步（見 `_templates/interactive/`）。
- **Trace**（`src/engine/trace.ts`）：完整步驟陣列，可任意跳轉、倒退，不需重新計算。`Trace<S, K, M>` 的 `K` 用課程的 `StringKey`，避免 `as StringKey` 轉型。
- **Player**（`Player`＋`usePlayer`）：播放／暫停、上下一步、拖曳、速度 0.5×–4×；所有課程共用。
- **View**：只讀取 `trace[i]`，不含演算法邏輯；view 需要的引擎數值（預測面板、標籤）由 `engine.ts` 匯出函式，不在 view 重算一次。條件判斷依狀態，不依 `player.index`。
- **CodePanel**：顯示 C／組語／虛擬碼（`lang?: 'c' | 'asm' | 'plain'`），高亮 `step.marks` 對應的行；引擎以標記名稱、而非行號引用程式碼。不同函式／分支不可共用同名標記（`eoi-kbd`／`eoi-disk`，不是共用的 `eoi`）。
- **Workbench**：Sim／Step 課程的第一個（預設）側欄頁籤是「程式碼」，preset／演算法切換放在舞台上；只有一個面板時不顯示頁籤列；繁重的比較面板（如 `compareAll`）用 `onPanelChange` 在頁籤開啟時才計算。課程頁以 `ErrorBoundary` 分別包住互動區與課文，一區出錯不會整頁空白。
- **Narration**：每步說明以字串 key＋參數產生，兩種語言共用同一份 Trace。

## 4. 課程類型

| 類型 | 說明 | 參考實作（`src/lessons/`） |
|---|---|---|
| **Sim** 模擬器 | 自訂輸入 → 引擎產生 Trace → 逐步播放＋指標 | `cpu-scheduling/cpu-scheduler`（批次）、`synchronization/race-condition`（互動動作序列） |
| **Step** 流程演示 | 固定流程逐步播放（可選分支情境） | `hardware/interrupts` |
| **Exp** 互動圖 | 可點選／切換的結構圖，無時間軸 | `threads/thread-concept`、`cpu-scheduling/scheduling-basics` |
| **Calc** 計算器 | 輸入參數即時計算並視覺化公式 | `virtual-memory/paging-performance` |

不需要完整模擬器的概念用 Exp 或 Calc 即可。

## 5. 目錄結構

```
src/
  app/            # 路由、Layout、首頁（列表／課程地圖 map/）、術語表、學習路徑、系統運作模擬頁（system/）、進度、主題
  components/     # 共用 UI 元件（見 §7）
  engine/         # 共用引擎型別與工具
  system/         # 系統運作模擬：元件與路徑規則、buildSystemTrace、scenarios/、反向索引
  i18n/           # en.json、zh-TW.json（UI 字串）、glossary.ts（術語對照）、simplified.ts（簡體字防線）
  styles/         # tokens.css
  lessons/
    parts.ts            # 8 個 Part 與 22 個章節（id、順序、雙語標題）
    catalog.ts          # 課程固定編號（與 CURRICULUM.md 同步）
    layers.ts           # 每章所在的系統層（課程標頭小地圖）
    registry.ts         # import.meta.glob 自動收集課程
    _templates/         # trace（批次 sim/step）、interactive（動作序列 sim）、static（explorer/calc）
    <chapter-id>/<lesson-id>/
      meta.ts           # id、chapter、order、type、level、tags、prerequisites、references
      engine.ts         # simulate()（Sim／Step／Calc）
      engine.test.ts    # 以教科書經典範例驗證
      Lesson.tsx        # 課程互動元件（預設匯出），使用 Workbench
      strings.ts        # 課程雙語字串（defineStrings）
      code.ts           # 演示程式碼（//@mark 標記）
      content.en.mdx / content.zh-TW.mdx
      conventions.en.mdx / conventions.zh-TW.mdx  # 本課約定，顯示在側欄最後的「約定」頁籤（Sim 必備）
      quiz.ts           # 練習題（雙語）
      presets.ts        # 經典範例、邊界案例
scripts/          # check-c.mjs（C 範例編譯檢查）、visual-diff.sh、mobile-text-report.mjs、og-image.mjs
e2e/              # Playwright 煙霧測試、axe 無障礙掃描、版面與手機字級檢查
e2e-visual/       # npm run visual 的逐步截圖（非 CI）
```

## 6. 擴充機制

- **網址用 id，不用編號**：`#/zh-TW/cpu-scheduling/cpu-scheduler`。畫面編號（如 8.2）由 `order` 與 `catalog.ts` 計算，插入新課不會讓舊網址失效。
- `registry.ts` 以 `import.meta.glob` 收集所有 `meta.ts`；首頁、搜尋、上一課／下一課、先備知識連結都自動產生。
- **新增課程**：複製 `_templates/` 對應模板 → 填 `meta.ts` → 實作 → 兩種語言 MDX → 測試。不修改框架檔案。
- **新增章節或 Part**：在 `parts.ts`、`catalog.ts`、`layers.ts` 各加一筆，並更新 [CURRICULUM.md](CURRICULUM.md)。
- `prerequisites` 列出先備課程 id（必須無環，且不得晚於本課），課程頁顯示「建議先讀」。

### 每課的標準組成
1. `meta.ts` 完整：`type`、`level`、`tags`、`prerequisites`、`references`（原始論文或官方文件在前，教科書章節在後；至少一項不是 *Operating System Concepts*，見 CONTENT_GUIDE.md §5）。
2. Sim／Step／Calc 有 engine＋單元測試，含經典數值範例（[CONTENT_REVIEW.md](CONTENT_REVIEW.md) §2）與最壞情況 `LIMITS`。
3. View＋Player＋CodePanel 同步（Exp 可無 Player）；Sim／Step 側欄預設顯示「程式碼」頁籤。
   有 `conventions.*.mdx` 的課程，課程頁經 `ConventionsContext` 交給 `Workbench`，自動附加在最後一個「約定」頁籤；課程元件不需處理。
4. 至少 2 個 presets（經典範例＋邊界案例），以 `useLessonParam` 同步到網址。
5. 兩種語言課文，`##` 段落對應。
6. 2–5 題練習題，含解析。
7. 鍵盤操作、手機版、深淺色檢查通過；`npm run lint && npm run test && npm run build` 與 `npm run test:e2e` 通過。

## 7. 共用元件與工具

**元件**（`src/components/`）

| 用途 | 元件 |
|---|---|
| 版面與播放 | `Workbench`（舞台、控制、`aria-live` 旁白、頁籤側欄、`notice` 插槽、`stickyControls`）、`Player`／`usePlayer`（含 `markers` 時間軸事件與 `[`／`]` 跳轉）、`ErrorBoundary` |
| 程式碼 | `CodePanel`（`//@mark` 同步高亮、`dimmed` 標記）、`CodePeek`（手機上的目前程式碼行）、`highlightC.ts`、`InlineCode`（反引號程式碼、`**粗體**` 與 `*斜體*`） |
| Sim | `GanttChart`（點擊跳轉、密集刻度避讓）、`ThreadSwimlane`（執行緒交錯泳道圖；依旁白鍵決定格子時，用課程的 `lane.ts` 寫成 `LaneTable`，見 `laneTable.ts`）、`PresetStrip`（舞台預設情境列） |
| Step | `ScenarioTabs`、`PhaseRail`（項目一律由 `railItems()` 產生：只列情境實際經過的階段，可選 `byFirstVisit` 依首次到達排序）／`usePhaseJump`（之後不再回到的階段才打勾、跳轉） |
| Exp | `Hotspot`（可鍵盤操作的 SVG 區域）、`GroupExplorer`、`RowDiagram`（窄於 `sm` 時改成直向堆疊的 HTML 按鈕） |
| Calc／輸入 | `NumberSlider`（線性／對數）、`NumberInput`（緩衝式數值輸入）、`FormulaView`（公式 → 代入 → 結果）、`LineChart` |
| 主動學習 | `Quiz`（可加 `tryIt` 連結模擬器）、`usePredict`／`PredictPanel`（先猜再看）、`delta.ts`／`DeltaLegend`（本步變化外框） |
| 狀態與導覽 | `useLessonParam`（`preset`／`scenario`／`mode` 等網址同步）、`useActionLog`（動作日誌、復原、分支還原；課程以 `notice={<ActionLogNotice log={log} />}` 顯示提示，並用 `log.canDispatch` 判斷可否加入動作）；全站命令面板 `src/app/CommandPalette.tsx`（`Ctrl/⌘+K`） |
| 手機版面 | `ScrollArea`（舞台圖橫向捲動＋邊緣漸層＋「← 左右滑動 →」提示）、`scrollLayout.ts` 的 `minWidthFor`、`useScrollIntoView`、`useMediaQuery` |
| 課文 | `Note`（`kind="tip"` 在課程頁自動附「↑ 到上方操作」按鈕，經 `TryItJumpContext`）、`LessonLink`、`Term`（MDX 中免匯入）、`Metric` |

**引擎**（`src/engine/`）：`trace.ts`、`rng.ts`（seeded RNG）、`actionTrace.ts`（`buildActionTrace`）、`freeze.ts`（`deepFreeze`）、`code.ts`（`parseMarkedCode`）、`semaphore.ts`、`semProgram.ts`（號誌程式直譯器＋窮舉交錯 `exploreProgram`）、`monitorProgram.ts`。互動型同步課程附「驗證器」分頁，窮舉所有交錯並提供可重播的反例。

## 8. 頁面與 UI

1. **首頁**：以 Part → 章分組的課程卡片，可搜尋並依類型、難度、標籤篩選；「繼續學習」與章節摺疊。顯示模式 `?view=list|map`。
2. **課程地圖**（`src/app/map/`，`?view=map&focus=<id>`）：以「作業系統」為中心的放射狀圖，外圈依序為 Part → 章 → 課；點節點高亮先備、後續與延伸閱讀。版面為確定性純函式，平移縮放自寫（滾輪縮放需按 Ctrl/⌘）。
3. **課程頁**：上為標題、麵包屑與所在層小地圖；中為視覺化舞台＋Player＋旁白；側欄為程式碼／輸入／指標頁籤，最後是「約定」頁籤；下為課文、建議先讀、練習題、延伸閱讀。≥1024px 三區塊，手機單欄。
4. **術語表**與**學習路徑**：術語中英對照並連到相關課程；學習路徑依 `prerequisites` 產生。
5. **系統運作模擬**（`#/<lang>/system?scenario=&variant=&cores=&step=`，`src/app/SystemPage.tsx`＋`src/system/`）：把日常操作（開機、執行程式、按鍵、讀檔、記憶體存取、計時器中斷、鎖競爭、網路封包、VM 與容器）拆成訊息在使用者空間、核心與硬體之間的逐步路徑，並列出每步用到的課程。劇本 → `buildSystemTrace` → 凍結的 Trace，用共用 `Player` 播放；可切換單／雙核與詳細模式（`?detail=1`：暫存器、堆疊、PCB、頁表、TLB、快取）。訊息路徑須遵守 `hopAllowed`（硬體只經 interconnect；軟體只經 CPU 存取硬體）。
   **新增情境**：寫 `src/system/scenarios/<name>.ts` 與 `<name>.strings.ts`（旁白鍵以情境名稱為前綴，於 `src/system/strings.ts` 合併，重複會讓測試失敗），列入 `scenarios/index.ts`；每一步以 `role.<id>` 字串引用已存在的課程 id；情境專屬名稱放 `labels`、元件狀態列放 `cells`。詳細模式讀取每步的 `ns`／`counts`、PCB 欄位、`regs`／`code`／`stack`（程式列表在 `src/system/listings.ts`）、`pte`／`frames`／`tlb`／`cache`。數值是示意，但必須自洽：測試檢查暫存器與模式一致（使用者／核心位址、硬體中斷處理中 IF 為 0），以及每個列表標記都存在且被使用。反向索引 `src/system/scenarioIndex.data.json` 為預先產生檔，改情境後執行 `npx vitest run src/system/scenarioIndex -u`。

**視覺規範**
- 色彩只用 `src/styles/tokens.css` 的 tokens，深淺色兩套；行程 P1…P8 固定對應 `--p1`…`--p8`（色盲友善）。
- 狀態語意色：Running＝綠、Ready＝藍、Waiting＝琥珀、Terminated＝灰、錯誤／違規＝紅。
- 字型：Inter（英文）、Noto Sans TC（中文）、JetBrains Mono（程式碼、位址；不放中文）。
- 動畫 150–400 ms、只用 CSS，尊重 `prefers-reduced-motion`（CSS transition 與 JS 平滑捲動都要）；SVG 有 `role="img"` 與文字替代；手機不可水平捲動。
- **手機上的 SVG**（Pixel 7，舞台約 352 px）：實際字級（字級 × SVG 縮放比例）不得小於 **10 px**。圖隨舞台縮小到下限為止，再橫向捲動補足：SVG 設 `w-full` 與 `minWidth: minWidthFor(viewBox 寬, 圖中最小字級)`（＝viewBox 寬 × 10 ÷ 最小字級），外層包 `ScrollArea`（`overflow-x-auto`、邊緣漸層、只在溢出時顯示「← 左右滑動 →」並成為 `tabIndex=0`、`role="region"`、有 `aria-label` 的捲動區）。舞台內的橫向溢出只能發生在 `ScrollArea` 裡，整頁不可水平捲動（比較 `clientWidth`，手機的 `innerWidth` 會隨內容變寬）。
  - 時間軸類（Gantt、logical-clocks、timer-protection 的 CPU 列）：`useScrollIntoView(容器 ref, 目前事件, [步號])`，步進時把目前事件捲進容器可見範圍（只捲容器，不捲整頁）。
  - 一列一列的方塊圖改版面而不靠捲動：`RowDiagram` 窄於 `sm` 時改成直向堆疊的 HTML 按鈕、副標換行。
  - System in Motion（720 px 寬）維持捲動，同樣用提示。
  - 依語言而變的標點：標籤後的冒號用 `withColon`、名稱清單用 `joinList` 或陣列旁白參數（見 CONTENT_GUIDE.md §2）。
- 對比 ≥ WCAG AA（4.5:1）：元件裡不寫原始 hex（含 chip 文字色）；深色模式的 `--accent` 是淺藍，所以不可只寫 `bg-accent text-white`，要加 `dark:text-bg`（或用 `.btn-primary`）；行程 chip 只有 `--p1`、`--p8` 用 `--ink-on-dark`，`--p2`–`--p7` 用 `--ink-on-light`；不可把 `--p4` 當淺色背景上的文字（用 `--badge-explorer`）；語法高亮只用 `--syn-*`。
- 可重用元件中 SVG 的 `<pattern>`／`<clipPath>`／`<linearGradient>`／`<marker>` id 一律用 `useId()`，同頁多張圖才不會衝突。

**實作規則**
- HashRouter 會把 `#id` 當成路由：不可直接用 `<a href="#id">`，要 `e.preventDefault()` 並對 `tabIndex={-1}` 的目標呼叫 `.focus()`。未知或缺少語言的網址重導時保留有效的章節路徑與 `location.search`；多個 `<nav>` 要有不同的在地化 `aria-label`。
- 程式新增的輸入（如「新增行程」）與手打的值一樣 clamp 在 `LIMITS` 內；目前選中的 preset 按鈕標 `aria-pressed`。
- 不綁 `Esc` 離開頁面（會丟掉模擬器輸入）；`Space` 遇到按鈕、連結、輸入欄位與互動 ARIA 角色時不攔截。

**鍵盤**：`Space` 播放／暫停、`←/→` 上／下一步、`Home/End` 首／末步、`R` 重設、`[`/`]` 上／下一個時間軸事件、`P/N` 上／下一課（課程頁）、`L` 切換語言、`T` 切換主題、`Ctrl/⌘+K` 命令面板。播放器快捷鍵只在播放器位於視窗內時生效；所有快捷鍵在 IME 組字中、輸入欄位內一律忽略。

## 9. 雙語

- 路由帶語言：`#/en/...`、`#/zh-TW/...`；首次造訪依 `navigator.language` 決定，偏好存在 localStorage；切換語言保留 `location.search`。
- UI 字串：`src/i18n/{en,zh-TW}.json`（型別約束 key 一致）；課程字串：`strings.ts`（`defineStrings`）；小型雙語物件用 `{ en, 'zh-TW' }`＋`tl()`。
- 課文：每課 `content.en.mdx`、`content.zh-TW.mdx`，內容對等（非逐字翻譯）；模型規則另放 `conventions.{en,zh-TW}.mdx`（無標題，兩種語言同時存在）。
- 術語：台灣教科書用語，部分術語（page、frame、segment、metadata…）依 glossary 保留英文；每課首次出現附另一種語言（`<Term first />`，規則見 CONTENT_GUIDE.md §2）；程式碼、API 名稱、演算法縮寫不翻譯。

## 10. 全站防線測試

| 測試 | 檢查內容 |
|---|---|
| `src/lessons/registry.test.ts` | 課程完整性、`catalog.ts` 與 CURRICULUM.md 同步、先備 DAG 且不得晚於本課、MDX 標題對等、粗斜體標點、簡體字 |
| `placeholders.test.ts` | 旁白無未替換的 `{param}`（特殊 `simulate()` 簽名需加入 `candidates`） |
| `interactiveFuzz`、`extremeInputs`、`parserFuzz`、`uiFuzz`、`crossModePreset` | 隨機與極端輸入不拋例外、畫面不出現裸 `**` 或反引號 |
| `monoCjk.test.tsx` | `font-mono` 內沒有中文 |
| `termParens.test.ts` | 中文 MDX 的 `<Term first />` 後不緊接第二組括號；縮寫用 `also`（「直接記憶體存取（direct memory access，DMA）」），其他說明改寫成子句 |
| `conventionsText.test.ts` | 約定頁籤可單獨閱讀（不寫「見下方」）；不出現模擬器的 camelCase 識別字，改用畫面上的名稱（`O_NONBLOCK`、`fork()` 等真實 API 名稱可用） |
| `quizBalance.test.ts`、`quizTryIt.test.ts` | 選項長度平衡；中文選項不附英文對應選項沒有的英文註解（縮寫除外）；`tryIt` 指向存在的 preset |
| `layers.test.ts`、`_testMarks.ts` | 每章標了所在層；程式碼標記都存在且被使用 |
| `src/i18n/glossary.test.ts` | 術語有雙語定義且至少被一課使用 |
| `src/app/hostileUrl.test.tsx` | 惡意或無效網址參數 |
| `src/system/*.test.ts` | 系統運作模擬的路徑規則、暫存器／模式一致性、註解翻譯 |
| `renderWalk.test.tsx` | 每課每個情境頁籤與 preset 逐步渲染：不得查到不存在的字串鍵（含 view 在執行期拼出的鍵）、不得拋錯 |
| `staleHighlight.test.ts` | 被拒絕或無效的步驟（狀態只差暫態欄位、沒有標記程式碼）必須清空 `last`、`lastTarget`、`focus`、`ref`、`touched`、`target`（被拒絕、無作用與最後總結步驟皆然） |
| `phaseRail.test.ts` | `PhaseRail` 一律用 `railItems` 與 `usePhaseJump`；第一次進入某階段時，打勾的階段都在它左邊 |
| `codeMarks.test.ts` | 跨函式或被其他標記隔開的程式碼標記，必須列在例外清單並寫明理由 |
| `narrationMarks.test.ts` | 程式碼高亮跟著旁白走：旁白點名清單裡的 `fn()` 時，該步要標出那個呼叫或該函式內的一行；連續 4 步以上旁白不同卻標同一組行，必須列在例外清單並寫明理由 |
| `laneTable.ts`（型別） | swimlane 標籤對照表涵蓋每個 `n.*` 旁白鍵；新增旁白鍵沒填對照會編譯失敗 |
| `punctuation.test.ts` | 課程 TSX、引擎與共用元件不硬寫標籤後的 `: ` 與 `join(', ')`（語言中立的行標 `i18n-ok: <理由>`）；`punctuation.allow.ts` 已清空，不可新增 |
| `pluralHedge.test.ts`、`messages.test.ts` | 英文不寫 `(s)`，改給 `.one` 單數鍵；`.one` 只能用基本鍵的參數；「`{n}` 加複數名詞」的字串必須有 `.one`（或 view 用的 `<key>1`），`n` 不可能是 1 時在 `N_NEVER_ONE` 寫理由 |
| `acronymFirstUse.test.ts`（規則在 `.scan.ts`） | 每頁（`content`、`conventions` 各自算，`<Term>` 依畫面渲染）與每份 `quiz.ts`（每種語言，依序讀題目與解析，選項不算）第一次出現的縮寫寫成「全名（ACR）」或「ACR（全名）」；標籤之後緊接「（ACR：全名）」、或同段下一次出現時展開也算；常識詞與專有名詞列在 `COMMON`／`NAMES`，引號內的介面標籤不檢查 |
| `codeOrderTests.test.ts` | 斷言 code.ts 文字順序（`indexOf` 比大小）的測試，必須在同一個 `it` 跑引擎 |
| `stepClaims.test.ts`（規則在 `.scan.ts`） | 課文、約定、測驗引用的步號、tick、時間（「step 2」「第 4 步」「時間 10」「six steps」）必須有跑引擎的測試（`simulate`／`run*`／`verify`，或該課 `./engine`、`./model` 等模組匯出的函式）在同一個 `it` 呼叫 `quoted(file, phrase)`；標題、時長參數（「device time 10 µs」「執行時間 6」）和指向本節編號清單的「go to step 4」不算；沒有 allow 清單 |
| `zhTerms.test.ts`（規則在 `zhTerms.scan.ts`） | 中文文字（MDX、`zh-TW.json`、`.ts`／`.tsx` 的中文字串）不用 CONTENT_GUIDE §2 已淘汰或另一種寫法的術語；`.ts` 該行或上一行標 `term-ok: <理由>`，MDX 列入 `zhTerms.allow.ts` 並寫理由，失效的條目會失敗 |
| `zhKeptEnglish.test.ts` | 中文字串裡保留英文的 pipe／trap／ring／gate／stack，對應的英文也必須有這個字（攔批次替換誤中「channel」「pitfall」「circular」之類的字）；確實要用時在檔內 `ALLOWED` 寫理由 |
| `lessonLinkText.test.ts` | 中文 `<LessonLink>` 文字與 quiz／strings／model 的「見「…」」引用：用該課目前標題，不用另一個概念的詞（交換／置換） |
| `e2e/mobile-text.spec.ts`、`scripts/mobile-text-report.mjs` | 手機上每課首末步的舞台 SVG 最小字級 ≥ 10 px、溢出只在 `ScrollArea` 內（報表腳本可單獨量測） |
| `e2e/` | 煙霧測試、axe 無障礙掃描、版面檢查（`layout.spec.ts`）：沒有多餘的垂直捲軸（每個側欄頁籤）、SVG 文字不得超出所在方塊（雙語、每個情境的首末步）；自動涵蓋新課 |
| `npm run visual -- <base> [課程]` | 非自動：在基準 commit 與目前版本逐步截圖比對（`scripts/visual-diff.sh`），修正後檢查改過的課程 |
| `scripts/og-image.mjs` | 非自動：改站名或標語後執行 `node scripts/og-image.mjs`，以 Playwright 重新產生 `public/og-image.png`；`src/app/siteName.test.ts` 檢查 `index.html` 的站名與 `app.title` 一致 |
| `scripts/check-c.mjs` | 帶 `/* Compile: gcc ... */` 的 C 範例以 `gcc -std=gnu11 -Wall -Wextra -Werror -fsyntax-only` 檢查 |

## 11. 已知限制

- **SEO**：hash 路由的網址不會被搜尋引擎當成獨立頁面，因此不做 sitemap；要真正被索引需改 history 路由＋預先產生靜態頁。
- **系統運作模擬**：手機上架構圖維持橫式，在卡片內左右捲動。
- **網址分享**：`useLessonParam` 同步 preset／scenario／mode，以及 explorer 的選取（`useSelectionParam`，`?sel=`）、有預設值的離散參數（時間片 `q`、行程數 `n`、配置單位、RAID 層級等）與對照（`useCompareParam`，等於主選項時自動移除）；不屬於任何 preset 的開關組合用正規化的清單（linux-clone 的 `?flags=vm,fs`，與 preset 相符時改寫成 `?preset=`）。preset 也決定的設定用 `usePresetSetting`：只有手動選的值才寫進網址，搭配 `useActionLog` 的 `fits`（設定與 preset 相符才亮起）與 `manualKeys`（帶手動設定但沒有 preset 的網址從空白記錄開始）。自由輸入（自訂行程表、存取序列、動作記錄、資料位元）不編碼進網址。網址中不被接受的值會被移除，System in Motion 的步號會寫回實際顯示的步。
