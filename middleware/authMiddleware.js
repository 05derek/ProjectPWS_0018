const jwt = require('jsonwebtoken');

// Memvalidasi token Bearer sebelum handler yang dilindungi dijalankan.
function authMiddleware(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Token autentikasi wajib disertakan.'
    });
  }

  const token = authorization.slice(7);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { id, email, role }
    next();
  } catch (error) {
    return res.status(401).json({
      message: 'Token tidak valid atau sudah kedaluwarsa.'
    });
  }
}

module.exports = authMiddleware;
