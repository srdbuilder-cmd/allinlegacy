import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sliderSpan } from './defaultSlider.js';

describe('sliderSpan', () => {
  it('spans 50% to 200% of the default reference', () => {
    const { min, max } = sliderSpan(100);
    assert.equal(min, 50);
    assert.equal(max, 200);
  });

  it('respects maxCap for percents', () => {
    const { max } = sliderSpan(95, { maxCap: 100 });
    assert.equal(max, 100);
  });
});