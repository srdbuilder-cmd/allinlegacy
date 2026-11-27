import { useEffect, useMemo, useRef } from 'react';
import { formatCompactCurrency, formatPercent } from '../utils/formatters.js';
import { sliderSpan } from '../lib/defaultSlider.js';

function formatValue(value, { kind, suffix, allowDecimal }) {
  if (kind === 'currency') return formatCompactCurrency(value);
  if (kind === 'percent' || suffix === '%') {
    return formatPercent(value, allowDecimal ? 1 : 0);
  }
  if (allowDecimal) return Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });
  return Math.round(value).toLocaleString('en-US');
}

export default function DefaultSlider({
  label,
  value,
  onChange,
  defaultRef,
  color = '#37543F',
  kind = 'number',
  suffix,
  allowDecimal = false,
  integer = false,
  min: minOverride,
  max: maxOverride,
  minFloor = 0,
  maxCap,
  step,
  helpText,
  className = '',
}) {
  const sliderRef = useRef(null);
  const { min, max } = useMemo(() => {
    if (minOverride != null && maxOverride != null) {
      return { min: minOverride, max: maxOverride };
    }
    return sliderSpan(defaultRef, { minFloor, maxCap, integer });
  }, [defaultRef, minOverride, maxOverride, minFloor, maxCap, integer]);

  const effectiveStep = step ?? (integer ? 1 : allowDecimal ? 0.25 : 1);
  const raw = Number(value);
  const safeValue = Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : min;
  const gradientPct = max > min ? ((safeValue - min) / (max - min)) * 100 : 0;

  useEffect(() => {
    if (sliderRef.current) {
      sliderRef.current.style.background = `linear-gradient(to right, ${color} 0%, ${color} ${gradientPct}%, #E3DACB ${gradientPct}%, #E3DACB 100%)`;
    }
  }, [gradientPct, color]);

  const commit = (next) => {
    let v = Number(next);
    if (!Number.isFinite(v)) return;
    v = Math.min(max, Math.max(min, v));
    if (integer) v = Math.round(v);
    else if (!allowDecimal) v = Math.round(v);
    else v = Math.round(v * 100) / 100;
    onChange(v);
  };

  return (
    <div className={`min-w-0 ${className}`}>
      <div className="flex items-baseline justify-between gap-1 mb-0.5">
        <label className="text-[11px] font-semibold uppercase tracking-wide text-brandBlack truncate" title={label}>
          {label}
        </label>
        <span className="text-xs font-semibold tabular-nums shrink-0" style={{ color }}>
          {formatValue(safeValue, { kind, suffix, allowDecimal })}
          {suffix && kind !== 'percent' ? '' : ''}
        </span>
      </div>
      <input
        ref={sliderRef}
        type="range"
        min={min}
        max={max}
        step={effectiveStep}
        value={safeValue}
        onChange={(e) => commit(e.target.value)}
        className="default-slider w-full"
        style={{ accentColor: color }}
        aria-label={label}
      />
      <div className="flex justify-between text-[10px] text-secondary mt-0.5 tabular-nums">
        <span>{formatValue(min, { kind, suffix, allowDecimal })}</span>
        <span>{formatValue(max, { kind, suffix, allowDecimal })}</span>
      </div>
      {helpText && <p className="text-[10px] text-secondary mt-1 leading-snug">{helpText}</p>}
    </div>
  );
}