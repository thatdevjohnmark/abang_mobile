// Map Layer Configuration for OpenRouteService and other providers
export interface MapLayer {
  id: string;
  name: string;
  type: 'standard' | 'satellite' | 'hybrid' | 'terrain' | 'custom';
  provider: 'default' | 'openroute' | 'google' | 'mapbox';
  url?: string;
  attribution?: string;
  isDefault?: boolean;
}

export const MAP_LAYERS: MapLayer[] = [
  // Default layers (no API key required)
  {
    id: 'standard',
    name: 'Standard',
    type: 'standard',
    provider: 'default',
    isDefault: true,
  },
  {
    id: 'satellite',
    name: 'Satellite',
    type: 'satellite',
    provider: 'default',
  },
  {
    id: 'hybrid',
    name: 'Hybrid',
    type: 'hybrid',
    provider: 'default',
  },
  {
    id: 'terrain',
    name: 'Terrain',
    type: 'terrain',
    provider: 'default',
  },
  
  // OpenRouteService layers (requires API key)
  {
    id: 'openroute-standard',
    name: 'OpenRoute Standard',
    type: 'standard',
    provider: 'openroute',
    url: 'https://api.openrouteservice.org/maps/static?api_key={API_KEY}&width=512&height=512&zoom={ZOOM}&center={LON},{LAT}&format=png&layers=standard',
    attribution: '© OpenRouteService',
  },
  {
    id: 'openroute-satellite',
    name: 'OpenRoute Satellite',
    type: 'satellite',
    provider: 'openroute',
    url: 'https://api.openrouteservice.org/maps/static?api_key={API_KEY}&width=512&height=512&zoom={ZOOM}&center={LON},{LAT}&format=png&layers=satellite',
    attribution: '© OpenRouteService',
  },
  {
    id: 'openroute-terrain',
    name: 'OpenRoute Terrain',
    type: 'terrain',
    provider: 'openroute',
    url: 'https://api.openrouteservice.org/maps/static?api_key={API_KEY}&width=512&height=512&zoom={ZOOM}&center={LON},{LAT}&format=png&layers=terrain',
    attribution: '© OpenRouteService',
  },
  
  // Custom layers for specific use cases
  {
    id: 'traffic',
    name: 'Traffic View',
    type: 'custom',
    provider: 'openroute',
    url: 'https://api.openrouteservice.org/maps/static?api_key={API_KEY}&width=512&height=512&zoom={ZOOM}&center={LON},{LAT}&format=png&layers=standard&overlays=traffic',
    attribution: '© OpenRouteService',
  },
  {
    id: 'cycling',
    name: 'Cycling Routes',
    type: 'custom',
    provider: 'openroute',
    url: 'https://api.openrouteservice.org/maps/static?api_key={API_KEY}&width=512&height=512&zoom={ZOOM}&center={LON},{LAT}&format=png&layers=standard&overlays=cycling',
    attribution: '© OpenRouteService',
  },
];

export const getDefaultLayer = (): MapLayer => {
  return MAP_LAYERS.find(layer => layer.isDefault) || MAP_LAYERS[0];
};

export const getLayersByProvider = (provider: string): MapLayer[] => {
  return MAP_LAYERS.filter(layer => layer.provider === provider);
};

export const getAvailableLayers = (hasOpenRouteApiKey: boolean): MapLayer[] => {
  return MAP_LAYERS.filter(layer => {
    if (layer.provider === 'openroute') {
      return hasOpenRouteApiKey;
    }
    return true;
  });
};

export const getLayerById = (id: string): MapLayer | undefined => {
  return MAP_LAYERS.find(layer => layer.id === id);
};
