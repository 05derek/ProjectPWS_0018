// Helper paginasi standar untuk endpoint daftar.
// Mendukung query `page` (default 1) dan `limit` (default 10, maksimal 100).

function getPagination(query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function paginateResponse(rows, count, page, limit) {
  return {
    data: rows,
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit)
    }
  };
}

module.exports = { getPagination, paginateResponse };
