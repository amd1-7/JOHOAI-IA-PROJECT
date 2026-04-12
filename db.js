const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'data', 'bot.db'));

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    telegram_id INTEGER PRIMARY KEY,
    language TEXT DEFAULT 'en',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS preferences (
    telegram_id INTEGER NOT NULL,
    topic TEXT NOT NULL,
    PRIMARY KEY (telegram_id, topic),
    FOREIGN KEY (telegram_id) REFERENCES users(telegram_id)
  );

  CREATE TABLE IF NOT EXISTS sent_articles (
    telegram_id INTEGER NOT NULL,
    article_id INTEGER NOT NULL,
    sent_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (telegram_id, article_id)
  );
`);

function ensureUser(telegramId, language) {
  const stmt = db.prepare(
    `INSERT INTO users (telegram_id, language) VALUES (?, ?)
     ON CONFLICT(telegram_id) DO UPDATE SET language = excluded.language`
  );
  stmt.run(telegramId, language || 'en');
}

function getUser(telegramId) {
  return db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegramId);
}

function getTopics(telegramId) {
  const rows = db.prepare('SELECT topic FROM preferences WHERE telegram_id = ?').all(telegramId);
  return rows.map(r => r.topic);
}

function addTopic(telegramId, topic) {
  const stmt = db.prepare(
    'INSERT OR IGNORE INTO preferences (telegram_id, topic) VALUES (?, ?)'
  );
  return stmt.run(telegramId, topic.toLowerCase().trim());
}

function removeTopic(telegramId, topic) {
  const stmt = db.prepare(
    'DELETE FROM preferences WHERE telegram_id = ? AND topic = ?'
  );
  return stmt.run(telegramId, topic.toLowerCase().trim());
}

function getAllUsersWithTopics() {
  const rows = db.prepare(`
    SELECT u.telegram_id, u.language, p.topic
    FROM users u
    JOIN preferences p ON u.telegram_id = p.telegram_id
  `).all();

  const users = {};
  for (const row of rows) {
    if (!users[row.telegram_id]) {
      users[row.telegram_id] = { telegram_id: row.telegram_id, language: row.language, topics: [] };
    }
    users[row.telegram_id].topics.push(row.topic);
  }
  return Object.values(users);
}

function wasArticleSent(telegramId, articleId) {
  const row = db.prepare(
    'SELECT 1 FROM sent_articles WHERE telegram_id = ? AND article_id = ?'
  ).get(telegramId, articleId);
  return !!row;
}

function markArticleSent(telegramId, articleId) {
  db.prepare(
    'INSERT OR IGNORE INTO sent_articles (telegram_id, article_id) VALUES (?, ?)'
  ).run(telegramId, articleId);
}

function getUserStats(telegramId) {
  const user = db.prepare('SELECT created_at FROM users WHERE telegram_id = ?').get(telegramId);
  if (!user) return null;
  const topicCount = db.prepare('SELECT COUNT(*) AS n FROM preferences WHERE telegram_id = ?').get(telegramId).n;
  const articlesTotal = db.prepare('SELECT COUNT(*) AS n FROM sent_articles WHERE telegram_id = ?').get(telegramId).n;
  const articles7d = db.prepare(
    "SELECT COUNT(*) AS n FROM sent_articles WHERE telegram_id = ? AND sent_at >= datetime('now', '-7 days')"
  ).get(telegramId).n;
  return { createdAt: user.created_at, topicCount, articlesTotal, articles7d };
}

function getGlobalStats() {
  const totalUsers = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  const activeUsers = db.prepare(
    'SELECT COUNT(DISTINCT telegram_id) AS n FROM preferences'
  ).get().n;
  const mau = db.prepare(
    "SELECT COUNT(DISTINCT telegram_id) AS n FROM sent_articles WHERE sent_at >= datetime('now', '-30 days')"
  ).get().n;
  const articlesTotal = db.prepare('SELECT COUNT(*) AS n FROM sent_articles').get().n;
  const articles24h = db.prepare(
    "SELECT COUNT(*) AS n FROM sent_articles WHERE sent_at >= datetime('now', '-1 day')"
  ).get().n;
  const articles7d = db.prepare(
    "SELECT COUNT(*) AS n FROM sent_articles WHERE sent_at >= datetime('now', '-7 days')"
  ).get().n;
  const topTopics = db.prepare(
    'SELECT topic, COUNT(*) AS n FROM preferences GROUP BY topic ORDER BY n DESC LIMIT 5'
  ).all();
  return { totalUsers, activeUsers, mau, articlesTotal, articles24h, articles7d, topTopics };
}

module.exports = {
  ensureUser,
  getUser,
  getTopics,
  addTopic,
  removeTopic,
  getAllUsersWithTopics,
  wasArticleSent,
  markArticleSent,
  getUserStats,
  getGlobalStats,
};
