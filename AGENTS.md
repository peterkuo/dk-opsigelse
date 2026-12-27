# dk-opsigelse 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes dk-opsigelse`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。新偏好依共用流程維護，不在多個專案重複改寫。
- 版號用小寫 `v` 加至少三位十進位整數（首版為 `v001`；Beta 期頁首純文字顯示 `v001 · Beta by TaiOne`）。頁面、離線版與目錄應一致。
- 公開收錄前必先填妥 `tools/directory-names.json` 的 18 語系當地名稱並標註適用地區（Denmark / DK），且遵循 [webapp-kit/languages.md](../webapp-kit/languages.md) 之 **(A) 類硬法規地區限定** 規範與 [webapp-kit/publishing.md](../webapp-kit/publishing.md) 發布流程。

## 本專案特有需求

- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2：`data-region="DK"`（丹麥）。
- **語系豁免與轉正要求**：Beta 期 UI 採雙語 `da`（丹麥文）＋ `en`（英文），其餘首選語系回退 `en`；依 **R127** `#language` 收折於「？」彈窗頂端，`<header>` 不得置入語系選單。摘除 `Beta` 轉正式版前，必依 `languages.md` 補齊全 18 語系 UI 與執行 5 角色黑盒假人驗貨（`PERSONA-QA.md`）。
- **法規與計算底線（R130 / R132）**：
  - `calc.js` 必須導出標準 `LAW_META`（含 `region: 'DK'`、`taxYear`、`effectiveFrom`、`reviewDue`、`authority`、`officialUrl`），過 `reviewDue` 時顯示低調黃色警示條但保持開放試算。
  - 所有日期與月底夾緊運算一律使用 `Date.UTC()` 避免 DST ±1 天誤差；金額（DKK）一律以整數 øre 運算確保零尾差。
  - 試用期 14 天（`§ 2, stk. 5`）、120 天病假規則（`§ 5, stk. 2`）、約定延長離職預告期與退租 14 天提前交屋（`§ 11`）預設收折或獨立開關；結果區與「？」內必保留免責三要素。
- **雙導流位置（R110 / R053）**：`#moreApps` 固定於「？」彈窗底部；`#share` 因涉及個人薪資／解約／租約日期而置於「？」彈窗頂端，不於主頁或分享連結夾帶個人資料。
