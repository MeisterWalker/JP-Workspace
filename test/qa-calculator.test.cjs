const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, parseScore } = require('../qa-calculator.js');
const slots = (...values) => [...values, ...Array(10 - values.length).fill('')];

test('QA averages only entered reviews and distinguishes pending slots from zero', () => {
  assert.equal(calculate(slots()).status, 'empty');
  const pending = calculate(slots('100', '90'));
  assert.equal(pending.entered, 2);
  assert.equal(pending.remaining, 8);
  assert.equal(pending.monthly, 95);
  assert.equal(pending.current, 95);
  assert.equal(pending.status, 'incomplete');
  const zero = calculate(slots('0'));
  assert.equal(zero.entered, 1);
  assert.equal(zero.current, 0);
  assert.equal(zero.status, 'incomplete');
  assert.equal(calculate(slots()).monthly, null);
});

test('QA passing uses exact totals, including the unrounded 95 percent boundary', () => {
  const passing = calculate(Array(10).fill('95'));
  assert.equal(passing.total, 950);
  assert.equal(passing.monthly, 95);
  assert.equal(passing.status, 'pass');
  const below = calculate([...Array(9).fill('95'), '94.999']);
  assert.equal(below.monthly, 94.9999);
  assert.equal(below.status, 'below');
  assert.equal(calculate([...Array(9).fill('95'), '95.001']).status, 'pass');
  assert.equal(calculate(Array(10).fill('100')).monthly, 100);
  assert.equal(calculate(Array(10).fill('0')).status, 'below');
});

test('QA preserves three-decimal review scores and four-decimal monthly results', () => {
  const result = calculate(['98.125', '94.375', ...Array(8).fill('95.001')]);
  assert.equal(result.total, 952.508);
  assert.equal(result.monthly, 95.2508);
  assert.equal(result.current, 95.2508);
  assert.equal(result.status, 'pass');
});

test('QA forecasts remaining targets with upward rounding and identifies impossible targets', () => {
  const forecast = calculate(slots('96.999'));
  assert.equal(forecast.required, 94.778);
  assert.ok(96999 + forecast.required * 1000 * 9 >= 950000);
  assert.ok(96999 + (forecast.required * 1000 - 1) * 9 < 950000);
  assert.equal(calculate(slots('100')).required, 94.445);
  const impossible = calculate(slots('0'));
  assert.ok(impossible.required > 100);
  assert.equal(impossible.best, 90);
  const last = calculate(slots(...Array(9).fill('100')));
  assert.equal(last.required, 50);
  assert.equal(last.best, 100);
  const full = calculate(Array(10).fill('100'));
  assert.equal(full.required, null);
  assert.equal(full.remaining, 0);
});

test('QA rejects malformed, out-of-range, and excessive-precision scores without partial results', () => {
  for (const value of ['-1', '100.001', '101', '1e2', '95%', '95,5', '95.1234', 'Infinity', 'NaN', '<script>', '.5']) {
    assert.equal(parseScore(value).invalid, true, value);
    const result = calculate(slots('100', value));
    assert.deepEqual(result.invalid, [1]);
    assert.equal(result.status, 'invalid');
    assert.equal(result.monthly, undefined);
  }
  assert.equal(parseScore(' 95.500 ').units, 95500);
  assert.equal(parseScore('95.').units, 95000);
  assert.equal(parseScore('   ').empty, true);
  assert.throws(() => calculate([]), /one and ten/);
  assert.throws(() => calculate(Array(11).fill('95')), /one and ten/);
});

test('QA supports shorter months, dynamic forecasts, and exact thresholds for every count', () => {
  for (let count = 1; count <= 10; count++) {
    const passing = calculate(Array(count).fill('95'));
    assert.equal(passing.expected, count);
    assert.equal(passing.monthly, 95);
    assert.equal(passing.status, 'pass');
    const below = calculate([...Array(count - 1).fill('95'), '94.999']);
    assert.ok(below.monthly < 95);
    assert.equal(below.status, 'below');
  }
  const shorter = calculate(['100', '90', '', '', '', '']);
  assert.equal(shorter.monthly, 95);
  assert.equal(shorter.remaining, 4);
  assert.equal(shorter.required, 95);
  assert.equal(shorter.best, 590 / 6);
  assert.equal(shorter.status, 'incomplete');
  const zero = calculate(['100', '0']);
  assert.equal(zero.monthly, 50);
  assert.equal(zero.status, 'below');
});
