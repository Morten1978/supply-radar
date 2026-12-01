const COUNTRY_COORDS = {
  denmark: [9.5, 56.0],
  danmark: [9.5, 56.0],
  germany: [10.45, 51.16],
  tyskland: [10.45, 51.16],
  poland: [19.14, 51.91],
  polen: [19.14, 51.91],
  netherlands: [5.29, 52.13],
  holland: [5.29, 52.13],
  france: [2.21, 46.22],
  frankrig: [2.21, 46.22],
  spain: [-3.74, 40.46],
  spanien: [-3.74, 40.46],
  italy: [12.56, 41.87],
  italien: [12.56, 41.87],
  sweden: [18.64, 60.12],
  sverige: [18.64, 60.12],
  norway: [8.46, 60.47],
  norge: [8.46, 60.47],
  uk: [-1.17, 52.35],
  'united kingdom': [-1.17, 52.35],
  brazil: [-51.92, -14.23],
  brasilien: [-51.92, -14.23],
  china: [104.19, 35.86],
  kina: [104.19, 35.86],
  usa: [-98.57, 39.82],
  'united states': [-98.57, 39.82],
  india: [78.96, 20.59],
  turkey: [35.24, 38.96],
  türkiye: [35.24, 38.96],
  ukraine: [31.16, 48.37],
  romania: [24.96, 45.94],
  hungary: [19.5, 47.16],
  belgium: [4.46, 50.5],
  argentina: [-63.61, -38.41],
  japan: [138.25, 36.2],
  korea: [127.76, 35.9]
};

const FOOD_FEED_PACKAGING_REGEX = new RegExp(
  [
    'food', 'feed', 'hygiene', 'packaging', 'plastic', 'contact material',
    'migration', 'labelling', 'labeling', 'allergen', 'additive', 'contaminant',
    'mycotoxin', 'pesticide', 'maximum residue', 'mrl', 'microbiolog',
    'salmonella', 'listeria', 'campylobacter', 'veterinary', 'slaughter',
    'meat', 'poultry', 'dairy', 'fishery', 'organic', 'traceability',
    'official control', 'zoonos', 'animal health', 'bisphenol', 'pfas',
    'recycled', 'novel food', 'gmo', 'health claim', 'nutrition', 'efsa',
    'traces', 'sanitary', 'phytosanitary', '10/2011', '2022/1616', '178/2002',
    '852/2004', '853/2004', '2017/625', '2023/915', '183/2005', '767/2009',
    '1169/2011', 'ppwr', 'eudr', 'fødevar', 'foder', 'emballage', 'plast'
  ].join('|'),
  'i'
);

function matchesDomain(text) {
  return FOOD_FEED_PACKAGING_REGEX.test(text || '');
}

function classifyTopics(text) {
  const t = (text || '').toLowerCase();
  const topics = [];

  if (
    /emballage|plast|kontaktmaterial|migration|bisphenol|pfas|genanvendt|pap|karton|metal|keramik|glasstykker|packaging|plastic|contact material|recycled|10\/2011|2022\/1616|1935\/2004|2023\/2006|ppwr|fcm/.test(
      t
    )
  ) {
    topics.push('packaging');
  }

  if (
    /foder|feed|linseed|groundnut|mykotoksin|mycotoxin|aflatoxin|183\/2005|767\/2009|1831\/2003|korn|soja|raps/.test(
      t
    )
  ) {
    topics.push('feed');
  }

  if (
    /veterinær|dyresundhed|woah|oie|influenza|swine|fever|bluetongue|zoonos|slagteri|kød|svinekød|oksekød|fjerkræ|kylling|pålæg|meat|poultry|pui|animal health|slaughter|veterinary|853\/2004|2016\/429|traces|sanitary/.test(
      t
    )
  ) {
    topics.push('veterinary');
  }

  if (
    /fødevar|hygiejne|mærkning|allergen|salmonella|listeria|campylobacter|pesticid|mrl|food|hygiene|labelling|labeling|allergen|contaminant|novel food|dairy|mejeri|fiskeri|178\/2002|852\/2004|1169\/2011|2023\/915|2073\/2005|2017\/625|additive|organic|tilbagekald/.test(
      t
    )
  ) {
    topics.push('food');
  }

  return topics.length ? topics : ['food'];
}

function extractText(val, fallback = '') {
  if (!val) return fallback;
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) {
    const mapped = val.map((item) => extractText(item, '')).filter(Boolean);
    return mapped.length ? mapped.join(', ') : fallback;
  }
  if (typeof val === 'object') {
    return (
      val.name ||
      val.description ||
      val.label ||
      val.countryName ||
      val.value ||
      val.code ||
      fallback
    );
  }
  return String(val);
}

function toDanishEurLexUrl(url) {
  if (!url) return 'https://eur-lex.europa.eu/homepage.html?locale=da';
  return url.replace('/legal-content/EN/', '/legal-content/DA/');
}

function geocodeText(text, fallback = [4.37, 50.85], offsetIdx = 0) {
  const lower = (text || '').toLowerCase();
  for (const [country, coords] of Object.entries(COUNTRY_COORDS)) {
    if (lower.includes(country)) {
      const jitter = (offsetIdx % 5) * 0.18;
      return [coords[0] + jitter, coords[1] + jitter * 0.6];
    }
  }
  return [fallback[0] + (offsetIdx % 4) * 0.08, fallback[1] + (offsetIdx % 3) * 0.06];
}

const KEY_HUBS = [
  { name: 'Storebælt / Korsør', lat: 55.34, lon: 11.03, region: 'DK', type: 'waterways' },
  { name: 'Kielerkanalen / Brunsbüttel', lat: 53.89, lon: 9.14, region: 'EU', type: 'waterways' },
  { name: 'Rotterdam Havn', lat: 51.95, lon: 4.14, region: 'EU', type: 'waterways' },
  { name: 'Suezkanalen', lat: 30.58, lon: 32.27, region: 'GLOBAL', type: 'waterways' },
  { name: 'Bab el-Mandeb', lat: 12.58, lon: 43.33, region: 'GLOBAL', type: 'waterways' },
  { name: 'Lunderskov / Trekantområdet', lat: 55.48, lon: 9.3, region: 'DK', type: 'industry' },
  { name: 'Aarhus Havn & Industri', lat: 56.15, lon: 10.22, region: 'DK', type: 'industry' }
];

function parseRssItems(xmlText, limit = 50) {
  const items = [];
  const itemMatches = xmlText.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const raw of itemMatches.slice(0, limit)) {
    const title = (
      raw.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i)?.[1] ||
      raw.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ||
      ''
    )
      .replace(/<[^>]+>/g, '')
      .trim();
    const link = (raw.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || '').trim();
    const pubDate = (
      raw.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] || new Date().toISOString()
    ).trim();
    const desc = (
      raw.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i)?.[1] ||
      raw.match(/<description>([\s\S]*?)<\/description>/i)?.[1] ||
      ''
    )
      .replace(/<[^>]+>/g, '')
      .trim()
      .slice(0, 260);

    if (title) {
      items.push({ title, link, pubDate, desc });
    }
  }
  return items;
}

async function fetchEnergyPrices() {
  const endpoints = [
    'https://api.energidataservice.dk/dataset/DayAheadPrices?limit=6&sort=TimeDK%20DESC',
    'https://api.energidataservice.dk/dataset/Elspotprices?limit=6&sort=HourDK%20DESC'
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const json = await res.json();
      const records = json.records || [];
      if (!records.length) continue;

      const dk1 = records.find((r) => r.PriceArea === 'DK1');
      const dk2 = records.find((r) => r.PriceArea === 'DK2');
      const features = [];

      if (dk1) {
        const priceDkk = dk1.DayAheadPriceDKK ?? dk1.SpotPriceDKK ?? 0;
        const timeStr = dk1.TimeDK || dk1.HourDK || '';
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [9.5, 55.7] },
          properties: {
            id: `energy-dk1-${timeStr}`,
            layer: 'energy_infra',
            region: 'DK',
            topics: ['general'],
            severity: priceDkk > 1200 ? 'high' : 'info',
            title: `Elspot DK1 (Vest): ${Math.round(priceDkk)} DKK/MWh`,
            summary: `Timepris (${timeStr.slice(11, 16)}): ${(priceDkk / 1000).toFixed(2)} kr./kWh ekskl. tariffer.`,
            source: 'Energi Data Service',
            timestamp: timeStr || new Date().toISOString(),
            url: 'https://www.energidataservice.dk/tso-electricity/DayAheadPrices'
          }
        });
      }

      if (dk2) {
        const priceDkk = dk2.DayAheadPriceDKK ?? dk2.SpotPriceDKK ?? 0;
        const timeStr = dk2.TimeDK || dk2.HourDK || '';
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [12.1, 55.65] },
          properties: {
            id: `energy-dk2-${timeStr}`,
            layer: 'energy_infra',
            region: 'DK',
            topics: ['general'],
            severity: priceDkk > 1200 ? 'high' : 'info',
            title: `Elspot DK2 (Øst): ${Math.round(priceDkk)} DKK/MWh`,
            summary: `Timepris (${timeStr.slice(11, 16)}): ${(priceDkk / 1000).toFixed(2)} kr./kWh ekskl. tariffer.`,
            source: 'Energi Data Service',
            timestamp: timeStr || new Date().toISOString(),
            url: 'https://www.energidataservice.dk/tso-electricity/DayAheadPrices'
          }
        });
      }

      if (features.length) return features;
    } catch {
      // Prøv næste endpoint
    }
  }
  return [];
}

async function fetchWoahAnimalHealth() {
  try {
    const res = await fetch('https://www.woah.org/en/feed/', {
      headers: { 'User-Agent': 'SupplyRegulatoryRadar/1.0' }
    });
    const xml = await res.text();
    const items = parseRssItems(xml, 10);

    const features = items.map((item, idx) => {
      const combined = `${item.title} ${item.desc}`;
      const isOutbreak =
        /influenza|swine|fever|foot-and-mouth|bluetongue|disease|outbreak|wahis|peste|anthrax/i.test(
          combined
        );
      return {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: geocodeText(combined, [2.35, 48.85], idx)
        },
        properties: {
          id: `woah-${idx}`,
          layer: 'animal_health',
          region: 'GLOBAL',
          topics: ['veterinary'],
          severity: isOutbreak ? 'high' : 'medium',
          title: `WOAH (OIE): ${item.title}`,
          summary:
            item.desc ||
            'Opdatering fra World Organisation for Animal Health (dyresundhed & eksportrestriktioner).',
          source: 'WOAH / OIE',
          timestamp: item.pubDate,
          url: item.link || 'https://wahis.woah.org/#/events'
        }
      };
    });

    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [2.31, 48.85] },
      properties: {
        id: 'woah-wahis-portal',
        layer: 'animal_health',
        region: 'GLOBAL',
        topics: ['veterinary'],
        severity: 'medium',
        title: 'WOAH WAHIS – Globale Udbrudsrapporter',
        summary:
          'Officielle notifikationer om fugleinfluenza, afrikansk svinepest og mund- og klovesyge.',
        source: 'WOAH WAHIS',
        timestamp: new Date().toISOString(),
        url: 'https://wahis.woah.org/#/events'
      }
    });

    return features;
  } catch {
    return [];
  }
}

// Danske tilbagekaldelser fra Fødevarestyrelsen
async function fetchFvstRecalls() {
  const nowIso = new Date().toISOString();
  const collected = [];
  const seenUrls = new Set();

  // 1. Forsøg Fødevarestyrelsens RSS-feed
  try {
    const rssRes = await fetch('https://foedevarestyrelsen.dk/rss/tilbagekaldelser', {
      headers: { 'User-Agent': 'SupplyRegulatoryRadar/1.0' }
    });
    if (rssRes.ok) {
      const xml = await rssRes.text();
      const items = parseRssItems(xml, 10);
      for (const item of items) {
        if (!item.link || seenUrls.has(item.link)) continue;
        seenUrls.add(item.link);
        collected.push({
          title: item.title,
          desc: item.desc,
          link: item.link,
          pubDate: item.pubDate
        });
      }
    }
  } catch {
    // Fortsæt til HTML-fallback
  }

  // 2. Fallback: Hent direkte fra tilbagekaldelsesoversigten på foedevarestyrelsen.dk
  if (collected.length === 0) {
    try {
      const htmlRes = await fetch('https://foedevarestyrelsen.dk/nyheder/tilbagekaldelser', {
        headers: { 'User-Agent': 'SupplyRegulatoryRadar/1.0' }
      });
      if (htmlRes.ok) {
        const html = await htmlRes.text();
        const linkRegex = /<a[^>]+href="(\/nyheder\/tilbagekaldelser\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
        let match;
        while ((match = linkRegex.exec(html)) !== null && collected.length < 8) {
          const path = match[1];
          const fullUrl = `https://foedevarestyrelsen.dk${path}`;
          const rawTitle = match[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          if (!rawTitle || rawTitle.length < 12 || seenUrls.has(fullUrl)) continue;
          seenUrls.add(fullUrl);
          collected.push({
            title: rawTitle,
            desc: 'Officiel dansk tilbagekaldelse publiceret af Fødevarestyrelsen (klik for batchnumre, årsag og leverandør).',
            link: fullUrl,
            pubDate: nowIso
          });
        }
      }
    } catch {
      // Fortsæt til portal-kort
    }
  }

  const dkCoords = [
    [12.35, 55.66], // Glostrup (FVST)
    [10.2, 56.15],  // Aarhus
    [9.47, 55.49],  // Kolding
    [10.38, 55.39], // Odense
    [9.92, 57.04],  // Aalborg
    [8.45, 55.47],  // Esbjerg
    [11.79, 55.23], // Næstved
    [9.53, 55.71]   // Vejle
  ];

  const features = collected.slice(0, 8).map((item, idx) => ({
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: dkCoords[idx % dkCoords.length]
    },
    properties: {
      id: `fvst-recall-${idx}`,
      layer: 'rasff',
      region: 'DK',
      topics: classifyTopics(`${item.title} ${item.desc}`),
      severity: 'high',
      title: `FVST Tilbagekaldelse: ${item.title}`,
      summary: item.desc || 'Dansk tilbagekaldelse af fødevare, foder eller emballage.',
      source: 'Fødevarestyrelsen (DK)',
      timestamp: item.pubDate,
      url: item.link
    }
  }));

  features.push({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [12.35, 55.66] },
    properties: {
      id: 'fvst-recalls-portal',
      layer: 'rasff',
      region: 'DK',
      topics: ['food', 'feed', 'packaging', 'veterinary'],
      severity: 'high',
      title: 'Fødevarestyrelsen: Alle Aktive Tilbagekaldelser i
