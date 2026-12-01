const KEY_HUBS = [
  { name: 'Storebælt / Korsør', lat: 55.34, lon: 11.03, region: 'DK', type: 'waterways' },
  { name: 'Kielerkanalen / Brunsbüttel', lat: 53.89, lon: 9.14, region: 'EU', type: 'waterways' },
  { name: 'Rotterdam Havn', lat: 51.95, lon: 4.14, region: 'EU', type: 'waterways' },
  { name: 'Suezkanalen', lat: 30.58, lon: 32.27, region: 'GLOBAL', type: 'waterways' },
  { name: 'Bab el-Mandeb', lat: 12.58, lon: 43.33, region: 'GLOBAL', type: 'waterways' },
  { name: 'Lunderskov / Trekantområdet', lat: 55.48, lon: 9.30, region: 'DK', type: 'industry' },
  { name: 'Aarhus Havn & Industri', lat: 56.15, lon: 10.22, region: 'DK', type: 'industry' }
];

function parseRssItems(xmlText, limit = 8) {
  const items = [];
  const itemMatches = xmlText.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const raw of itemMatches.slice(0, limit)) {
    const title = (raw.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i)?.[1] ||
      raw.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '')
      .replace(/<[^>]+>/g, '')
      .trim();
    const link = (raw.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || '').trim();
    const pubDate = (raw.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] || new Date().toISOString()).trim();
    const desc = (raw.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i)?.[1] ||
      raw.match(/<description>([\s\S]*?)<\/description>/i)?.[1] || '')
      .replace(/<[^>]+>/g, '')
      .trim()
      .slice(0, 220);

    if (title) {
      items.push({ title, link, pubDate, desc });
    }
  }
  return items;
}

async function fetchEnergyPrices() {
  try {
    const res = await fetch(
      'https://api.energidataservice.dk/dataset/Elspotprices?limit=4&sort=HourDK%20DESC'
    );
    const json = await res.json();
    const records = json.records || [];
    const dk1 = records.find((r) => r.PriceArea === 'DK1');
    const dk2 = records.find((r) => r.PriceArea === 'DK2');
    const features = [];

    if (dk1) {
      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [9.50, 55.70] },
        properties: {
          id: `energy-dk1-${dk1.HourDK}`,
          layer: 'energy_infra',
          severity: dk1.SpotPriceDKK > 1200 ? 'high' : 'info',
          title: `Elspot DK1 (Vest): ${Math.round(dk1.SpotPriceDKK)} DKK/MWh`,
          summary: `Timepris (${dk1.HourDK.slice(11, 16)}): ${(dk1.SpotPriceDKK / 1000).toFixed(2)} kr./kWh ekskl. tariffer.`,
          source: 'Energi Data Service',
          timestamp: dk1.HourDK,
          url: 'https://www.energidataservice.dk/'
        }
      });
    }
    if (dk2) {
      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [12.10, 55.65] },
        properties: {
          id: `energy-dk2-${dk2.HourDK}`,
          layer: 'energy_infra',
          severity: dk2.SpotPriceDKK > 1200 ? 'high' : 'info',
          title: `Elspot DK2 (Øst): ${Math.round(dk2.SpotPriceDKK)} DKK/MWh`,
          summary: `Timepris (${dk2.HourDK.slice(11, 16)}): ${(dk2.SpotPriceDKK / 1000).toFixed(2)} kr./kWh ekskl. tariffer.`,
          source: 'Energi Data Service',
          timestamp: dk2.HourDK,
          url: 'https://www.energidataservice.dk/'
        }
      });
    }
    return features;
  } catch {
    return [];
  }
}

async function fetchWeatherHubs() {
  const weatherPoints = [
    { name: 'Storebælt / Nyborg', lat: 55.31, lon: 10.79 },
    { name: 'Rotterdam / Nordsøen', lat: 51.95, lon: 4.14 },
    { name: 'Suez / Østlige Middelhav', lat: 30.58, lon: 32.27 },
    { name: 'São Paulo (Kaffe/Sukker-bælte)', lat: -23.55, lon: -46.63 },
    { name: 'Midtvesten USA (Korn/Soja)', lat: 41.87, lon: -93.09 }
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

async function fetchEurLexRegulatory() {
  try {
    const res = await fetch('https://eur-lex.europa.eu/EN/display-feed.rss?rssId=162');
    const xml = await res.text();
    const items = parseRssItems(xml, 6);

    return items.map((item, idx) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [4.35 + idx * 0.04, 50.84 + (idx % 3) * 0.03]
      },
      properties: {
        id: `eurlex-${idx}`,
        layer: 'regulatory',
        severity: 'medium',
        title: item.title,
        summary: item.desc || 'Ny EU-retsakt / regulering publiceret i EUR-Lex.',
        source: 'EUR-Lex (CELEX)',
        timestamp: item.pubDate,
        url: item.link || 'https://eur-lex.europa.eu/'
      }
    }));
  } catch {
    return [];
  }
}

async function fetchSupabaseCompanies() {
  const sbUrl = process.env.SUPABASE_URL;
  const sbKey = process.env.SUPABASE_ANON_KEY;
  if (!sbUrl || !sbKey) return [];

  try {
    const res = await fetch(`${sbUrl}/rest/v1/companies?select=*&limit=25`, {
      headers: {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`
      }
    });
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];

    return rows
      .filter((r) => r.lat && r.lon)
      .map((r, idx) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [Number(r.lon), Number(r.lat)] },
        properties: {
          id: `sb-comp-${r.id || idx}`,
          layer: 'industry',
          severity: 'info',
          title: r.name || 'Virksomhed (Supabase)',
          summary: `CVR: ${r.cvr || '-'} | Afstand: ${r.distance_km ?? '?'} km | Score: ${r.match_score ?? '-'}`,
          source: 'Supabase CVR Radar',
          timestamp: r.updated_at || new Date().toISOString(),
          url: r.cvr ? `https://datacvr.virk.dk/gateway/virksomhed/hentVirksomhed?cvrnummer=${r.cvr}` : ''
        }
      }));
  } catch {
    return [];
  }
}

function getBaselineNodes() {
  return [
    ...KEY_HUBS.map((hub, idx) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [hub.lon, hub.lat] },
      properties: {
        id: `hub-${idx}`,
        layer: hub.type,
        severity: hub.region === 'GLOBAL' ? 'medium' : 'info',
        title: `Knudepunkt: ${hub.name}`,
        summary:
          hub.type === 'waterways'
            ? 'Kritisk maritim transportkorridor – klar til AISStream live-kobling.'
            : 'Regionalt industri- og logistikområde.',
        source: 'Strukturkort',
        timestamp: new Date().toISOString(),
        url: ''
      }
    })),
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [4.37, 50.85] },
      properties: {
        id: 'rasff-portal',
        layer: 'rasff',
        severity: 'high',
        title: 'EU RASFF Window (Fødevarer & Foder)',
        summary: 'Overvågning af grænseafvisninger, mikrobiologi og tilbagekaldelser i EU.',
        source: 'EU RASFF',
        timestamp: new Date().toISOString(),
        url: 'https://webgate.ec.europa.eu/rasff-window/screen/search'
      }
    }
  ];
}

export async function handler() {
  const [energy, weather, regulatory, sbCompanies] = await Promise.all([
    fetchEnergyPrices(),
    fetchWeatherHubs(),
    fetchEurLexRegulatory(),
    fetchSupabaseCompanies()
  ]);

  const features = [
    ...energy,
    ...weather,
    ...regulatory,
    ...sbCompanies,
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
