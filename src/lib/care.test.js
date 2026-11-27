import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getHomeCareHours,
  facilityLevelForYear,
  getFacilityCareCostForMonth,
  getAgeInPlaceCareCostForMonth,
  yearsSkilledNursing,
  hoursPreSkilledForCareYear,
  skilledSavingsForHours,
  skilledAtHomeAnnual,
  getLivingExpensesForMonth,
} from './care.js';
import {
  DEFAULT_HOME_CARE_HOURS,
  DEFAULT_CARE_COSTS,
  DEFAULT_CASITA,
  DEFAULT_AGE_IN_PLACE,
  createDefaultPlan,
} from '../state/defaults.js';

const baseInputs = () => createDefaultPlan();

describe('getHomeCareHours', () => {
  it('matches the original 3-5-7-10-14-17 ramp', () => {
    assert.equal(getHomeCareHours(1, DEFAULT_HOME_CARE_HOURS), 3);
    assert.equal(getHomeCareHours(5, DEFAULT_HOME_CARE_HOURS), 14);
    assert.equal(getHomeCareHours(12, DEFAULT_HOME_CARE_HOURS), 17);
  });
});

describe('facilityLevelForYear', () => {
  it('uses independent, then assisted, then skilled', () => {
    assert.equal(facilityLevelForYear(0, DEFAULT_CARE_COSTS), 'independent');
    assert.equal(facilityLevelForYear(3, DEFAULT_CARE_COSTS), 'assisted');
    assert.equal(facilityLevelForYear(8, DEFAULT_CARE_COSTS), 'skilled');
  });
});

describe('getFacilityCareCostForMonth', () => {
  it('returns one-twelfth of the independent annual cost in month 0', () => {
    const monthly = getFacilityCareCostForMonth(0, DEFAULT_CARE_COSTS, 0);
    assert.equal(monthly, DEFAULT_CARE_COSTS.independent / 12);
  });
});

describe('hoursPreSkilledForCareYear', () => {
  it('has zero paid hours before paid care start year', () => {
    assert.equal(hoursPreSkilledForCareYear(1, DEFAULT_CARE_COSTS, DEFAULT_AGE_IN_PLACE), 0);
    assert.equal(hoursPreSkilledForCareYear(3, DEFAULT_CARE_COSTS, DEFAULT_AGE_IN_PLACE), 0);
  });

  it('starts at 10 hours in year 4 and reaches 40 by end of pre-skilled', () => {
    assert.equal(hoursPreSkilledForCareYear(4, DEFAULT_CARE_COSTS, DEFAULT_AGE_IN_PLACE), 10);
    const lastPreSkilled = DEFAULT_CARE_COSTS.yearsIndependent + DEFAULT_CARE_COSTS.yearsAssisted;
    assert.equal(hoursPreSkilledForCareYear(lastPreSkilled, DEFAULT_CARE_COSTS, DEFAULT_AGE_IN_PLACE), 40);
  });
});

describe('skilledSavingsForHours', () => {
  it('interpolates between anchors', () => {
    const anchors = DEFAULT_AGE_IN_PLACE.skilledSavingsAnchors;
    assert.equal(skilledSavingsForHours(70, anchors), 0);
    assert.equal(skilledSavingsForHours(14, anchors), 100000);
    const mid = skilledSavingsForHours(24.5, anchors);
    assert.ok(mid > 65000 && mid < 100000);
  });
});

describe('getAgeInPlaceCareCostForMonth', () => {
  it('has no paid care in projection year 1', () => {
    const cost = getAgeInPlaceCareCostForMonth(0, baseInputs());
    assert.equal(cost, 0);
  });

  it('is below facility independent in year 4 when paid care starts', () => {
    const month = 3 * 12;
    const onsite = getAgeInPlaceCareCostForMonth(month, baseInputs());
    const facility = getFacilityCareCostForMonth(month, DEFAULT_CARE_COSTS, 0);
    assert.ok(onsite < facility);
    assert.ok(onsite > 0);
  });

  it('skilled-at-home is below full facility skilled at crossover', () => {
    const month = DEFAULT_CASITA.skilledCrossoverYear * 12;
    const onsite = getAgeInPlaceCareCostForMonth(month, baseInputs());
    const facilitySkilled = DEFAULT_CARE_COSTS.skilled / 12;
    assert.ok(onsite < facilitySkilled);
  });

  it('manual mode uses legacy ramp before crossover', () => {
    const inputs = {
      ...baseInputs(),
      ageInPlace: { ...DEFAULT_AGE_IN_PLACE, rampMode: 'manual' },
    };
    const month = 12;
    const cost = getAgeInPlaceCareCostForMonth(month, inputs);
    assert.ok(cost > 0);
  });
});

describe('skilledAtHomeAnnual', () => {
  it('reaches facility cost at 70 hours per week', () => {
    const annual = skilledAtHomeAnnual(70, DEFAULT_CARE_COSTS, DEFAULT_AGE_IN_PLACE);
    assert.equal(annual, DEFAULT_CARE_COSTS.skilled);
  });
});

describe('getLivingExpensesForMonth', () => {
  it('includes parent monthly and food/utilities', () => {
    const inputs = baseInputs();
    const monthly = getLivingExpensesForMonth(0, inputs);
    const expected =
      inputs.gen1.monthlyExpenses + (inputs.casita.foodAnnual + inputs.casita.utilitiesAnnual) / 12;
    assert.equal(monthly, expected);
  });
});

describe('yearsSkilledNursing', () => {
  it('is the remainder of the horizon', () => {
    assert.equal(yearsSkilledNursing(DEFAULT_CARE_COSTS), 7);
  });
});