import { createDefaultPlan } from './defaults.js';

export function mergePlan(saved, baseOverride = null) {
  const base = baseOverride ? mergePlan(baseOverride) : createDefaultPlan();
  if (!saved || typeof saved !== 'object') return base;
  return {
    ...base,
    ...saved,
    gen1: { ...base.gen1, ...(saved.gen1 || {}) },
    gen2: { ...base.gen2, ...(saved.gen2 || {}) },
    careCosts: { ...base.careCosts, ...(saved.careCosts || {}) },
    casita: { ...base.casita, ...(saved.casita || {}) },
    newHome: { ...base.newHome, ...(saved.newHome || {}) },
    rental: { ...base.rental, ...(saved.rental || {}) },
    economics: { ...base.economics, ...(saved.economics || {}) },
    homeCareHours: Array.isArray(saved.homeCareHours) && saved.homeCareHours.length
      ? saved.homeCareHours.map((row) => ({ ...row }))
      : base.homeCareHours,
    ageInPlace: {
      ...base.ageInPlace,
      ...(saved.ageInPlace || {}),
      skilledSavingsAnchors: Array.isArray(saved.ageInPlace?.skilledSavingsAnchors)
        ? saved.ageInPlace.skilledSavingsAnchors.map((row) => ({ ...row }))
        : base.ageInPlace.skilledSavingsAnchors.map((row) => ({ ...row })),
    },
    careFinancing: { ...base.careFinancing, ...(saved.careFinancing || {}) },
  };
}