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
