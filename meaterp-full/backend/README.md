# MeatERP Backend — Railway Deployment Guide

## 📁 Loyiha tuzilmasi
```
meaterp-backend/
├── prisma/
│   └── schema.prisma       # Database sxemasi
├── src/
│   ├── lib/
│   │   ├── prisma.js       # DB client
│   │   ├── stock.js        # Ombor hisoblash
│   │   └── telegram.js     # Bot xabarlar
│   ├── middleware/
│   │   └── auth.js         # JWT auth
│   ├── routes/             # Barcha API routelar
│   └── index.js            # Asosiy server
├── .env.example
├── package.json
└── README.md
```

---

## 🚀 Railway.app ga deploy qilish (bosqichma-bosqich)

### 1-qadam: GitHub repoga yuklash
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/SIZNING_USERNAME/meaterp-backend.git
git push -u origin main
```

### 2-qadam: Railway.app da yangi loyiha yaratish
1. https://railway.app ga kiring
2. "New Project" → "Deploy from GitHub repo"
3. GitHub repongizni tanlang

### 3-qadam: PostgreSQL qo'shish
1. Loyiha ichida "+ New" → "Database" → "Add PostgreSQL"
2. Railway avtomatik `DATABASE_URL` o'zgaruvchini qo'shadi

### 4-qadam: Environment Variables qo'shish
Railway dashboard → Variables bo'limiga quyidagilarni qo'shing:
```
DATABASE_URL        = (Railway avtomatik to'ldiradi)
JWT_SECRET          = (kamida 32 ta tasodifiy belgi)
TG_BOT_TOKEN        = 8520897632:AAGbSMeRpqMZ7aVpv7gHCjvUvt2mVp2K0gI
TG_DEFAULT_CHAT     = (ixtiyoriy)
NODE_ENV            = production
FRONTEND_URL        = https://sizning-frontend.railway.app
```

### 5-qadam: Deploy sozlamalari
Railway → Settings → Deploy:
- **Build Command:** `npm install && npx prisma generate && npx prisma migrate deploy`
- **Start Command:** `npm start`

### 6-qadam: Ma'lumotlar bazasini to'ldirish
```bash
# Railway CLI orqali (yoki web terminal)
railway run npm run db:seed
```

---

## 🔗 API Endpoints

### Auth
| Method | URL | Tavsif |
|--------|-----|--------|
| POST | /api/auth/login | Kirish → JWT token |
| GET  | /api/auth/me    | Mening profilim |

### Asosiy modullar
| Module | Base URL |
|--------|----------|
| Dashboard   | GET /api/dashboard |
| Mahsulotlar | /api/products |
| Omborlar    | /api/warehouses |
| Dillerlar   | /api/dealers |
| Yetkazuvchilar | /api/suppliers |
| Mijozlar    | /api/customers |
| Xaridlar    | /api/purchases |
| Sochish     | /api/slaughters |
| Retseptlar  | /api/boms |
| Partiyalar  | /api/batches |
| O'tkazmalar | /api/transfers |
| Sotuvlar    | /api/invoices |
| To'lovlar   | /api/payments |
| Inventory   | /api/inventory |
| Hisobotlar  | /api/reports/sales, /api/reports/debts, /api/reports/stock |
| Foydalanuvchilar | /api/users |
| Sozlamalar  | /api/settings |

### Maxsus endpointlar
```
POST /api/batches/:id/execute       → Partiyani bajarish
POST /api/transfers/:id/execute     → O'tkazmani tasdiqlash
POST /api/payments/remind/:custId   → Qarz eslatmasi yuborish
POST /api/inventory/adjust          → Qoldiq tuzatish
POST /api/inventory/mass-adjust     → Ommaviy inventarizatsiya
POST /api/settings/test-bot         → Telegram test xabar
```

---

## 🔐 JWT Authentication

Barcha so'rovlarda header qo'shing:
```
Authorization: Bearer YOUR_JWT_TOKEN
```

Login misoli:
```javascript
const res = await fetch('https://your-api.railway.app/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@meaterp.com', password: 'admin123' })
});
const { token } = await res.json();
// token ni localStorage ga saqlang
```

---

## 👤 Rollar va ruxsatlar

| Rol | Ruxsat |
|-----|--------|
| ADMIN | Hamma narsaga to'liq ruxsat |
| TECHNOLOG | Mahsulotlar, omborlar, xarid, ishlab chiqarish |
| SALES | Mijozlar, sotuvlar, to'lovlar, hisobotlar |
| CEO | Dashboard, hisobotlar (faqat ko'rish) |

---

## 📱 Telegram Bot sozlash

1. @BotFather da yangi bot yarating
2. Token ni oling
3. Mijozning Telegram guruh ID sini oling:
   - Guruhga @userinfobot qo'shing
   - Guruhni ID ni nusxalang (-100xxxxxxxxx)
4. Mijoz karatasiga `tgChatId` ni qo'shing
5. Nasiya sotuv qilinganda bot avtomatik xabar yuboradi

---

## 💡 Localda ishlatish

```bash
# 1. O'rnatish
npm install

# 2. .env fayl yaratish
cp .env.example .env
# .env ni to'ldiring (DATABASE_URL va JWT_SECRET)

# 3. DB migration
npx prisma db push

# 4. Seed data
npm run db:seed

# 5. Ishga tushirish
npm run dev
```

---

## 🗄️ Database backup (Railway)

Railway dashboardda: PostgreSQL → Data → Backup
Yoki:
```bash
railway run pg_dump $DATABASE_URL > backup.sql
```
