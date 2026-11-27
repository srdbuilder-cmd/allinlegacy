import {
  PLANNING_HORIZON_DEFAULT,
  PLANNING_HORIZON_MIN,
  PLANNING_HORIZON_MAX,
} from '../state/defaults.js';

export function clampPlanningHorizon(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return PLANNING_HORIZON_DEFAULT;
  return Math.min(PLANNING_HORIZON_MAX, Math.max(PLANNING_HORIZON_MIN, n));
}

export function planningHorizonYears(careCosts) {
  return clampPlanningHorizon(careCosts?.totalYears ?? PLANNING_HORIZON_DEFAULT);
}