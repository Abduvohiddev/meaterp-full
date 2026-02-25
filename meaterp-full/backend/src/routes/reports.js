// src/routes/reports.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { totalDebt, calcCustomerDebt } = require('../lib/stock');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/reports/sales?from=2025-01-01&to=2025-12-31
router.get('/sales', async (req, res) => {
  try {
    const { from, to } = req.query;
    const where = {};
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to)   where.date.lte = new Date(to + 'T23:59:59Z');
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: { customer: { include: { dealer: true } }, items: { include: { product: true } } }
    });

    const totalRev    = invoices.reduce((s, i) => s + i.total, 0);
    const totalCostV  = invoices.reduce((s, i) => s + i.cost, 0);
    const totalProfit = totalRev - totalCostV;
    const margin      = totalRev > 0 ? Math.round(totalProfit / totalRev * 100) : 0;

    // Mahsulot bo'yicha
    const byProduct = {};
    invoices.forEach(inv => {
      inv.items.forEach(item => {
        if (!byProduct[item.productId]) {
          byProduct[item.productId] = { product: item.product, qty: 0, revenue: 0, cost: 0, profit: 0 };
        }
        byProduct[item.productId].qty     += item.qty;
        byProduct[item.productId].revenue += item.total;
        byProduct[item.productId].cost    += item.qty * item.unitCost;
        byProduct[item.productId].profit  += item.profit;
      });
    });

    // Kunlik
    const byDay = {};
    invoices.forEach(inv => {
      const day = inv.date.toISOString().slice(0, 10);
      if (!byDay[day]) byDay[day] = { revenue: 0, profit: 0, count: 0 };
      byDay[day].revenue += inv.total;
      byDay[day].profit  += inv.total - inv.cost;
      byDay[day].count++;
    });

    // Oylik
    const byMonth = {};
    invoices.forEach(inv => {
      const month = inv.date.toISOString().slice(0, 7);
      if (!byMonth[month]) byMonth[month] = { revenue: 0, profit: 0, count: 0 };
      byMonth[month].revenue += inv.total;
      byMonth[month].profit  += inv.total - inv.cost;
      byMonth[month].count++;
    });

    res.json({
      summary: { totalRev, totalCostV, totalProfit, margin, invoicesCount: invoices.length },
      byProduct: Object.values(byProduct).sort((a, b) => b.revenue - a.revenue),
      byDay:   Object.entries(byDay).sort((a, b) => a[0].localeCompare(b[0])).map(([date, d]) => ({ date, ...d })),
      byMonth: Object.entries(byMonth).sort((a, b) => a[0].localeCompare(b[0])).map(([month, d]) => ({ month, ...d }))
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/reports/debts  — barcha qarzdorlar
router.get('/debts', async (req, res) => {
  try {
    const customers = await prisma.customer.findMany({
      include: { dealer: true, invoices: true, payments: true }
    });

    const debtors = customers.map(c => {
      const billed = c.invoices.filter(i => i.payType === 'CREDIT').reduce((s, i) => s + i.total, 0);
      const paid   = c.payments.reduce((s, p) => s + p.amount, 0);
      return { ...c, debt: Math.max(0, billed - paid), billed, paid };
    }).filter(c => c.debt > 0).sort((a, b) => b.debt - a.debt);

    const total = debtors.reduce((s, c) => s + c.debt, 0);
    res.json({ debtors, total });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/reports/stock  — qoldiqlar hisoboti
router.get('/stock', async (req, res) => {
  try {
    const { warehouseId } = req.query;
    const where = {};
    if (warehouseId) where.warehouseId = warehouseId;

    const stock = await prisma.stock.findMany({
      where,
      include: { product: true, warehouse: true }
    });

    const totalValue = stock.reduce((s, st) => s + st.qty * st.avgCost, 0);
    const low = stock.filter(st => st.qty < (st.product.minStock || 0) && st.product.minStock > 0);

    res.json({ stock, totalValue, lowStock: low });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
