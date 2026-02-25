// src/seed.js — Boshlang'ich ma'lumotlar
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seed boshlandi...');

  // Users
  const adminPass = await bcrypt.hash('admin123', 10);
  const behruzPass = await bcrypt.hash('behruz123', 10);
  const ceoPass   = await bcrypt.hash('ceo123', 10);
  const jasurPass = await bcrypt.hash('jasur123', 10);

  const [admin, behruz, ceo, jasur] = await Promise.all([
    prisma.user.upsert({ where: { email: 'admin@meaterp.com' },  update: {}, create: { name: 'Admin',    email: 'admin@meaterp.com',  password: adminPass,  role: 'ADMIN'     } }),
    prisma.user.upsert({ where: { email: 'behruz@meaterp.com' }, update: {}, create: { name: 'Behruz',   email: 'behruz@meaterp.com', password: behruzPass, role: 'SALES'     } }),
    prisma.user.upsert({ where: { email: 'ceo@meaterp.com' },    update: {}, create: { name: 'CEO',      email: 'ceo@meaterp.com',    password: ceoPass,    role: 'CEO'       } }),
    prisma.user.upsert({ where: { email: 'jasur@meaterp.com' },  update: {}, create: { name: 'Jasur',    email: 'jasur@meaterp.com',  password: jasurPass,  role: 'TECHNOLOG' } }),
  ]);
  console.log('✅ Foydalanuvchilar yaratildi');

  // Dealers
  const dealer1 = await prisma.dealer.upsert({ where: { id: 'dealer1' }, update: {}, create: { id: 'dealer1', name: 'Toshkent Distribyutor', phone: '+998901234567', region: 'Toshkent', commission: 5 } });
  console.log('✅ Dillerlar yaratildi');

  // Products
  const products = await Promise.all([
    prisma.product.upsert({ where: { id: 'lv1' }, update: {}, create: { id: 'lv1', name: "Ot (tirik)",        cat: 'LIVE',      unit: 'BOSH', cost: 1500000, price: 0,      minStock: 0  } }),
    prisma.product.upsert({ where: { id: 'lv2' }, update: {}, create: { id: 'lv2', name: "Mol (tirik)",       cat: 'LIVE',      unit: 'BOSH', cost: 2000000, price: 0,      minStock: 0  } }),
    prisma.product.upsert({ where: { id: 'rm1' }, update: {}, create: { id: 'rm1', name: "Ot go'shti",        cat: 'RAW',       unit: 'KG',   cost: 0,       price: 0,      minStock: 50 } }),
    prisma.product.upsert({ where: { id: 'rm2' }, update: {}, create: { id: 'rm2', name: "Mol go'shti",       cat: 'RAW',       unit: 'KG',   cost: 0,       price: 0,      minStock: 50 } }),
    prisma.product.upsert({ where: { id: 'rm3' }, update: {}, create: { id: 'rm3', name: "Ot yog'i",          cat: 'RAW',       unit: 'KG',   cost: 0,       price: 0,      minStock: 10 } }),
    prisma.product.upsert({ where: { id: 'sm1' }, update: {}, create: { id: 'sm1', name: "Ziravorlar",        cat: 'SEMI',      unit: 'KG',   cost: 80000,   price: 0,      minStock: 5  } }),
    prisma.product.upsert({ where: { id: 'sm2' }, update: {}, create: { id: 'sm2', name: "Tuz",               cat: 'SEMI',      unit: 'KG',   cost: 3000,    price: 0,      minStock: 10 } }),
    prisma.product.upsert({ where: { id: 'sm3' }, update: {}, create: { id: 'sm3', name: "Tabiiy qobiq",      cat: 'PACKAGING', unit: 'DONA', cost: 2000,    price: 0,      minStock: 200 } }),
    prisma.product.upsert({ where: { id: 'fp1' }, update: {}, create: { id: 'fp1', name: "Qazi",              cat: 'FINISHED',  unit: 'KG',   cost: 0,       price: 120000, minStock: 5  } }),
    prisma.product.upsert({ where: { id: 'fp2' }, update: {}, create: { id: 'fp2', name: "Sujuk",             cat: 'FINISHED',  unit: 'KG',   cost: 0,       price: 95000,  minStock: 5  } }),
    prisma.product.upsert({ where: { id: 'fp3' }, update: {}, create: { id: 'fp3', name: "Qovurdoq",          cat: 'FINISHED',  unit: 'KG',   cost: 0,       price: 85000,  minStock: 3  } }),
  ]);
  console.log('✅ Mahsulotlar yaratildi');

  // Warehouses
  const [wh1, wh2] = await Promise.all([
    prisma.warehouse.upsert({ where: { id: 'wh1' }, update: {}, create: { id: 'wh1', name: 'Xom ashyo ombori' } }),
    prisma.warehouse.upsert({ where: { id: 'wh2' }, update: {}, create: { id: 'wh2', name: 'Tayyor mahsulot ombori' } }),
  ]);
  console.log('✅ Omborlar yaratildi');

  // Suppliers
  const sup1 = await prisma.supplier.upsert({ where: { id: 'sp1' }, update: {}, create: { id: 'sp1', name: 'Fergana Livestock', phone: '+998901234567', address: 'Fergana' } });
  console.log('✅ Yetkazuvchilar yaratildi');

  // Customers
  const [cu1, cu2] = await Promise.all([
    prisma.customer.upsert({ where: { id: 'cu1' }, update: {}, create: { id: 'cu1', name: 'Chorsu Bozor',     phone: '+998712345678', address: 'Toshkent', dealerId: 'dealer1' } }),
    prisma.customer.upsert({ where: { id: 'cu2' }, update: {}, create: { id: 'cu2', name: 'Alisher Xolmatov', phone: '+998901112233', address: 'Toshkent' } }),
  ]);
  console.log('✅ Mijozlar yaratildi');

  // BOMs
  const bom1 = await prisma.bom.upsert({
    where: { productId: 'fp1' }, update: {},
    create: {
      name: 'Qazi retsepti', productId: 'fp1',
      items: { create: [
        { inputId: 'rm1', qty: 0.72 },
        { inputId: 'rm3', qty: 0.15 },
        { inputId: 'sm1', qty: 0.03 },
        { inputId: 'sm2', qty: 0.02 },
        { inputId: 'sm3', qty: 1    },
      ]}
    }
  });
  console.log('✅ Retseptlar yaratildi');

  // Default TG settings
  await prisma.setting.upsert({ where: { key: 'TG_TOKEN' },        update: {}, create: { key: 'TG_TOKEN',        value: process.env.TG_BOT_TOKEN || '' } });
  await prisma.setting.upsert({ where: { key: 'TG_DEFAULT_CHAT' }, update: {}, create: { key: 'TG_DEFAULT_CHAT', value: process.env.TG_DEFAULT_CHAT || '' } });

  console.log('\n🎉 Seed muvaffaqiyatli yakunlandi!');
  console.log('\n📋 Login ma\'lumotlari:');
  console.log('  Admin:    admin@meaterp.com / admin123');
  console.log('  Behruz:   behruz@meaterp.com / behruz123');
  console.log('  CEO:      ceo@meaterp.com / ceo123');
  console.log('  Jasur:    jasur@meaterp.com / jasur123');
}

main()
  .catch(e => { console.error('❌ Seed xatosi:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
