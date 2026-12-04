# WordArt 分享素材

素材沿用 `wordart.html` 本身的 Canvas 繪圖引擎，沒有另外重畫文字效果。
製作時先實際在工具中設定「彩虹拱門」、字級 240、2× 像素、立體深度 8、彎曲 35%，分別輸入 `WordArt` 與 `W`。
`source-settings.json` 記錄這組設定與輸出尺寸，兩張 `*-source.png` 保留透明背景。

`og.png` 為 1200 × 630 的白底置中文字圖，沒有標語或附加文字。
favicon 與 Apple touch icon 均使用同一張 W 素材，縮放時保留像素邊緣。

重新產生素材：

```sh
cd wordart-assets
npm install
npm run generate
```

預設使用 macOS 的 Times New Roman Bold；其他系統可透過 `WORDART_FONT` 指定同款字型檔。
更換字型可能影響尺寸。執行時會直接讀取頁面最新的繪圖程式。

## 筆畫交疊鏤空

`outline-font.js` 使用隨附的 `freetype-0.0.4.js` 執行字型指令，取得組字完成的輪廓，再交給 Canvas 填色。引擎內嵌 WebAssembly，直接以 `file://` 開啟 HTML 時也不需要透過 fetch 載入 WASM。

Windows 標楷體 DFKai-SB 是 FreeType 所稱的 tricky font，筆畫的縮放與位置依賴 TrueType bytecode。直接以 opentype.js 讀取未執行指令的輪廓，會讓「同」等複合字結構崩壞。本版使用 FreeType 原生 bytecode interpreter，保留 `FT_LOAD_NO_BITMAP | FT_LOAD_NO_AUTOHINT`，不可加上 `FT_LOAD_NO_HINTING` 或 `FT_LOAD_NO_SCALE`。

上游：https://github.com/Ciantic/freetype-wasm/tree/master 。包裝器採 MIT（`freetype-wasm-LICENSE.txt`），FreeType 採 FTL（`FreeType-LICENSE.txt`），Brotli 採 MIT（`Brotli-LICENSE.txt`）。本地修改包含：複製完成指令執行的 outline points/tags/contours、將固定 WASM 記憶體由 16 MiB 調整為 128 MiB 以容納中文字型、內嵌 WASM，以及改為傳統 script 供離線載入。outline 複製對應上游 0.0.4 的固定 wasm32 ABI；升級引擎時必須重新驗證結構偏移與原生字形比對。

重建 vendor 檔：將 npm 套件 `freetype-wasm@0.0.4` 的 `dist/freetype.js`（另存為 `freetype.mjs`）與 `dist/freetype.wasm` 放進同一個來源目錄，再執行 `node vendor-freetype.cjs 來源目錄`。轉換步驟完整保留在 `vendor-freetype.cjs`。

使用方式：按「套用參考圖效果」，再按「使用本機標楷體」。支援 Local Font Access 的瀏覽器會要求使用者允許存取本機字型；其他瀏覽器可用「載入 TTF／OTF 字型…」選取 Windows 的 `C:\Windows\Fonts\kaiu.ttf`。手動選檔也適用直接開啟 HTML 的情況。字型只保留在本次頁面記憶體，不會上傳、下載其他字型或寫入儲存空間。

鏤空取自同一字形的 `nonzero` 與 `evenodd` 覆蓋差異。兩個遮罩使用相同裁切及變形，再於最終合成以 `destination-out` 移除交疊區域，因此外框、立體與陰影不會填回缺口。一般字腹不會被當成新增的洞，也沒有骨架分析或隨機挖洞。

效果取決於實際字型版本。不可只憑字型名稱保證有洞；未執行字型指令的輪廓也不能用來判斷缺口形狀。本機標楷體已比對「認同請分享永藝術十水木」11 個字的原生填色字形，並驗證交疊處透明與 PNG 匯出。頁面會提示缺字、字型載入失敗及目前沒有可見交疊的情況。

本專案不附帶 Windows 標楷體檔案；使用者從自己的裝置讀取。發布頁面時，請一併保留上述兩個 JavaScript 檔與三份授權聲明。舊版 opentype.js 已不再參與頁面的字型渲染。
