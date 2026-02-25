// src/routes/suppliers.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authMiddleware, adminOrTech } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const suppliers = await prisma.supplier.findMany({
      include: { purchases: true },
      orderBy: { name: 'asc' }
    });
    res.json(suppliers.map(s => ({
      ...s,
      purchasesCount: s.purchases.length,
      totalPurchased: s.purchases.reduce((sum, p) => sum + p.total, 0)
    })));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', adminOrTech, async (req, res) => {
  try {
    const { name, phone, address, inn } = req.body;
    if (!name) return res.status(400).json({ error: 'Nom kerak' });
    const s = await prisma.supplier.create({ data: { name, phone, address, inn } });
    res.json(s);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/:id', adminOrTech, async (req, res) => {
  try {
    const s = await prisma.supplier.update({ where: { id: req.params.id }, data: req.body });
    res.json(s);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', adminOrTech, async (req, res) => {
  try {
    await prisma.supplier.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
