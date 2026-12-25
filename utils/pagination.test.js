const { test } = require('node:test');
const assert = require('node:assert');
const { getPagination, paginateResponse } = require('./pagination');

test('getPagination mengembalikan default page=1 dan limit=10', () => {
  const { page, limit, offset } = getPagination({});
  assert.strictEqual(page, 1);
  assert.strictEqual(limit, 10);
  assert.strictEqual(offset, 0);
});

test('getPagination membaca page dan limit dari query', () => {
  const { page, limit, offset } = getPagination({ page: '3', limit: '20' });
  assert.strictEqual(page, 3);
  assert.strictEqual(limit, 20);
  assert.strictEqual(offset, 40);
});

test('getPagination membatasi limit maksimal 100', () => {
  const { limit } = getPagination({ limit: '500' });
  assert.strictEqual(limit, 100);
});

test('getPagination menormalkan nilai negatif menjadi minimum', () => {
  const { page, limit } = getPagination({ page: '-2', limit: '-5' });
  assert.strictEqual(page, 1);
  assert.strictEqual(limit, 1);
});

test('paginateResponse menghitung totalPages dengan benar', () => {
  const result = paginateResponse([{ id: 1 }, { id: 2 }, { id: 3 }], 25, 1, 10);
  assert.deepStrictEqual(result.pagination, {
    page: 1,
    limit: 10,
    total: 25,
    totalPages: 3
  });
});
