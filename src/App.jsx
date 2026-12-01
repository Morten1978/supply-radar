import React, { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import {
  Activity,
  AlertTriangle,
  Building2,
  CloudRain,
  ExternalLink,
  Filter,
  Globe,
  Layers,
  MapPin,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  Ship,
  X,
  Zap
} from 'lucide-react';

const LAYER_CONFIG = [
  { id: 'rasff', label: 'Fødevarer & RASFF', color: '#ef4444', icon: AlertTriangle },
  { id: 'animal_health', label: 'WOAH / OIE Dyresundhed', color: '#ec4899', icon: ShieldAlert },
  { id: 'regulatory', label: 'Lovgivning (DK & EU)', color: '#a855f7', icon: Scale },
  { id: 'waterways', label: 'Søfart & Stræder', color: '#06b6d4', icon: Ship },
  { id: 'weather', label: 'Høst & Ekstremvejr', color: '#3b82f6', icon: CloudRain },
  { id: 'industry', label: 'DK Industri & Logistik', color: '#10b981', icon: Building2 },
  { id: 'energy_infra', label: 'Energi & Elpriser', color: '#f59e0b', icon: Zap }
];

const TOPIC_OPTIONS = [
  { id: 'all', label: 'Alle emner' },
  { id: 'packaging', label: 'Emballage & Plast' },
  { id: 'food', label: 'Fødevarer' },
  { id: 'feed', label: 'Foder' },
  { id: 'veterinary', label: 'Veterinær & Dyr' }
];

const VIEWS = {
  global: { label: 'Global Forsyning', center: [12, 24], zoom: 1.8 },
  dk: { label: 'DK / Nordeuropa', center: [10.2, 55.6], zoom: 6.1 }
};

const RANGE_MS = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000
};

const SEVERITY_WEIGHT = { high: 3, medium: 2, info: 1 };

export default function App() {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);

  const initialParams = useMemo(() => new URLSearchParams(window.location.search), []);

  const [view, setView] = useState(initialParams.get('view') || 'dk');
  const [timeRange, setTimeRange] = useState(initialParams.get('timeRange') || '30d');
  const [severityFilter, setSeverityFilter] = useState(initialParams.get('severity') || 'all');
  const [regionFilter, setRegionFilter] = useState(initialParams.get('region') || 'all');
  const [topicFilter, setTopicFilter] = useState(initialParams.get('topic') || 'all');
  const [sortBy, setSortBy] = useState(initialParams.get('sort') || 'newest');
  const [searchQuery, setSearchQuery] = useState(initialParams.get('q') || '');
  const [activeLayers, setActiveLayers] = useState(() => {
    const raw = initialParams.get('layers');
    return raw !== null ? (raw ? raw.split(',') : []) : LAYER_CONFIG.map((l) => l.id);
  });

  const [geoData, setGeoData] = useState({ type: 'FeatureCollection', features: [] });
  const [selectedFeature, setSelectedFeature] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('view', view);
    params.set('timeRange', timeRange);
    params.set('severity', severityFilter);
    params.set('region', regionFilter);
    params.set('topic', topicFilter);
    params.set('sort', sortBy);
    if (searchQuery) params.set('q', searchQuery);
    params.set('layers', activeLayers.join(','));
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
  }, [view, timeRange, severityFilter, regionFilter, topicFilter, sortBy, searchQuery, activeLayers]);

  const loadFeed = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/feed');
      const data = await res.json();
      setGeoData(data);
      setLastUpdated(new Date().toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' }));
    } catch (err) {
      console.error('Fejl ved hentning af feed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
    const interval = setInterval(loadFeed, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const filteredFeatures = useMemo(() => {
    const now = Date.now();
    const maxAge = RANGE_MS[timeRange] || RANGE_MS['30d'];
    const q = searchQuery.trim().toLowerCase();

    const list = (geoData.features || []).filter((f) => {
      const p = f.properties || {};

      // 1. Kortlag
      if (!activeLayers.includes(p.layer)) return false;

      // 2. Tidsfilter
      if (p.timestamp) {
        const ts = Date.parse(p.timestamp);
        if (!Number.isNaN(ts) && now - ts > maxAge) return false;
      }

      // 3. Alvorlighedsfilter
      if (severityFilter === 'high' && p.severity !== 'high') return false;
      if (severityFilter === 'elevated' && !['high', 'medium'].includes(p.severity)) return false;

      // 4. Regionfilter
      if (regionFilter === 'dk_eu' && !['DK', 'EU'].includes(p.region)) return false;
      if (regionFilter === 'dk' && p.region !== 'DK') return false;

      // 5. Emnefilter (Emballage/Plast, Fødevarer, Foder, Veterinær)
      if (topicFilter !== 'all') {
        const topics = Array.isArray(p.topics) ? p.topics : [];
        if (!topics.includes(topicFilter)) return false;
      }

      // 6. Fritekstsøgning
      if (q) {
        const haystack = `${p.title || ''} ${p.summary || ''} ${p.source || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    if (sortBy === 'risk') {
      return [...list].sort(
        (a, b) =>
          (SEVERITY_WEIGHT[b.properties?.severity] || 0) -
          (SEVERITY_WEIGHT[a.properties?.severity] || 0)
      );
    }

    return [...list].sort((a, b) => {
      const ta = Date.parse(a.properties?.timestamp || 0) || 0;
      const tb = Date.parse(b.properties?.timestamp || 0) || 0;
      return tb - ta;
    });
  }, [geoData, activeLayers, timeRange, severityFilter, regionFilter, topicFilter, sortBy, searchQuery]);

  useEffect(() => {
    if (mapRef.current) return;

    const startView = VIEWS[view] || VIEWS.dk;
    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: startView.center,
      zoom: startView.zoom
    });

    map.addControl(new maplibregl.NavigationControl(), 'bottom-right');

    map.on('load', () => {
      map.addSource('radar-events', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      });

      map.addLayer({
        id: 'radar-pulse',
        type: 'circle',
        source: 'radar-events',
        paint: {
          'circle-radius': ['match', ['get', 'severity'], 'high', 15, 'medium', 11, 8],
          'circle-color': [
            'match',
            ['get', 'layer'],
            'rasff', '#ef4444',
            'animal_health', '#ec4899',
            'regulatory', '#a855f7',
            'waterways', '#06b6d4',
            'weather', '#3b82f6',
            'industry', '#10b981',
            'energy_infra', '#f59e0b',
            '#94a3b8'
          ],
          'circle-opacity': 0.28
        }
      });

      map.addLayer({
        id: 'radar-points',
        type: 'circle',
        source: 'radar-events',
        paint: {
          'circle-radius': 6.5,
          'circle-color': [
            'match',
            ['get', 'layer'],
            'rasff', '#ef4444',
            'animal_health', '#ec4899',
            'regulatory', '#a855f7',
            'waterways', '#06b6d4',
            'weather', '#3b82f6',
            'industry', '#10b981',
            'energy_infra', '#f59e0b',
            '#94a3b8'
          ],
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#0f172a'
        }
      });

      map.on('click', 'radar-points', (e) => {
        const feature = e.features?.[0];
        if (feature) {
          setSelectedFeature(feature);
        }
      });

      map.on('mouseenter', 'radar-points', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'radar-points', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    mapRef.current = map;
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getSource('radar-events')) return;
    map.getSource('radar-events').setData({
      type: 'FeatureCollection',
      features: filteredFeatures
    });
  }, [filteredFeatures]);

  const switchView = (nextView) => {
    setView(nextView);
    const target = VIEWS[nextView];
    if (mapRef.current && target) {
      mapRef.current.flyTo({ center: target.center, zoom: target.zoom, duration: 1200 });
    }
  };

  const toggleLayer = (id) => {
    setActiveLayers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllLayers = () => setActiveLayers(LAYER_CONFIG.map((l) => l.id));
  const clearAllLayers = () => setActiveLayers([]);

  const focusFeature = (feature) => {
    setSelectedFeature(feature);
    if (mapRef.current && feature.geometry?.coordinates) {
      mapRef.current.flyTo({
        center: feature.geometry.coordinates,
        zoom: Math.max(mapRef.current.getZoom(), 5.5),
        duration: 900
      });
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <Activity size={18} className="accent" />
          <span>SUPPLY & REGULATORY RADAR</span>
          <span className="badge">LIVE CLOUD</span>
        </div>

        <div className="controls">
          <div className="segmented">
            {Object.entries(VIEWS).map(([key, cfg]) => (
              <button
                key={key}
                className={view === key ? 'active' : ''}
                onClick={() => switchView(key)}
              >
                <Globe size={14} /> {cfg.label}
              </button>
            ))}
          </div>

          <div className="segmented">
            {[
              { id: 'all', label: 'Alle regioner' },
              { id: 'dk_eu', label: 'Kun DK/EU' },
              { id: 'dk', label: 'Kun DK' }
            ].map((reg) => (
              <button
                key={reg.id}
                className={regionFilter === reg.id ? 'active' : ''}
                onClick={() => setRegionFilter(reg.id)}
              >
                {reg.label}
              </button>
            ))}
          </div>

          <div className="segmented">
            {['24h', '7d', '30d'].map((range) => (
              <button
                key={range}
                className={timeRange === range ? 'active' : ''}
                onClick={() => setTimeRange(range)}
              >
                {range}
              </button>
            ))}
          </div>

          <button className="refresh-btn" onClick={loadFeed} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>{lastUpdated ? `Opdateret ${lastUpdated}` : 'Henter...'}</span>
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar-left">
          <div className="panel-title space-between">
            <span className="title-group">
              <Layers size={15} /> KORTLAG ({activeLayers.length}/{LAYER_CONFIG.length})
            </span>
            <span className="bulk-actions">
              <button type="button" onClick={selectAllLayers}>Alle</button>
              <span>·</span>
              <button type="button" onClick={clearAllLayers}>Ingen</button>
            </span>
          </div>

          <div className="layer-list">
            {LAYER_CONFIG.map((layer) => {
              const Icon = layer.icon;
              const active = activeLayers.includes(layer.id);
              const count = (geoData.features || []).filter(
                (f) => f.properties.layer === layer.id
              ).length;
              return (
                <button
                  key={layer.id}
                  type="button"
                  aria-pressed={active}
                  className={`layer-item ${active ? 'is-on' : 'is-off'}`}
                  style={active ? { borderLeftColor: layer.color } : undefined}
                  onClick={() => toggleLayer(layer.id)}
                >
                  <span
                    className="dot"
                    style={{ backgroundColor: active ? layer.color : '#475569' }}
                  />
                  <Icon size={15} />
                  <span className="layer-name">{layer.label}</span>
                  <span className={`state-pill ${active ? 'on' : 'off'}`}>
                    {active ? 'TIL' : 'FRA'}
                  </span>
                  <span className="count">{count}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <main className="map-wrapper">
          <div ref={mapContainer} className="map-canvas" />

          {selectedFeature && (
            <div className="inspector-card">
              <div className="inspector-header">
                <span className="tag">{selectedFeature.properties.source}</span>
                <button onClick={() => setSelectedFeature(null)}>✕</button>
              </div>
              <h3>{selectedFeature.properties.title}</h3>
              <p>{selectedFeature.properties.summary}</p>
              {selectedFeature.properties.url && (
                <a
                  href={selectedFeature.properties.url}
                  target="_blank"
                  rel="noreferrer"
                  className="source-link"
                >
                  Åbn kildedokument <ExternalLink size={13} />
                </a>
              )}
            </div>
          )}
        </main>

        <aside className="sidebar-right">
          <div className="panel-title space-between">
            <span className="title-group">
              <MapPin size={15} /> HÆNDELSESFEED ({filteredFeatures.length})
            </span>
            <select
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              title="Sortér hændelser"
            >
              <option value="newest">Nyeste først</option>
              <option value="risk">Højeste risiko</option>
            </select>
          </div>

          <div className="filter-box">
            <div className="search-input-wrap">
              <Search size={13} />
              <input
                type="text"
                placeholder="Søg (f.eks. plast, salmonella, PFAS)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="clear-search"
                  onClick={() => setSearchQuery('')}
                  title="Ryd søgning"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="topic-pills">
              {TOPIC_OPTIONS.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  className={topicFilter === topic.id ? 'active' : ''}
                  onClick={() => setTopicFilter(topic.id)}
                >
                  {topic.label}
                </button>
              ))}
            </div>

            <div className="severity-pills">
              <Filter size={12} />
              {[
                { id: 'all', label: 'Alle niveauer' },
                { id: 'elevated', label: 'Advarsler +' },
                { id: 'high', label: 'Kun høj risiko' }
              ].map((sev) => (
                <button
                  key={sev.id}
                  type="button"
                  className={severityFilter === sev.id ? 'active' : ''}
                  onClick={() => setSeverityFilter(sev.id)}
                >
                  {sev.label}
                </button>
              ))}
            </div>
          </div>

          <div className="feed-list">
            {filteredFeatures.length === 0 ? (
              <div className="empty-feed">
                Ingen hændelser matcher dine nuværende filtre. Prøv at vælge "Alle emner" eller aktivere flere kortlag.
              </div>
            ) : (
              filteredFeatures.map((feature) => {
                const props = feature.properties;
                const layerMeta = LAYER_CONFIG.find((l) => l.id === props.layer);
                return (
                  <div
                    key={props.id}
                    className={`feed-card ${
                      selectedFeature?.properties?.id === props.id ? 'selected' : ''
                    }`}
                    onClick={() => focusFeature(feature)}
                  >
                    <div className="feed-meta">
                      <span style={{ color: layerMeta?.color || '#94a3b8' }}>
                        ● {layerMeta?.label || props.layer}
                      </span>
                      {props.severity === 'high' && (
                        <span className="risk-badge">HØJ RISIKO</span>
                      )}
                    </div>
                    <div className="feed-title">{props.title}</div>
                    <div className="feed-summary">{props.summary}</div>
                    <div className="feed-footer">
                      <span className="feed-source">{props.source}</span>
                      {props.url && (
                        <a
                          href={props.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-source-link"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Åbn kilde <ExternalLink size={11} />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
