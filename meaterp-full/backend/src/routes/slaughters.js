// src/routes/slaughters.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { mvStock } = require('../lib/stock');
const { authMiddleware, adminOrTech } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const slaughters = await prisma.slaughter.findMany({
      include: {
        inputProduct: true,
        inputWh:      true,
        outWh:        true,
        outputs:      { include: { product: true } }
      },
      orderBy: { date: 'desc' }
    });
    res.json(slaughters);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', adminOrTech, async (req, res) => {
  try {
    const { inputProductId, inputWhId, inputQty, inputCost, outWhId, date, notes, outputs } = req.body;

    if (!inputProductId || !outWhId || !inputQty || !outputs?.length)
      return res.status(400).json({ error: 'Barcha maydonlar kerak' });

    const slaughter = await prisma.$transaction(async (tx) => {
      const count = await tx.slaughter.count();
      const num   = `SL-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

      const sl = await tx.slaughter.create({
        data: {
          num,
          userId:        req.user.id,
          inputProductId,
          inputWhId:     inputWhId || null,
          inputQty,
          inputCost:     inputCost || 0,
          outWhId,
          date:          date ? new Date(date) : new Date(),
          notes:         notes || null,
          outputs: {
            create: outputs.map(o => ({ productId: o.productId, qty: o.qty }))
          }
        },
        include: { outputs: { include: { product: true } } }
      });

      // Kiruvchi mahsulotdan chiqarish
      if (inputWhId) {
        await mvStock(tx, inputProductId, inputWhId, -inputQty, 0);
      }

      // Chiquvchi mahsulotlarga kirim (tannarx = umumiy narx / jami chiqish)
      const totalOut = outputs.reduce((s, o) => s + o.qty, 0);
      const cpk      = totalOut > 0 ? inputCost / totalOut : 0;

      for (const o of outputs) {
        await mvStock(tx, o.productId, outWhId, o.qty, cpk);
      }

      return sl;
    });

    res.json(slaughter);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', adminOrTech, async (req, res) => {
  try {
    await prisma.slaughterOut.deleteMany({ where: { slaughterId: req.params.id } });
    await prisma.slaughter.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
