# dk-opsigelse 接手紀錄

## 專案定位與地區標記
- **產品名稱**：DK Funktionær Notice（中文：丹麥白領法解約與退租期）
- **Slug / Repo**：`dk-opsigelse` / `peterkuo/dk-opsigelse`（**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`data-region="DK"`**（Denmark）。
- **語系政策**：Beta 期產品內文 UI 提供雙語 `da`（Dansk）＋ `en`（English），其餘首選語系自動回退 `en`；依 **R127** 將 `#language` 收折於「？」彈窗頂端，`<header>` 不設語系選單。`tools/directory-names.json` 已填齊全部 18 語系簡短在地名稱並註明 Denmark / DK（轉正式版摘除 `Beta` 前須依 `languages.md` 補齊全 18 語系 UI 與執行 `PERSONA-QA.md`）。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首純文字低調顯示 `v001 · Beta by TaiOne`）。

## 核心功能、法規常數與雙導流
- **純邏輯引擎（`calc.js`）**：
  - 導出 `LAW_META = { region: 'DK', taxYear: '2025-2026', effectiveFrom: '2022-07-01', reviewDue: '2027-01-01', authority: 'Beskæftigelsesministeriet & Social- og Boligministeriet (Retsinformation)', officialUrl: 'https://www.retsinformation.dk/eli/lta/2017/1002' }`。
  - 若系統日期超過 `reviewDue`，畫面顯示低調黃色警示條（`#lawReviewBanner`）提醒查核最新官方公告，但保持開放試算（R130）。
  - 全數日期與月底夾緊運算採 `Date.UTC()` 免疫 DST 誤差；全數 DKK 金額採整數 øre 運算確保零尾差。
- **核心計算**：
  - 《Funktionærloven》§ 2 雇主依屆滿年資 1–6 個月月底到期預告期、下一次年資跳檔截止日警告、§ 2 stk. 6 雇員 1 個月（可選約定 2/3 個月）、§ 2 stk. 5 試用期 14 天、§ 5 stk. 2 120 天病假規則、§ 2a 12 年（1 個月）／17 年（3 個月）資遣費。
  - 《Lejeloven》標準 3 個月租屋退租期（另含 1 個月單房 / 12 個月房東自用）、§ 11 提前 14 天交屋整修條款，以及「配合離職日之最晚退租通知截止日」連動推算。
- **雙導流與免責（R110 / R053 / R130）**：
  - `#moreApps` 固定於「？」彈窗底部（`#feedback` 旁），指向 `https://peterkuo.github.io/webApps/`。
  - `#share` 收折於「？」彈窗頂端，僅分享工具標題與公開網址，不帶任何個人輸入參數。
  - 結果區與「？」彈窗內皆齊備免責三要素（僅供本機試算／非正式法律意見／丹麥法規年度與來源）。

## 18 語系公開清單一句話自然簡介草稿（R040）
- `en`: Calculate Denmark Funktionærloven employment notice periods (1–6 months, end of month), § 2a severance, and Lejeloven 3-month apartment notice offline.
- `zh-TW`: 專為丹麥設計的離職與退租試算工具：依《Funktionærloven》推算 1–6 個月月底到期預告期與資遣費，並同步計算《Lejeloven》3 個月退租截止日。
- `zh-CN`: 专为丹麦设计的离职与退租计算工具：按《Funktionærloven》推算 1–6 个月月底到期预告期与遣散费，并同步计算《Lejeloven》3 个月退租截止日。
- `ja`: デンマークの白領法（Funktionærloven）による1〜6か月の月末解雇予告・退職金と、借家法（Lejeloven）の3か月退去通知期限をオフラインで試算できます。
- `ko`: 덴마크 사무직 고용법(Funktionærloven) 1~6개월 말일 기준 해고 예고·퇴직금과 임대차법(Lejeloven) 3개월 퇴거 통보 기한을 오프라인으로 계산합니다.
- `es`: Calcula sin conexión los preavisos laborales de fin de mes (1–6 meses, Funktionærloven), indemnización § 2a y el preaviso de alquiler de 3 meses (Lejeloven) en Dinamarca.
- `pt`: Calcule offline os prazos de aviso prévio trabalhista (1–6 meses ao fim do mês, Funktionærloven), indenização § 2a e aviso de 3 meses de aluguel (Lejeloven) na Dinamarca.
- `fr`: Calculez hors ligne les préavis de licenciement fin de mois (1–6 mois, Funktionærloven), l'indemnité § 2a et le préavis locatif de 3 mois (Lejeloven) au Danemark.
- `de`: Berechnet offline Kündigungsfristen zum Monatsende (1–6 Monate nach Funktionærloven), Abfindung § 2a sowie die 3-Monats-Mietkündigungsfrist (Lejeloven) für Dänemark.
- `it`: Calcola offline il preavviso lavorativo a fine mese (1–6 mesi, Funktionærloven), indennità § 2a e disdetta affitto di 3 mesi (Lejeloven) in Danimarca.
- `ru`: Офлайн-расчёт сроков увольнения к концу месяца (1–6 мес., Funktionærloven), выходного пособия § 2a и 3-месячного уведомления об аренде (Lejeloven) в Дании.
- `tr`: Danimarka Funktionærloven (ay sonu 1–6 ay) işten çıkarma ihbar süresi, § 2a tazminat ve Lejeloven 3 aylık kira fesih süresini çevrimdışı hesaplayın.
- `ar`: احسب دون إنترنت مهل إخطار العمل في الدنمارك (1–6 أشهر حتى نهاية الشهر وفق Funktionærloven) ومكافأة § 2a ومهلة إخلاء السكن 3 أشهر وفق Lejeloven.
- `hi`: डेनमार्क के Funktionærloven (माह के अंत तक 1–6 माह) नौकरी नोटिस, § 2a विच्छेद वेतन व Lejeloven 3-माह किराया नोटिस की ऑफ़लाइन गणना करें।
- `bn`: ডেনমার্কের Funktionærloven (মাসের শেষে ১–৬ মাস) চাকরি ছাড়ার নোটিশ, § 2a সেভারেন্স ও Lejeloven ৩-মাসের বাসা ছাড়ার নোটিশ অফলাইনে হিসাব করুন।
- `id`: Hitung offline masa pemberitahuan kerja Denmark (1–6 bulan akhir bulan, Funktionærloven), pesangon § 2a, dan pemberitahuan sewa 3 bulan (Lejeloven).
- `vi`: Tính ngoại tuyến thời hạn báo nghỉ việc cuối tháng (1–6 tháng theo Funktionærloven), trợ cấp § 2a và báo trả nhà 3 tháng (Lejeloven) tại Đan Mạch.
- `th`: คำนวณวันสิ้นสุดการจ้างงานแบบสิ้นเดือน (1–6 เดือน ตาม Funktionærloven) เงินชดเชย § 2a และแจ้งคืนห้องเช่า 3 เดือน (Lejeloven) ของเดนมาร์กแบบออฟไลน์

## 本機驗證與評審團 2.1 最終紀錄
- **評審團 2.1（Jury 2.1）最終分數**：**`94 / 100`**（Round 1 `87` → 修復 2 項 P1＋3 項 P2 → Round 2 實看桌機 `1280×800` 與手機 `390×844` 截圖達成 **`94 / 100`，0 P0 / 0 P1**，合規底線 8/8 Pass）。
- `node tools/icons.mjs`：PASS（產出定制日曆通知線條圖示 180/192/512 PNG）
- `node tools/prepare-preview.mjs`：PASS（`Preview v001`，重建 `offline.html`）
- `node --test tools/verify.mjs`：**21/21 PASS**（含 `LAW_META`、`reviewDue` 跨年度邊界、Funktionærloven § 2 全部年資跳檔日與閏年邊界、試用期 14 天與逾時回退、120 天病假、§ 2a 12/17 年資遣費、Lejeloven 3 個月與 § 11 14 天交屋、整數 øre、`da`+`en` 語系回退、18 語 `directory-names.json`、SW 預快取 `./calc.js`、雙導流白名單）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs dk-opsigelse --strict`：**PASS（0 error, 0 warn）**
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs dk-opsigelse`：**PASS（8/8 gates）**
- 無頭 Edge 雙端隔離實機量測：
  - 桌機 `1280×800`：`scrollW=1280, scrollH=800, shRatio=1.00, headerH=44px`，雙欄一屏無捲動。
  - 手機 `390×844`：`scrollW=390, scrollH=844, shRatio=1.00, headerH=47px, smallBtns=[], clippedTabs=[]`，Result 分頁 `shRatio=1.23`。

## GitHub 儲存庫與發布狀態
- **本機 Git**：已初始化 `main` 分支並完成乾淨本機提交（`v001 · Beta`）。
- **待辦（GH 單線解耦）**：**待 GH 發布員統一建倉（`peterkuo/dk-opsigelse`，Public）、推送 `main`、啟用 GitHub Pages（`main` `/` 根目錄）與投遞 `directory-queue`（標註 `data-region="DK"`、`Beta` 標籤）**。
- **Local 測試清單**：已透過 `catalog.mjs --add dk-opsigelse "DK Funktionær Notice"` 登記。
- **下一步**：轉正式版（移除 `Beta`）前須補齊全 18 語系 UI（`locales.js`）與執行 5 角色黑盒假人驗貨（`PERSONA-QA.md`）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T20:12:06.680Z
- **GitHub 儲存庫**：https://github.com/peterkuo/dk-opsigelse（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/dk-opsigelse/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs dk-opsigelse --sync --queue` 投遞至 `webApps` 待合批收錄。
