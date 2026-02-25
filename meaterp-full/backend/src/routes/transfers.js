// src/routes/transfers.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { mvStock } = require('../lib/stock');
const { authMiddleware, adminOrTech } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const transfers = await prisma.transfer.findMany({
      include: { fromWh: true, toWh: true, items: { include: { product: true } } },
      orderBy: { date: 'desc' }
    });
    res.json(transfers);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', adminOrTech, async (req, res) => {
  try {
    const { fromWhId, toWhId, date, notes, items } = req.body;
    if (!fromWhId || !toWhId || fromWhId === toWhId)
      return res.status(400).json({ error: 'Ikki xil ombor kerak' });
    if (!items?.length) return res.status(400).json({ error: 'Mahsulotlar kerak' });

    const count = await prisma.transfer.count();
    const num   = `TR-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

    const tr = await prisma.transfer.create({
      data: {
        num, fromWhId, toWhId, userId: req.user.id,
        status: 'PENDING',
        date:   date ? new Date(date) : new Date(),
        notes:  notes || null,
        items: { create: items.map(i => ({ productId: i.productId, qty: i.qty })) }
      },
      include: { fromWh: true, toWh: true, items: { include: { product: true } } }
    });
    res.json(tr);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/:id/execute', adminOrTech, async (req, res) => {
  try {
    const tr = await prisma.transfer.findUnique({
      where: { id: req.params.id },
      include: { items: true }
    });
    if (!tr || tr.status !== 'PENDING') return res.status(400).json({ error: 'Amalga oshirib bo\'lmaydi' });

    await prisma.$transaction(async (tx) => {
      for (const item of tr.items) {
        const s = await tx.stock.findUnique({
          where: { productId_warehouseId: { productId: item.productId, warehouseId: tr.fromWhId } }
        });
        const uc = s?.avgCost || 0;
        await mvStock(tx, item.productId, tr.fromWhId, -item.qty, uc);
        await mvStock(tx, item.productId, tr.toWhId, item.qty, uc);
      }
      await tx.transfer.update({ where: { id: tr.id }, data: { status: 'COMPLETED' } });
    });

    const updated = await prisma.transfer.findUnique({
      where: { id: tr.id },
      include: { fromWh: true, toWh: true, items: { include: { product: true } } }
    });
    res.json(updated);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', adminOrTech, async (req, res) => {
  try {
    const tr = await prisma.transfer.findUnique({ where: { id: req.params.id } });
    if (tr?.status === 'COMPLETED') return res.status(400).json({ error: 'O\'chirib bo\'lmaydi' });
    await prisma.transferItem.deleteMany({ where: { transferId: req.params.id } });
    await prisma.transfer.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
