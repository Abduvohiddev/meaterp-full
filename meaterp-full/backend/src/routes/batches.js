// src/routes/batches.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { mvStock } = require('../lib/stock');
const { authMiddleware, adminOrTech } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const batches = await prisma.batch.findMany({
      include: { items: { include: { product: true, warehouse: true } }, bom: true },
      orderBy: { date: 'desc' }
    });
    res.json(batches);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Yangi partiya yaratish
router.post('/', adminOrTech, async (req, res) => {
  try {
    const { mode, date, notes, bomItems, manualItems } = req.body;
    // bomItems: [{productId, warehouseId, planned}]
    // manualItems: {inputs:[...], outputs:[...]}

    const count = await prisma.batch.count();
    const num   = `BATCH-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

    let createItems = [];
    if (mode === 'BOM') {
      createItems = (bomItems || []).map(i => ({
        productId:   i.productId,
        warehouseId: i.warehouseId,
        isOutput:    true,
        planned:     i.planned,
        actual:      0,
        unitCost:    0
      }));
    } else {
      const ins  = (manualItems?.inputs  || []).map(i => ({ ...i, isOutput: false }));
      const outs = (manualItems?.outputs || []).map(i => ({ ...i, isOutput: true, actual: 0 }));
      createItems = [...ins, ...outs];
    }

    const batch = await prisma.batch.create({
      data: {
        num,
        userId:    req.user.id,
        mode:      mode || 'BOM',
        status:    'PLANNED',
        totalCost: 0,
        date:      date ? new Date(date) : new Date(),
        notes:     notes || null,
        items: { create: createItems.map(i => ({
          productId:   i.productId,
          warehouseId: i.warehouseId,
          isOutput:    i.isOutput,
          planned:     i.planned || 0,
          actual:      i.actual || 0,
          unitCost:    i.unitCost || 0
        })) }
      },
      include: { items: { include: { product: true, warehouse: true } } }
    });

    res.json(batch);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Partiyani bajarish
router.post('/:id/execute', adminOrTech, async (req, res) => {
  try {
    const batch = await prisma.batch.findUnique({
      where: { id: req.params.id },
      include: { items: { include: { product: true, warehouse: true } } }
    });
    if (!batch) return res.status(404).json({ error: 'Topilmadi' });
    if (batch.status === 'COMPLETED') return res.status(400).json({ error: 'Allaqachon bajarilgan' });

    const outputs = batch.items.filter(i => i.isOutput);
    const inputs  = batch.items.filter(i => !i.isOutput);

    const result = await prisma.$transaction(async (tx) => {
      let totalCost = 0;

      if (batch.mode === 'BOM') {
        // BOM bo'yicha: har bir tayyor mahsulot uchun retseptdan ingrediyentlarni sarflash
        for (const out of outputs) {
          const bom = await tx.bom.findUnique({
            where: { productId: out.productId },
            include: { items: true }
          });
          if (!bom) throw new Error(`${out.product.name} uchun retsept topilmadi`);

          let itemCost = 0;
          for (const bi of bom.items) {
            const needed = bi.qty * out.planned;
            // Barcha omborlardan kerakli miqdorni chiqarish
            const stocks = await tx.stock.findMany({
              where: { productId: bi.inputId, qty: { gt: 0 } },
              orderBy: { avgCost: 'asc' }
            });

            let remaining = needed;
            for (const s of stocks) {
              if (remaining <= 0) break;
              const take = Math.min(remaining, s.qty);
              itemCost += take * s.avgCost;
              await mvStock(tx, bi.inputId, s.warehouseId, -take, s.avgCost);
              remaining -= take;
            }
            if (remaining > 0.001) throw new Error(`${bi.inputId} uchun yetarli xom ashyo yo'q`);
          }

          const unitCost = out.planned > 0 ? itemCost / out.planned : 0;
          totalCost += itemCost;

          await tx.batchItem.update({
            where: { id: out.id },
            data: { actual: out.planned, unitCost }
          });
          await mvStock(tx, out.productId, out.warehouseId, out.planned, unitCost);
        }
      } else {
        // Qo'lda: kiritilgan xom ashyoni sarflash
        for (const inp of inputs) {
          const s = await tx.stock.findUnique({
            where: { productId_warehouseId: { productId: inp.productId, warehouseId: inp.warehouseId } }
          });
          const uc = s?.avgCost || 0;
          totalCost += inp.planned * uc;
          await tx.batchItem.update({ where: { id: inp.id }, data: { actual: inp.planned, unitCost: uc } });
          await mvStock(tx, inp.productId, inp.warehouseId, -inp.planned, uc);
        }

        const totalPlanned = outputs.reduce((s, o) => s + o.planned, 0);
        const ucOut = totalPlanned > 0 ? totalCost / totalPlanned : 0;

        for (const out of outputs) {
          await tx.batchItem.update({ where: { id: out.id }, data: { actual: out.planned, unitCost: ucOut } });
          await mvStock(tx, out.productId, out.warehouseId, out.planned, ucOut);
        }
      }

      return tx.batch.update({
        where: { id: batch.id },
        data: { status: 'COMPLETED', totalCost },
        include: { items: { include: { product: true, warehouse: true } } }
      });
    });

    res.json(result);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.delete('/:id', adminOrTech, async (req, res) => {
  try {
    const b = await prisma.batch.findUnique({ where: { id: req.params.id } });
    if (b?.status === 'COMPLETED') return res.status(400).json({ error: 'Bajarilgan partiyani o\'chirib bo\'lmaydi' });
    await prisma.batchItem.deleteMany({ where: { batchId: req.params.id } });
    await prisma.batch.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
