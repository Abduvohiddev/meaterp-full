// src/routes/customers.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { calcCustomerDebt } = require('../lib/stock');
const { authMiddleware }   = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const customers = await prisma.customer.findMany({
      include: { dealer: true, invoices: true, payments: true },
      orderBy: { name: 'asc' }
    });
    const result = customers.map(c => {
      const billed = c.invoices.filter(i => i.payType === 'CREDIT').reduce((s, i) => s + i.total, 0);
      const paid   = c.payments.reduce((s, p) => s + p.amount, 0);
      return { ...c, debt: Math.max(0, billed - paid), invoicesCount: c.invoices.length };
    });
    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', async (req, res) => {
  try {
    const { name, phone, address, tgChatId, dealerId } = req.body;
    if (!name) return res.status(400).json({ error: 'Nom kerak' });
    const c = await prisma.customer.create({
      data: { name, phone, address, tgChatId: tgChatId || null, dealerId: dealerId || null }
    });
    res.json(c);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, phone, address, tgChatId, dealerId } = req.body;
    const c = await prisma.customer.update({
      where: { id: req.params.id },
      data: { name, phone, address, tgChatId: tgChatId || null, dealerId: dealerId || null }
    });
    res.json(c);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.customer.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
