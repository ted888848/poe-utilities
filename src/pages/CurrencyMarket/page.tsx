import { FormControl, InputLabel, MenuItem, Select, TextField, ToggleButton, ToggleButtonGroup } from "@mui/material";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, type MouseEvent } from "react";
import type { POEVersion } from "@/types";
import { CurrencyMarketTable } from "./components/CurrencyMarketTable";
import { useQueryCurrencyMarket } from "./hooks/use-query-currency-market";
import { isDivineOrb } from "./utils";

type QuoteCurrency = "C" | "E";

const LAST_UPDATE_KEY = "_lastUpdate";
const excludedDefaultLeagueTerms = ["標準", "專家", "殘暴", LAST_UPDATE_KEY];

export function CurrencyMarket() {
  const search = useSearch({ from: "/currency-market" });
  const navigate = useNavigate({ from: "/currency-market" });
  const poeVersion: POEVersion = search.version ?? "poe1";
  const { data, isLoading, isError } = useQueryCurrencyMarket({ isPOE2: poeVersion === "poe2" });
  const leagues = useMemo(() => Object.keys(data ?? {}).filter((league) => league !== LAST_UPDATE_KEY), [data]);
  const defaultLeague = leagues.find((league) => !excludedDefaultLeagueTerms.some((term) => league.includes(term))) ?? leagues[0] ?? "";
  const activeLeague = search.league || defaultLeague;
  const minimumVolume = search.minVolume ?? 10;
  const primaryCurrency: QuoteCurrency = poeVersion === "poe2" ? "E" : "C";
  const primaryRateKey = poeVersion === "poe2" ? "exalted" : "chaos";
  const divineToPrimaryRate = useMemo(() => {
    const divineOrb = Object.entries(data?.[activeLeague] ?? {}).find(([item]) => isDivineOrb(item))?.[1];
    const amount = divineOrb?.[primaryRateKey]?.amount;
    return typeof amount === "number" && Number.isFinite(amount) && amount > 0 ? amount : undefined;
  }, [activeLeague, data, primaryRateKey]);
  const divineRateLabel =
    divineToPrimaryRate === undefined
      ? "—"
      : `${new Intl.NumberFormat("zh-TW", { maximumFractionDigits: 3 }).format(divineToPrimaryRate)} ${primaryCurrency}`;

  useEffect(() => {
    const nextLeague = activeLeague || undefined;
    if (search.version === poeVersion && search.league === nextLeague && search.minVolume === minimumVolume) return;

    void navigate({
      replace: true,
      search: (previous) => ({
        ...previous,
        version: poeVersion,
        league: nextLeague,
        minVolume: minimumVolume,
      }),
    });
  }, [activeLeague, minimumVolume, navigate, poeVersion, search.league, search.minVolume, search.version]);

  function handlePoeVersionChange(_: MouseEvent<HTMLElement>, value: POEVersion | null) {
    if (value === null) return;
    void navigate({
      search: (previous) => ({
        ...previous,
        version: value,
        league: undefined,
      }),
    });
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="center justify-start gap-4">
          <h1 className="text-3xl">通貨市場</h1>
          <ToggleButtonGroup color="primary" size="small" exclusive value={poeVersion} onChange={handlePoeVersionChange}>
            <ToggleButton value="poe1">POE1</ToggleButton>
            <ToggleButton value="poe2">POE2</ToggleButton>
          </ToggleButtonGroup>
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel id="currency-market-league-label">聯盟</InputLabel>
            <Select
              labelId="currency-market-league-label"
              id="currency-market-league"
              value={activeLeague}
              label="聯盟"
              disabled={isLoading || isError || leagues.length === 0}
              onChange={(event) => {
                void navigate({ search: (previous) => ({ ...previous, league: event.target.value }) });
              }}
            >
              {leagues.map((league) => (
                <MenuItem key={league} value={league}>
                  {league}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </div>
        <p className="text-sm text-gray-400">
          C：混沌石　D：神聖石　E：崇高石　目前比值：1 D ≈ {divineRateLabel}
        </p>
      </div>

      <TextField
        type="number"
        size="small"
        label="最低成交量（兩邊都需達標）"
        value={minimumVolume}
        slotProps={{ htmlInput: { min: 0, step: "any" } }}
        onChange={(event) => {
          const value = event.target.value;
          const minVolume = value === "" ? 10 : Number(value);
          if (!Number.isFinite(minVolume) || minVolume < 0) return;

          void navigate({ search: (previous) => ({ ...previous, minVolume }) });
        }}
        sx={{ maxWidth: 260 }}
      />

      <p className="text-sm text-gray-400">
        價差欄顯示 D 換算價與 {primaryCurrency} 報價的絕對差額及百分比；買賣方向依較低價買入、較高價賣出判斷，未扣交易成本。
      </p>

      {isLoading ? (
        <p className="py-8 text-center text-gray-400">載入資料中…</p>
      ) : isError ? (
        <p className="py-8 text-center text-red-300">載入失敗</p>
      ) : (
        <CurrencyMarketTable data={data} poeVersion={poeVersion} league={activeLeague} minimumVolume={minimumVolume} />
      )}
    </section>
  );
}
