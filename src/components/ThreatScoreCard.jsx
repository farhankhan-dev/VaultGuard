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
      className="vg-card flex flex-col items-center justify-between flex-1"
    >
      <h2 id="threat-score-heading" className="text-[15px] font-semibold text-ink">
        Threat score
      </h2>

      <div
        className="relative my-5 flex items-center justify-center shrink-0"
        style={{
          width: 'clamp(150px, 28vw, 184px)',
          height: 'clamp(150px, 28vw, 184px)',
        }}
        role="img"
        aria-label={`Threat score ${clamped} out of 100, ${riskLabel}`}
      >
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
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

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span
            className="font-serif-lining leading-none font-medium text-ink"
            style={{ fontSize: 'clamp(36px, 6vw, 52px)' }}
          >
            {clamped}
          </span>
          <span className={`mt-1.5 text-xs sm:text-[13px] font-medium ${palette.textClass}`}>
            {riskLabel}
          </span>
        </div>
      </div>

      <p className="text-[13px] text-muted text-center leading-relaxed max-w-[280px] break-words">
        {breakdownText}
      </p>
    </section>
  );
}
