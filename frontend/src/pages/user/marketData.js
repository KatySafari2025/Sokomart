import { API_BASE_URL, apiFetch } from "../api";

const MARKETS_URL = `${API_BASE_URL}/api/markets/markets/`;
const REPORTS_URL = `${API_BASE_URL}/api/price-reports/reports/`;
const COMMODITIES_URL = `${API_BASE_URL}/api/commodities/items/`;

export const UNIT_LABELS = {
  KG: "kg",
  GRAM: "g",
  LITRE: "litre",
  ML: "ml",
  PIECE: "piece",
  BUNCH: "bunch",
  PACKET: "packet",
};

export const formatDate = (value) => {
  if (!value) return "—";

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatError = (data, status) => {
  if (typeof data === "string" && data.trim()) return data;
  if (data?.detail) return data.detail;

  if (data && typeof data === "object") {
    const messages = Object.entries(data).map(([field, value]) => {
      const text = Array.isArray(value) ? value.join(" ") : String(value);
      return `${field}: ${text}`;
    });

    if (messages.length) return messages.join(" | ");
  }

  return `Request failed (${status}).`;
};

export const fetchMarkets = async () => {
  const response = await apiFetch(MARKETS_URL);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(formatError(data, response.status));
  }

  return Array.isArray(data) ? data : data?.results || [];
};

export const fetchCommodities = async () => {
  const response = await apiFetch(COMMODITIES_URL);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(formatError(data, response.status));
  }

  return Array.isArray(data) ? data : data?.results || [];
};

// Approved reports are the only public price source. The endpoint is paginated,
// so walk every page to keep comparisons complete.
export const fetchApprovedReports = async ({ marketId, commodityId } = {}) => {
  const collected = [];
  let page = 1;

  while (true) {
    const params = new URLSearchParams({
      status: "APPROVED",
      page: String(page),
      page_size: "100",
    });

    if (marketId) params.set("market", String(marketId));
    if (commodityId) params.set("commodity", String(commodityId));

    const response = await apiFetch(`${REPORTS_URL}?${params.toString()}`);
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(formatError(data, response.status));
    }

    const rows = Array.isArray(data) ? data : data?.results || [];
    collected.push(...rows);

    const total = typeof data?.count === "number" ? data.count : collected.length;

    if (!rows.length || collected.length >= total || page >= 50) break;

    page += 1;
  }

  return collected;
};

// Newest approved report per commodity/market pair.
export const buildLatestPrices = (reports) => {
  const ordered = [...reports].sort((a, b) => {
    const aKey = `${a.date_observed}|${a.submitted_at || ""}`;
    const bKey = `${b.date_observed}|${b.submitted_at || ""}`;
    return bKey.localeCompare(aKey);
  });

  const seen = new Set();
  const rows = [];

  ordered.forEach((report) => {
    const key = `${report.commodity}-${report.market}`;
    if (seen.has(key)) return;
    seen.add(key);

    rows.push({
      id: key,
      commodityId: report.commodity,
      commodity: report.commodity_name,
      category: report.category_name,
      market: report.market_name,
      price: Number(report.price),
      unit: UNIT_LABELS[report.unit] || report.unit,
      date: formatDate(report.date_observed),
    });
  });

  return rows;
};

// Average approved price per day for the last 7 calendar days.
export const buildPriceHistory = (reports, commodityName = null) => {
  const filtered = commodityName
    ? reports.filter((report) => report.commodity_name === commodityName)
    : reports;

  if (!filtered.length) return [];

  const buckets = new Map();

  filtered.forEach((report) => {
    if (!report.date_observed) return;

    const key = String(report.date_observed).slice(0, 10);
    const entry = buckets.get(key) || { total: 0, count: 0 };
    entry.total += Number(report.price);
    entry.count += 1;
    buckets.set(key, entry);
  });

  const days = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - offset);

    const key = day.toISOString().slice(0, 10);
    const bucket = buckets.get(key);

    if (!bucket) continue;

    days.push({
      day: day.toLocaleDateString("en-GB", { weekday: "short" }),
      price: Math.round(bucket.total / bucket.count),
    });
  }

  return days;
};
