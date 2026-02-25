// src/routes/payments.js
const router  = require('express').Router();
const prisma  = require('../lib/prisma');
const { calcCustomerDebt } = require('../lib/stock');
const { notifyPayment }    = require('../lib/telegram');
const { authMiddleware }   = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/payments
router.get('/', async (req, res) => {
  try {
    const { customerId } = req.query;
    const where = {};
    if (customerId) where.customerId = customerId;

    const payments = await prisma.payment.findMany({
      where,
      include: { customer: true, invoice: true },
      orderBy:  { date: 'desc' }
    });
    res.json(payments);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/payments
router.post('/', async (req, res) => {
  try {
    const { customerId, invoiceId, amount, method, note, date } = req.body;
    if (!customerId || !amount || amount <= 0)
      return res.status(400).json({ error: 'Mijoz va summa kerak' });

    const payment = await prisma.payment.create({
      data: {
        customerId,
        invoiceId: invoiceId || null,
        userId:    req.user.id,
        amount:    parseFloat(amount),
        method:    method || 'CASH',
        note:      note || null,
        date:      date ? new Date(date) : new Date()
      },
      include: { customer: true }
    });

    // Qolgan qarzni hisoblash va Telegram xabari
    const remainDebt = await calcCustomerDebt(customerId);
    if (payment.customer?.tgChatId) {
      notifyPayment(payment.customer, payment, remainDebt).catch(console.warn);
    }

    res.json({ ...payment, remainDebt });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/payments/:id
router.delete('/:id', async (req, res) => {
  try {
    await prisma.payment.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/payments/debt/:customerId  — mijoz qarzi
router.get('/debt/:customerId', async (req, res) => {
  try {
    const debt = await calcCustomerDebt(req.params.customerId);
    res.json({ customerId: req.params.customerId, debt });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/payments/remind/:customerId  — qarz eslatmasi yuborish
router.post('/remind/:customerId', async (req, res) => {
  try {
    const { sendDebtReminder } = require('../lib/telegram');
    const customer = await prisma.customer.findUnique({ where: { id: req.params.customerId } });
    if (!customer) return res.status(404).json({ error: 'Mijoz topilmadi' });
    const debt = await calcCustomerDebt(req.params.customerId);
    const ok   = await sendDebtReminder(customer, debt);
    res.json({ ok, debt });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
