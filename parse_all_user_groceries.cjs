const fs = require('fs');

const text = fs.readFileSync('step_1258_prompt.txt', 'utf8');

const vegStart = text.indexOf('remove remaining all in grocery "') + 'remove remaining all in grocery "'.length;
const vegEnd = text.indexOf('" and for fruits');
const vegBlock = text.substring(vegStart, vegEnd);

const fruitsStart = text.indexOf('Papaya\t');
const fruitsEnd = text.indexOf('".do it and make it beautiful', fruitsStart);
const fruitsBlock = text.substring(fruitsStart, fruitsEnd);

function parseList(block, type) {
  const lines = block.split('\n');
  const items = [];
  for (let line of lines) {
    line = line.trim();
    if (!line) continue;
    const parts = line.split('\t').map(s => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      items.push({ name: parts[0], rawUrl: parts[1], type });
    }
  }
  return items;
}

const vegetables = parseList(vegBlock, 'Vegetables');
const fruits = parseList(fruitsBlock, 'Fruits');

console.log(`Parsed ${vegetables.length} vegetables, ${fruits.length} fruits`);

function resolveImageUrl(url) {
  if (!url) return '';
  url = url.trim();
  if (url.includes('bing.com/images/search')) {
    try {
      const parsed = new URL(url);
      const mediaurl = parsed.searchParams.get('mediaurl');
      const thid = parsed.searchParams.get('thid');
      // If we have thid, the bing thumbnail CDN is ultra-fast and never blocked
      // We can also have mediaurl
      return {
        cdnUrl: thid ? `https://th.bing.com/th/id/${thid}` : (mediaurl ? decodeURIComponent(mediaurl) : url),
        mediaUrl: mediaurl ? decodeURIComponent(mediaurl) : (thid ? `https://th.bing.com/th/id/${thid}` : url),
        rawUrl: url
      };
    } catch (e) {
      return { cdnUrl: url, mediaUrl: url, rawUrl: url };
    }
  }
  return { cdnUrl: url, mediaUrl: url, rawUrl: url };
}

const resolvedVeg = vegetables.map(v => ({
  name: v.name,
  type: 'Vegetables',
  ...resolveImageUrl(v.rawUrl)
}));

const resolvedFruits = fruits.map(f => ({
  name: f.name,
  type: 'Fruits',
  ...resolveImageUrl(f.rawUrl)
}));

fs.writeFileSync('parsed_groceries.json', JSON.stringify({
  vegetables: resolvedVeg,
  fruits: resolvedFruits
}, null, 2), 'utf8');

console.log('Saved parsed_groceries.json with', resolvedVeg.length, 'vegetables and', resolvedFruits.length, 'fruits');
