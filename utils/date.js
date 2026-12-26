// Helper tanggal untuk format DATEONLY dan selisih hari.

function toDateOnly(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function selisihHari(dateFrom, dateTo) {
  const a = new Date(dateFrom);
  const b = new Date(dateTo);
  return Math.ceil((b - a) / (1000 * 60 * 60 * 24));
}

module.exports = { toDateOnly, selisihHari };
