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

  return topics.length ? topics : ['general'];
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

function parseRssItems(xmlText, limit = 60) {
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

async function fetchFvstRecalls() {
  const nowIso = new Date().toISOString();
  const collected = [];
  const seenUrls = new Set();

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
    [12.35, 55.66],
    [10.2, 56.15],
    [9.47, 55.49],
    [10.38, 55.39],
    [9.92, 57.04],
    [8.45, 55.47],
    [11.79, 55.23],
    [9.53, 55.71]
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
      title: 'Fødevarestyrelsen: Alle Aktive Tilbagekaldelser i Danmark',
      summary:
        'Samlet dansk oversigt over tilbagekaldte fødevarer, foder og fødevarekontaktmaterialer med batchnumre og årsager.',
      source: 'Fødevarestyrelsen (DK)',
      timestamp: nowIso,
      url: 'https://foedevarestyrelsen.dk/nyheder/tilbagekaldelser'
    }
  });

  return features;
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

async function fetchEurLexLegislation() {
  const nowIso = new Date().toISOString();

  const feeds = [
    'https://eur-lex.europa.eu/EN/display-feed.rss?rssId=162',
    'https://eur-lex.europa.eu/EN/display-feed.rss?rssId=161'
  ];

  const seenTitles = new Set();
  const liveItems = [];

  for (const feedUrl of feeds) {
    try {
      const res = await fetch(feedUrl);
      const xml = await res.text();
      const items = parseRssItems(xml, 60);
      for (const item of items) {
        if (seenTitles.has(item.title)) continue;
        if (matchesDomain(`${item.title} ${item.desc}`)) {
          seenTitles.add(item.title);
          liveItems.push(item);
        }
      }
    } catch {
      // Fortsæt til næste feed
    }
  }

  const mappedLive = liveItems.slice(0, 12).map((item, idx) => ({
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: [4.35 + (idx % 4) * 0.04, 50.84 + Math.floor(idx / 4) * 0.03]
    },
    properties: {
      id: `eurlex-live-${idx}`,
      layer: 'regulatory',
      region: 'EU',
      topics: classifyTopics(`${item.title} ${item.desc}`),
      severity: /plastic|packaging|contaminant|mycotoxin|pfas|recall|ban/i.test(item.title)
        ? 'high'
        : 'medium',
      title: `EUR-Lex (Ny): ${item.title}`,
      summary: item.desc || 'Ny EU-forordning / gennemførelsesretsakt inden for fødevarer, foder eller emballage.',
      source: 'EUR-Lex Live (DA)',
      timestamp: item.pubDate,
      url: toDanishEurLexUrl(item.link)
    }
  }));

  const coreEurLex = [
    {
      id: 'celex-1935-2004',
      coords: [4.37, 50.86],
      topics: ['packaging', 'food'],
      severity: 'medium',
      title: 'CELEX 32004R1935 – Rammeforordningen for fødevarekontaktmaterialer (FCM)',
      summary:
        'Grundlæggende EU-krav om inerthed, sporbarhed i alle led og overensstemmelseserklæringer (DoC) for al emballage.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:02004R1935-20210327'
    },
    {
      id: 'celex-10-2011',
      coords: [4.39, 50.86],
      topics: ['packaging', 'food'],
      severity: 'high',
      title: 'CELEX 32011R0010 – Plastforordningen (Positivliste & Migrationstest)',
      summary:
        'Konsolideret tekst med godkendte monomerer/additiver, samlede og specifikke migrationsgrænser (OML/SML) og simulanter.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:02011R0010-20230831'
    },
    {
      id: 'celex-2022-1616',
      coords: [4.41, 50.85],
      topics: ['packaging'],
      severity: 'high',
      title: 'CELEX 32022R1616 – Genanvendt plast i fødevareemballage',
      summary:
        'Krav til genanvendelsesteknologier, kvalitetssikringssystemer og overensstemmelseserklæringer ved brug af rPET/genanvendt plast.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:32022R1616'
    },
    {
      id: 'celex-2025-40-ppwr',
      coords: [4.43, 50.85],
      topics: ['packaging'],
      severity: 'high',
      title: 'CELEX 32025R0040 – EU Emballage- og emballageaffaldsforordningen (PPWR)',
      summary:
        'Nye EU-regler om genanvendelighed, minimumsindhold af genanvendt plast, PFAS-grænseværdier i emballage og mærkning.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:32025R0040'
    },
    {
      id: 'celex-178-2002',
      coords: [4.35, 50.83],
      topics: ['food', 'feed'],
      severity: 'medium',
      title: 'CELEX 32002R0178 – Fødevareforordningen (Sporbarhed, Tilbagetrækning & EFSA)',
      summary:
        'Hovedforordningen om fødevaresikkerhed, ét-led-frem/ét-led-tilbage sporbarhed og pligt til tilbagetrækning/tilbagekaldelse.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:02002R0178-20240701'
    },
    {
      id: 'celex-852-2004',
      coords: [4.37, 50.83],
      topics: ['food'],
      severity: 'medium',
      title: 'CELEX 32004R0852 – Fødevarehygiejneforordningen (HACCP & GHP)',
      summary:
        'Generelle hygiejnebestemmelser for fødevarevirksomheder, krav til HACCP-baseret egenkontrol og god hygiejnepraksis.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:02004R0852-20210324'
    },
    {
      id: 'celex-2023-915',
      coords: [4.39, 50.83],
      topics: ['food', 'feed'],
      severity: 'high',
      title: 'CELEX 32023R0915 – Grænseværdier for kontaminanter (Mykotoksiner, Tungmetaller, PFAS)',
      summary:
        'Gældende maksimalgrænseværdier i fødevarer for aflatoksiner, ochratoksin A, DON, zearalenon, bly, cadmium, kviksølv og PFAS.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:32023R0915'
    },
    {
      id: 'celex-2073-2005',
      coords: [4.41, 50.82],
      topics: ['food', 'veterinary'],
      severity: 'medium',
      title: 'CELEX 32005R2073 – Mikrobiologiske kriterier for fødevarer',
      summary:
        'Fødevaresikkerheds- og proceshygiejnekriterier for bl.a. Listeria monocytogenes, Salmonella, E. coli og udtagning af prøveplaner.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:02005R2073-20200308'
    },
    {
      id: 'celex-1169-2011',
      coords: [4.43, 50.82],
      topics: ['food'],
      severity: 'info',
      title: 'CELEX 32011R1169 – Mærkningsforordningen (Allergener & Næringsdeklaration)',
      summary:
        'Regler for obligatorisk fødevareinformation, fremhævelse af allergener, oprindelsesland og holdbarhedsmærkning.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:02011R1169-20180101'
    },
    {
      id: 'celex-183-2005',
      coords: [4.34, 50.87],
      topics: ['feed'],
      severity: 'medium',
      title: 'CELEX 32005R0183 – Foderhygiejneforordningen',
      summary:
        'EU-krav til fodervirksomheders registrering/godkendelse, HACCP, sporbarhed og forebyggelse af krydskontaminering.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:02005R0183-20220128'
    },
    {
      id: 'celex-767-2009',
      coords: [4.36, 50.87],
      topics: ['feed'],
      severity: 'medium',
      title: 'CELEX 32009R0767 – Markedsføring og mærkning af foder',
      summary:
        'Regler for fodermidler, foderblandinger, deklaration af analytiske bestanddele og uønskede stoffer i foder.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:02009R0767-20181226'
    },
    {
      id: 'celex-853-2004',
      coords: [4.42, 50.84],
      topics: ['veterinary', 'food'],
      severity: 'medium',
      title: 'CELEX 32004R0853 – Særlige hygiejnebestemmelser for animalske fødevarer',
      summary:
        'Krav til slagterier, opskæringsvirksomheder, kødtilberedning, sundhedsmærke/identifikationsmærke og kølekæde.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:02004R0853-20241109'
    },
    {
      id: 'celex-2016-429',
      coords: [4.44, 50.84],
      topics: ['veterinary'],
      severity: 'high',
      title: 'CELEX 32016R0429 – EU Dyresundhedsloven (Animal Health Law)',
      summary:
        'EU’s samlede regelsæt for forebyggelse og bekæmpelse af overførbare dyresygdomme, flytning af dyr og sundhedscertifikater.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:02016R0429-20210421'
    },
    {
      id: 'celex-2017-625',
      coords: [4.45, 50.86],
      topics: ['food', 'feed', 'veterinary', 'packaging'],
      severity: 'medium',
      title: 'CELEX 32017R0625 – Kontrolforordningen (Offentlig kontrol & TRACES)',
      summary:
        'Tværgående EU-regler for myndighedskontrol, audit, grænsekontrolstationer, TRACES-certifikater og prøveudtagning.',
      url: 'https://eur-lex.europa.eu/legal-content/DA/TXT/?uri=CELEX:02017R0625-20250105'
    }
  ];

  const mappedCore = coreEurLex.map((item) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: item.coords },
    properties: {
      id: item.id,
      layer: 'regulatory',
      region: 'EU',
      topics: item.topics,
      severity: item.severity,
      title: item.title,
      summary: item.summary,
      source: 'EUR-Lex CELEX (DA)',
      timestamp: nowIso,
      url: item.url
    }
  }));

  return [...mappedLive, ...mappedCore];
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
  const [energy, animalHealth, fvstRecalls, rasff, weather, eurLex] = await Promise.all([
    fetchEnergyPrices(),
    fetchWoahAnimalHealth(),
    fetchFvstRecalls(),
    fetchRasffAlerts(),
    fetchWeatherHubs(),
    fetchEurLexLegislation()
  ]);

  const features = [
    ...fvstRecalls,
    ...rasff,
    ...eurLex,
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
