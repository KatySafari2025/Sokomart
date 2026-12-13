
import { useEffect, useMemo, useState } from 'react';
import {
  API_BASE_URL,
  apiFetch,
  readErrorMessage,
} from "../adminApi";
import AdminShell from "../layout/AdminShell";
import './analytics.css';

const analyticsUrl = (path) => `${API_BASE_URL}/api/analytics/${path}/`;

const shortMonth = (label) => (label ? label.split(' ')[0] : '');

const buildMonthlyData = (reports, trends) => {
  const months = new Map();

  const ensure = (label) => {
    if (!months.has(label)) {
      months.set(label, {
        label,
        month: shortMonth(label),
        submitted: 0,
        approved: 0,
        rejected: 0,
        price: 0,
      });
    }

    return months.get(label);
  };

  (reports?.monthly_reports || []).forEach((row) => {
    const entry = ensure(row.month);
    entry.submitted += row.total;

    if (row.status === 'APPROVED') entry.approved += row.total;
    if (row.status === 'REJECTED') entry.rejected += row.total;
  });

  (trends?.overall_monthly || []).forEach((row) => {
    ensure(row.month).price = row.average_price;
  });

  return Array.from(months.values()).sort(
    (a, b) => new Date(a.label) - new Date(b.label)
  );
};

const buildCommodityChanges = (trends) => {
  const byCommodity = new Map();

  (trends?.commodity_price_trends || []).forEach((row) => {
    if (!byCommodity.has(row.commodity)) {
      byCommodity.set(row.commodity, []);
    }

    byCommodity.get(row.commodity).push(row);
  });

  const changes = new Map();

  byCommodity.forEach((rows, name) => {
    const ordered = [...rows].sort(
      (a, b) => new Date(a.month) - new Date(b.month)
    );

    if (ordered.length < 2) {
      changes.set(name, '—');
      return;
    }

    const previous = ordered[ordered.length - 2].average_price;
    const latest = ordered[ordered.length - 1].average_price;

    if (!previous) {
      changes.set(name, '—');
      return;
    }

    const percent = ((latest - previous) / previous) * 100;
    changes.set(name, `${percent >= 0 ? '+' : ''}${percent.toFixed(1)}%`);
  });

  return changes;
};

const CHART_COLORS = [
  '#6F8E2A',
  '#A7B96D',
  '#D4A64A',
  '#7C9C9B',
  '#8A9D61',
  '#C5A25E',
  '#6B8F8D',
  '#B0BC86',
];

const fetchAnalytics = async () => {
  const paths = [
    'overview',
    'users',
    'reports',
    'commodities',
    'markets',
    'price-trends',
  ];

  const responses = await Promise.all(
    paths.map((path) => apiFetch(analyticsUrl(path)))
  );

  const payloads = await Promise.all(
    responses.map(async (response) => {
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(readErrorMessage(data, response.status));
      }

      return data;
    })
  );

  const [overview, users, reports, commodities, markets, trends] = payloads;
  const changes = buildCommodityChanges(trends);

  return {
    overview,
    userStats: users,
    activeMarketCount: markets?.active_markets ?? 0,
    monthlyData: buildMonthlyData(reports, trends),
    usersData: (users?.registrations_by_role || []).map((row) => ({
      month: shortMonth(row.month),
      shoppers: row.shoppers,
      contributors: row.contributors,
    })),
    categoryData: (commodities?.category_reports || []).map((row, index) => ({
      name: row.category,
      reports: row.total_reports,
      color: CHART_COLORS[index % CHART_COLORS.length],
    })),
    marketData: (markets?.market_reports || []).map((row) => ({
      name: row.name,
      reports: row.total_reports,
      approved: row.approved_reports,
      averagePrice: row.average_price,
    })),
    commodityData: (commodities?.commodity_reports || []).map((row) => ({
      name: row.name,
      category: row.category,
      reports: row.total_reports,
      averagePrice: row.average_price,
      change: changes.get(row.name) || '—',
    })),
  };
};

const periods = [
  { label: 'Last 30 days', value: '1' },
  { label: 'Last 3 months', value: '3' },
  { label: 'Last 6 months', value: '6' },
  { label: 'Last 12 months', value: '12' },
];


const money = (value) =>
  `KSh ${Number(value).toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;

function LineChart({ data, dataKey, color = '#6F8E2A', prefix = '', suffix = '' }) {
  const [hovered, setHovered] = useState(null);

  if (data.length === 0) {
    return (
      <div className="analytics-chart-canvas analytics-no-data">
        No data is available for this period yet.
      </div>
    );
  }

  const width = 650;
  const height = 230;
  const left = 42;
  const right = 16;
  const top = 18;
  const bottom = 35;

  const values = data.map((item) => item[dataKey]);
  const min = Math.min(...values) * 0.85;
  const max = Math.max(...values) * 1.12;
  const range = max - min || 1;

  const points = data.map((item, index) => ({
    x: left + (index * (width - left - right)) / Math.max(data.length - 1, 1),
    y: top + ((max - item[dataKey]) / range) * (height - top - bottom),
    ...item,
  }));

  const linePath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - bottom} L ${points[0].x} ${height - bottom} Z`;

  return (
    <div className="analytics-chart-canvas">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Trend chart">
        {[0, 1, 2, 3].map((line) => {
          const y = top + (line * (height - top - bottom)) / 3;
          return (
            <g key={line}>
              <line x1={left} y1={y} x2={width - right} y2={y} className="chart-grid-line" />
              <text x={left - 9} y={y + 4} textAnchor="end" className="chart-axis-label">
                {Math.round(max - (line * range) / 3)}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill={color} opacity="0.11" />
        <path d={linePath} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {points.map((point, index) => (
          <g
            key={point.month}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
          >
            <circle
              cx={point.x}
              cy={point.y}
              r={hovered === index ? 6 : 4}
              fill="#FBFCF7"
              stroke={color}
              strokeWidth="2.5"
            />
            <text
              x={point.x}
              y={height - 10}
              textAnchor="middle"
              className="chart-axis-label"
            >
              {point.month}
            </text>
          </g>
        ))}

        {hovered !== null && (
          <g>
            <rect
              x={Math.min(points[hovered].x - 48, width - 110)}
              y={Math.max(points[hovered].y - 38, 1)}
              width="96"
              height="27"
              rx="6"
              fill="#263322"
            />
            <text
              x={Math.min(points[hovered].x, width - 62)}
              y={Math.max(points[hovered].y - 20, 18)}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10"
              fontWeight="600"
            >
              {prefix}{points[hovered][dataKey]}{suffix}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

function ReportBarChart({ data }) {
  const [hovered, setHovered] = useState(null);
  const maxValue = Math.max(...data.map((item) => item.submitted), 1);

  return (
    <div className="report-bar-chart">
      <div className="bar-chart-grid">
        {data.map((item, index) => (
          <div
            className={`bar-month-column ${hovered === index ? 'bar-column-hovered' : ''}`}
            key={item.month}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
          >
            <div className="bar-group">
              <div
                className="bar submitted-bar"
                style={{ height: `${(item.submitted / maxValue) * 100}%` }}
                title={`Submitted: ${item.submitted}`}
              />
              <div
                className="bar approved-bar"
                style={{ height: `${(item.approved / maxValue) * 100}%` }}
                title={`Approved: ${item.approved}`}
              />
              <div
                className="bar rejected-bar"
                style={{ height: `${(item.rejected / maxValue) * 100}%` }}
                title={`Rejected: ${item.rejected}`}
              />
            </div>
            {hovered === index && (
              <div className="bar-tooltip">
                <strong>{item.month}</strong>
                <span>Submitted: {item.submitted}</span>
                <span>Approved: {item.approved}</span>
                <span>Rejected: {item.rejected}</span>
              </div>
            )}
            <span className="bar-month-label">{item.month}</span>
          </div>
        ))}
      </div>
      <div className="bar-chart-axis">
        <span>0</span>
        <span>{Math.round(maxValue / 2)}</span>
        <span>{maxValue}</span>
      </div>
    </div>
  );
}

function Analytics() {
  const [period, setPeriod] = useState('12');
  const [categoryFilter, setCategoryFilter] = useState('All categories');
  const [marketFilter, setMarketFilter] = useState('All markets');
  const [trendMetric, setTrendMetric] = useState('price');
  const [reportView, setReportView] = useState('reports');
  const [showAllCommodities, setShowAllCommodities] = useState(false);

  const [data, setData] = useState({
    overview: null,
    userStats: null,
    monthlyData: [],
    usersData: [],
    categoryData: [],
    marketData: [],
    commodityData: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetchAnalytics()
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const {
    overview,
    userStats,
    activeMarketCount,
    monthlyData,
    usersData,
    categoryData,
    marketData,
    commodityData,
  } = data;

  const categories = useMemo(
    () => ['All categories', ...categoryData.map((item) => item.name)],
    [categoryData]
  );

  const markets = useMemo(
    () => ['All markets', ...marketData.map((item) => item.name)],
    [marketData]
  );

  const selectedMonths = Number(period);

  const filteredMonthlyData = useMemo(
    () => monthlyData.slice(-selectedMonths),
    [monthlyData, selectedMonths]
  );

  const selectedCategory = categoryData.find(
    (item) => item.name === categoryFilter
  );

  const selectedMarket = marketData.find(
    (item) => item.name === marketFilter
  );

  const reportData = filteredMonthlyData;

  const filteredCommodities = commodityData.filter((item) => {
    const matchesCategory =
      categoryFilter === 'All categories' || item.category === categoryFilter;

    return matchesCategory;
  });

  const displayedCommodities = showAllCommodities
    ? filteredCommodities
    : filteredCommodities.slice(0, 5);

  const filteredMarkets = marketFilter === 'All markets'
    ? marketData
    : marketData.filter((item) => item.name === marketFilter);

  const filteredCategories = categoryFilter === 'All categories'
    ? categoryData
    : categoryData.filter((item) => item.name === categoryFilter);

  const totalReports = reportData.reduce((sum, item) => sum + item.submitted, 0);
  const totalApproved = reportData.reduce((sum, item) => sum + item.approved, 0);
  const totalRejected = reportData.reduce((sum, item) => sum + item.rejected, 0);

  const categoryTotal = filteredCategories.reduce(
    (sum, category) => sum + category.reports,
    0
  );

  const approvalRate = totalReports
    ? Math.round((totalApproved / totalReports) * 100)
    : 0;

  const averagePrice = useMemo(() => {
    if (selectedMarket) return selectedMarket.averagePrice;

    if (selectedCategory) {
      const rows = commodityData.filter(
        (item) => item.category === selectedCategory.name
      );
      const reports = rows.reduce((sum, item) => sum + item.reports, 0);

      return reports
        ? Math.round(
            rows.reduce(
              (sum, item) => sum + item.averagePrice * item.reports,
              0
            ) / reports
          )
        : 0;
    }

    const latest = [...monthlyData]
      .reverse()
      .find((item) => item.price > 0);

    return latest ? latest.price : 0;
  }, [selectedMarket, selectedCategory, commodityData, monthlyData]);

  const totalUsers = overview?.total_users ?? 0;
  const activeUsers = userStats?.active_users ?? 0;
  const activeMarkets = activeMarketCount ?? 0;

  const userGrowth = usersData.slice(-selectedMonths);

  const maxUserGrowth = Math.max(
    ...userGrowth.map((user) => user.shoppers + user.contributors),
    1
  );

  const exportCSV = () => {
    const rows = [
      ['SokoMart Analytics Report'],
      ['Reporting period', periods.find((item) => item.value === period)?.label],
      ['Category', categoryFilter],
      ['Market', marketFilter],
      [],
      ['Month', 'Submitted Reports', 'Approved Reports', 'Rejected Reports', 'Average Price (KSh)'],
      ...reportData.map((item) => [
        item.month,
        item.submitted,
        item.approved,
        item.rejected,
        item.price,
      ]),
      [],
      ['Commodity', 'Category', 'Reports', 'Average Price (KSh)', 'Price Change'],
      ...filteredCommodities.map((item) => [
        item.name,
        item.category,
        item.reports,
        item.averagePrice,
        item.change,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'sokomart-analytics-report.csv';
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      title="Analytics & Reports"
      subtitle="Understand platform performance and market activity"
    >

        <section className="admin-content analytics-content">
          <div className="analytics-page-heading">
            <div>
              <span className="page-eyebrow">INSIGHTS & PERFORMANCE</span>
              <h1>Analytics Overview</h1>
              <p>Monitor price reports, commodity trends and user activity across Kilifi County.</p>
            </div>

            <button className="analytics-export-btn" onClick={exportCSV}>
              <span>↓</span> Export Report
            </button>
          </div>

          <div className="analytics-filter-panel">
            <div className="analytics-filter-intro">
              <span className="filter-icon">⚙</span>
              <div>
                <strong>Report filters</strong>
                <small>Adjust the data displayed below</small>
              </div>
            </div>

            <label>
              Reporting period
              <select value={period} onChange={(event) => setPeriod(event.target.value)}>
                {periods.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </label>

            <label>
              Category
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                {categories.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>

            <label>
              Market
              <select value={marketFilter} onChange={(event) => setMarketFilter(event.target.value)}>
                {markets.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>

            <button
              className="analytics-reset-btn"
              onClick={() => {
                setPeriod('12');
                setCategoryFilter('All categories');
                setMarketFilter('All markets');
              }}
            >
              Reset
            </button>
          </div>

          <div className="analytics-filter-note">
            <span>ⓘ</span>
            Showing <strong>{periods.find((item) => item.value === period)?.label.toLowerCase()}</strong>
            {' '}for <strong>{categoryFilter.toLowerCase()}</strong> in <strong>{marketFilter.toLowerCase()}</strong>.
            Figures come from live SokoMart data.
          </div>

          {loading && (
            <div className="analytics-filter-note analytics-status">
              <span>ⓘ</span>
              Loading analytics from the database…
            </div>
          )}

          {error && (
            <div className="analytics-filter-note analytics-status analytics-error">
              <span>⚠</span>
              {error}
            </div>
          )}

          <div className="analytics-kpi-grid">
            <div className="analytics-kpi-card">
              <div className="kpi-top-row">
                <span className="kpi-icon kpi-green">♙</span>
                <span className="kpi-change neutral">{activeUsers} active</span>
              </div>
              <span className="kpi-label">Registered Users</span>
              <h2>{totalUsers.toLocaleString('en-KE')}</h2>
              <small>Shoppers and contributors</small>
            </div>

            <div className="analytics-kpi-card">
              <div className="kpi-top-row">
                <span className="kpi-icon kpi-gold">▤</span>
                <span className="kpi-change neutral">{totalReports} in period</span>
              </div>
              <span className="kpi-label">Price Reports</span>
              <h2>{totalReports.toLocaleString('en-KE')}</h2>
              <small>Reports in selected period</small>
            </div>

            <div className="analytics-kpi-card">
              <div className="kpi-top-row">
                <span className="kpi-icon kpi-blue">✓</span>
                <span className="kpi-change positive">{approvalRate}%</span>
              </div>
              <span className="kpi-label">Approval Rate</span>
              <h2>{approvalRate}%</h2>
              <small>{totalApproved} approved reports</small>
            </div>

            <div className="analytics-kpi-card">
              <div className="kpi-top-row">
                <span className="kpi-icon kpi-purple">⌖</span>
                <span className="kpi-change neutral">County-wide</span>
              </div>
              <span className="kpi-label">Active Markets</span>
              <h2>{activeMarkets}</h2>
              <small>Markets in Kilifi County</small>
            </div>
          </div>

          <div className="analytics-chart-grid">
            <section className="analytics-panel trend-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h2>Price Trends</h2>
                  <p>Average reported commodity prices over time</p>
                </div>
                <select
                  className="chart-metric-select"
                  value={trendMetric}
                  onChange={(event) => setTrendMetric(event.target.value)}
                >
                  <option value="price">Average price</option>
                  <option value="submitted">Report volume</option>
                </select>
              </div>

              <div className="chart-summary-value">
                <strong>
                  {trendMetric === 'price'
                    ? money(averagePrice)
                    : totalReports.toLocaleString('en-KE')}
                </strong>
                <span>{trendMetric === 'price' ? 'Average reported price' : 'Reports submitted'}</span>
              </div>

              <LineChart
                data={filteredMonthlyData.map((item) => ({
                  ...item,
                  price: trendMetric === 'price' ? item.price : item.submitted,
                }))}
                dataKey="price"
                color={trendMetric === 'price' ? '#6F8E2A' : '#C49A45'}
                prefix={trendMetric === 'price' ? 'KSh ' : ''}
              />
              <div className="chart-footnote">
                <span className="legend-dot green-dot" />
                {trendMetric === 'price' ? 'Average price (KSh)' : 'Submitted reports'}
              </div>
            </section>

            <section className="analytics-panel reports-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h2>Price Report Activity</h2>
                  <p>Submission and review performance</p>
                </div>
                <div className="chart-view-toggle">
                  <button
                    className={reportView === 'reports' ? 'selected' : ''}
                    onClick={() => setReportView('reports')}
                  >
                    Reports
                  </button>
                  <button
                    className={reportView === 'review' ? 'selected' : ''}
                    onClick={() => setReportView('review')}
                  >
                    Reviews
                  </button>
                </div>
              </div>

              <div className="report-chart-legend">
                <span><i className="legend-dot submitted-dot" /> Submitted</span>
                <span><i className="legend-dot approved-dot" /> Approved</span>
                <span><i className="legend-dot rejected-dot" /> Rejected</span>
              </div>

              <ReportBarChart
                data={reportData.map((item) =>
                  reportView === 'reports'
                    ? item
                    : {
                        ...item,
                        submitted: item.approved + item.rejected,
                      }
                )}
              />

              <div className="report-chart-summary">
                <div>
                  <small>Submitted</small>
                  <strong>{totalReports}</strong>
                </div>
                <div>
                  <small>Approved</small>
                  <strong>{totalApproved}</strong>
                </div>
                <div>
                  <small>Rejected</small>
                  <strong>{totalRejected}</strong>
                </div>
              </div>
            </section>
          </div>

          <div className="analytics-chart-grid secondary-chart-grid">
            <section className="analytics-panel category-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h2>Reports by Category</h2>
                  <p>Distribution across commodity categories</p>
                </div>
              </div>

              <div className="category-chart-layout">
                <div
                  className="category-donut"
                  style={{
                    background: `conic-gradient(${filteredCategories.map((item, index) => {
                      const previous = filteredCategories.slice(0, index).reduce((sum, category) => sum + category.reports, 0);
                      const start = categoryTotal ? (previous / categoryTotal) * 100 : 0;
                      const end = categoryTotal ? ((previous + item.reports) / categoryTotal) * 100 : 0;
                      return `${item.color} ${start}% ${end}%`;
                    }).join(', ')})`,
                  }}
                >
                  <div>
                    <strong>{categoryTotal}</strong>
                    <span>Reports</span>
                  </div>
                </div>

                <div className="category-legend">
                  {filteredCategories.map((item) => {
                    const percentage = categoryTotal
                      ? Math.round((item.reports / categoryTotal) * 100)
                      : 0;

                    return (
                      <div className="category-legend-item" key={item.name}>
                        <span className="category-legend-name">
                          <i style={{ background: item.color }} />
                          {item.name}
                        </span>
                        <strong>{percentage}%</strong>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="analytics-panel market-panel">
              <div className="analytics-panel-heading">
                <div>
                  <h2>Market Performance</h2>
                  <p>Price report contributions by market</p>
                </div>
              </div>

              <div className="market-performance-list">
                {filteredMarkets.map((market) => {
                  const percentage = Math.round((market.reports / 286) * 100);

                  return (
                    <div className="market-performance-item" key={market.name}>
                      <div className="market-performance-heading">
                        <strong>{market.name}</strong>
                        <span>{market.reports} reports</span>
                      </div>
                      <div className="market-progress-track">
                        <div
                          className="market-progress-fill"
                          style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                      </div>
                      <small>{market.approved} approved · Average {money(market.averagePrice)}</small>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <section className="analytics-panel user-growth-panel">
            <div className="analytics-panel-heading">
              <div>
                <h2>User Growth</h2>
                <p>New shopper and contributor registrations</p>
              </div>
              <span className="analytics-period-tag">{periods.find((item) => item.value === period)?.label}</span>
            </div>

            <div className="user-growth-grid">
              {userGrowth.length === 0 && (
                <div className="analytics-no-data">
                  No registration data is available yet.
                </div>
              )}
              {userGrowth.map((item) => {
                const shopperHeight = (item.shoppers / maxUserGrowth) * 100;
                const contributorHeight = (item.contributors / maxUserGrowth) * 100;

                return (
                  <div className="user-growth-column" key={item.month}>
                    <div className="user-growth-bars">
                      <div
                        className="growth-bar shopper-growth"
                        style={{ height: `${shopperHeight}%` }}
                        title={`${item.shoppers} shoppers`}
                      />
                      <div
                        className="growth-bar contributor-growth"
                        style={{ height: `${contributorHeight}%` }}
                        title={`${item.contributors} contributors`}
                      />
                    </div>
                    <span>{item.month}</span>
                  </div>
                );
              })}
            </div>

            <div className="user-growth-legend">
              <span><i className="legend-dot shopper-dot" /> Shoppers</span>
              <span><i className="legend-dot contributor-dot" /> Contributors</span>
            </div>
          </section>

          <section className="analytics-panel commodity-ranking-panel">
            <div className="analytics-panel-heading">
              <div>
                <h2>Top Reported Commodities</h2>
                <p>Commodities receiving the most community price submissions</p>
              </div>
              <button
                className="view-all-commodities"
                onClick={() => setShowAllCommodities((previous) => !previous)}
              >
                {showAllCommodities ? 'Show less' : 'View all'}
              </button>
            </div>

            <div className="commodity-ranking-table-wrap">
              <table className="commodity-ranking-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Commodity</th>
                    <th>Category</th>
                    <th>Reports</th>
                    <th>Average price</th>
                    <th>Price change</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedCommodities.map((commodity, index) => (
                    <tr key={commodity.name}>
                      <td><span className="commodity-rank">{index + 1}</span></td>
                      <td><strong>{commodity.name}</strong></td>
                      <td>{commodity.category}</td>
                      <td>{commodity.reports}</td>
                      <td>{money(commodity.averagePrice)}</td>
                      <td className={commodity.change.startsWith('+') ? 'price-increase' : 'price-decrease'}>
                        {commodity.change}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {displayedCommodities.length === 0 && (
                <div className="analytics-no-data">
                  No commodities are available for this category.
                </div>
              )}
            </div>
          </section>

          <div className="analytics-bottom-note">
            <span>ⓘ</span>
            <p>
              Analytics are generated from live SokoMart data: registered users,
              approved price submissions and market activity.
            </p>
          </div>
        </section>

    </AdminShell>
  );
}

export default Analytics;
