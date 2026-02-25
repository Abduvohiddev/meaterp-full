// src/routes/settings.js
const router = require('express').Router();
const prisma = require('../lib/prisma');
const { testBot, resetBot } = require('../lib/telegram');
const { authMiddleware, adminOnly } = require('../middleware/auth');

router.use(authMiddleware, adminOnly);

router.get('/', async (req, res) => {
  try {
    const settings = await prisma.setting.findMany();
    const obj = {};
    settings.forEach(s => { obj[s.key] = s.value; });
    // Token ni yashirish
    if (obj.TG_TOKEN) obj.TG_TOKEN = obj.TG_TOKEN.slice(0, 10) + '...';
    res.json(obj);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', async (req, res) => {
  try {
    const { TG_TOKEN, TG_DEFAULT_CHAT } = req.body;
    if (TG_TOKEN && !TG_TOKEN.includes('...')) {
      await prisma.setting.upsert({ where: { key: 'TG_TOKEN' }, update: { value: TG_TOKEN }, create: { key: 'TG_TOKEN', value: TG_TOKEN } });
      resetBot(); // Bot tokenini yangilash
    }
    if (TG_DEFAULT_CHAT !== undefined) {
      await prisma.setting.upsert({ where: { key: 'TG_DEFAULT_CHAT' }, update: { value: TG_DEFAULT_CHAT }, create: { key: 'TG_DEFAULT_CHAT', value: TG_DEFAULT_CHAT } });
    }
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/test-bot', async (req, res) => {
  try {
    const { chatId } = req.body;
    if (!chatId) return res.status(400).json({ error: 'Chat ID kerak' });
    const ok = await testBot(chatId);
    res.json({ ok });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
