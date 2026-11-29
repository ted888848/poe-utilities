import axios from "axios";

export const marketApi = axios.create({
  baseURL: import.meta.env.VITE_CURRENCY_MARKET_API_BASE,
  headers: {
    "Content-Type": "application/json",
  },
});
