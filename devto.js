const axios = require('axios');

const BASE_URL = 'https://dev.to/api/articles';

async function fetchArticles(topic, perPage = 5) {
  const res = await axios.get(BASE_URL, {
    params: { tag: topic, per_page: perPage, top: 1 },
    timeout: 10000,
  });
  return res.data.map(a => ({
    id: a.id,
    title: a.title,
    description: a.description,
    url: a.url,
    tags: a.tag_list,
    published_at: a.published_at,
    body: (a.body_markdown || a.description || '').slice(0, 1500),
    source: 'dev.to',
  }));
}

async function fetchRecentArticles(topic, perPage = 3) {
  const res = await axios.get(BASE_URL, {
    params: { tag: topic, per_page: perPage },
    timeout: 10000,
  });

  const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);

  return res.data
    .filter(a => new Date(a.published_at) > threeHoursAgo)
    .map(a => ({
      id: a.id,
      title: a.title,
      description: a.description,
      url: a.url,
      tags: a.tag_list,
      published_at: a.published_at,
      body: (a.body_markdown || a.description || '').slice(0, 1500),
      source: 'dev.to',
    }));
}

async function searchArticles(query, perPage = 3) {

  const [byTag, byText] = await Promise.all([
    axios.get(BASE_URL, {
      params: { per_page: perPage, tag: query },
      timeout: 10000,
    }).catch(() => ({ data: [] })),
    axios.get(BASE_URL, {
      params: { per_page: perPage, search: query },
      timeout: 10000,
    }).catch(() => ({ data: [] })),
  ]);

  const seen = new Set();
  const results = [];
  for (const a of [...byTag.data, ...byText.data]) {
    if (!seen.has(a.id)) {
      seen.add(a.id);
      results.push({
        id: a.id,
        title: a.title,
        description: a.description,
        url: a.url,
        tags: a.tag_list,
        body: (a.body_markdown || a.description || '').slice(0, 1500),
        source: 'dev.to',
      });
    }
  }
  return results.slice(0, perPage);
}

module.exports = { fetchArticles, fetchRecentArticles, searchArticles };
