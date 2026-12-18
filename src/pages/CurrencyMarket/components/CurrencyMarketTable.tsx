import { ButtonBase, Tooltip } from "@mui/material";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { createColumnHelper, createSortedRowModel, rowSortingFeature, sortFn_alphanumeric, tableFeatures, useTable } from "@tanstack/react-table";
import type { SortingState } from "@tanstack/react-table";
import { useMemo } from "react";
import type { POEVersion } from "@/types";
import type { TCurrencyChange, TQuoteRate } from "@/types/market";
import { isDivineOrb } from "../utils";
import type { CurrencyMarketSortId } from "./table-search";

type QuoteCurrency = "C" | "E";

interface MarketTableRow {
  item: string;
  primaryPrice: number | undefined;
  primaryAmplitude: number | undefined;
  chaosPrice: number | undefined;
  chaosAmplitude: number | undefined;
  chaosEquivalent: number | undefined;
  divinePrice: number | undefined;
  divineAmplitude: number | undefined;
  divineEquivalent: number | undefined;
  priceSpread: number | undefined;
  spreadPercent: number | undefined;
  tradeDirection: string;
  primaryVolume24h: number;
  chaosVolume24h: number;
  divineVolume24h: number;
  tradeVolume24h: number;
  estimatedIncome24h: number | undefined;
  estimatedIncomeDivine24h: number | undefined;
}

interface ComparableQuote {
  currency: string;
  price: number;
  volume: number;
}

interface CurrencyMarketTableProps {
  data: TCurrencyChange | undefined;
  poeVersion: POEVersion;
  league: string;
  minimumVolume: number;
  hours: number;
}

const emptyRows: MarketTableRow[] = [];
const tableFeaturesConfig = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric },
});
const marketColumnHelper = createColumnHelper<typeof tableFeaturesConfig, MarketTableRow>();

function validPrice(value: number | null | undefined): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}

function toTimestampMilliseconds(timestamp: number): number {
  return timestamp < 1_000_000_000_000 ? timestamp * 1000 : timestamp;
}

interface RecentRateStats {
  averagePrice: number | undefined;
  amplitude: number | undefined;
  volume: number;
}

interface RecentRateAccumulator {
  priceTotal: number;
  priceCount: number;
  oldestTimestamp: number;
  latestTimestamp: number;
  oldestPrice: number | undefined;
  latestPrice: number | undefined;
  volume: number;
}

function getRecentRateStats(rate: TQuoteRate | undefined, now: number, hours: number): RecentRateStats {
  if (!rate) return { averagePrice: undefined, amplitude: undefined, volume: 0 };

  const cutoff = now - hours * 60 * 60 * 1000;
  const stats = rate.history.reduce<RecentRateAccumulator>(
    (result, entry) => {
      const timestamp = toTimestampMilliseconds(entry.timestamp);
      if (timestamp >= cutoff && timestamp <= now) {
        result.volume += entry.volume_traded;
        const price = validPrice(entry.amount);
        if (price !== undefined) {
          result.priceTotal += price;
          result.priceCount += 1;
          if (timestamp <= result.oldestTimestamp) {
            result.oldestTimestamp = timestamp;
            result.oldestPrice = price;
          }
          if (timestamp >= result.latestTimestamp) {
            result.latestTimestamp = timestamp;
            result.latestPrice = price;
          }
        }
      }
      return result;
    },
    {
      priceTotal: 0,
      priceCount: 0,
      oldestTimestamp: Number.POSITIVE_INFINITY,
      latestTimestamp: Number.NEGATIVE_INFINITY,
      oldestPrice: undefined,
      latestPrice: undefined,
      volume: 0,
    },
  );

  return {
    averagePrice: stats.priceCount > 0 ? stats.priceTotal / stats.priceCount : undefined,
    amplitude: stats.oldestPrice !== undefined && stats.latestPrice !== undefined ? stats.latestPrice - stats.oldestPrice : undefined,
    volume: stats.volume,
  };
}

function formatAmount(value: number | undefined, maximumFractionDigits = 3): string {
  if (value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("zh-TW", { maximumFractionDigits }).format(value);
}

function formatSignedAmount(value: number | undefined): string {
  if (value === undefined) return "—";
  if (value === 0) return `0`;
  if (value > 0) return `+${formatAmount(value)}`;
  return formatAmount(value);
}

function renderPriceWithAmplitude(
  price: number | undefined,
  amplitude: number | undefined,
  currency: string,
  hours: number,
  equivalentPrice?: number,
  equivalentCurrency?: string,
) {
  if (price === undefined) return "—";

  const formattedPrice = `${formatAmount(price)} ${currency}`;
  const changeClassName = amplitude === undefined || amplitude === 0 ? "" : amplitude > 0 ? "text-red-300" : "text-emerald-300";
  const priceDisplay = (
    <span className="inline-flex flex-col leading-tight">
      <span className={changeClassName}>{formattedPrice}</span>
      {equivalentPrice !== undefined && equivalentCurrency !== undefined && (
        <span className="text-xs text-gray-400">
          ({formatAmount(equivalentPrice)} {equivalentCurrency})
        </span>
      )}
    </span>
  );
  if (amplitude === undefined) return priceDisplay;

  return (
    <Tooltip title={`${hours}h 漲幅：${formatSignedAmount(amplitude)} ${currency}`} slotProps={{ tooltip: { sx: { fontSize: "0.875rem" } } }}>
      <span className="inline-flex cursor-help">{priceDisplay}</span>
    </Tooltip>
  );
}

function makeColumns(primaryCurrency: QuoteCurrency, hours: number) {
  return marketColumnHelper.columns([
    marketColumnHelper.accessor("item", {
      header: "物品",
      sortFn: "alphanumeric",
      cell: (info) => <span className="whitespace-pre-wrap">{info.getValue()}</span>,
    }),
    marketColumnHelper.accessor("primaryPrice", {
      header: `${primaryCurrency} 報價 (${hours}h 平均)`,
      sortUndefined: "last",
      cell: (info) => renderPriceWithAmplitude(info.getValue(), info.row.original.primaryAmplitude, primaryCurrency, hours),
    }),
    ...(primaryCurrency === "E"
      ? [
          marketColumnHelper.accessor("chaosPrice", {
            header: `C 報價 (${hours}h 平均)`,
            sortUndefined: "last",
            cell: (info) =>
              renderPriceWithAmplitude(info.getValue(), info.row.original.chaosAmplitude, "C", hours, info.row.original.chaosEquivalent, "E"),
          }),
        ]
      : []),
    marketColumnHelper.accessor("divinePrice", {
      header: `D 報價 (${hours}h 平均)`,
      sortUndefined: "last",
      cell: (info) =>
        renderPriceWithAmplitude(info.getValue(), info.row.original.divineAmplitude, "D", hours, info.row.original.divineEquivalent, primaryCurrency),
    }),
    marketColumnHelper.accessor("tradeDirection", {
      header: "價差方向（理論）",
      sortFn: "alphanumeric",
      cell: (info) => {
        const direction = info.getValue();
        if (direction === "—" || direction === "無明顯價差") {
          return <span className="text-gray-400">{direction}</span>;
        }

        const directionClassName = direction.startsWith(`${primaryCurrency} 買`)
          ? "rounded bg-emerald-500/10 px-2 py-1 text-emerald-300"
          : "rounded bg-violet-500/10 px-2 py-1 text-violet-300";

        return <span className={directionClassName}>{direction}</span>;
      },
    }),
    marketColumnHelper.accessor("priceSpread", {
      header: `價差絕對值（${primaryCurrency}）`,
      sortUndefined: "last",
      cell: (info) => {
        const spread = info.getValue();
        const percent = info.row.original.spreadPercent;
        if (spread === undefined || percent === undefined) return "—";

        const spreadClassName =
          spread >= 50
            ? "rounded bg-red-500/20 px-1.5 py-0.5 font-bold text-red-200"
            : spread >= 10
              ? "font-semibold text-orange-300"
              : spread >= 1
                ? "text-yellow-300"
                : "text-gray-400";

        return <span className={spreadClassName}>{`${formatAmount(spread, 3)} ${primaryCurrency} (${formatAmount(percent, 1)}%)`}</span>;
      },
    }),
    marketColumnHelper.accessor("primaryVolume24h", {
      header: `${primaryCurrency} 成交量 (${hours}h)`,
      cell: (info) => formatAmount(info.getValue()),
    }),
    ...(primaryCurrency === "E"
      ? [
          marketColumnHelper.accessor("chaosVolume24h", {
            header: `C 成交量 (${hours}h)`,
            cell: (info) => formatAmount(info.getValue()),
          }),
        ]
      : []),
    marketColumnHelper.accessor("divineVolume24h", {
      header: `D 成交量 (${hours}h)`,
      cell: (info) => formatAmount(info.getValue()),
    }),
    marketColumnHelper.accessor("estimatedIncome24h", {
      header: `預計收入 (${hours}h)`,
      sortUndefined: "last",
      cell: (info) => {
        const primaryIncome = info.getValue();
        const divineIncome = info.row.original.estimatedIncomeDivine24h;
        if (primaryIncome === undefined || divineIncome === undefined) return "—";

        return divineIncome > 1
          ? `${formatAmount(divineIncome, 1)} D (${formatAmount(primaryIncome, 1)} ${primaryCurrency})`
          : `${formatAmount(primaryIncome, 1)} ${primaryCurrency}`;
      },
    }),
  ]);
}

function getTableData(data: TCurrencyChange | undefined, poeVersion: POEVersion, league: string, hours: number): MarketTableRow[] {
  if (!data || !league) return emptyRows;

  const primaryCurrency: QuoteCurrency = poeVersion === "poe2" ? "E" : "C";
  const primaryRateKey = poeVersion === "poe2" ? "exalted" : "chaos";
  const now = Date.now();

  return Object.entries(data)
    .filter(([leagueName]) => leagueName === league)
    .flatMap(([, items]) => {
      const itemEntries = Object.entries(items).map(([item, rates]) => ({
        item,
        rates,
        primaryStats: getRecentRateStats(rates[primaryRateKey], now, hours),
        chaosStats: getRecentRateStats(rates.chaos, now, hours),
        divineStats: getRecentRateStats(rates.divine, now, hours),
      }));
      const divineOrb = itemEntries.find(({ item }) => isDivineOrb(item))?.rates;
      const divineToPrimaryRate = validPrice(divineOrb?.[primaryRateKey]?.amount);
      const divineToChaosRate = validPrice(divineOrb?.chaos?.amount);
      const chaosToPrimaryRate =
        primaryCurrency === "E" && divineToPrimaryRate !== undefined && divineToChaosRate !== undefined
          ? divineToPrimaryRate / divineToChaosRate
          : undefined;

      return itemEntries.map(({ item, primaryStats, chaosStats, divineStats }) => {
        const primaryPrice = primaryStats.averagePrice;
        const chaosEquivalent =
          chaosStats.averagePrice !== undefined && chaosToPrimaryRate !== undefined ? chaosStats.averagePrice * chaosToPrimaryRate : undefined;
        const divinePrice = divineStats.averagePrice;
        const divineEquivalent = divinePrice !== undefined && divineToPrimaryRate !== undefined ? divinePrice * divineToPrimaryRate : undefined;
        const quotes: Array<{ currency: string; price: number | undefined; volume: number }> = [
          { currency: primaryCurrency, price: primaryPrice, volume: primaryStats.volume },
          ...(primaryCurrency === "E" ? [{ currency: "C", price: chaosEquivalent, volume: chaosStats.volume }] : []),
          { currency: "D", price: divineEquivalent, volume: divineStats.volume },
        ];
        const availableQuotes = quotes.filter((quote): quote is ComparableQuote => quote.price !== undefined);
        availableQuotes.sort((left, right) => left.price - right.price);
        const lowestQuote = availableQuotes[0];
        const highestQuote = availableQuotes[availableQuotes.length - 1];
        const hasComparablePair = availableQuotes.length >= 2 && lowestQuote !== undefined && highestQuote !== undefined;
        const priceSpread = hasComparablePair ? highestQuote.price - lowestQuote.price : undefined;
        const spreadBasisPrice = primaryCurrency === "E" ? lowestQuote?.price : primaryPrice;
        const spreadPercent = priceSpread !== undefined && spreadBasisPrice !== undefined ? (priceSpread / spreadBasisPrice) * 100 : undefined;
        const tradeDirection =
          spreadPercent === undefined || !hasComparablePair
            ? "—"
            : Math.abs(spreadPercent) < 0.01
              ? "無明顯價差"
              : `${lowestQuote.currency} 買、${highestQuote.currency} 賣`;
        const primaryVolume24h = primaryStats.volume;
        const chaosVolume24h = chaosStats.volume;
        const divineVolume24h = divineStats.volume;
        const tradeVolume24h = hasComparablePair ? Math.min(lowestQuote.volume, highestQuote.volume) : 0;
        const estimatedIncome24h = priceSpread === undefined ? undefined : tradeVolume24h * priceSpread;
        const estimatedIncomeDivine24h =
          estimatedIncome24h !== undefined && divineToPrimaryRate !== undefined ? estimatedIncome24h / divineToPrimaryRate : undefined;

        return {
          item,
          primaryPrice,
          primaryAmplitude: primaryStats.amplitude,
          chaosPrice: chaosStats.averagePrice,
          chaosAmplitude: chaosStats.amplitude,
          chaosEquivalent,
          divinePrice,
          divineAmplitude: divineStats.amplitude,
          divineEquivalent,
          priceSpread,
          spreadPercent,
          tradeDirection,
          primaryVolume24h,
          chaosVolume24h,
          divineVolume24h,
          tradeVolume24h,
          estimatedIncome24h,
          estimatedIncomeDivine24h,
        };
      });
    });
}

export function CurrencyMarketTable({ data, poeVersion, league, minimumVolume, hours }: CurrencyMarketTableProps) {
  const search = useSearch({ from: "/currency-market" });
  const navigate = useNavigate({ from: "/currency-market" });
  const primaryCurrency: QuoteCurrency = poeVersion === "poe2" ? "E" : "C";
  const marketRows = useMemo(() => getTableData(data, poeVersion, league, hours), [data, hours, league, poeVersion]);
  const tableData = useMemo(() => marketRows.filter((row) => row.tradeVolume24h >= minimumVolume), [marketRows, minimumVolume]);
  const columns = useMemo(() => makeColumns(primaryCurrency, hours), [hours, primaryCurrency]);
  const sorting: SortingState = search.sort ? [{ id: search.sort, desc: search.desc }] : [{ id: "estimatedIncome24h", desc: true }];
  const table = useTable({
    features: tableFeaturesConfig,
    columns,
    data: tableData,
    state: { sorting },
    enableMultiSort: false,
    onSortingChange: (updater) => {
      const nextSorting = typeof updater === "function" ? updater(sorting) : updater;
      const nextSort = nextSorting[0];

      void navigate({
        search: (previous) => ({
          ...previous,
          sort: nextSort?.id as CurrencyMarketSortId | undefined,
          desc: nextSort?.desc,
        }),
      });
    },
  });

  if (tableData.length === 0) {
    return <p className="py-8 text-center text-gray-400">目前篩選條件沒有可顯示的資料。</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-700">
      <table className="w-full min-w-220 border-collapse text-left text-sm">
        <thead className="bg-gray-900 text-gray-300">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const sorted = header.column.getIsSorted();

                return (
                  <th key={header.id} className="px-4 py-3 font-semibold whitespace-nowrap" scope="col">
                    {header.isPlaceholder ? null : (
                      <ButtonBase
                        onClick={header.column.getToggleSortingHandler()}
                        aria-label={`依${String(header.column.columnDef.header)}排序`}
                        aria-sort={sorted === false ? "none" : sorted === "asc" ? "ascending" : "descending"}
                        className="gap-2 text-inherit"
                      >
                        {header.column.id === "estimatedIncome24h" ? (
                          <span className="inline-flex items-center gap-1">
                            <table.FlexRender header={header} />
                            <Tooltip title="取兩個成交量最小乘上價差">
                              <span
                                aria-label="預計收入計算方式"
                                className="i-material-symbols-info-outline inline-block cursor-help text-base text-gray-400"
                                role="img"
                              />
                            </Tooltip>
                          </span>
                        ) : (
                          <table.FlexRender header={header} />
                        )}
                        <span aria-hidden="true">{sorted === "asc" ? "↑" : sorted === "desc" ? "↓" : "↕"}</span>
                      </ButtonBase>
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-gray-700">
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="content-visibility-auto intrinsic-size-[auto_48px] h-12 hover:bg-gray-700/50">
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="px-4 py-3 whitespace-nowrap">
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
