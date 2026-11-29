import { useQuery } from "@tanstack/react-query";
import { marketApi } from "@/services/api";
import type { TCurrencyChange } from "@/types/market";

type UseQueryCurrencyMarketProps = {
  isPOE2: boolean;
};
export function useQueryCurrencyMarket({ isPOE2 }: UseQueryCurrencyMarketProps) {
  return useQuery({
    queryKey: ["currency-market", isPOE2],
    queryFn: async () => {
      const { data } = await marketApi.get<TCurrencyChange>(`/currency-exchange${isPOE2 ? "/poe2" : ""}`);
      return data;
    },
  });
}
