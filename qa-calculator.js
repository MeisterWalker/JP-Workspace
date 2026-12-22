(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.JPQACalculator = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';
  const COUNT = 10;
  const TARGET = 95;
  const SCALE = 1000;
  const el = id => root.document?.getElementById(id);
  let initialized = false;
  let copyVersion = 0;

  function parseScore(value) {
    const text = String(value ?? '').trim();
    if (!text) return { empty: true, units: 0 };
    if (!/^\d{1,3}(?:\.\d{0,3})?$/.test(text)) return { invalid: true };
    const [whole, fraction = ''] = text.split('.');
    const units = Number(whole) * SCALE + Number(fraction.padEnd(3, '0'));
    return units <= 100 * SCALE ? { units } : { invalid: true };
  }

  function calculate(values) {
    if (!Array.isArray(values) || values.length < 1 || values.length > COUNT) throw new TypeError('Choose between one and ten QA slots.');
    const expected = values.length;
    const scores = values.map(parseScore);
    const invalid = scores.flatMap((score, index) => score.invalid ? [index] : []);
    const entered = scores.filter(score => !score.empty && !score.invalid).length;
    const remaining = expected - entered;
    if (invalid.length) return { invalid, entered, expected, remaining, status: 'invalid' };
    const totalUnits = scores.reduce((sum, score) => sum + score.units, 0);
    const neededUnits = Math.max(0, TARGET * expected * SCALE - totalUnits);
    return {
      invalid, entered, expected, remaining,
      total: totalUnits / SCALE,
      monthly: entered ? totalUnits / (SCALE * entered) : null,
      current: entered ? totalUnits / (SCALE * entered) : null,
      best: (totalUnits + remaining * 100 * SCALE) / (SCALE * expected),
      required: remaining ? Math.ceil(neededUnits / remaining) / SCALE : null,
      status: !entered ? 'empty' : remaining ? 'incomplete' : totalUnits >= TARGET * expected * SCALE ? 'pass' : 'below'
    };
  }

  const format = (value, digits = 4) => Number(value.toFixed(digits)).toString();
  const inputs = () => Array.from({ length: COUNT }, (_, index) => el('qa-score-' + (index + 1)));
  const activeInputs = () => inputs().slice(0, Number(el('qa-review-count').value));

  function render() {
    if (!el('qa-calculator-view')) return;
    const fields = activeInputs();
    const result = calculate(fields.map(field => field.value));
    inputs().forEach((field, index) => { field.parentElement.hidden = index >= result.expected; });
    fields.forEach((field, index) => {
      const invalid = result.invalid.includes(index);
      field.setAttribute('aria-invalid', String(invalid));
      el('qa-error-' + (index + 1)).hidden = !invalid;
    });
    el('qa-calculator-view').dataset.state = result.status;
    el('qa-completed').textContent = result.entered + ' of ' + result.expected + ' entered';
    el('qa-copy').disabled = !result.entered || !!result.invalid.length;
    el('qa-copy').textContent = 'Copy summary';
    el('qa-copy-status').textContent = '';
    const usable = !result.invalid.length && result.entered;
    el('qa-result-title').textContent = result.remaining ? 'Current average' : 'Monthly average';
    el('qa-monthly-score').textContent = usable ? format(result.monthly) : '--';
    el('qa-remaining').textContent = result.remaining;
    el('qa-total').textContent = usable ? format(result.total, 3) + ' / ' + (result.expected * 100).toLocaleString('en-US') : '--';
    el('qa-formula').textContent = usable ? format(result.total, 3) + ' ÷ ' + result.entered + ' = ' + format(result.monthly) : 'Sum of entered scores ÷ reviews entered';
    const statuses = { empty: 'Awaiting scores', incomplete: 'Month incomplete', pass: 'Passing', below: 'Below target', invalid: 'Check your scores' };
    el('qa-status').textContent = statuses[result.status];
    el('qa-best').textContent = usable ? format(result.best) : '--';
    const forecast = el('qa-forecast');
    if (result.invalid.length) {
      forecast.textContent = 'Use scores from 0 to 100, with up to 3 decimal places. Fix the highlighted entries to calculate.';
    } else if (!result.entered) {
      forecast.textContent = 'Enter the Average score from each QA review. Your target is an average of 95 across ' + result.expected + ' ' + (result.expected === 1 ? 'review.' : 'reviews.');
    } else if (!result.remaining) {
      forecast.textContent = result.status === 'pass' ? 'You met the monthly target of 95.' : 'Your completed monthly average is below 95.';
    } else if (result.required > 100) {
      forecast.textContent = 'Even with 100 on all ' + result.remaining + ' remaining reviews, the best final average is ' + format(result.best) + '. The target of 95 is out of reach with these scores.';
    } else if (result.required === 0) {
      forecast.textContent = 'You have already earned the ' + (TARGET * result.expected) + ' points needed. Complete the remaining ' + result.remaining + ' reviews to finish the month.';
    } else {
      forecast.textContent = 'Average at least ' + format(result.required, 3) + ' across your ' + result.remaining + ' remaining ' + (result.remaining === 1 ? 'review' : 'reviews') + ' to finish at 95 or higher.';
    }
  }

  function clear({ keepCount = false } = {}) {
    copyVersion++;
    inputs().forEach(field => { if (field) field.value = ''; });
    if (!keepCount && el('qa-review-count')) el('qa-review-count').value = String(COUNT);
    render();
  }

  function init() {
    if (initialized || !el('qa-calculator-view')) return;
    initialized = true;
    const grid = el('qa-score-grid');
    for (let index = 1; index <= COUNT; index++) {
      const label = root.document.createElement('label');
      label.className = 'qa-score-field';
      const title = root.document.createElement('span');
      title.textContent = 'QA ' + String(index).padStart(2, '0');
      const field = root.document.createElement('input');
      field.id = 'qa-score-' + index;
      field.type = 'text';
      field.inputMode = 'decimal';
      field.autocomplete = 'off';
      field.maxLength = 12;
      field.placeholder = '0 to 100';
      field.setAttribute('aria-describedby', 'qa-score-help qa-error-' + index);
      const error = root.document.createElement('span');
      error.id = 'qa-error-' + index;
      error.className = 'qa-score-error';
      error.textContent = 'Enter 0 to 100; up to 3 decimals.';
      error.hidden = true;
      field.addEventListener('input', () => { copyVersion++; render(); });
      label.append(title, field, error);
      grid.appendChild(label);
    }
    el('qa-review-count').addEventListener('change', () => { copyVersion++; render(); });
    el('qa-reset').addEventListener('click', () => { clear({ keepCount: true }); el('qa-score-1').focus(); });
    el('qa-copy').addEventListener('click', async () => {
      const fields = activeInputs();
      const result = calculate(fields.map(field => field.value));
      if (!result.entered || result.invalid.length) return;
      const version = ++copyVersion;
      const summary = ['Monthly QA calculator', 'Reviews entered: ' + result.entered + '/' + result.expected,
        ...fields.map((field, index) => 'QA ' + (index + 1) + ': ' + (field.value.trim() || 'Pending')),
        el('qa-result-title').textContent + ': ' + format(result.monthly) + ' (' + format(result.total, 3) + ' ÷ ' + result.entered + ')',
        'Status: ' + el('qa-status').textContent, 'Passing target: 95', el('qa-forecast').textContent].join('\n');
      try {
        await root.navigator.clipboard.writeText(summary);
        if (version === copyVersion) el('qa-copy-status').textContent = 'Summary copied.';
      } catch {
        if (version === copyVersion) el('qa-copy-status').textContent = 'Copy unavailable. You can select the results to copy them.';
      }
    });
    render();
  }
  if (root.document?.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', init);
  else init();
  return { calculate, parseScore, clear };
});
