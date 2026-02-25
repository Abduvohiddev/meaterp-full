// src/middleware/auth.js
const jwt    = require('jsonwebtoken');
const prisma = require('../lib/prisma');

const ROLE_PAGES = {
  ADMIN:     ['all'],
  TECHNOLOG: ['products','warehouses','purchases','slaughters','boms','batches','transfers','inventory'],
  SALES:     ['customers','dealers','invoices','payments','reports','inventory'],
  CEO:       ['dashboard','reports','inventory'],
};

// JWT token tekshirish
async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token kerak' });
    }
    const token   = header.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) return res.status(401).json({ error: 'Foydalanuvchi topilmadi' });
    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Token noto\'g\'ri yoki muddati o\'tgan' });
  }
}

// Rol tekshirish
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ error: 'Ruxsat yo\'q' });
    }
    next();
  };
}

// Admin yoki texnolog
const adminOrTech = requireRole('ADMIN', 'TECHNOLOG');
const adminOnly   = requireRole('ADMIN');

module.exports = { authMiddleware, requireRole, adminOnly, adminOrTech };
