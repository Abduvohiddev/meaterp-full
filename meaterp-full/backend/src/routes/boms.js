// src/routes/boms.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authMiddleware, adminOrTech } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const boms = await prisma.bom.findMany({
      include: { product: true, items: { include: { input: true } } },
      orderBy: { name: 'asc' }
    });
    res.json(boms);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', adminOrTech, async (req, res) => {
  try {
    const { name, productId, items } = req.body;
    if (!name || !productId || !items?.length)
      return res.status(400).json({ error: 'Nom, mahsulot va ingrediyentlar kerak' });

    // Agar ushbu mahsulot uchun BOM mavjud bo'lsa, eski itemlarni o'chirish
    const existing = await prisma.bom.findUnique({ where: { productId } });
    if (existing) {
      await prisma.bomItem.deleteMany({ where: { bomId: existing.id } });
      const updated = await prisma.bom.update({
        where: { id: existing.id },
        data: { name, items: { create: items.map(i => ({ inputId: i.inputId, qty: i.qty })) } },
        include: { product: true, items: { include: { input: true } } }
      });
      return res.json(updated);
    }

    const bom = await prisma.bom.create({
      data: { name, productId, items: { create: items.map(i => ({ inputId: i.inputId, qty: i.qty })) } },
      include: { product: true, items: { include: { input: true } } }
    });
    res.json(bom);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/:id', adminOrTech, async (req, res) => {
  try {
    const { name, items } = req.body;
    await prisma.bomItem.deleteMany({ where: { bomId: req.params.id } });
    const bom = await prisma.bom.update({
      where: { id: req.params.id },
      data: { name, items: { create: items.map(i => ({ inputId: i.inputId, qty: i.qty })) } },
      include: { product: true, items: { include: { input: true } } }
    });
    res.json(bom);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', adminOrTech, async (req, res) => {
  try {
    await prisma.bomItem.deleteMany({ where: { bomId: req.params.id } });
    await prisma.bom.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
