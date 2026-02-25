# 🥩 MeatERP — Deploy Qo'llanmasi

## 📁 Loyiha tuzilmasi

```
meaterp-full/
├── backend/    ← Node.js API (Railway Service 1)
└── frontend/   ← HTML interfeys (Railway Service 2)
```

---

## 🚀 1-QADAM: GitHub ga yuklash

### GitHub hisobi yo'q bo'lsa:
1. https://github.com ga boring, ro'yxatdan o'ting

### Repo yaratish:
1. GitHub da **"New repository"** tugmasini bosing
2. Nom: `meaterp`
3. **Private** tanlang (muhim!)
4. "Create repository" bosing

### Fayllarni yuklash:

**Variant A — GitHub Desktop (eng oson):**
1. https://desktop.github.com yuklab o'rnating
2. "Clone repository" → yaratgan reponi tanlang
3. `meaterp-full` papkasidagi barcha fayllarni nusxalab qo'ying
4. "Commit to main" → "Push origin"

**Variant B — Buyruq satrida:**
```bash
cd meaterp-full
git init
git add .
git commit -m "MeatERP loyihasi"
git remote add origin https://github.com/SIZNING_USERNAME/meaterp.git
git push -u origin main
```

---

## 🚂 2-QADAM: Railway.app — Backend

1. https://railway.app ga boring
2. **"Login with GitHub"** bosing
3. **"New Project"** → **"Deploy from GitHub repo"**
4. `meaterp` reponi tanlang
5. **"Add service"** → **"Database"** → **"PostgreSQL"** qo'shing

### Environment Variables sozlash:
Railway dashboard → Backend service → **Variables** tab:

```
DATABASE_URL         = (PostgreSQL dan avtomatik to'ladi)
JWT_SECRET           = (quyidagi buyruq bilan hosil qiling)
NODE_ENV             = production
TG_BOT_TOKEN         = (ixtiyoriy — Telegram uchun)
TG_DEFAULT_CHAT      = (ixtiyoriy)
FRONTEND_URL         = (frontend deploy bo'lgandan keyin to'ldiring)
```

**JWT_SECRET hosil qilish** (istalgan saytda yoki quyidagi buyruqda):
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Yoki shunchaki: `mySecretKey2024MeatERP` kabi qo'ling (lekin uzunroq bo'lgani yaxshi)

### Railway subdomain:
Settings → Networking → **"Generate Domain"** bosing
→ `meaterp-backend.railway.app` kabi URL olasiz ✅

### Ma'lumotlar bazasini boshlash (Seed):
Railway dashboard → Backend → **"Deploy"** tab → **"Run command"**:
```
node src/seed.js
```

---

## 🌐 3-QADAM: Railway.app — Frontend

1. Xuddi shu Railway proyektida **"New Service"** bosing
2. Xuddi shu GitHub reponi tanlang
3. Lekin **Root Directory** ni `/frontend` deb o'zgartiring:
   - Service → Settings → **"Source"** → Root Directory: `frontend`
4. Settings → Networking → **"Generate Domain"** bosing
   → `meaterp-frontend.railway.app` kabi URL olasiz ✅

### Backend URL ni yangilash:
Backend service → Variables:
```
FRONTEND_URL = https://meaterp-frontend.railway.app
```

---

## ✅ 4-QADAM: Kirish va sinov

1. `https://meaterp-frontend.railway.app` ga boring
2. **API URL maydoniga** backend URLingizni kiriting:
   ```
   https://meaterp-backend.railway.app
   ```
3. Login:
   - Email: `admin@meaterp.com`
   - Parol: `admin123`

---

## 👤 Demo foydalanuvchilar

| Email | Parol | Rol |
|-------|-------|-----|
| admin@meaterp.com | admin123 | Admin (to'liq huquq) |
| behruz@meaterp.com | behruz123 | Sotuv |
| jasur@meaterp.com | jasur123 | Texnolog |
| ceo@meaterp.com | ceo123 | CEO (faqat ko'rish) |

---

## 🤖 Telegram Bot sozlash (ixtiyoriy)

1. Telegramda **@BotFather** ga yozing
2. `/newbot` → nom bering → token oling
3. MeatERP → Sozlamalar → Bot Token ga kiriting
4. Mijoz Telegram guruhiga botni qo'shing
5. Guruh Chat ID ni **@userinfobot** orqali oling (format: `-100xxxxxxxxx`)
6. Mijoz kartasiga tgChatId kiriting
7. Endi nasiya sotuv qilganda bot avtomatik xabar yuboradi! 📱

---

## 💰 Railway narxlari

- **Bepul:** $5 kredit (taxminan 1-2 oy)
- **Starter plan:** $5/oy (1-5 foydalanuvchi uchun yetarli)
- **Kartasiz:** GitHub bilan bepul boshlash mumkin

---

## ❓ Muammolar

**"Cannot connect to server":**
→ API URL to'g'ri kiritilganmi? (`https://` bilan boshlanishi kerak)

**"Unauthorized":**
→ JWT_SECRET o'rnatilganmi?

**Database xatosi:**
→ `DATABASE_URL` avtomatik to'lishi kerak (PostgreSQL service qo'shilganmi?)

**Seed ishlamayapti:**
→ Oldin migrate bo'lishi kerak. Railway avtomatik qiladi, lekin bir oz vaqt kerak.
