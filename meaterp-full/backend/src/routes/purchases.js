// src/routes/purchases.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { mvStock } = require('../lib/stock');
const { authMiddleware, adminOrTech } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const purchases = await prisma.purchase.findMany({
      include: { supplier: true, items: { include: { product: true, warehouse: true } } },
      orderBy:  { date: 'desc' }
    });
    res.json(purchases);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const p = await prisma.purchase.findUnique({
      where: { id: req.params.id },
      include: { supplier: true, items: { include: { product: true, warehouse: true } } }
    });
    if (!p) return res.status(404).json({ error: 'Topilmadi' });
    res.json(p);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', adminOrTech, async (req, res) => {
  try {
    const { supplierId, date, notes, items } = req.body;
    if (!items?.length) return res.status(400).json({ error: 'Mahsulotlar kerak' });

    const purchase = await prisma.$transaction(async (tx) => {
      const total  = items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
      const count  = await tx.purchase.count();
      const num    = `PO-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

      const po = await tx.purchase.create({
        data: {
          num,
          supplierId: supplierId || null,
          userId:     req.user.id,
          date:       date ? new Date(date) : new Date(),
          total,
          notes:      notes || null,
          items: {
            create: items.map(i => ({
              productId:   i.productId,
              warehouseId: i.warehouseId,
              qty:         i.qty,
              unitPrice:   i.unitPrice,
              total:       i.qty * i.unitPrice
            }))
          }
        },
        include: { items: true }
      });

      // Ombor kirim
      for (const item of items) {
        await mvStock(tx, item.productId, item.warehouseId, item.qty, item.unitPrice);
      }

      return po;
    });

    res.json(purchase);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', adminOrTech, async (req, res) => {
  try {
    await prisma.purchaseItem.deleteMany({ where: { purchaseId: req.params.id } });
    await prisma.purchase.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
