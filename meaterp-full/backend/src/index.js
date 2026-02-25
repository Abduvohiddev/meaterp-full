// src/index.js
require('dotenv').config();
const express = require('express');
const cors    = require('cors');

const authRoutes      = require('./routes/auth');
const productRoutes   = require('./routes/products');
const warehouseRoutes = require('./routes/warehouses');
const dealerRoutes    = require('./routes/dealers');
const supplierRoutes  = require('./routes/suppliers');
const customerRoutes  = require('./routes/customers');
const purchaseRoutes  = require('./routes/purchases');
const slaughterRoutes = require('./routes/slaughters');
const bomRoutes       = require('./routes/boms');
const batchRoutes     = require('./routes/batches');
const transferRoutes  = require('./routes/transfers');
const invoiceRoutes   = require('./routes/invoices');
const paymentRoutes   = require('./routes/payments');
const inventoryRoutes = require('./routes/inventory');
const reportRoutes    = require('./routes/reports');
const userRoutes      = require('./routes/users');
const settingRoutes   = require('./routes/settings');
const dashRoutes      = require('./routes/dashboard');

const app  = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ──────────────────────────────────
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || '*',
    'http://localhost:3000',
    'http://localhost:5500',
    'http://127.0.0.1:5500'
  ],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Health check ────────────────────────────────
app.get('/', (req, res) => {
  res.json({ status: 'ok', app: 'MeatERP API', version: '1.0.0', time: new Date() });
});

// ── Routes ──────────────────────────────────────
app.use('/api/auth',       authRoutes);
app.use('/api/products',   productRoutes);
app.use('/api/warehouses', warehouseRoutes);
app.use('/api/dealers',    dealerRoutes);
app.use('/api/suppliers',  supplierRoutes);
app.use('/api/customers',  customerRoutes);
app.use('/api/purchases',  purchaseRoutes);
app.use('/api/slaughters', slaughterRoutes);
app.use('/api/boms',       bomRoutes);
app.use('/api/batches',    batchRoutes);
app.use('/api/transfers',  transferRoutes);
app.use('/api/invoices',   invoiceRoutes);
app.use('/api/payments',   paymentRoutes);
app.use('/api/inventory',  inventoryRoutes);
app.use('/api/reports',    reportRoutes);
app.use('/api/users',      userRoutes);
app.use('/api/settings',   settingRoutes);
app.use('/api/dashboard',  dashRoutes);

// ── Error handler ────────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Server xatosi' });
});

app.listen(PORT, () => {
  console.log(`✅ MeatERP API ishga tushdi: http://localhost:${PORT}`);
});
