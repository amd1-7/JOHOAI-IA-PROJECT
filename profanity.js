const BAD_WORDS = [
  // EN
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'cunt', 'dick', 'pussy',
  'nigger', 'nigga', 'faggot', 'fag', 'retard', 'whore', 'slut', 'cock',
  // FR
  'merde', 'putain', 'connard', 'connasse', 'salope', 'salaud', 'enculé',
  'encule', 'pute', 'bite', 'couille', 'couilles', 'nique', 'niquer',
  'batard', 'bâtard', 'pd', 'pédé', 'pede', 'tapette', 'tarlouze',
];

function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');
}

function containsProfanity(text) {
  if (!text) return false;
  const normalized = normalize(text);
  const words = normalized.split(/\s+/).filter(Boolean);
  return words.some(w => BAD_WORDS.includes(w));
}

module.exports = { containsProfanity };
