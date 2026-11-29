import { ToggleButton, ToggleButtonGroup } from "@mui/material";
import { useMemo, useState, type MouseEvent } from "react";
import type { POEVersion } from "@/types";
import { useQueryCurrencyMarket } from "./hooks/use-query-currency-market";

export function CurrencyMarket() {
  const [poeVersion, setPoeVersion] = useState<POEVersion>("poe1");

  const { data, isLoading, isError } = useQueryCurrencyMarket({ isPOE2: false });

  const tableData = useMemo(() => {
    if (!data) return [];
  }, [data, isLoading]);

  function handlePoeVersionChange(_: MouseEvent<HTMLElement>, value: POEVersion | null) {
    if (value === null) return;
    setPoeVersion(value);
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="center justify-start gap-4">
        <h1 className="text-3xl">通貨市場</h1>
        <ToggleButtonGroup color="primary" size="small" exclusive value={poeVersion} onChange={handlePoeVersionChange}>
          <ToggleButton value="poe1">POE1</ToggleButton>
          <ToggleButton value="poe2">POE2</ToggleButton>
        </ToggleButtonGroup>
      </div>
    </div>
  );
}
