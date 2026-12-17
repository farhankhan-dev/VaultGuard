export default function VaultMapCard({ nodes = [], selectedNode, onSelectNode }) {
  const getStyles = (severity, isSelected) => {
    const ring = isSelected ? 'ring-2 ring-sienna/40' : '';
    if (severity === 'red') {
      return {
        box: `border-threat-red/70 bg-red-50/50 ${ring}`,
        status: 'text-threat-red',
        badge: 'bg-red-100/80 text-threat-red border-threat-red/25',
        badgeText: 'At risk',
        dot: 'bg-threat-red animate-pulse',
      };
    }
    if (severity === 'amber') {
      return {
        box: `border-threat-amber/70 bg-amber-50/50 ${ring}`,
        status: 'text-threat-amber',
        badge: 'bg-amber-100/80 text-threat-amber border-threat-amber/25',
        badgeText: 'Warning',
        dot: 'bg-threat-amber animate-pulse',
      };
    }
    return {
      box: `border-warmborder bg-canvas/50 ${ring}`,
      status: 'text-threat-safe',
      badge: 'bg-emerald-50 text-threat-safe border-threat-safe/25',
      badgeText: 'Safe',
      dot: 'bg-threat-safe',
    };
  };

  const gridCols =
    nodes.length > 0 && nodes.length <= 4
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <section
      aria-labelledby="vault-map-heading"
      className="vg-card flex flex-col flex-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 id="vault-map-heading" className="text-[15px] font-semibold text-ink">
            Vault map
          </h2>
          {onSelectNode && !selectedNode && (
            <p className="text-xs text-muted mt-0.5">
              Click any system to filter the attack timeline
            </p>
          )}
        </div>
        {selectedNode && onSelectNode && (
          <button
            type="button"
            onClick={() => onSelectNode(null)}
            className="text-xs font-medium text-sienna hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna rounded"
          >
            Clear filter ({selectedNode})
          </button>
        )}
      </div>

      <div className={`grid ${gridCols} gap-3.5 flex-1`}>
        {nodes.map((node) => {
          const isSelected = selectedNode === node.name;
          const styles = getStyles(node.severity, isSelected);
          const InteractiveTag = onSelectNode ? 'button' : 'div';

          return (
            <InteractiveTag
              key={node.id}
              {...(onSelectNode
                ? {
                    type: 'button',
                    onClick: () => onSelectNode(isSelected ? null : node.name),
                    'aria-pressed': isSelected,
                  }
                : {})}
              className={`group min-h-[104px] rounded-lg border-[1.5px] p-4 flex flex-col justify-between text-left transition-all duration-300 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna ${styles.box}`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="text-sm font-semibold text-ink">{node.name}</span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${styles.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${styles.dot}`} aria-hidden="true" />
                  <span>{styles.badgeText}</span>
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 w-full">
                <span className={`text-[13px] font-medium ${styles.status}`}>
                  {node.statusText}
                </span>
                {onSelectNode && (
                  <span className="text-[11px] text-muted opacity-0 group-hover:opacity-100 transition-opacity">
                    {isSelected ? 'Filtered' : 'Filter →'}
                  </span>
                )}
              </div>
            </InteractiveTag>
          );
        })}
      </div>
    </section>
  );
}
