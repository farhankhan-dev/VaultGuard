export default function AttackTimeline({ events = [], filterLabel }) {
  const getCategoryColor = (severity) => {
    if (severity === 'red') return 'text-threat-red';
    if (severity === 'amber') return 'text-threat-amber';
    return 'text-threat-safe';
  };

  return (
    <section
      aria-labelledby="attack-timeline-heading"
      className="vg-card flex-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <h2 id="attack-timeline-heading" className="text-[15px] font-semibold text-ink">
            Attack timeline
          </h2>
          {events.length > 0 && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-canvas border border-warmborder text-muted tabular-nums">
              {events.length} {events.length === 1 ? 'event' : 'events'}
            </span>
          )}
        </div>
        {filterLabel && (
          <span className="text-xs text-muted">Filtered by {filterLabel}</span>
        )}
      </div>

      {events.length === 0 ? (
        <p className="py-6 text-sm text-muted">
          No attack timeline events detected for the current view.
        </p>
      ) : (
        <ul className="divide-y divide-warmborder max-h-[380px] overflow-y-auto pr-1">
          {events.map((event) => (
            <li key={event.id} className="vg-animate-row py-3.5 first:pt-1.5 last:pb-1 text-sm">
              {/* Mobile (<640px): 2-line layout (time + status top; event text bottom) */}
              <div className="flex sm:hidden flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-ink tabular-nums">{event.time}</span>
                  <span className={`font-medium text-right ${getCategoryColor(event.severity)}`}>
                    {event.category}
                  </span>
                </div>
                <p className="text-ink break-words">{event.description}</p>
              </div>

              {/* Tablet/Desktop (>=640px): 3-part row (time | event | status right-aligned) */}
              <div className="hidden sm:flex items-center justify-between gap-4">
                <div className="flex items-baseline gap-4 min-w-0">
                  <span className="font-semibold text-ink tabular-nums shrink-0 w-12">
                    {event.time}
                  </span>
                  <span className="text-ink break-words">{event.description}</span>
                </div>
                <span
                  className={`font-medium text-right shrink-0 ${getCategoryColor(
                    event.severity
                  )}`}
                >
                  {event.category}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
