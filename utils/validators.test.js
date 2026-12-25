const { test } = require('node:test');
const assert = require('node:assert');
const { isValidEmail, isValidPassword, isValidRole } = require('./validators');

test('isValidEmail menerima email yang valid', () => {
  assert.strictEqual(isValidEmail('admin@perpus.ac.id'), true);
  assert.strictEqual(isValidEmail('anggota@student.ac.id'), true);
});

test('isValidEmail menolak email yang tidak valid', () => {
  assert.strictEqual(isValidEmail('bukan-email'), false);
  assert.strictEqual(isValidEmail(''), false);
  assert.strictEqual(isValidEmail(null), false);
  assert.strictEqual(isValidEmail(123), false);
});

test('isValidPassword mensyaratkan minimal 6 karakter', () => {
  assert.strictEqual(isValidPassword('rahasia123'), true);
  assert.strictEqual(isValidPassword('12345'), false);
  assert.strictEqual(isValidPassword(''), false);
});

test('isValidRole hanya menerima ADMIN atau ANGGOTA', () => {
  assert.strictEqual(isValidRole('ADMIN'), true);
  assert.strictEqual(isValidRole('ANGGOTA'), true);
  assert.strictEqual(isValidRole('SUPERADMIN'), false);
});
