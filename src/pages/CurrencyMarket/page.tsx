import { FormControl, InputLabel, MenuItem, Select, TextField, ToggleButton, ToggleButtonGroup } from "@mui/material";
import { useDebouncedCallback } from "@tanstack/react-pacer";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useMemo, useState, type MouseEvent } from "react";
import type { POEVersion } from "@/types";
import { CurrencyMarketTable } from "./components/CurrencyMarketTable";
import { DEFAULT_STATISTICS_HOURS } from "./consts";
import { useQueryCurrencyMarket } from "./hooks/use-query-currency-market";
import { isDivineOrb } from "./utils";

type QuoteCurrency = "C" | "E";

interface CurrencyMarketFilterInputDraft {
  minimumVolume: string;
  hours: string;
  searchMinVolume: number | "";
  searchHours: number | "";
}

const LAST_UPDATE_KEY = "_lastUpdate";
const excludedDefaultLeagueTerms = ["標準", "專家", "殘暴", LAST_UPDATE_KEY];

export function CurrencyMarket() {
  const search = useSearch({ from: "/currency-market" });
  const navigate = useNavigate({ from: "/currency-market" });
  const poeVersion: POEVersion = search.version;
  const { data, isLoading, isError } = useQueryCurrencyMarket({ isPOE2: poeVersion === "poe2" });
  const leagues = useMemo(() => Object.keys(data ?? {}).filter((league) => league !== LAST_UPDATE_KEY), [data]);
  const defaultLeague = leagues.find((league) => !excludedDefaultLeagueTerms.some((term) => league.includes(term))) ?? leagues[0] ?? "";
  const activeLeague = search.league || defaultLeague;
  const minimumVolumeInput = search.minVolume;
  const minimumVolume = minimumVolumeInput === "" ? 0 : minimumVolumeInput;
  const hoursInput = search.hours;
  const hours = hoursInput === "" ? DEFAULT_STATISTICS_HOURS : hoursInput;
  const [inputDraft, setInputDraft] = useState<CurrencyMarketFilterInputDraft>(() => ({
    minimumVolume: String(minimumVolumeInput),
    hours: String(hoursInput),
    searchMinVolume: search.minVolume,
    searchHours: search.hours,
  }));
  const isInputDraftCurrent = inputDraft.searchMinVolume === search.minVolume && inputDraft.searchHours === search.hours;
  const minimumVolumeDraft = isInputDraftCurrent ? inputDraft.minimumVolume : String(minimumVolumeInput);
  const hoursDraft = isInputDraftCurrent ? inputDraft.hours : String(hoursInput);
  const updateSearchFilters = useDebouncedCallback(
    (minVolume: number | "", hours: number | "") => {
      void navigate({
        replace: true,
        search: (previous) => ({ ...previous, minVolume, hours }),
      });
    },
    { wait: 250 },
  );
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
          <h1 className="text-3xl">通貨市場當沖</h1>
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
        <p className="text-sm text-gray-400">C：混沌石　D：神聖石　E：崇高石　目前比值：1 D ≈ {divineRateLabel}</p>
      </div>

      <div className="flex flex-wrap gap-4">
        <TextField
          type="number"
          size="small"
          label="最低成交量（兩邊都需達標）"
          value={minimumVolumeDraft}
          slotProps={{ htmlInput: { min: 0, step: "any" } }}
          onChange={(event) => {
            const value = event.target.value;
            const minVolume = value === "" ? "" : Number(value);
            if (minVolume !== "" && (!Number.isFinite(minVolume) || minVolume < 0)) return;

            setInputDraft({
              minimumVolume: value,
              hours: hoursDraft,
              searchMinVolume: search.minVolume,
              searchHours: search.hours,
            });
            updateSearchFilters(minVolume, hoursDraft === "" ? "" : Number(hoursDraft));
          }}
          sx={{ maxWidth: 260 }}
        />
        <TextField
          type="number"
          size="small"
          label="統計時數（1–24 小時）"
          value={hoursDraft}
          slotProps={{ htmlInput: { min: 1, max: 24, step: 1 } }}
          onChange={(event) => {
            const value = event.target.value;
            const selectedHours = value === "" ? "" : Number(value);
            if (selectedHours !== "" && (!Number.isInteger(selectedHours) || selectedHours < 1 || selectedHours > 24)) {
              return;
            }

            setInputDraft({
              minimumVolume: minimumVolumeDraft,
              hours: value,
              searchMinVolume: search.minVolume,
              searchHours: search.hours,
            });
            updateSearchFilters(minimumVolumeDraft === "" ? "" : Number(minimumVolumeDraft), selectedHours);
          }}
          sx={{ maxWidth: 260 }}
        />
      </div>

      <p className="text-sm text-gray-400">
        價差欄顯示 D 換算價與 {primaryCurrency} 報價的絕對差額及百分比；買賣方向依較低價買入、較高價賣出判斷，未扣交易成本。
      </p>

      {isLoading ? (
        <p className="py-8 text-center text-gray-400">載入資料中…</p>
      ) : isError ? (
        <p className="py-8 text-center text-red-300">載入失敗</p>
      ) : (
        <CurrencyMarketTable data={data} poeVersion={poeVersion} league={activeLeague} minimumVolume={minimumVolume} hours={hours} />
      )}
    </section>
  );
}
