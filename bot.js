const TelegramBot = require("node-telegram-bot-api");
const axios = require("axios");
const sharp = require("sharp");

// Токен от BotFather
const token = "8656990755:AAEftVTfA1-Txu7MdoY2GTMkyOD5q93zDjk";
const bot = new TelegramBot(token, { polling: true });

// Размеры и режимы
const sizes = ["450x500", "300x300", "600x400", "354x472", "400x400", "600x600"];
const modes = ["cover", "contain"];

let userData = {}; // { chatId: { fileId, size } }

// Старт
bot.onText(/\/start/, msg => {
  bot.sendMessage(msg.chat.id, "Привет! Отправь фото, чтобы начать.");
});

// Получение фото
bot.on("photo", msg => {
  const chatId = msg.chat.id;
  const photo = msg.photo[msg.photo.length - 1];
  userData[chatId] = { fileId: photo.file_id };
   
  // Inline-кнопки для выбора размера
  const keyboard = sizes.map(s => [{ text: s, callback_data: `size_${s}` }]);
  bot.sendMessage(chatId, "Выберите размер:", { reply_markup: { inline_keyboard: keyboard } });
});

// Обработка inline-кнопок
bot.on("callback_query", async query => {
  const chatId = query.message.chat.id;
  const data = query.data;

  if (!userData[chatId]) return;

  // Выбор размера
  if (data.startsWith("size_")) {
    const size = data.replace("size_", "");
    userData[chatId].size = size;

    // Inline-кнопки для режима
    const keyboard = modes.map(m => [{ text: m, callback_data: `mode_${m}` }]);
    bot.sendMessage(chatId, "Выберите режим:", { reply_markup: { inline_keyboard: keyboard } });
  }

  // Выбор режима и обработка фото
  if (data.startsWith("mode_")) {
    const mode = data.replace("mode_", "");
    const { fileId, size } = userData[chatId];
    const [width, height] = size.split("x").map(Number);

    try {
      // Скачиваем фото
      const file = await bot.getFile(fileId);
      const url = `https://api.telegram.org/file/bot${token}/${file.file_path}`;
      const resp = await axios.get(url, { responseType: "arraybuffer" });
      const buffer = Buffer.from(resp.data, "binary");

      // Обработка sharp
      const output = await sharp(buffer)
        .resize(width, height, { fit: mode })
        .toBuffer();

      // Отправка обратно
      await bot.sendPhoto(chatId, output, { caption: `${width}x${height} (${mode})` });

      // Очистка данных
      delete userData[chatId];
    } catch (err) {
      console.error(err);
      bot.sendMessage(chatId, "Ошибка при обработке фото.");
    }
  }
});