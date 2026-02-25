// src/routes/invoices.js
const router  = require('express').Router();
const prisma  = require('../lib/prisma');
const { mvStock, nextNum } = require('../lib/stock');
const { notifySale }       = require('../lib/telegram');
const { authMiddleware }   = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/invoices
router.get('/', async (req, res) => {
  try {
    const { q, from, to, customerId, payType } = req.query;
    const where = {};
    if (payType) where.payType = payType;
    if (customerId) where.customerId = customerId;
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to)   where.date.lte = new Date(to + 'T23:59:59Z');
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        customer: { include: { dealer: true } },
        items:    { include: { product: true } },
        payments: true
      },
      orderBy: { date: 'desc' }
    });

    // Har bir fakturaga qarz qoldig'ini qo'shish
    const result = invoices.map(inv => {
      const paid = inv.payments.reduce((s, p) => s + p.amount, 0);
      return { ...inv, paidAmount: paid, debtAmount: Math.max(0, inv.total - paid) };
    });

    res.json(result);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/invoices/:id
router.get('/:id', async (req, res) => {
  try {
    const inv = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: {
        customer: { include: { dealer: true } },
        warehouse: true,
        items:    { include: { product: true } },
        payments: true,
        user:     true
      }
    });
    if (!inv) return res.status(404).json({ error: 'Topilmadi' });
    const paid = inv.payments.reduce((s, p) => s + p.amount, 0);
    res.json({ ...inv, paidAmount: paid, debtAmount: Math.max(0, inv.total - paid) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/invoices  — yangi sotuv
router.post('/', async (req, res) => {
  try {
    const { customerId, warehouseId, payType, date, notes, items } = req.body;

    if (!warehouseId || !items?.length)
      return res.status(400).json({ error: 'Ombor va mahsulotlar kerak' });

    // Transaction ichida hamma ishni qilish
    const invoice = await prisma.$transaction(async (tx) => {
      // Har bir mahsulotning tannarxini olish va ombor qoldiqdan chiqarish
      const processedItems = [];
      let totalRevenue = 0;
      let totalCost    = 0;

      for (const item of items) {
        if (!item.productId || !item.qty || !item.unitPrice)
          throw new Error('Noto\'g\'ri mahsulot ma\'lumoti');

        // Ombordagi mavjud qoldiq va tannarx
        const stock = await tx.stock.findUnique({
          where: { productId_warehouseId: { productId: item.productId, warehouseId } }
        });

        const unitCost = stock?.avgCost || 0;
        const itemTotal  = item.qty * item.unitPrice;
        const itemCost   = item.qty * unitCost;
        const itemProfit = itemTotal - itemCost;

        processedItems.push({
          productId: item.productId,
          qty:       item.qty,
          unitPrice: item.unitPrice,
          unitCost,
          total:     itemTotal,
          profit:    itemProfit
        });

        totalRevenue += itemTotal;
        totalCost    += itemCost;

        // Ombordan chiqarish
        await mvStock(tx, item.productId, warehouseId, -item.qty, unitCost);
      }

      // Faktura raqami
      const count = await tx.invoice.count();
      const num   = `INV-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;

      // Faktura yaratish
      const inv = await tx.invoice.create({
        data: {
          num,
          customerId:  customerId || null,
          userId:      req.user.id,
          warehouseId,
          payType:     payType || 'CASH',
          total:       totalRevenue,
          cost:        totalCost,
          date:        date ? new Date(date) : new Date(),
          notes:       notes || null,
          items: {
            create: processedItems
          }
        },
        include: {
          customer: true,
          items:    { include: { product: true } }
        }
      });

      return inv;
    });

    // Nasiya bo'lsa Telegram orqali xabar yuborish
    if (payType === 'CREDIT' && customerId && invoice.customer) {
      notifySale(invoice.customer, invoice).catch(console.warn);
    }

    res.json(invoice);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/invoices/:id
router.delete('/:id', async (req, res) => {
  try {
    // Avval mavjud to'lovlarni o'chirish
    await prisma.payment.deleteMany({ where: { invoiceId: req.params.id } });
    // Keyin faktura + items (cascade)
    await prisma.invoice.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
