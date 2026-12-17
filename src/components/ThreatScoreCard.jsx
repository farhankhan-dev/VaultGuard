import { useEffect, useRef, useState } from 'react';

export default function ThreatScoreCard({
  score = 100,
  riskLabel = 'Critical risk',
  riskSeverity = 'red',
  breakdownText = 'Reconnaissance 10, brute force 30, access 25, exfiltration 35',
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const [animatedValue, setAnimatedValue] = useState(0);
  const currentValRef = useRef(0);
  const targetValRef = useRef(clamped);

  useEffect(() => {
    targetValRef.current = clamped;
    let frameId = 0;

    const tick = () => {
      const current = currentValRef.current;
      const target = targetValRef.current;
      const diff = target - current;

      if (Math.abs(diff) < 0.25) {
        currentValRef.current = target;
        setAnimatedValue(target);
        return;
      }

      const next = current + diff * 0.16;
      currentValRef.current = next;
      setAnimatedValue(next);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [clamped]);

  const displayPercent = Math.round(animatedValue);
  const size = 184;
  const strokeWidth = 15;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (animatedValue / 100) * circumference;

  const colorMap = {
    red: { stroke: '#DC2626', textClass: 'text-threat-red' },
    amber: { stroke: '#D97706', textClass: 'text-threat-amber' },
    safe: { stroke: '#059669', textClass: 'text-threat-safe' },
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
        aria-label={`Threat score ${displayPercent} percent, ${riskLabel}`}
      >
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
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
            strokeLinecap={displayPercent >= 100 ? 'butt' : 'round'}
            className="transition-[stroke] duration-300 ease-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span
            className="font-sans tabular-nums leading-none font-semibold text-ink"
            style={{ fontSize: 'clamp(32px, 5vw, 44px)' }}
          >
            {displayPercent}%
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
