// Skeleton placeholder shown while data loads. The label names the real operation for screen readers.
export default function LoadingRows({ label, rows = 3 }) {
  return (
    <div className="oldleaf-skeleton" role="status" aria-busy="true">
      <span className="oldleaf-sr-only">{label}…</span>
      {Array.from({ length: rows }, (_, index) => <span key={index} className="oldleaf-skeleton-row" aria-hidden="true" />)}
    </div>
  );
}
