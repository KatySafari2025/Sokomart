import "./AdminPagination.css";

function AdminPagination({
  page,
  totalPages,
  total = 0,
  label = "records",
  onPageChange,
}) {
  if (total === 0) return null;

  return (
    <div className="admin-pagination">
      <span>
        Page {page} of {Math.max(1, totalPages)} · {total} {label}
      </span>

      <div className="admin-pagination-actions">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          ← Previous
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Next →
        </button>
      </div>
    </div>
  );
}

export default AdminPagination;
