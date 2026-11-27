import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { splitCareShortfall, accrueCareDebtInterest } from './careFinancing.js';
import { projectScenario } from './projection.js';
import { createDefaultPlan } from '../state/defaults.js';

describe('splitCareShortfall', () => {
  it('finances 100% by default', () => {
    const { borrowed, unfunded } = splitCareShortfall(10_000, { pctFinanced: 100 });
    assert.equal(borrowed, 10_000);
    assert.equal(unfunded, 0);
  });

  it('splits partial financing', () => {
    const { borrowed, unfunded } = splitCareShortfall(10_000, { pctFinanced: 60 });
    assert.equal(borrowed, 6000);
    assert.equal(unfunded, 4000);
  });
});

describe('accrueCareDebtInterest', () => {
  it('uses the care financing rate', () => {
    const next = accrueCareDebtInterest(12_000, { annualRate: 12 });
    assert.ok(next > 12_000);
    assert.ok(next < 12_000 + 150);
  });
});

describe('projection care financing', () => {
  it('builds less care debt when pctFinanced is lower', () => {
    const stressed = {
      ...createDefaultPlan(),
      gen2: { ...createDefaultPlan().gen2, liquid: 0, monthlyIncome: 0 },
      gen1: { ...createDefaultPlan().gen1, liquid: 0, monthlyIncome: 0 },
    };
    const full = projectScenario({ ...stressed, careFinancing: { annualRate: 8, pctFinanced: 100 } }, 1);
    const half = projectScenario({ ...stressed, careFinancing: { annualRate: 8, pctFinanced: 50 } }, 1);
    const lastFull = full[full.length - 1];
    const lastHalf = half[half.length - 1];
    assert.ok(lastHalf.careDebt < lastFull.careDebt);
    assert.ok(lastHalf.unfundedShortfall > 0);
  });
});