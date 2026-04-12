require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const cron = require('node-cron');
const db = require('./db');
const devto = require('./devto');
const hn = require('./hackernews');
const ollama = require('./ollama');
const { containsProfanity } = require('./profanity');

const PROFANITY_MSG = '\ud83d\ude45 Hé, on reste poli ici ! Merci de reformuler sans gros mots.';

const ADMIN_IDS = [];
if (process.env.ADMIN_IDS) {
  for (const id of process.env.ADMIN_IDS.split(',')) {
    const n = Number(id.trim());
    if (n) ADMIN_IDS.push(n);
  }
}

function isAdmin(chatId) {
  return ADMIN_IDS.includes(chatId);
}

const bot = new TelegramBot(process.env.TELEGRAM_TOKEN, { polling: true });

function getLang(user) {
  return user ? user.language : 'en';
}

function formatArticle(title, summary, tags, url, source) {
  const tagStr = tags.map(t => `#${t}`).join(' ');
  const srcLabel = source ? `  \u2022  _via ${source}_` : '';
  return [
    `\ud83d\ude80 *${title}*`,
    ``,
    `${summary}`,
    ``,
    `${tagStr}${srcLabel}`,
    `\ud83d\udc49 [Read the full article](${url})`,
  ].join('\n');
}

// /start
bot.onText(/\/start/, async (msg) => {
  try {
    const chatId = msg.chat.id;
    const lang = msg.from.language_code || 'en';
    db.ensureUser(chatId, lang);
    bot.sendMessage(chatId, `Hey there! \ud83d\udc4b Welcome to *JOHOAI*!\n\nYour language is set to *${lang}*.\n\nHere's what I can do for you:\n\n\ud83d\udccc /add <topic> \u2014 Subscribe to a topic\n\ud83d\uddd1 /remove <topic> \u2014 Unsubscribe\n\ud83d\udcda /topics \u2014 See your topics\n\ud83d\udcf0 /news <topic> \u2014 Get latest articles\n\u2753 /ask <question> \u2014 Ask me anything about tech\n\ud83d\udcca /stats \u2014 See your activity\n\nLet's get started! Try /add javascript`, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error('/start error:', err.message);
  }
});

// /topics
bot.onText(/\/topics/, async (msg) => {
  try {
    const chatId = msg.chat.id;
    const topics = db.getTopics(chatId);
    if (topics.length === 0) {
      bot.sendMessage(chatId, 'You have no topics yet! \ud83d\ude36\u200d\ud83c\udf2b\ufe0f\nTry /add javascript to get started.');
    } else {
      bot.sendMessage(chatId, `\ud83d\udcda *Your topics:*\n\n${topics.map(t => `  \u2022 ${t}`).join('\n')}\n\nUse /add or /remove to manage them.`, { parse_mode: 'Markdown' });
    }
  } catch (err) {
    console.error('/topics error:', err.message);
  }
});

function formatUserStats(stats) {
  const since = stats.createdAt.split(' ')[0];
  return [
    `\ud83d\udcca *Your stats*`,
    ``,
    `\ud83d\udcc5 Member since: *${since}*`,
    `\ud83d\udcda Topics followed: *${stats.topicCount}*`,
    `\ud83d\udcf0 Articles received: *${stats.articlesTotal}* (${stats.articles7d} in last 7 days)`,
  ].join('\n');
}

function formatGlobalStats(g) {
  const topTopics = g.topTopics.length
    ? g.topTopics.map(t => `  \u2022 ${t.topic} (${t.n})`).join('\n')
    : '  _none_';
  return [
    `\ud83d\udd10 *Global stats (admin)*`,
    ``,
    `\ud83d\udc65 Users total: *${g.totalUsers}*`,
    `\u2705 Users with topics: *${g.activeUsers}*`,
    `\ud83d\udcc8 MAU (30d): *${g.mau}*`,
    `\ud83d\udcec Articles sent: *${g.articlesTotal}* total`,
    `   \u2022 last 24h: ${g.articles24h}`,
    `   \u2022 last 7d: ${g.articles7d}`,
    ``,
    `\ud83d\udd25 *Top topics:*`,
    topTopics,
  ].join('\n');
}

// /stats
bot.onText(/\/stats/, async (msg) => {
  try {
    const chatId = msg.chat.id;
    const userStats = db.getUserStats(chatId);

    if (!userStats) {
      bot.sendMessage(chatId, 'No stats yet \u2014 try /start first!');
      return;
    }

    let message = formatUserStats(userStats);
    if (isAdmin(chatId)) {
      message += '\n\n' + formatGlobalStats(db.getGlobalStats());
    }

    bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error('/stats error:', err.message);
  }
});

// /add <topic>
bot.onText(/\/add (.+)/, async (msg, match) => {
  try {
    const chatId = msg.chat.id;
    const topic = match[1].trim().toLowerCase();
    if (containsProfanity(topic)) {
      bot.sendMessage(chatId, PROFANITY_MSG);
      return;
    }
    db.ensureUser(chatId, msg.from.language_code || 'en');
    db.addTopic(chatId, topic);
    bot.sendMessage(chatId, `\u2705 Got it! You're now following *${topic}*`, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error('/add error:', err.message);
  }
});

// /remove <topic>
bot.onText(/\/remove (.+)/, async (msg, match) => {
  try {
    const chatId = msg.chat.id;
    const topic = match[1].trim().toLowerCase();
    if (containsProfanity(topic)) {
      bot.sendMessage(chatId, PROFANITY_MSG);
      return;
    }
    const result = db.removeTopic(chatId, topic);
    if (result.changes > 0) {
      bot.sendMessage(chatId, `\ud83d\udc4b Unsubscribed from *${topic}*`, { parse_mode: 'Markdown' });
    } else {
      bot.sendMessage(chatId, `\ud83e\udd14 Hmm, *${topic}* wasn't in your list. Check /topics to see what you have.`, { parse_mode: 'Markdown' });
    }
  } catch (err) {
    console.error('/remove error:', err.message);
  }
});

// /news [topic]
bot.onText(/\/news(.*)/, async (msg, match) => {
  try {
    const chatId = msg.chat.id;
    const topic = (match[1] || '').trim().toLowerCase();

    if (!topic) {
      bot.sendMessage(chatId, 'Usage: /news <topic>\nExample: /news rust');
      return;
    }

    if (containsProfanity(topic)) {
      bot.sendMessage(chatId, PROFANITY_MSG);
      return;
    }

    bot.sendMessage(chatId, `\ud83d\udd0d Looking up *${topic}* for you...`, { parse_mode: 'Markdown' });

    const user = db.getUser(chatId);
    const lang = getLang(user);

    // Fetch from dev.to and Hacker News in parallel
    const [devtoArticles, hnArticles] = await Promise.all([
      devto.fetchArticles(topic, 3).catch(() => []),
      hn.searchByKeyword(topic, 3).catch(() => []),
    ]);
    const articles = [...devtoArticles, ...hnArticles].slice(0, 5);

    if (articles.length === 0) {
      bot.sendMessage(chatId, `\ud83d\ude15 Nothing found for *${topic}*. Try a different keyword!`, { parse_mode: 'Markdown' });
      return;
    }

    for (const article of articles) {
      try {
        const summary = await ollama.summarizeArticle(article, lang);
        const message = formatArticle(article.title, summary, article.tags, article.url, article.source);
        await bot.sendMessage(chatId, message, { parse_mode: 'Markdown', disable_web_page_preview: true });
      } catch (err) {
        console.error('Error summarizing article:', err.message);
        const fallback = formatArticle(article.title, article.description, article.tags, article.url, article.source);
        await bot.sendMessage(chatId, fallback, { parse_mode: 'Markdown', disable_web_page_preview: true });
      }
    }
  } catch (err) {
    console.error('/news error:', err.message);
    bot.sendMessage(msg.chat.id, 'Error fetching news. Please try again later.');
  }
});

// /ask <question>
bot.onText(/\/ask (.+)/, async (msg, match) => {
  try {
    const chatId = msg.chat.id;
    const question = match[1].trim();

    if (containsProfanity(question)) {
      bot.sendMessage(chatId, PROFANITY_MSG);
      return;
    }

    const user = db.getUser(chatId);
    const lang = getLang(user);

    // Check if question is IT-related
    const isIT = await ollama.isITQuestion(question);
    if (!isIT) {
      bot.sendMessage(chatId, '\u26d4 Oops! I only cover tech, dev & IT topics. Try asking something like:\n\n_"What are the latest trends in AI?"_\n_"How does Docker work?"_');
      return;
    }

    bot.sendMessage(chatId, '\ud83e\udde0 Let me think about that...');

    // Extract keywords
    const stopWords = ['what', "what's", 'whats', 'how', 'does', 'this', 'that', 'with', 'about', 'from', 'have', 'been', 'there', 'their', 'your', 'will', 'would', 'could', 'should', 'when', 'where', 'which', 'they', 'them', 'than', 'into', 'some', 'more', 'most', 'best', 'new', 'latest', 'the'];
    const keywords = question
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopWords.includes(w));

    // Search dev.to + Hacker News in parallel for speed
    const mainKeyword = keywords[0] || question.split(/\s+/)[0];
    const searches = [
      ...keywords.slice(0, 2).map(kw => devto.searchArticles(kw, 2).catch(() => [])),
      hn.searchByKeyword(mainKeyword, 3).catch(() => []),
    ];
    const results = await Promise.all(searches);

    // Deduplicate by article ID
    const seen = new Set();
    let articles = [];
    for (const batch of results) {
      for (const a of batch) {
        if (!seen.has(a.id)) {
          seen.add(a.id);
          articles.push(a);
        }
      }
    }
    articles = articles.slice(0, 3);

    if (articles.length === 0) {
      bot.sendMessage(chatId, '\ud83d\ude15 I couldn\'t find any articles on that. Try rephrasing or using different keywords!');
      return;
    }

    const answer = await ollama.answerQuestion(question, articles, lang);
    await bot.sendMessage(chatId, answer, { parse_mode: 'Markdown' });
  } catch (err) {
    console.error('/ask error:', err.message, err.stack);
    bot.sendMessage(msg.chat.id, 'Error processing your question. Please try again later.');
  }
});

// Proactive push — every 3 hours
cron.schedule('0 */3 * * *', async () => {
  console.log('[cron] Running proactive push...');
  try {
    const users = db.getAllUsersWithTopics();

    for (const user of users) {
      for (const topic of user.topics) {
        try {
          const [devtoRecent, hnRecent] = await Promise.all([
            devto.fetchRecentArticles(topic, 3).catch(() => []),
            hn.searchByKeyword(topic, 3).catch(() => []),
          ]);
          const articles = [...devtoRecent, ...hnRecent].slice(0, 5);

          for (const article of articles) {
            if (db.wasArticleSent(user.telegram_id, article.id)) continue;

            try {
              const summary = await ollama.summarizeArticle(article, user.language);
              const message = formatArticle(article.title, summary, article.tags, article.url, article.source);
              await bot.sendMessage(user.telegram_id, message, { parse_mode: 'Markdown', disable_web_page_preview: true });
              db.markArticleSent(user.telegram_id, article.id);
            } catch (err) {
              console.error(`[cron] Error sending article ${article.id} to ${user.telegram_id}:`, err.message);
            }
          }
        } catch (err) {
          console.error(`[cron] Error fetching articles for topic ${topic}:`, err.message);
        }
      }
    }
  } catch (err) {
    console.error('[cron] Push error:', err.message);
  }
});

console.log('Bot is running...');
