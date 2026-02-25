// src/lib/stock.js
// Ombor qoldiqlarini boshqaruvchi yordamchi funksiyalar

const prisma = require('./prisma');

/**
 * Ombordagi qoldiqni o'zgartirish (UPSERT)
 * delta > 0: kirim, delta < 0: chiqim
 */
async function mvStock(tx, productId, warehouseId, delta, cost = 0) {
  const existing = await tx.stock.findUnique({
    where: { productId_warehouseId: { productId, warehouseId } }
  });

  if (!existing) {
    // Yangi yozuv yaratish
    await tx.stock.create({
      data: {
        productId,
        warehouseId,
        qty: Math.max(0, delta),
        avgCost: delta > 0 ? cost : 0
      }
    });
    return;
  }

  let newQty, newAvgCost;

  if (delta > 0) {
    // Kirim: weighted average cost hisoblash
    newQty = existing.qty + delta;
    newAvgCost = newQty > 0
      ? (existing.qty * existing.avgCost + delta * cost) / newQty
      : cost;
  } else {
    // Chiqim
    newQty = Math.max(0, existing.qty + delta);
    newAvgCost = existing.avgCost; // Tannarx o'zgarmaydi
  }

  await tx.stock.update({
    where: { productId_warehouseId: { productId, warehouseId } },
    data: { qty: newQty, avgCost: newAvgCost }
  });
}

/**
 * Barcha omborlardagi jami qoldiq
 */
async function totalQty(productId) {
  const stocks = await prisma.stock.findMany({ where: { productId } });
  return stocks.reduce((sum, s) => sum + s.qty, 0);
}

/**
 * Bitta ombordagi qoldiq
 */
async function getStock(productId, warehouseId) {
  return prisma.stock.findUnique({
    where: { productId_warehouseId: { productId, warehouseId } }
  });
}

/**
 * Mijozning jami qarzi
 */
async function calcCustomerDebt(customerId) {
  const invoices = await prisma.invoice.findMany({
    where: { customerId, payType: 'CREDIT' }
  });
  const payments = await prisma.payment.findMany({ where: { customerId } });
  const billed = invoices.reduce((s, i) => s + i.total, 0);
  const paid   = payments.reduce((s, p) => s + p.amount, 0);
  return Math.max(0, billed - paid);
}

/**
 * Jami qarzdorlik
 */
async function totalDebt() {
  const invoices = await prisma.invoice.findMany({ where: { payType: 'CREDIT' } });
  const payments = await prisma.payment.findMany();
  const billed   = invoices.reduce((s, i) => s + i.total, 0);
  const paid     = payments.reduce((s, p) => s + p.amount, 0);
  return Math.max(0, billed - paid);
}

/**
 * Sequence raqam yaratish (PO-2025-001)
 */
async function nextNum(prefix, model) {
  const year  = new Date().getFullYear();
  const count = await prisma[model].count();
  return `${prefix}-${year}-${String(count + 1).padStart(3, '0')}`;
}

module.exports = { mvStock, totalQty, getStock, calcCustomerDebt, totalDebt, nextNum };
