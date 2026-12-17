export default function VaultMapCard({ nodes = [], selectedNode, onSelectNode }) {
  const getStyles = (severity, isSelected) => {
    const ring = isSelected ? 'ring-2 ring-sienna/40' : '';
    if (severity === 'red') {
      return {
        box: `border-threat-red bg-white ${ring}`,
        status: 'text-threat-red',
      };
    }
    if (severity === 'amber') {
      return {
        box: `border-threat-amber bg-white ${ring}`,
        status: 'text-threat-amber',
      };
    }
    return {
      box: `border-warmborder bg-white ${ring}`,
      status: 'text-muted',
    };
  };

  return (
    <section
      aria-labelledby="vault-map-heading"
      className="bg-white rounded-[12px] border border-warmborder shadow-card p-6 flex flex-col"
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 id="vault-map-heading" className="text-[15px] font-semibold text-ink">
          Vault map
        </h2>
        {selectedNode && onSelectNode && (
          <button
            type="button"
            onClick={() => onSelectNode(null)}
            className="text-xs font-medium text-sienna hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-sienna rounded"
          >
            Clear filter
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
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
              className={`min-h-[112px] rounded-lg border-[1.5px] p-4 flex flex-col justify-between text-left transition-shadow hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sienna ${styles.box}`}
            >
              <span className="text-sm font-medium text-ink">{node.name}</span>
              <span className={`text-[13px] font-medium mt-4 ${styles.status}`}>
                {node.statusText}
              </span>
            </InteractiveTag>
          );
        })}
      </div>
    </section>
  );
}
