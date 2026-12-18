export interface TQuoteRate {
  amount: number | null;
  timestamp: number | null;
  volume_traded: number | null;
  quote_volume_traded: number | null;
  history: TQuoteHistoryEntry[];
}

interface TQuoteHistoryEntry {
  amount: number;
  timestamp: number;
  volume_traded: number;
  quote_volume_traded: number;
}

interface TItemRate {
  chaos?: TQuoteRate;
  exalted?: TQuoteRate;
  divine?: TQuoteRate;
}

export interface TCurrencyChange {
  [league: string]: {
    [item: string]: TItemRate;
  };
}
