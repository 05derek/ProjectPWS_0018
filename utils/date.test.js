const { test } = require('node:test');
const assert = require('node:assert');
const { toDateOnly, selisihHari } = require('./date');

test('toDateOnly memformat tanggal menjadi YYYY-MM-DD', () => {
  assert.strictEqual(toDateOnly(new Date(2026, 11, 25)), '2026-12-25');
  assert.strictEqual(toDateOnly(new Date(2026, 0, 5)), '2026-01-05');
});

test('selisihHari menghitung selisih hari antara dua tanggal', () => {
  assert.strictEqual(selisihHari('2026-12-20', '2026-12-25'), 5);
  assert.strictEqual(selisihHari('2026-12-25', '2026-12-25'), 0);
});
