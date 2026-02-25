// src/routes/warehouses.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authMiddleware, adminOrTech } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const whs = await prisma.warehouse.findMany({
      include: { stock: { include: { product: true } } },
      orderBy: { name: 'asc' }
    });
    const result = whs.map(w => ({
      ...w,
      totalValue: w.stock.reduce((s, st) => s + st.qty * st.avgCost, 0),
      positions:  w.stock.filter(st => st.qty > 0).length
    }));
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', adminOrTech, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Nom kerak' });
    const wh = await prisma.warehouse.create({ data: { name } });
    res.json(wh);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/:id', adminOrTech, async (req, res) => {
  try {
    const wh = await prisma.warehouse.update({ where: { id: req.params.id }, data: { name: req.body.name } });
    res.json(wh);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', adminOrTech, async (req, res) => {
  try {
    const hasStock = await prisma.stock.findFirst({ where: { warehouseId: req.params.id, qty: { gt: 0 } } });
    if (hasStock) return res.status(400).json({ error: 'Omborni o\'chirib bo\'lmaydi — mahsulot bor' });
    await prisma.warehouse.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
