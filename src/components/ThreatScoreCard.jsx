export default function ThreatScoreCard({
  score = 100,
  riskLabel = 'Critical risk',
  riskSeverity = 'red',
  breakdownText = 'Reconnaissance 10, brute force 30, access 25, exfiltration 35',
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const size = 184;
  const strokeWidth = 15;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const colorMap = {
    red: { stroke: '#C83E3E', textClass: 'text-threat-red' },
    amber: { stroke: '#B8860B', textClass: 'text-threat-amber' },
    safe: { stroke: '#2E7D5B', textClass: 'text-threat-safe' },
  };
  const palette = colorMap[riskSeverity] || colorMap.red;

  return (
    <section
      aria-labelledby="threat-score-heading"
      className="bg-white rounded-[12px] border border-warmborder shadow-card p-6 flex flex-col items-center justify-between"
    >
      <h2 id="threat-score-heading" className="text-[15px] font-semibold text-ink">
        Threat score
      </h2>

      <div
        className="relative my-5 flex items-center justify-center"
        role="img"
        aria-label={`Threat score ${clamped} out of 100, ${riskLabel}`}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#EDE9E2"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={palette.stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap={clamped >= 100 ? 'butt' : 'round'}
            className="transition-[stroke-dashoffset,stroke] duration-500 ease-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <span className="font-serif-lining text-[44px] leading-none font-medium text-ink">
            {clamped}
          </span>
          <span className={`mt-1.5 text-[13px] font-medium ${palette.textClass}`}>
            {riskLabel}
          </span>
        </div>
      </div>

      <p className="text-[13px] text-muted text-center leading-relaxed max-w-[270px]">
        {breakdownText}
      </p>
    </section>
  );
}
