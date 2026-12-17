export default function AttackTimeline({ events = [], filterLabel }) {
  const getCategoryColor = (severity) => {
    if (severity === 'red') return 'text-threat-red';
    if (severity === 'amber') return 'text-threat-amber';
    return 'text-threat-safe';
  };

  return (
    <section
      aria-labelledby="attack-timeline-heading"
      className="bg-white rounded-[12px] border border-warmborder shadow-card p-6"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 id="attack-timeline-heading" className="text-[15px] font-semibold text-ink">
          Attack timeline
        </h2>
        {filterLabel && (
          <span className="text-xs text-muted">Filtered by {filterLabel}</span>
        )}
      </div>

      {events.length === 0 ? (
        <p className="py-6 text-sm text-muted">
          No attack timeline events detected for the current view.
        </p>
      ) : (
        <ul className="divide-y divide-warmborder">
          {events.map((event) => (
            <li
              key={event.id}
              className="py-3.5 first:pt-1.5 last:pb-1 flex items-center justify-between gap-4 text-sm"
            >
              <div className="flex items-baseline gap-4 min-w-0">
                <span className="font-semibold text-ink tabular-nums shrink-0 w-12">
                  {event.time}
                </span>
                <span className="text-ink truncate" title={event.description}>
                  {event.description}
                </span>
              </div>
              <span
                className={`font-medium text-right shrink-0 ${getCategoryColor(
                  event.severity
                )}`}
              >
                {event.category}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
