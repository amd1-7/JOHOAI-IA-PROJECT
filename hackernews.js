const axios = require('axios');

const HN_API = 'https://hacker-news.firebaseio.com/v0';

async function getStory(id) {
  const res = await axios.get(`${HN_API}/item/${id}.json`, { timeout: 5000 });
  return res.data;
}

async function fetchTopStories(limit = 10) {
  const res = await axios.get(`${HN_API}/topstories.json`, { timeout: 5000 });
  const ids = res.data.slice(0, limit);
  const stories = await Promise.all(ids.map(id => getStory(id).catch(() => null)));
  return stories
    .filter(s => s && s.title && s.url)
    .map(s => ({
      id: `hn_${s.id}`,
      title: s.title,
      description: s.title,
      url: s.url,
      tags: ['hackernews'],
      published_at: new Date(s.time * 1000).toISOString(),
      body: s.title,
      source: 'Hacker News',
    }));
}

async function fetchNewStories(limit = 10) {
  const res = await axios.get(`${HN_API}/newstories.json`, { timeout: 5000 });
  const ids = res.data.slice(0, limit);
  const stories = await Promise.all(ids.map(id => getStory(id).catch(() => null)));
  return stories
    .filter(s => s && s.title && s.url)
    .map(s => ({
      id: `hn_${s.id}`,
      title: s.title,
      description: s.title,
      url: s.url,
      tags: ['hackernews'],
      published_at: new Date(s.time * 1000).toISOString(),
      body: s.title,
      source: 'Hacker News',
    }));
}

async function searchByKeyword(keyword, limit = 5) {
  const res = await axios.get('https://hn.algolia.com/api/v1/search_by_date', {
    params: { query: keyword, tags: 'story', hitsPerPage: limit },
    timeout: 5000,
  });
  return res.data.hits
    .filter(h => h.title && h.url)
    .map(h => ({
      id: `hn_${h.objectID}`,
      title: h.title,
      description: h.title,
      url: h.url,
      tags: ['hackernews'],
      published_at: h.created_at,
      body: h.title + (h.story_text ? '\n' + h.story_text.slice(0, 500) : ''),
      source: 'Hacker News',
    }));
}

module.exports = { fetchTopStories, fetchNewStories, searchByKeyword };
