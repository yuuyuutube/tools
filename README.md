# tools

開發工具、生活工具、遊戲與互動實驗的保留倉庫。

- 網站入口：[DevToolbox](https://yuuyuutube.github.io/tools/)
- 非工作工具入口：[Ura](https://yuuyuutube.github.io/tools/ura.html)

## 資產保留與維護原則

以下「繼續保留的資產」會繼續存放並維護在本 repo，不在本輪遷移範圍內。原型、素材與製作文件也一併保留；與已遷移作品相關的舊原型，會在清單中明確標示。

已遷移的實用型作品，完整原始碼與開發資產存放於 `yuuyuutube/tools-private`，公開網站發布於 `yuuyuutube/pages`。本 repo 對需要維持舊網址的作品只保留轉址 HTML，不再於舊位置維護網站程式或素材。

本清單依 Git 追蹤檔案盤點，不包含本機未追蹤檔案與 `.DS_Store`；清單不代表已逐站重新驗證功能。

## 繼續保留的資產

### 開發與資料處理工具

| 檔案／資料夾 | 內容 |
| --- | --- |
| `base64.html` | Base64 編解碼 |
| `naming.html` | 命名格式轉換 |
| `reduce-solve.html` | JavaScript 重構輔助 |
| `dataset-refactor.html` | data-* 屬性操作轉換為 dataset |
| `css-unfold.html` | 展開 Sass／Stylus 巢狀選擇器 |
| `css-dedupe.html` | 合併重複 CSS 選擇器 |
| `selector.html` | CSS 屬性選擇器產生器 |
| `style2attr.html` | Style 轉 Attribute |
| `stylus2cssvar.html` | Stylus 變數轉 CSS 變數 |
| `key2var.html` | Key／Value 轉 Stylus 變數 |
| `html2pug.html` | HTML 轉 Pug |
| `html2emmet.html` | HTML 轉 Emmet |
| `csv2json.html` | CSV 轉 JSON |
| `json.html`、`json-edit.html` | JSON 編輯、樹狀檢視與修復的不同版本 |
| `json-ld-gen.html` | SEO 結構化資料產生器 |
| `json-ld.html` | 結構化資料實作說明頁 |
| `tailwind-safelist-gen.html` | Tailwind Safelist 規則產生器 |
| `swiper.html` | Swiper 設定產生器 |

### 設計、圖片與前端視覺工具

| 檔案／資料夾 | 內容 |
| --- | --- |
| `figma-text-css2stylus.html` | Figma 文字樣式轉 Stylus |
| `figma2tailwind-color.html` | Figma 色彩轉 Tailwind／Stylus |
| `figma2tailwind-spacing.html` | Figma 尺寸與間距轉換 |
| `size.html` | 瀏覽器視窗尺寸檢查 |
| `ratio.html` | 長寬比計算與約分 |
| `wcag-contrast.html` | 色彩對比度檢查 |
| `triangle.html` | CSS 三角形產生器 |
| `gradient.html` | CSS 漸層產生器 |
| `dash-generator.html` | 自訂虛線樣式產生器 |
| `compressor.html` | 圖片批次壓縮 |
| `image-converter.html` | 圖片格式轉換 |
| `image-to-ico.html` | 圖片轉 ICO 圖示 |
| `qrcode-generator.html`、`qrcode-decoder.html` | QR Code 產生與解碼 |
| `mermaid.html` | Mermaid 圖表轉 SVG／PNG |
| `svg2symbol.html`、`svg2rwd-symbol.html` | SVG 轉 Symbol，一般版與響應式版 |
| `svg-drag-to-symbol.html`、`svg-drag-to-symbol-rwd.html` | 拖放批次轉換 SVG Symbol |
| `symbol-extractor.html` | SVG Symbol 資訊擷取 |

### 生活、計時與試算工具

| 檔案／資料夾 | 內容 |
| --- | --- |
| `clock.html` | 精準時鐘 |
| `chess-clock/` | 雙人棋鐘 |
| `bpm.html` | BPM 點擊量測與節拍器 |
| `pikmin_timer.html` | 皮克敏搶蘑菇計時器 |
| `salary.html` | 薪水跳動器 |
| `family-calc.html` | 親屬稱謂計算 |
| `stock.html`、`stock2.html`、`stock3.html`、`stock4.html` | 台股資產管理、定期定額與投資規畫的四個版本 |
| `dam-gen.html` | ClubDAM 歌曲清單產生器 |
| `dam-merge.html` | ClubDAM 新舊歌曲資料比對與合併 |
| `ticket-practice.html` | 搶票練習器 |
| `sound-test.html` | Web Audio API 音效試聽 |

### 遊戲與互動視覺作品

| 檔案／資料夾 | 內容 |
| --- | --- |
| `game-2048/` | 2048 遊戲 |
| `game-bakery/` | 餅乾帝國 |
| `game-suika/` | 果實合成 |
| `game-mushroom/` | 無限高湯討伐隊 |
| `game-mushroom-3d/` | 高湯遠征／3D 英打冒險 |
| `typing-mushroom-3d/` | 無限高湯討伐隊 3D，獨立目錄版本 |
| `lot-gemini.html`、`lot-gpt.html` | 超級紅包刮刮樂的兩個版本 |
| `kinetic-typography/` | TYPE / MOTION LAB 動態字體實驗室，含原始碼與發布檔 |
| `motion-atlas/` | MOTION ATLAS 動態素材工具，含原始碼與發布檔 |
| `shader-demos/` | Shader／材質效果示範集 |
| `flower-shader.html` | 花朵變色濾鏡 |
| `flower-shader-fullscreen-interactive.html` | 花朵變色濾鏡全螢幕互動版 |
| `thermal-wave-shader.html` | 熱像波形濾鏡 |
| `zentriangle.html` | ZenTriangle 均勻格點視覺實驗 |

### 入口、製作素材與文件

| 檔案／資料夾 | 內容 |
| --- | --- |
| `index.html` | tools 主目錄，包含本地工具與已搬移網站的新網址入口 |
| `ura.html` | 非工作工具目錄 |
| `prototype/laundry-weather/` | 晾晾日和舊原型：程式、伺服器、測試、概念圖與製作文件 |
| `puri-club-temp/` | PURI CLUB 舊流程原型、版型線框、Logo 與圖片素材 |
| `sticker-edits/` | 貼紙編輯專案與說明，可使用 Pixel Workshop 載入 |
| `pixel-art-restored/` | 兩張修復後的像素圖片 |
| `weather-symphony/docs/prompt.md` | Weather Symphony 製作提示文件；此目錄目前沒有網站程式 |
| `doc/clock-app-prompt.md` | 時鐘製作提示 |
| `doc/family-calc-rewrite-blueprint.md` | 親屬稱謂工具重寫藍圖 |
| `doc/salary-assets.md` | 薪水跳動器素材說明 |
| `doc/handoff-notes.md` | 工作交接紀錄 |
| `根目錄 SVG／PNG` | 圖示、示範圖與網站分享圖片，例如 cat1.svg、dog.svg、svg1.svg～svg4.svg |
| `*-manifest.json`、`sw-*.js` | 時鐘、皮克敏計時器、薪水跳動器的安裝與離線支援檔 |
| `.gitignore` | Git 忽略規則 |

## 已遷移：只保留轉址 HTML

下表列出所有實際保留的轉址 HTML。除主入口外，舊測試頁、製作頁與子頁也保留轉址，讓既有連結仍可到達新站；部分子頁會統一轉到新站首頁。這些 HTML 只做轉址，不是仍在 tools 維護的功能頁。

| 已遷移作品 | tools 內保留的轉址 HTML | 新站 |
| --- | --- | --- |
| `adopt-strays` | `adopt-strays/index.html` | [開啟新站](https://yuuyuutube.github.io/pages/adopt-strays/) |
| `beep-lab` | `beep-lab/beep-lab-starter/index.html`<br>`beep-lab/beep-lab-starter/palette-preview.html`<br>`beep-lab/beep-lab-starter/tests/fixtures/audio-blocked.html`<br>`beep-lab/index.html` | [開啟新站](https://yuuyuutube.github.io/pages/beep-lab/) |
| `ear-test` | `ear-test/dev/og.html`<br>`ear-test/index.html` | [開啟新站](https://yuuyuutube.github.io/pages/ear-test/) |
| `invoice-gen` | `invoice-gen/artwork-study.html`<br>`invoice-gen/index.html`<br>`invoice-gen/tests/browser.html`<br>`invoice-gen/tests/no-webgl.html`<br>`invoice-gen/tests/wizard.html`<br>`invoice-gen/wizard.html` | [開啟新站](https://yuuyuutube.github.io/pages/invoice-gen/) |
| `laundry-weather` | `laundry-weather/index.html` | [開啟新站](https://yuuyuutube.github.io/pages/laundry-weather/) |
| `moon-blocks` | `moon-blocks/index.html` | [開啟新站](https://yuuyuutube.github.io/pages/moon-blocks/) |
| `ocean-breath` | `ocean-breath/index.html` | [開啟新站](https://yuuyuutube.github.io/pages/ocean-breath/) |
| `otama-lab` | `otama-lab/docs/otamatone-pitch-lab.html`<br>`otama-lab/index.html`<br>`otama-lab/live.html`<br>`otama-lab/tests/browser.html`<br>`otama-lab/tests/cached-live-browser.html`<br>`otama-lab/tests/cached-live.html`<br>`otama-lab/tests/cached-page.html`<br>`otama-lab/tests/capture-browser.html`<br>`otama-lab/tests/export-browser.html`<br>`otama-lab/tests/image-browser.html`<br>`otama-lab/tests/import-browser.html`<br>`otama-lab/tests/live-browser.html`<br>`otama-lab/tests/mini-otama-browser.html`<br>`otama-lab/tests/wah-browser.html`<br>`otama-lab/wah.html` | [開啟新站](https://yuuyuutube.github.io/pages/otama-lab/) |
| `paper-turtle` | `paper-turtle/index.html` | [開啟新站](https://yuuyuutube.github.io/pages/paper-turtle/) |
| `pixel-editor` | `pixel-editor.html` | [開啟新站](https://yuuyuutube.github.io/pages/pixel-editor/) |
| `pixel-motion` | `pixel-motion.html` | [開啟新站](https://yuuyuutube.github.io/pages/pixel-motion/) |
| `play-with-matisse` | `play-with-matisse/index.html`<br>`play-with-matisse/scripts/icon.html`<br>`play-with-matisse/scripts/intro-editor.html`<br>`play-with-matisse/scripts/og-editor.html`<br>`play-with-matisse/scripts/og-forest.html`<br>`play-with-matisse/scripts/og.html` | [開啟新站](https://yuuyuutube.github.io/pages/play-with-matisse/) |
| `pocket-weirdo` | `font-test.html`<br>`pocket-weirdo.html` | [開啟新站](https://yuuyuutube.github.io/pages/pocket-weirdo/) |
| `power-dashboard` | `power-dashboard/index.html`<br>`power-dashboard/prototype/npc-lineup.html` | [開啟新站](https://yuuyuutube.github.io/pages/power-dashboard/) |
| `puri-club` | `puri-club/index.html`<br>`puri-club/src/index.html` | [開啟新站](https://yuuyuutube.github.io/pages/puri-club/) |
| `retro-printer` | `retro-printer/index.html`<br>`retro-printer/prototype/npc-faces/hairstyles.html`<br>`retro-printer/prototype/npc-faces/index.html`<br>`retro-printer/prototype/workbench.html`<br>`retro-printer/review.html`<br>`retro-printer/tune.html` | [開啟新站](https://yuuyuutube.github.io/pages/retro-printer/) |
| `stamp-tour` | `stamp-tour/9iczwn65.html`<br>`stamp-tour/dev.html`<br>`stamp-tour/dev/stamps.html`<br>`stamp-tour/e6y9xup4.html`<br>`stamp-tour/epezxitt.html`<br>`stamp-tour/index.html`<br>`stamp-tour/prototype/stamp.html` | [開啟新站](https://yuuyuutube.github.io/pages/stamp-tour/) |
| `tarot-drawer` | `tarot-drawer/back-sample.html`<br>`tarot-drawer/batch-b-sample.html`<br>`tarot-drawer/colour-repair-review.html`<br>`tarot-drawer/compare.html`<br>`tarot-drawer/docs/tarot-sunburst/letter-repair-2026-11-23/review.html`<br>`tarot-drawer/docs/tarot-sunburst/light-paint/index.html`<br>`tarot-drawer/docs/tarot-sunburst/symbol-colour-repair-2026-11-23/review.html`<br>`tarot-drawer/docs/tarot-sunburst/symbol-details-2026-11-23/review.html`<br>`tarot-drawer/fool-pipeline.html`<br>`tarot-drawer/fool-reveal-demo.html`<br>`tarot-drawer/gallery.html`<br>`tarot-drawer/illustration-assets.html`<br>`tarot-drawer/index.html`<br>`tarot-drawer/ink-editor.html`<br>`tarot-drawer/light-paint-reveal.html`<br>`tarot-drawer/moon-sample.html`<br>`tarot-drawer/poster-preview.html`<br>`tarot-drawer/print-sample.html`<br>`tarot-drawer/reveal-bake.html`<br>`tarot-drawer/sample.html`<br>`tarot-drawer/sound-preview.html`<br>`tarot-drawer/stamp-preview.html`<br>`tarot-drawer/strength-review.html`<br>`tarot-drawer/sunburst-batch.html`<br>`tarot-drawer/symbol-review.html`<br>`tarot-drawer/window-editor.html` | [開啟新站](https://yuuyuutube.github.io/pages/tarot-drawer/) |
| `wordart` | `wordart.html` | [開啟新站](https://yuuyuutube.github.io/pages/wordart/) |

共 19 個作品、86 個轉址 HTML。`font-test.html` 是 Pocket Weirdo 的舊入口，也歸入同一作品。

## 已遷移且不保留轉址

以下作品依原先決定，不需維持舊網址；原站檔案已移除。

| 類別 | 作品 | 原始資產與公開網站位置 |
| --- | --- | --- |
| 實用型作品 | `light-paint`、`sooc-lab`、`jlpt`、`strait-activity` | 完整資產：`yuuyuutube/tools-private/<作品>/`；公開網站：`https://yuuyuutube.github.io/pages/<作品>/` |
| 藝術類作品 | `motion-graphics-astra`、`motion-graphics`、`pocket-physics` | 完整資產：`yuuyuutube/artworks`；公開網站：`https://yuuyuutube.github.io/pages/artworks/<作品>/` |

`prototype/laundry-weather/`、`puri-club-temp/` 與貼紙等製作素材是目前仍保留於 tools 的資料，與已遷移作品的正式網站分開列管。
