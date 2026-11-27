import { DEFAULT_AGE_IN_PLACE } from '../state/defaults.js';

export function getHomeCareHours(year, ramp = []) {
  if (!ramp.length) return 0;
  const exact = ramp.find((row) => row.year === year);
  if (exact) return exact.hours;
  const previous = [...ramp].reverse().find((row) => row.year <= year);
  if (previous) return previous.hours;
  return ramp[0].hours;
}

export function facilityLevelForYear(yearIndex, careCosts) {
  if (yearIndex < careCosts.yearsIndependent) return 'independent';
  if (yearIndex < careCosts.yearsIndependent + careCosts.yearsAssisted) return 'assisted';
  return 'skilled';
}

export function facilityAnnualCost(yearIndex, careCosts) {
  const level = facilityLevelForYear(yearIndex, careCosts);
  if (level === 'independent') return careCosts.independent;
  if (level === 'assisted') return careCosts.assisted;
  return careCosts.skilled;
}

export function getFacilityCareCostForMonth(month, careCosts, inflationPct) {
  const yearIndex = Math.floor(month / 12);
  const baseCost = facilityAnnualCost(yearIndex, careCosts);
  const inflationMultiplier = Math.pow(1 + inflationPct / 100, month / 12);
  return (baseCost * inflationMultiplier) / 12;
}

export function getHomeCareAnnual(month, casita, inflationPct, ramp) {
  const year = Math.floor(month / 12) + 1;
  const hours = getHomeCareHours(year, ramp);
  const year1Hours = getHomeCareHours(1, ramp) || 3;
  const hourlyRate = casita.homeCareYear1 / (year1Hours * 52);
  const inflationMultiplier = Math.pow(1 + inflationPct / 100, month / 12);
  return hours * 52 * hourlyRate * inflationMultiplier;
}

/** Legacy manual hourly ramp (rampMode === 'manual'). */
export function getManualOnsiteCareCostForMonth(month, casita, careCosts, inflationPct, ramp) {
  const yearIndex = Math.floor(month / 12);
  const crossover = casita.skilledCrossoverYear ?? careCosts.yearsIndependent + careCosts.yearsAssisted;
  if (yearIndex >= crossover) {
    const inflationMultiplier = Math.pow(1 + inflationPct / 100, month / 12);
    return (careCosts.skilled * inflationMultiplier) / 12;
  }
  return getHomeCareAnnual(month, casita, inflationPct, ramp) / 12;
}

/** @deprecated Use getAgeInPlaceCareCostForMonth */
export function getOnsiteCareCostForMonth(month, casita, careCosts, inflationPct, ramp) {
  return getManualOnsiteCareCostForMonth(month, casita, careCosts, inflationPct, ramp);
}

export function yearsSkilledNursing(careCosts) {
  return Math.max(0, careCosts.totalYears - careCosts.yearsIndependent - careCosts.yearsAssisted);
}

export function preSkilledYears(careCosts) {
  return careCosts.yearsIndependent + careCosts.yearsAssisted;
}

export function skilledCrossoverYearIndex(casita, careCosts) {
  return casita.skilledCrossoverYear ?? preSkilledYears(careCosts);
}

export function skilledSavingsForHours(hoursPerWeek, anchors) {
  if (!anchors?.length) return 0;
  const sorted = [...anchors].sort((a, b) => a.hoursPerWeek - b.hoursPerWeek);
  const h = Number(hoursPerWeek) || 0;
  if (h <= sorted[0].hoursPerWeek) return sorted[0].savings;
  if (h >= sorted[sorted.length - 1].hoursPerWeek) return sorted[sorted.length - 1].savings;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (h >= a.hoursPerWeek && h <= b.hoursPerWeek) {
      const span = b.hoursPerWeek - a.hoursPerWeek;
      if (span <= 0) return b.savings;
      const t = (h - a.hoursPerWeek) / span;
      return a.savings + t * (b.savings - a.savings);
    }
  }
  return 0;
}

export function hoursPreSkilledForCareYear(careYear, careCosts, ageInPlace) {
  const preSkilled = preSkilledYears(careCosts);
  const startYear = ageInPlace.paidCareStartYear ?? 4;
  const endH = ageInPlace.hoursPerWeekPreSkilledMax ?? 40;
  if (ageInPlace.paidCareStartRequiresHorizon !== false && preSkilled < startYear) {
    return 0;
  }
  if (careYear < startYear) return 0;
  if (careYear > preSkilled) return endH;

  const rampYears = preSkilled - startYear + 1;
  const rampIndex = careYear - startYear;
  const startH = ageInPlace.hoursPerWeekAtCareStart ?? 10;
  if (rampYears <= 1) return endH;
  const t = Math.min(1, Math.max(0, rampIndex / (rampYears - 1)));
  return startH + t * (endH - startH);
}

export function hoursPreSkilledForYearIndex(yearIndex, careCosts, ageInPlace) {
  const preSkilled = preSkilledYears(careCosts);
  if (yearIndex < 0 || yearIndex >= preSkilled) return 0;
  return hoursPreSkilledForCareYear(yearIndex + 1, careCosts, ageInPlace);
}

export function hoursSkilledForYearIndex(skilledYearIndex, careCosts, ageInPlace) {
  const skilledYears = yearsSkilledNursing(careCosts);
  const startH = ageInPlace.hoursPerWeekPreSkilledMax ?? 40;
  const endH = ageInPlace.hoursPerWeekSkilledMax ?? 70;
  if (skilledYears <= 0) return endH;
  if (skilledYears === 1) return endH;
  const t = Math.min(1, Math.max(0, skilledYearIndex / (skilledYears - 1)));
  return startH + t * (endH - startH);
}

export function skilledAtHomeAnnual(hoursPerWeek, careCosts, ageInPlace) {
  const savings = skilledSavingsForHours(hoursPerWeek, ageInPlace.skilledSavingsAnchors);
  return Math.max(0, careCosts.skilled - savings);
}

export function getAgeInPlaceCareCostForMonth(month, inputs) {
  const { careCosts, casita, economics, homeCareHours, ageInPlace: ageInPlaceInput } = inputs;
  const ageInPlace = ageInPlaceInput ?? DEFAULT_AGE_IN_PLACE;
  const inflationPct = economics.inflation;
  const inflationMultiplier = Math.pow(1 + inflationPct / 100, month / 12);

  if (ageInPlace?.rampMode === 'manual') {
    return getManualOnsiteCareCostForMonth(month, casita, careCosts, inflationPct, homeCareHours);
  }

  const yearIndex = Math.floor(month / 12);
  const crossover = skilledCrossoverYearIndex(casita, careCosts);

  const preSkilled = preSkilledYears(careCosts);
  const inPreSkilledPhase = yearIndex < crossover && yearIndex < preSkilled;
  const inExtendedHomePhase = yearIndex < crossover && yearIndex >= preSkilled;

  if (inPreSkilledPhase || inExtendedHomePhase) {
    const careYear = inExtendedHomePhase ? preSkilled : yearIndex + 1;
    const hours = hoursPreSkilledForCareYear(careYear, careCosts, ageInPlace);
    return (hours * 52 * (ageInPlace.hourlyCareRate ?? 35) * inflationMultiplier) / 12;
  }

  const skilledYearIndex = yearIndex - crossover;
  const hours = hoursSkilledForYearIndex(skilledYearIndex, careCosts, ageInPlace);
  const annual = skilledAtHomeAnnual(hours, careCosts, ageInPlace);
  return (annual * inflationMultiplier) / 12;
}

export function getLivingExpensesForMonth(month, inputs) {
  const { gen1, casita, economics } = inputs;
  const year = month / 12;
  const expenseMultiplier = Math.pow(1 + economics.inflation / 100, year);
  return (gen1.monthlyExpenses + (casita.foodAnnual + casita.utilitiesAnnual) / 12) * expenseMultiplier;
}

export function getCareTypes(startYear, endYear, careCosts) {
  const types = [];
  for (let y = startYear; y <= endYear && y <= careCosts.totalYears; y++) {
    if (y <= careCosts.yearsIndependent) {
      if (!types.includes('Independent Living')) types.push('Independent Living');
    } else if (y <= careCosts.yearsIndependent + careCosts.yearsAssisted) {
      if (!types.includes('Assisted Living')) types.push('Assisted Living');
    } else if (!types.includes('Skilled Nursing')) {
      types.push('Skilled Nursing');
    }
  }
  return types.join(', ');
}

export function getOnsiteCareTypes(startYear, endYear, casita, careCosts) {
  const types = [];
  const crossover = skilledCrossoverYearIndex(casita, careCosts);
  for (let y = startYear; y <= endYear && y <= careCosts.totalYears; y++) {
    const yearIndex = y - 1;
    if (yearIndex < crossover) {
      if (!types.includes('In-home care')) types.push('In-home care');
    } else if (!types.includes('Skilled at home')) {
      types.push('Skilled at home');
    }
  }
  return types.join(', ');
}