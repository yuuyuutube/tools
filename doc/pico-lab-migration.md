# Pico Lab 遷移紀錄

原 `pico/` 完整資產已由 `claude/kaleidoscope-claude-edition` 分支遷移至 [yuuyuutube/pico-lab](https://github.com/yuuyuutube/pico-lab)。新 repo 根目錄直接對應原本 `pico/` 的內容，保留三個作品、萬花筒兩個網頁版本、韌體、共用模組、測試與製作文件。

公開網站：[Pico Lab](https://yuuyuutube.github.io/pages/pico-lab/)。網站檔案位於 `yuuyuutube/pages` 的 `pico-lab/`，pages 首頁未修改。

| 作品 | 新網址 |
| --- | --- |
| Infinite Kaleidoscope | https://yuuyuutube.github.io/pages/pico-lab/01-infinite-kaleidoscope/web/ |
| Infinite Kaleidoscope — Claude Edition | https://yuuyuutube.github.io/pages/pico-lab/01-infinite-kaleidoscope/web-claude/ |
| The Impossible Safe | https://yuuyuutube.github.io/pages/pico-lab/02-the-impossible-safe/ |
| Rotary Stories | https://yuuyuutube.github.io/pages/pico-lab/03-rotary-stories/ |

此分支不再保留 `pico/` 副本；後續請在新 repo 開發，依新 repo README 的發布流程更新 pages。其他 tools 內容與分支不受影響。

遷移驗證：200 個原始追蹤檔案逐一核對一致；118 個 JavaScript 測試與 11 個 Python 韌體測試通過；公開檔案的本地 HTML 連結及 JavaScript 模組引用均無缺漏。
