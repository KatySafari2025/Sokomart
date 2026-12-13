
function StatCard({
  title,
  value,
  icon,
  trend,
  description,
  trendType = 'neutral',
  onClick,
}) {
  const cardContent = (
    <>
      <div className="stat-card-top">
        <div className="stat-card-heading">
          <span className="stat-card-title">{title}</span>
          {description && (
            <span className="stat-card-description">
              {description}
            </span>
          )}
        </div>

        <div className="stat-card-icon">
          {icon}
        </div>
      </div>

      <div className="stat-card-bottom">
        <h2 className="stat-card-value">{value ?? '—'}</h2>

        {trend && (
          <span className={`stat-card-trend ${trendType}`}>
            {trend}
          </span>
        )}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className="stat-card stat-card-clickable"
        onClick={onClick}
      >
        {cardContent}
      </button>
    );
  }

  return (
    <div className="stat-card">
      {cardContent}
    </div>
  );
}

export default StatCard;
