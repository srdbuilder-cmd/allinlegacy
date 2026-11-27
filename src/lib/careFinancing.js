import { DEFAULT_CARE_FINANCING } from '../state/defaults.js';

export function normalizeCareFinancing(careFinancing) {
  const base = { ...DEFAULT_CARE_FINANCING, ...(careFinancing || {}) };
  const pct = Number(base.pctFinanced);
  base.pctFinanced = Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : DEFAULT_CARE_FINANCING.pctFinanced;
  const rate = Number(base.annualRate);
  base.annualRate = Number.isFinite(rate) ? Math.max(0, rate) : DEFAULT_CARE_FINANCING.annualRate;
  return base;
}

/** After liquid is exhausted, split the remainder into interest-bearing care debt vs unfinanced shortfall. */
export function splitCareShortfall(remainder, careFinancing) {
  const { pctFinanced } = normalizeCareFinancing(careFinancing);
  const borrowed = remainder * (pctFinanced / 100);
  const unfunded = remainder - borrowed;
  return { borrowed, unfunded };
}

export function accrueCareDebtInterest(careDebt, careFinancing) {
  if (careDebt <= 0) return careDebt;
  const { annualRate } = normalizeCareFinancing(careFinancing);
  const monthlyRate = annualRate / 100 / 12;
  return careDebt * (1 + monthlyRate);
}