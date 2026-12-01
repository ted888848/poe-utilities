# PoE Utilities

Path of Exile 工具集。目前提供 PoE 1、PoE 2 通貨市集比較，可對照 C/E 與 D 報價、成交量和理論價差。

## 通貨市集

在「通貨市場當沖」頁面選擇遊戲版本與聯盟。聯盟選項取自行情 API 回傳資料；預設選擇名稱不含「標準」、「專家」、「殘暴」或 `_lastUpdate` 的第一個聯盟，若沒有符合項目則使用第一個聯盟。

| 遊戲版本 | 主要報價 | 對照報價 |
| --- | --- | --- |
| PoE 1 | C：混沌石（Chaos Orb） | D：神聖石（Divine Orb） |
| PoE 2 | E：崇高石（Exalted Orb） | D：神聖石（Divine Orb） |

表格包含物品的主要貨幣報價、D 報價、換算後的 D 等值、理論買賣方向、絕對價差，以及 C/E 和 D 各自的 24 小時成交量。所有欄位都可以排序；預設依 24 小時預計收入由高至低排序。價差和預計收入最多顯示一位小數。

### 計算方式

- 以所選聯盟中 Divine Orb 的 C 或 E 報價換算 D 報價。例如 PoE 1 中 1 D 報價為 250 C，則物品的 D 報價乘以 250 換算成 C。
- 價差為「D 換算後的報價」與「C/E 直接報價」之間的絕對差額，並顯示相對於 C/E 報價的百分比。
- 若 D 換算價高於 C/E 報價，理論方向為以 C/E 買入、以 D 賣出；若較低，則以 D 買入、以 C/E 賣出。這是依行情報價推算的毛價差，未扣交易成本。
- 兩種市場的 24 小時成交量分開計算：將各自報價 `history` 中最近 24 小時的 `volume_traded` 加總。
- 24 小時預計收入 = `min(C/E 24 小時成交量, D 24 小時成交量) × 絕對價差`。結果先以 D 顯示；D 等值大於 1 時，括號內也顯示 C/E 等值，否則只顯示 C/E。
- 最低成交量預設為 10，物品必須在 C/E 與 D 兩個市場都達到此門檻才會顯示。可在頁面調整門檻。

版本、聯盟、排序欄位／方向和最低成交量會保存在網址 search params，可透過網址分享目前的檢視條件。未指定排序時，預設排序欄位為 `estimatedIncome24h`，方向為遞減。

## 開發環境

- React 19、TypeScript 7、Vite 8
- TanStack Router、TanStack Query、TanStack Table
- MUI、UnoCSS
- pnpm

### 安裝與啟動

```bash
pnpm install
pnpm dev
```

### 常用指令

```bash
pnpm build    # TypeScript 檢查並建立正式版
pnpm lint     # 執行 Oxlint
pnpm fmt      # 執行 Oxfmt
pnpm preview  # 預覽正式版建置結果
```

## 授權

本專案採用 MIT License，詳見 [LICENSE](./LICENSE)。
