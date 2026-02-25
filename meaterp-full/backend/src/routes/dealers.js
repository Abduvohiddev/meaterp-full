// src/routes/dealers.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authMiddleware, adminOnly } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const dealers = await prisma.dealer.findMany({
      include: { customers: true },
      orderBy: { name: 'asc' }
    });
    const result = await Promise.all(dealers.map(async d => {
      const custIds = d.customers.map(c => c.id);
      const invoices = await prisma.invoice.findMany({ where: { customerId: { in: custIds } } });
      return { ...d, totalSales: invoices.reduce((s, i) => s + i.total, 0), customersCount: d.customers.length };
    }));
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', adminOnly, async (req, res) => {
  try {
    const { name, phone, region, commission, notes } = req.body;
    if (!name) return res.status(400).json({ error: 'Nom kerak' });
    const d = await prisma.dealer.create({ data: { name, phone, region, commission: commission || 0, notes } });
    res.json(d);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/:id', adminOnly, async (req, res) => {
  try {
    const { name, phone, region, commission, notes } = req.body;
    const d = await prisma.dealer.update({ where: { id: req.params.id }, data: { name, phone, region, commission, notes } });
    res.json(d);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', adminOnly, async (req, res) => {
  try {
    await prisma.dealer.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
