// src/lib/telegram.js
const TelegramBot = require('node-telegram-bot-api');
const prisma      = require('./prisma');

let _bot = null;

async function getBot() {
  if (_bot) return _bot;
  try {
    const setting = await prisma.setting.findUnique({ where: { key: 'TG_TOKEN' } });
    const token   = setting?.value || process.env.TG_BOT_TOKEN;
    if (!token) return null;
    _bot = new TelegramBot(token, { polling: false });
    return _bot;
  } catch { return null; }
}

// Token o'zgarganda botni qayta yaratish
function resetBot() { _bot = null; }

async function sendMsg(chatId, text) {
  if (!chatId || !text) return false;
  try {
    const bot = await getBot();
    if (!bot) return false;
    await bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
    return true;
  } catch (e) {
    console.warn('TG send error:', e.message);
    return false;
  }
}

async function getDefaultChat() {
  try {
    const s = await prisma.setting.findUnique({ where: { key: 'TG_DEFAULT_CHAT' } });
    return s?.value || process.env.TG_DEFAULT_CHAT || '';
  } catch { return ''; }
}

// Sotuv bildirishnomasi
async function notifySale(customer, invoice) {
  const chatId = customer?.tgChatId || await getDefaultChat();
  if (!chatId) return;
  const msg = `🧾 *Yangi sotuv — ${customer?.name || 'Mijoz'}*\n\n` +
    `📋 Faktura: ${invoice.num}\n` +
    `💰 Summa: ${fmt(invoice.total)} so'm\n` +
    `📌 To'lov: Nasiya (Qarz)\n\n` +
    `To'lov qilindimi? ✅`;
  await sendMsg(chatId, msg);
}

// To'lov qabul bildirishnomasi
async function notifyPayment(customer, payment, remainDebt) {
  const chatId = customer?.tgChatId || await getDefaultChat();
  if (!chatId) return;
  const msg = `✅ *To'lov qabul qilindi*\n\n` +
    `👤 ${customer?.name || 'Mijoz'}\n` +
    `💵 ${fmt(payment.amount)} so'm\n` +
    `📅 ${payment.date.toISOString().slice(0, 10)}\n\n` +
    `Qolgan qarz: *${fmt(remainDebt)} so'm*`;
  await sendMsg(chatId, msg);
}

// Qarz eslatmasi
async function sendDebtReminder(customer, debt) {
  const chatId = customer?.tgChatId || await getDefaultChat();
  if (!chatId) return false;
  const msg = `⚠️ *Qarzdorlik eslatmasi*\n\n` +
    `${customer?.name}, sizning qarz qoldig'ingiz:\n\n` +
    `💳 *${fmt(debt)} so'm*\n\n` +
    `Iltimos, to'lovni amalga oshiring!`;
  return await sendMsg(chatId, msg);
}

// Test xabar
async function testBot(chatId) {
  return await sendMsg(chatId, '🧪 MeatERP test xabar. Bot ishlayapti! ✅');
}

function fmt(n) {
  return new Intl.NumberFormat('uz-UZ').format(Math.round(n || 0));
}

module.exports = { sendMsg, notifySale, notifyPayment, sendDebtReminder, testBot, resetBot };
