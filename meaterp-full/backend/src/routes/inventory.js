// src/routes/inventory.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/inventory?warehouseId=xxx
router.get('/', async (req, res) => {
  try {
    const { warehouseId } = req.query;
    const where = {};
    if (warehouseId) where.warehouseId = warehouseId;

    const stock = await prisma.stock.findMany({
      where,
      include: { product: true, warehouse: true },
      orderBy: [{ product: { cat: 'asc' } }, { product: { name: 'asc' } }]
    });

    const totalValue = stock.reduce((s, st) => s + st.qty * st.avgCost, 0);
    const lowStock   = stock.filter(st => st.qty < (st.product.minStock || 0) && st.product.minStock > 0).length;

    res.json({ stock, totalValue, lowStock, positions: stock.filter(s => s.qty > 0).length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/inventory/adjust  — qoldiqni tuzatish
router.post('/adjust', async (req, res) => {
  try {
    const { productId, warehouseId, newQty, note } = req.body;
    const existing = await prisma.stock.findUnique({
      where: { productId_warehouseId: { productId, warehouseId } }
    });

    const oldQty = existing?.qty || 0;

    await prisma.stock.upsert({
      where: { productId_warehouseId: { productId, warehouseId } },
      update: { qty: newQty },
      create: { productId, warehouseId, qty: newQty, avgCost: 0 }
    });

    await prisma.inventoryCheck.create({
      data: {
        productId, warehouseId,
        userId:  req.user.id,
        oldQty,
        newQty,
        diff:    newQty - oldQty,
        note:    note || null,
        date:    new Date()
      }
    });

    res.json({ ok: true, oldQty, newQty, diff: newQty - oldQty });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/inventory/mass-adjust
router.post('/mass-adjust', async (req, res) => {
  try {
    const { adjustments, note } = req.body; // [{productId, warehouseId, newQty}]
    let count = 0;

    for (const adj of adjustments) {
      const existing = await prisma.stock.findUnique({
        where: { productId_warehouseId: { productId: adj.productId, warehouseId: adj.warehouseId } }
      });
      const oldQty = existing?.qty || 0;

      await prisma.stock.upsert({
        where: { productId_warehouseId: { productId: adj.productId, warehouseId: adj.warehouseId } },
        update: { qty: adj.newQty },
        create: { productId: adj.productId, warehouseId: adj.warehouseId, qty: adj.newQty, avgCost: 0 }
      });

      await prisma.inventoryCheck.create({
        data: {
          productId: adj.productId,
          warehouseId: adj.warehouseId,
          userId:  req.user.id,
          oldQty,
          newQty:  adj.newQty,
          diff:    adj.newQty - oldQty,
          note:    note || null,
          date:    new Date()
        }
      });
      count++;
    }

    res.json({ ok: true, count });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
