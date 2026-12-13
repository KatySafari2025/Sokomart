// Single source of truth for shopper-facing commodity data.
// Home, Explore and the Commodity details page all read from here so
// that ids, names and prices can never drift apart again.
// Replace this with data from the Django API later.

// Market rows are ordered newest first, so the first row is the latest
// observation for that commodity.
const commodityRecords = [
  {
    id: "1",
    name: "Tomatoes",
    category: "Vegetables",
    image: "/images/tomatoes.png",
    description:
      "Fresh locally sourced tomatoes available in different markets across Kilifi County.",
    unit: "kg",
    reports: 24,
    markets: [
      { name: "Kilifi Market", price: 60, date: "02 Dec 2026" },
      { name: "Mnarani Market", price: 80, date: "01 Dec 2026" },
      { name: "Charo Wa Mae Market", price: 100, date: "30 Nov 2026" },
      { name: "Tezo Market", price: 100, date: "30 Nov 2026" },
    ],
    history: [
      { day: "Mon", price: 70 },
      { day: "Tue", price: 75 },
      { day: "Wed", price: 68 },
      { day: "Thu", price: 85 },
      { day: "Fri", price: 80 },
      { day: "Sat", price: 90 },
      { day: "Sun", price: 80 },
    ],
  },
  {
    id: "2",
    name: "Onions",
    category: "Vegetables",
    image: "/images/onions.png",
    description:
      "Compare community-reported onion prices from local markets.",
    unit: "kg",
    reports: 18,
    markets: [
      { name: "Kilifi Market", price: 80, date: "02 Dec 2026" },
      { name: "Mnarani Market", price: 100, date: "01 Dec 2026" },
      { name: "Charo Wa Mae Market", price: 120, date: "30 Nov 2026" },
      { name: "Tezo Market", price: 120, date: "30 Nov 2026" },
    ],
    history: [
      { day: "Mon", price: 90 },
      { day: "Tue", price: 95 },
      { day: "Wed", price: 100 },
      { day: "Thu", price: 105 },
      { day: "Fri", price: 98 },
      { day: "Sat", price: 100 },
      { day: "Sun", price: 100 },
    ],
  },
  {
    id: "3",
    name: "Potatoes",
    category: "Vegetables",
    image: "/images/potatoes.png",
    description:
      "Explore potato prices and compare costs across different markets.",
    unit: "kg",
    reports: 15,
    markets: [
      { name: "Kilifi Market", price: 70, date: "02 Dec 2026" },
      { name: "Mnarani Market", price: 75, date: "01 Dec 2026" },
      { name: "Charo Wa Mae Market", price: 90, date: "30 Nov 2026" },
      { name: "Tezo Market", price: 90, date: "30 Nov 2026" },
    ],
    history: [
      { day: "Mon", price: 65 },
      { day: "Tue", price: 70 },
      { day: "Wed", price: 68 },
      { day: "Thu", price: 75 },
      { day: "Fri", price: 80 },
      { day: "Sat", price: 75 },
      { day: "Sun", price: 75 },
    ],
  },
  {
    id: "4",
    name: "Rice",
    category: "Grains",
    image: "/images/rice.jpg",
    description:
      "Compare rice prices per kilogram across participating local markets.",
    unit: "kg",
    reports: 20,
    markets: [
      { name: "Kilifi Market", price: 150, date: "02 Dec 2026" },
      { name: "Mnarani Market", price: 175, date: "01 Dec 2026" },
      { name: "Charo Wa Mae Market", price: 200, date: "30 Nov 2026" },
      { name: "Tezo Market", price: 200, date: "30 Nov 2026" },
    ],
    history: [
      { day: "Mon", price: 160 },
      { day: "Tue", price: 165 },
      { day: "Wed", price: 170 },
      { day: "Thu", price: 180 },
      { day: "Fri", price: 175 },
      { day: "Sat", price: 180 },
      { day: "Sun", price: 175 },
    ],
  },
  {
    id: "5",
    name: "Beans",
    category: "Legumes",
    image: "/images/beans.png",
    description:
      "Explore bean prices and compare costs across different markets.",
    unit: "kg",
    reports: 15,
    markets: [
      { name: "Kilifi Market", price: 140, date: "30 Nov 2026" },
      { name: "Mnarani Market", price: 180, date: "30 Nov 2026" },
      { name: "Charo Wa Mae Market", price: 140, date: "30 Nov 2026" },
      { name: "Tezo Market", price: 160, date: "30 Nov 2026" },
    ],
    history: [
      { day: "Mon", price: 140 },
      { day: "Tue", price: 150 },
      { day: "Wed", price: 160 },
      { day: "Thu", price: 170 },
      { day: "Fri", price: 180 },
      { day: "Sat", price: 170 },
      { day: "Sun", price: 160 },
    ],
  },
  {
    id: "6",
    name: "Cabbage",
    category: "Vegetables",
    image: "/images/cabbage.png",
    description:
      "Compare cabbage prices per kilogram across participating local markets.",
    unit: "kg",
    reports: 20,
    markets: [
      { name: "Kilifi Market", price: 170, date: "30 Nov 2026" },
      { name: "Mnarani Market", price: 150, date: "30 Nov 2026" },
      { name: "Charo Wa Mae Market", price: 120, date: "30 Nov 2026" },
      { name: "Tezo Market", price: 150, date: "30 Nov 2026" },
    ],
    history: [
      { day: "Mon", price: 160 },
      { day: "Tue", price: 165 },
      { day: "Wed", price: 170 },
      { day: "Thu", price: 180 },
      { day: "Fri", price: 175 },
      { day: "Sat", price: 180 },
      { day: "Sun", price: 175 },
    ],
  },
  {
    id: "7",
    name: "Cooking Oil",
    category: "Essentials",
    image: "/images/cooking_oil.png",
    description:
      "Compare cooking oil prices per litre across participating local markets.",
    unit: "litre",
    reports: 20,
    markets: [
      { name: "Kilifi Market", price: 260, date: "30 Nov 2026" },
      { name: "Mnarani Market", price: 260, date: "30 Nov 2026" },
      { name: "Charo Wa Mae Market", price: 300, date: "30 Nov 2026" },
      { name: "Tezo Market", price: 280, date: "30 Nov 2026" },
    ],
    history: [
      { day: "Mon", price: 270 },
      { day: "Tue", price: 275 },
      { day: "Wed", price: 280 },
      { day: "Thu", price: 290 },
      { day: "Fri", price: 285 },
      { day: "Sat", price: 280 },
      { day: "Sun", price: 280 },
    ],
  },
  {
    id: "8",
    name: "Carrots",
    category: "Vegetables",
    image: "/images/carrots.png",
    description:
      "Compare carrot prices per kilogram across participating local markets.",
    unit: "kg",
    reports: 12,
    markets: [
      { name: "Kilifi Market", price: 80, date: "02 Dec 2026" },
      { name: "Mnarani Market", price: 100, date: "01 Dec 2026" },
      { name: "Charo Wa Mae Market", price: 70, date: "30 Nov 2026" },
      { name: "Tezo Market", price: 110, date: "30 Nov 2026" },
    ],
    history: [
      { day: "Mon", price: 70 },
      { day: "Tue", price: 75 },
      { day: "Wed", price: 85 },
      { day: "Thu", price: 90 },
      { day: "Fri", price: 85 },
      { day: "Sat", price: 90 },
      { day: "Sun", price: 90 },
    ],
  },
  {
    id: "9",
    name: "Capsicum",
    category: "Vegetables",
    image: "/images/cupsicum.png",
    description:
      "Compare capsicum (green pepper) prices per kilogram across local markets.",
    unit: "kg",
    reports: 9,
    markets: [
      { name: "Kilifi Market", price: 100, date: "02 Dec 2026" },
      { name: "Mnarani Market", price: 90, date: "01 Dec 2026" },
      { name: "Charo Wa Mae Market", price: 120, date: "30 Nov 2026" },
      { name: "Tezo Market", price: 110, date: "30 Nov 2026" },
    ],
    history: [
      { day: "Mon", price: 95 },
      { day: "Tue", price: 100 },
      { day: "Wed", price: 105 },
      { day: "Thu", price: 110 },
      { day: "Fri", price: 105 },
      { day: "Sat", price: 100 },
      { day: "Sun", price: 105 },
    ],
  },
];

// Derive the summary figures from the market rows so they can never
// disagree with the table on the commodity details page.
function summarise(record) {
  const prices = record.markets.map((market) => market.price);
  const latest = record.markets[0];

  return {
    ...record,
    latestPrice: latest.price,
    latestMarket: latest.name,
    lowestPrice: Math.min(...prices),
    highestPrice: Math.max(...prices),
    averagePrice: Math.round(
      prices.reduce((total, price) => total + price, 0) / prices.length
    ),
  };
}

export const commodities = commodityRecords.map(summarise);

export const commodityCategories = [
  "All",
  "Vegetables",
  "Grains",
  "Legumes",
  "Essentials",
];

export const commodityMarketNames = [
  "All Markets",
  "Kilifi Market",
  "Mnarani Market",
  "Charo Wa Mae Market",
  "Tezo Market",
];

// Ids are compared as strings so a numeric id in a URL still resolves.
export function getCommodityById(id) {
  return (
    commodities.find((item) => String(item.id) === String(id)) || null
  );
}
