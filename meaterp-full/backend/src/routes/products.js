// src/routes/products.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authMiddleware, adminOrTech } = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/products
router.get('/', async (req, res) => {
  try {
    const { cat, q } = req.query;
    const where = {};
    if (cat) where.cat = cat;
    if (q)   where.name = { contains: q, mode: 'insensitive' };

    const products = await prisma.product.findMany({
      where,
      include: {
        stock: { include: { warehouse: true } }
      },
      orderBy: { name: 'asc' }
    });

    // Jami qoldiq qo'shish
    const result = products.map(p => ({
      ...p,
      totalQty: p.stock.reduce((s, st) => s + st.qty, 0)
    }));

    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const p = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { stock: { include: { warehouse: true } } }
    });
    if (!p) return res.status(404).json({ error: 'Topilmadi' });
    res.json({ ...p, totalQty: p.stock.reduce((s, st) => s + st.qty, 0) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/products
router.post('/', adminOrTech, async (req, res) => {
  try {
    const { name, cat, unit, cost, price, minStock } = req.body;
    if (!name || !cat) return res.status(400).json({ error: 'Nomi va kategoriya kerak' });
    const p = await prisma.product.create({
      data: { name, cat, unit: unit || 'KG', cost: cost || 0, price: price || 0, minStock: minStock || 0 }
    });
    res.json(p);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/products/:id
router.put('/:id', adminOrTech, async (req, res) => {
  try {
    const { name, cat, unit, cost, price, minStock } = req.body;
    const p = await prisma.product.update({
      where: { id: req.params.id },
      data: { name, cat, unit, cost, price, minStock }
    });
    res.json(p);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/products/:id
router.delete('/:id', adminOrTech, async (req, res) => {
  try {
    const stock = await prisma.stock.findFirst({
      where: { productId: req.params.id, qty: { gt: 0 } }
    });
    if (stock) return res.status(400).json({ error: 'Omborida qoldiq bor, o\'chirib bo\'lmaydi' });
    await prisma.product.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
