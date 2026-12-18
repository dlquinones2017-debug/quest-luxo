/** Request type chosen on Begin Your Quest. Separate from catalog `intent`. */
export const watchRequestTypeValues = ["source", "sell", "trade", "consign"] as const;

export type WatchRequestType = (typeof watchRequestTypeValues)[number];

const watchRequestTypeLabels: Readonly<Record<WatchRequestType, string>> = {
  source: "Source a Watch",
  sell: "Sell a Watch",
  trade: "Trade Up",
  consign: "Consign a Watch",
};

export function normalizeWatchRequestType(
  value?: string | null
): WatchRequestType | null {
  const key = value?.trim().toLowerCase();

  if (
    key === "source" ||
    key === "sell" ||
    key === "trade" ||
    key === "consign"
  ) {
    return key;
  }

  return null;
}

export function watchRequestTypeLabel(value?: string | null): string | null {
  const requestType = normalizeWatchRequestType(value);

  return requestType ? watchRequestTypeLabels[requestType] : null;
}
