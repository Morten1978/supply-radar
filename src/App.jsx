import React, { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import {
  Activity,
  AlertTriangle,
  Building2,
  CloudRain,
  ExternalLink,
  Globe,
  Layers,
  MapPin,
  RefreshCw,
  Scale,
  Ship,
  Zap
} from 'lucide-react';

const LAYER_CONFIG = [
  { id: 'rasff', label: 'Fødevarer & RASFF', color: '#ef4444', icon: AlertTriangle },
  { id: 'regulatory', label: 'EU Lovgivning / CELEX', color: '#a855f7', icon: Scale },
  { id: 'waterways', label: 'Søfart & Stræder', color: '#06b6d4', icon: Ship },
  { id: 'weather', label: 'Høst & Ekstremvejr', color: '#3b82f6', icon: CloudRain },
  { id: 'industry', label: 'DK Industri & CVR', color: '#10b981', icon: Building2 },
  { id: 'energy_infra', label: 'Energi & Elpriser', color: '#f59e0b', icon: Zap }
];

const VIEWS = {
  global: { label: 'Global Forsyning', center: [12, 24], zoom: 1.8 },
  dk: { label: 'DK / Nordeuropa', center: [10.2, 55.6], zoom: 6.1 }
};

export default function App() {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);

  const initialParams = useMemo(() => new URLSearchParams(window.location.search), []);

  const [view, setView] = useState(initialParams.get('view') || 'dk');
  const [timeRange, setTimeRange] = useState(initialParams.get('timeRange') || '7d');
  const [activeLayers, setActiveLayers] = useState(() => {
    const raw = initialParams.get('layers');
    return raw ? raw.split(',') : LAYER_CONFIG.map((l) => l.id);
  });

  const [geoData, setGeoData] = useState({ type: 'FeatureCollection', features: [] });
  const [selectedFeature, setSelectedFeature] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('view', view);
    params.set('timeRange', timeRange);
    params.set('layers', activeLayers.join(','));
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
  }, [view, timeRange, activeLayers]);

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
    return (geoData.features || []).filter((f) => activeLayers.includes(f.properties.layer));
  }, [geoData, activeLayers]);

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
          'circle-radius': ['match', ['get', 'severity'], 'high', 14, 'medium', 10, 8],
          'circle-color': [
            'match',
            ['get', 'layer'],
            'rasff', '#ef4444',
            'regulatory', '#a855f7',
            'waterways', '#06b6d4',
            'weather', '#3b82f6',
            'industry', '#10b981',
            'energy_infra', '#f59e0b',
            '#94a3b8'
          ],
          'circle-opacity': 0.25
        }
      });

      map.addLayer({
        id: 'radar-points',
        type: 'circle',
        source: 'radar-events',
        paint: {
          'circle-radius': 6,
          'circle-color': [
            'match',
            ['get', 'layer'],
            'rasff', '#ef4444',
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

  const focusFeature = (feature) => {
    setSelectedFeature(feature);
    if (mapRef.current && feature.geometry?.coordinates) {
      mapRef.current.flyTo({
        center: feature.geometry.coordinates,
        zoom: Math.max(mapRef.current.getZoom(), 6.5),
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
          <div className="panel-title">
            <Layers size={15} /> AKTIVE KORTLAG ({activeLayers.length}/{LAYER_CONFIG.length})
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
                  className={`layer-item ${active ? 'active' : ''}`}
                  onClick={() => toggleLayer(layer.id)}
                >
                  <span className="dot" style={{ backgroundColor: layer.color }} />
                  <Icon size={15} />
                  <span className="layer-name">{layer.label}</span>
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
          <div className="panel-title">
            <MapPin size={15} /> HÆNDELSESFEED ({filteredFeatures.length})
          </div>
          <div className="feed-list">
            {filteredFeatures.map((feature) => {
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
                    <span>{props.source}</span>
                  </div>
                  <div className="feed-title">{props.title}</div>
                  <div className="feed-summary">{props.summary}</div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
