<div align="center">

<img src="public/favicon.svg" alt="" width="72" height="72" />

# Kernel Walk

**看見作業系統如何運作 — 逐步播放，並同步標示正在執行的程式碼。**

[English](README.md) · **繁體中文**

[![CI](https://github.com/yumeyi/Kernel-Walk/actions/workflows/ci.yml/badge.svg)](https://github.com/yumeyi/Kernel-Walk/actions/workflows/ci.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-lightgrey.svg)](LICENSE-CONTENT)
![Lessons: 152](https://img.shields.io/badge/lessons-152-brightgreen.svg)
![Languages: EN · 繁中](https://img.shields.io/badge/lang-EN%20%C2%B7%20%E7%B9%81%E4%B8%AD-orange.svg)

**[開啟網站 →](https://yumeyi.github.io/Kernel-Walk/#/zh-TW)**

</div>

---

## 目錄

1. [簡介](#簡介)
2. [特色](#特色)
3. [課程架構](#課程架構)
4. [課程類型](#課程類型)
5. [系統運作全景](#系統運作全景)
6. [使用方式](#使用方式)
7. [本機開發](#本機開發)
8. [專案結構](#專案結構)
9. [架構概要](#架構概要)
10. [參與貢獻](#參與貢獻)
11. [授權](#授權)

---

## 簡介

Kernel Walk 是免費、中英雙語的作業系統互動式學習網站。每一課都是可操作的模型：自訂輸入、逐步播放，
並同步標示對應的 C、組合語言或虛擬碼。模擬結果遵循教科書語意，並以單元測試對照經典數值驗證。

## 特色

|     | 特色                                      |
| --- | ----------------------------------------- |
| 🧪  | **152 課互動課程**，涵蓋 8 個 Part、22 章 |
| ⏯️  | 逐步播放，程式碼同步高亮                  |
| ✏️  | 可自訂輸入，並一鍵載入經典範例與邊界案例  |
| 🔮  | 「先預測、再觀察」與附動手連結的練習題    |
| 🗺️  | 課程地圖、學習路徑、術語表與學習進度      |
| 🖥️  | 「系統運作全景」：日常操作從頭追到尾      |
| 🌐  | 完整中英雙語，任何頁面皆可切換            |
| ♿  | 鍵盤操作、螢幕閱讀器旁白、WCAG AA 對比    |
| 🌗  | 深淺色主題、手機版面、減少動態效果        |
| 🔒  | 純靜態網站：無帳號、無後端、無追蹤        |

## 課程架構

課程依概念相依性排序：先硬體與保護機制，再到 CPU 與記憶體虛擬化、並行、持久性，最後是跨領域主題。

| Part                      | 章節                                                            |  課數   |
| ------------------------- | --------------------------------------------------------------- | :-----: |
| I · 基礎                  | 1 作業系統概觀 · 2 硬體基礎 · 3 保護機制與系統呼叫 · 4 核心設計 |   17    |
| II · 行程管理             | 5 行程 · 6 行程間通訊 · 7 執行緒 · 8 CPU 排程                   |   30    |
| III · 並行                | 9 同步基礎 · 10 經典同步問題 · 11 死結                          |   21    |
| IV · 記憶體管理           | 12 主記憶體基礎 · 13 Paging 與 segmentation · 14 虛擬記憶體     |   25    |
| V · 儲存與 I/O            | 15 儲存裝置 · 16 裝置 I/O                                       |   13    |
| VI · 檔案系統             | 17 檔案與目錄 · 18 檔案系統內部                                 |   20    |
| VII · 保護與安全          | 19 保護 · 20 安全                                               |   13    |
| VIII · 虛擬化與分散式系統 | 21 虛擬機器 · 22 分散式系統                                     |   13    |
|                           | **總計**                                                        | **152** |

完整課程清單見 [docs/CURRICULUM.md](docs/CURRICULUM.md)。

## 課程類型

| 類型              | 課數 | 操作方式                               | 範例                               |
| ----------------- | :--: | -------------------------------------- | ---------------------------------- |
| **模擬器** Sim    |  85  | 自訂輸入，播放產生的執行過程並查看指標 | CPU 排程器（FCFS、SJF、RR、MLFQ…） |
| **流程演示** Step |  23  | 逐階段走過固定流程                     | 中斷、trap 與例外                  |
| **互動圖** Exp    |  32  | 點選圖中各部分探索其關係               | 執行緒與行程                       |
| **計算器** Calc   |  12  | 調整參數，即時看公式變化               | 分頁下的有效存取時間               |

每課另有課文說明、標明實際核心版本的「實際系統」段落與練習題。模擬器（及部分其他課程）把模型採用的規則
（平手規則、事件順序、簡化假設）列在舞台旁的「約定」頁籤；課文中每個「動手試試」提示框都有按鈕可跳回上方的模擬器。

## 系統運作全景

獨立頁面（`#/<lang>/system`）把九種日常操作從使用者空間、核心一路追到硬體，每一步都連回講解該概念的課程；
詳細模式可檢視暫存器、分頁表項目、TLB 與快取。

| 情境              |
| ----------------- |
| 開機              |
| 執行程式          |
| 按下按鍵          |
| 讀取檔案          |
| 一次記憶體存取    |
| 計時器中斷        |
| 鎖競爭            |
| 網路封包          |
| 虛擬機器 vs. 容器 |

## 使用方式

**線上使用：** <https://yumeyi.github.io/Kernel-Walk/#/zh-TW> — 無須安裝；學習進度只存在你的瀏覽器中（`localStorage`）。

鍵盤快捷鍵（步進類按鍵在模擬器位於畫面上時有效）：

| 按鍵                           | 動作                 |
| ------------------------------ | -------------------- |
| <kbd>Space</kbd>               | 播放／暫停           |
| <kbd>←</kbd> <kbd>→</kbd>      | 上一步／下一步       |
| <kbd>Home</kbd> <kbd>End</kbd> | 第一步／最後一步     |
| <kbd>[</kbd> <kbd>]</kbd>      | 上／下一個時間軸事件 |
| <kbd>R</kbd>                   | 重設                 |
| <kbd>P</kbd> <kbd>N</kbd>      | 上一課／下一課       |
| <kbd>L</kbd>                   | 切換語言             |
| <kbd>T</kbd>                   | 切換主題             |
| <kbd>Ctrl/⌘</kbd>+<kbd>K</kbd> | 快速跳轉到某一課     |

網址會保留所選的範例與模式，分享連結即可重現相同設定。

## 本機開發

**需求：** Node.js ≥ 22 與 npm。`gcc` 為選用（僅 `check:c` 需要）。

```bash
git clone https://github.com/yumeyi/Kernel-Walk.git
cd Kernel-Walk
npm install
npm run dev            # http://localhost:5173
```

| 指令                                        | 用途                                                                          |
| ------------------------------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`                               | 開發伺服器                                                                    |
| `npm run build`                             | 型別檢查並建置至 `dist/`                                                      |
| `npm run preview`                           | 預覽建置結果                                                                  |
| `npm run test`                              | 單元、元件與完整性測試（Vitest）                                              |
| `npm run test:e2e`                          | Playwright 端對端測試、axe 無障礙檢查與版面檢查（無多餘捲軸、SVG 文字不溢出） |
| `npm run visual -- <基準 commit> [章/課 …]` | 以基準 commit 為準，逐步截圖比對改過的課程                                    |
| `npm run lint`                              | ESLint、Prettier 與 C 範例檢查                                                |
| `npm run format`                            | 以 Prettier 自動格式化                                                        |
| `npm run check:i18n`                        | 雙語字串一致性與課程完整性                                                    |
| `npm run check:c`                           | 以 `gcc -Wall -Wextra -Werror` 編譯檢查 C 範例                                |

若要從區域網路其他裝置連線，執行 `npx vite --host 0.0.0.0`。

## 專案結構

```text
Kernel-Walk/
├── src/
│   ├── app/          # 頁面、路由、首頁、課程地圖、術語表、學習路徑、進度
│   ├── components/   # 共用 UI：Player、Workbench、CodePanel、GanttChart、LineChart、Quiz…
│   ├── engine/       # Trace 型別、action log reducer、種子亂數、凍結工具
│   ├── i18n/         # 介面字串（en / zh-TW）與術語表
│   ├── lessons/      # 每課一個資料夾：<chapter-id>/<lesson-id>/（含 _templates/）
│   ├── system/       # 系統運作全景的引擎與情境
│   └── styles/       # 設計 token（CSS 變數）與全域樣式
├── e2e/              # Playwright 測試
├── e2e-visual/       # `npm run visual` 的逐步截圖
├── scripts/          # C 範例檢查、截圖比對、手機字級報表、Open Graph 圖片
├── docs/             # 架構、課程清單與內容撰寫指南
└── public/           # 靜態資源（favicon、Open Graph 圖片）
```

每課資料夾包含 `meta.ts`、`Lesson.tsx`、`engine.ts` 與測試、`code.ts`、`strings.ts`、`presets.ts`、
`quiz.ts`、`content.{en,zh-TW}.mdx`，以及描述模型規則的 `conventions.{en,zh-TW}.mdx`。課程由 registry 自動載入，不需修改框架程式碼。

## 架構概要

```text
input ─► Engine (pure function) ─► Trace = Step[] ─► Player (playback) ─► View (SVG + panels)
                                      │
                                      └─ each step: { state snapshot, narration, code marks }
```

- **Engine** — 純函式、確定性，不依賴 React，任何 UI 允許的輸入都不會拋出例外。
- **Trace** — 每一步的不可變狀態快照，附旁白與要高亮的程式碼標記。
- **Player** — 所有課程共用的播放、暫停、單步、拖曳與速度控制。
- **View** — 只負責繪出目前步驟，元件中不含演算法邏輯。

**技術：** TypeScript 5.8 · React 18 · Vite 6 · React Router 7 · Tailwind CSS 3 · MDX 3 · Vitest 4 ·
Playwright 1.60 · GitHub Actions → GitHub Pages。執行期依賴僅 `react`、`react-dom` 與 `react-router-dom`；
字型自架，網站不向第三方發出請求。

詳見 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## 參與貢獻

歡迎回報問題與提交 PR，請先閱讀以下文件（CONTRIBUTING.md 為英文，`docs/` 為中文）：

| 文件                                             | 內容                                   |
| ------------------------------------------------ | -------------------------------------- |
| [CONTRIBUTING.md](CONTRIBUTING.md)               | 開發流程、指令與新增課程               |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)     | 架構、共用元件與完成標準               |
| [docs/CURRICULUM.md](docs/CURRICULUM.md)         | 完整課程清單                           |
| [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md)   | 課文、範例與練習題的撰寫方式及原創規範 |
| [docs/CONTENT_REVIEW.md](docs/CONTENT_REVIEW.md) | 正確性注意事項與教科書數值             |

提交前須通過 `npm run lint && npm run test && npm run build`，UI 變更另需 `npm run test:e2e`。
Commit 採 [Conventional Commits](https://www.conventionalcommits.org/)，並以章節 id 為 scope，例如
`feat(cpu-scheduling): …`。所有貢獻的文字、程式碼與圖表都必須是原創。

## 授權

本專案採雙授權：

| 範圍                                                                                                              | 授權                                               |
| ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 程式碼                                                                                                            | [MIT](LICENSE)                                     |
| 教學內容 — 課文與約定、練習題、課程字串、互動圖模型、metadata 與範例、系統運作全景字串、術語表、`docs/`、原創圖像 | [CC BY 4.0](LICENSE-CONTENT)                       |
| 隨附函式庫                                                                                                        | MIT（列於建置產物中的 `THIRD_PARTY_LICENSES.txt`） |
| 字型 — Inter、JetBrains Mono、Noto Sans TC                                                                        | SIL Open Font License 1.1                          |

教學內容可自由再利用與改作（含商業用途），請標示 **Kernel Walk** 並附上
<https://github.com/yumeyi/Kernel-Walk> 連結。各檔案適用範圍見 [NOTICE](NOTICE)。

概念與經典數值範例皆以原創文字說明，並於各課參考資料中註明出處（例如 _Operating System Concepts_、_OSTEP_、Linux 官方文件）。
