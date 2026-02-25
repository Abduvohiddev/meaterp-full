// src/routes/dashboard.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const ym = new Date().toISOString().slice(0, 7); // 2025-02

    // Oylik sotuvlar
    const monthStart = new Date(ym + '-01');
    const monthEnd   = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0, 23, 59, 59);

    const [monthInvoices, allInvoices, stock, customers, payments] = await Promise.all([
      prisma.invoice.findMany({ where: { date: { gte: monthStart, lte: monthEnd } } }),
      prisma.invoice.findMany(),
      prisma.stock.findMany({ include: { product: true } }),
      prisma.customer.findMany({ include: { invoices: true, payments: true } }),
      prisma.payment.findMany()
    ]);

    const mRev    = monthInvoices.reduce((s, i) => s + i.total, 0);
    const mCost   = monthInvoices.reduce((s, i) => s + i.cost, 0);
    const mProfit = mRev - mCost;
    const mMargin = mRev > 0 ? Math.round(mProfit / mRev * 100) : 0;

    const stVal = stock.reduce((s, st) => s + st.qty * st.avgCost, 0);

    // Qarzdorlik
    const debtors = customers.map(c => {
      const billed = c.invoices.filter(i => i.payType === 'CREDIT').reduce((s, i) => s + i.total, 0);
      const paid   = c.payments.reduce((s, p) => s + p.amount, 0);
      return { id: c.id, name: c.name, debt: Math.max(0, billed - paid) };
    }).filter(c => c.debt > 0);

    const totalDebtAmt = debtors.reduce((s, c) => s + c.debt, 0);

    // Kam qoldiq
    const lowStock = stock.filter(st => st.qty < (st.product.minStock || 0) && st.product.minStock > 0);

    // So'nggi sotuvlar
    const recentSales = await prisma.invoice.findMany({
      take: 5,
      orderBy: { date: 'desc' },
      include: { customer: true }
    });

    res.json({
      stats: {
        monthRevenue: mRev,
        monthProfit:  mProfit,
        monthMargin:  mMargin,
        monthInvoices: monthInvoices.length,
        stockValue:   stVal,
        totalDebt:    totalDebtAmt,
        debtorsCount: debtors.length
      },
      recentSales,
      topDebtors:   debtors.sort((a, b) => b.debt - a.debt).slice(0, 5),
      lowStock:     lowStock.slice(0, 5)
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
