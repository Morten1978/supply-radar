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
    'fødevar', 'foder', 'hygiejne', 'emballage', 'plast', 'kontaktmaterial',
    'migration', 'mærkning', 'allergen', 'tilsætningsstof', 'kontaminant',
    'mykotoksin', 'pesticid', 'restkoncentration', 'mikrobiologi', 'salmonella',
    'listeria', 'campylobacter', 'veterinær', 'slagteri', 'kød', 'mejeri',
    'fiskeri', 'økologi', 'sporbarhed', 'eksportcertifikat', 'kontrol',
    'zoonos', 'dyresundhed', 'bisphenol', 'pfas', 'genanvendt', 'affald',
    'novel food', 'gmo', 'genmodificer', 'anprisning', 'kosttilskud',
    'food', 'feed', 'hygiene', 'packaging', 'plastic', 'contact material',
    'migration', 'labelling', 'labeling', 'allergen', 'additive', 'contaminant',
    'mycotoxin', 'pesticide', 'maximum residue', 'mrl', 'microbiolog',
    'salmonella', 'listeria', 'veterinary', 'slaughter', 'meat', 'dairy',
    'fishery', 'organic', 'traceability', 'official control', 'zoonos',
    'animal health', 'bisphenol', 'pfas', 'recycled', 'novel food', 'gmo',
    'health claim', 'nutrition', 'efsa', 'traces', 'sanitary', 'phytosanitary'
  ].join('|'),
  'i'
);

function matchesDomain(text) {
  return FOOD_FEED_PACKAGING_REGEX.test(text || '');
}

// Klassificerer hændelsen i faglige emnetags til hurtig filtrering i UI
function classifyTopics(text) {
  const t = (text || '').toLowerCase();
  const topics = [];
  if (/emballage|plast|kontaktmaterial|migration|bisphenol|pfas|genanvendt|packaging|plastic|contact material|recycled|10\/2011|2022\/1616|fcm/.test(t)) {
    topics.push('packaging');
  }
  if (/foder|feed|linseed|groundnut|mykotoksin|mycotoxin|aflatoxin/.test(t)) {
    topics.push('feed');
  }
  if (/veterinær|dyresundhed|woah|oie|influenza|swine|fever|bluetongue|zoonos|slagteri|kød|meat|poultry|pui|animal health|slaughter|veterinary/.test(t)) {
    topics.push('veterinary');
  }
  if (/fødevar|hygiejne|mærkning|allergen|salmonella|listeria|pesticid|food|hygiene|labelling|allergen|contaminant|novel food|dairy|baby food/.test(t)) {
    topics.push('food');
  }
  return topics.length ? topics : ['general'];
}

// Udtrækker ren tekst fra både strenge, arrays og EU-API-objekter ({ name / description / label })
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

function parseRssItems(xmlText, limit = 25) {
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

async function fetchRasffAlerts() {
  try {
    const res = await fetch(
      'https://webgate.ec.europa.eu/rasff-window/backend/public/notification/search/consolidated/',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          parameters: { pageNumber: 1, pageSize: 12 },
          sort: { field: 'EC_VALIDATION_DATE', direction: 'DESC' }
        })
      }
    );

    if (res.ok) {
      const data = await res.json();
      const list = data.notifications || data.content || data.results || [];
      if (Array.isArray(list) && list.length > 0) {
        return list.slice(0, 12).map((n, idx) => {
          const subject = extractText(n.subject || n.product, 'RASFF Fødevareadvarsel');
          const origin = extractText(n.originCountries || n.origin, 'EU / Import');
          const notifying = extractText(n.notifyingCountry, 'EU');
          const category = extractText(n.productCategory, 'Fødevarer/Foder/FCM');
          const ref = extractText(n.reference, `rasff-${idx}`);
          const notifId = n.id || n.notificationId;
          const directUrl = notifId
            ? `https://webgate.ec.europa.eu/rasff-window/screen/notification/${notifId}`
            : `https://webgate.ec.europa.eu/rasff-window/screen/search?reference=${encodeURIComponent(ref)}`;

          return {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: geocodeText(`${origin} ${subject}`, [4.37, 50.85], idx)
            },
            properties: {
              id: `rasff-${ref}`,
              layer: 'rasff',
              region: 'EU',
              topics: classifyTopics(`${subject} ${category}`),
              severity: 'high',
              title: `RASFF (${ref}): ${subject}`,
              summary: `Oprindelse: ${origin} | Anmeldt af: ${notifying} | Kategori: ${category}`,
              source: 'EU RASFF Live',
              timestamp: n.ecValidationDate || new Date().toISOString(),
              url: directUrl
            }
          };
        });
      }
    }
  } catch {
    // Fallback til portal-node
  }

  return [
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [4.37, 50.85] },
      properties: {
        id: 'rasff-portal',
        layer: 'rasff',
        region: 'EU',
        topics: ['food', 'feed', 'packaging'],
        severity: 'high',
        title: 'EU RASFF Window (Fødevarer, Foder & Emballage/FCM)',
        summary: 'Overvågning af grænseafvisninger, mikrobiologi, mykotoksiner og migration fra emballage.',
        source: 'EU RASFF',
        timestamp: new Date().toISOString(),
        url: 'https://webgate.ec.europa.eu/rasff-window/screen/search'
      }
    }
  ];
}

async function fetchWeatherHubs() {
  const weatherPoints = [
    { name: 'Storebælt / Nyborg', lat: 55.31, lon: 10.79, region: 'DK' },
    { name: 'Rotterdam / Nordsøen', lat: 51.95, lon: 4.14, region: 'EU' },
    { name: 'Suez / Østlige Middelhav', lat: 30.58, lon: 32.27, region: 'GLOBAL' },
    { name: 'São Paulo (Kaffe/Sukker-bælte)', lat: -23.55, lon: -46.63, region: 'GLOBAL' },
    { name: 'Midtvesten USA (Korn/Soja)', lat: 41.87, lon: -93.09, region: 'GLOBAL' }
  ];

  const results = await Promise.all(
    weatherPoints.map(async (pt, idx) => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${pt.lat}&longitude=${pt.lon}&current=temperature_2m,wind_speed_10m,precipitation`;
        const res = await fetch(url);
        const data = await res.json();
        const cur = data.current || {};
        const wind = cur.wind_speed_10m ?? 0;
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [pt.lon, pt.lat] },
          properties: {
            id: `weather-${idx}`,
            layer: 'weather',
            region: pt.region,
            topics: ['general'],
            severity: wind > 45 ? 'high' : wind > 25 ? 'medium' : 'info',
            title: `Vejr & Logistik: ${pt.name}`,
            summary: `Temp: ${cur.temperature_2m}°C | Vind: ${wind} km/t | Nedbør: ${cur.precipitation} mm`,
            source: 'Open-Meteo Live',
            timestamp: cur.time || new Date().toISOString(),
            url: 'https://open-meteo.com/'
          }
        };
      } catch {
        return null;
      }
    })
  );

  return results.filter(Boolean);
}

async function fetchEurLexFoodFeedPackaging() {
  const feeds = [
    'https://eur-lex.europa.eu/EN/display-feed.rss?rssId=162',
    'https://eur-lex.europa.eu/EN/display-feed.rss?rssId=161'
  ];

  const collected = [];
  for (const feedUrl of feeds) {
    try {
      const res = await fetch(feedUrl);
      const xml = await res.text();
      const items = parseRssItems(xml, 35);
      for (const item of items) {
        if (matchesDomain(`${item.title} ${item.desc}`)) {
          collected.push(item);
        }
      }
    } catch {
      // Fortsæt til næste feed
    }
  }

  return collected.slice(0, 8).map((item, idx) => ({
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: [4.35 + (idx % 4) * 0.04, 50.84 + Math.floor(idx / 4) * 0.03]
    },
    properties: {
      id: `eurlex-food-${idx}`,
      layer: 'regulatory',
      region: 'EU',
      topics: classifyTopics(`${item.title} ${item.desc}`),
      severity: /plastic|packaging|contaminant|mycotoxin|pfas|recall|ban/i.test(item.title)
        ? 'high'
        : 'medium',
      title: `EU (EUR-Lex): ${item.title}`,
      summary: item.desc || 'EU-forordning / gennemførelsesretsakt inden for fødevarer, foder eller emballage.',
      source: 'EUR-Lex (EU)',
      timestamp: item.pubDate,
      url: item.link || 'https://eur-lex.europa.eu/'
    }
  }));
}

async function fetchDanishLegislation() {
  const features = [];
  const queries = ['fødevarer', 'foder', 'fødevarekontaktmaterialer', 'emballage'];
  const seenIds = new Set();

  for (const q of queries) {
    try {
      const url = `https://www.retsinformation.dk/api/documentsearch?ps=8&s=${encodeURIComponent(q)}&dt=10&dt=20`;
      const res = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'SupplyRegulatoryRadar/1.0'
        }
      });
      if (!res.ok) continue;
      const data = await res.json();
      const docs = data.documents || data.results || [];

      for (const doc of docs) {
        const docId = doc.id || doc.documentId || doc.accessionsnummer;
        if (!docId || seenIds.has(docId)) continue;
        seenIds.add(docId);

        const title = doc.title || doc.popularTitle || 'Dansk lov / bekendtgørelse';
        const ressort = doc.ressort || doc.ministry || 'Retsinformation';
        const pubDate = doc.publiceringsdato || doc.offentliggoerelsesDato || new Date().toISOString();
        const eliPath = doc.eliUrl || (doc.year && doc.number ? `/eli/lta/${doc.year}/${doc.number}` : '');

        features.push({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [12.56 + (features.length % 4) * 0.03, 55.67 + Math.floor(features.length / 4) * 0.02]
          },
          properties: {
            id: `retsinfo-${docId}`,
            layer: 'regulatory',
            region: 'DK',
            topics: classifyTopics(`${title} ${q}`),
            severity: 'medium',
            title: `DK Lovgivning: ${title}`,
            summary: `Ressort: ${ressort} | Bekendtgørelse/Lov om fødevarer, foder eller emballage.`,
            source: 'Retsinformation (DK)',
            timestamp: pubDate,
            url: eliPath
              ? `https://www.retsinformation.dk${eliPath}`
              : `https://www.retsinformation.dk/eli/retsinfo/${docId}`
          }
        });
      }
    } catch {
      // Fortsæt hvis et søgeord fejler
    }
  }

  features.push(
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [12.58, 55.68] },
      properties: {
        id: 'dk-retsinfo-fvm',
        layer: 'regulatory',
        region: 'DK',
        topics: ['food', 'feed', 'packaging'],
        severity: 'info',
        title: 'Retsinformation: Gældende Bekendtgørelser (Fødevarer, Foder & FCM)',
        summary:
          'Direkte opslag i danske bekendtgørelser om hygiejne, fødevarekontaktmaterialer (plast, pap, migration), mærkning og foder.',
        source: 'Retsinformation (DK)',
        timestamp: new Date().toISOString(),
        url: 'https://www.retsinformation.dk/documents?dt=10&dt=20&s=f%C3%B8devarekontaktmaterialer%20OR%20f%C3%B8devarehygiejne%20OR%20foder'
      }
    },
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [12.35, 55.66] },
      properties: {
        id: 'dk-fvst-fcm-vejledning',
        layer: 'regulatory',
        region: 'DK',
        topics: ['packaging'],
        severity: 'info',
        title: 'Fødevarestyrelsen: Vejledninger om Fødevarekontaktmaterialer & Plast',
        summary:
          'Officielle danske fortolkninger af EU 10/2011 (plast), EU 2022/1616 (genanvendt plast), overensstemmelseserklæringer (DoC) og PFAS-forbud.',
        source: 'Fødevarestyrelsen (DK)',
        timestamp: new Date().toISOString(),
        url: 'https://foedevarestyrelsen.dk/lovgivning/vejledninger'
      }
    }
  );

  return features.slice(0, 10);
}

function getBaselineNodes() {
  return KEY_HUBS.map((hub, idx) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [hub.lon, hub.lat] },
    properties: {
      id: `hub-${idx}`,
      layer: hub.type,
      region: hub.region,
      topics: ['general'],
      severity: hub.region === 'GLOBAL' ? 'medium' : 'info',
      title: `Knudepunkt: ${hub.name}`,
      summary:
        hub.type === 'waterways'
          ? 'Kritisk maritim transportkorridor.'
          : 'Regionalt industri- og logistikområde.',
      source: 'Strukturkort',
      timestamp: new Date().toISOString(),
      url: ''
    }
  }));
}

export async function handler() {
  const [energy, animalHealth, rasff, weather, eurLex, dkLaw] = await Promise.all([
    fetchEnergyPrices(),
    fetchWoahAnimalHealth(),
    fetchRasffAlerts(),
    fetchWeatherHubs(),
    fetchEurLexFoodFeedPackaging(),
    fetchDanishLegislation()
  ]);

  const features = [
    ...dkLaw,
    ...eurLex,
    ...rasff,
    ...animalHealth,
    ...energy,
    ...weather,
    ...getBaselineNodes()
  ];

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=180'
    },
    body: JSON.stringify({
      type: 'FeatureCollection',
      generatedAt: new Date().toISOString(),
      features
    })
  };
}
