// OpenRouteService API integration
export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface RouteResult {
  coordinates: Coordinate[];
  distance: number; // in meters
  duration: number; // in seconds
}

export interface GeocodeResult {
  name: string;
  address: string;
  coordinates: Coordinate;
}

class OpenRouteService {
  private apiKey: string | null = null;
  private baseUrl = 'https://api.openrouteservice.org';

  constructor() {
    this.apiKey = process.env.EXPO_PUBLIC_OPENROUTE_API_KEY || null;
  }

  // Check if API key is available
  hasApiKey(): boolean {
    return this.apiKey !== null;
  }

  // Get directions between two points
  async getDirections(
    start: Coordinate, 
    end: Coordinate, 
    profile: 'driving-car' | 'cycling-regular' | 'foot-walking' = 'driving-car'
  ): Promise<RouteResult> {
    if (!this.apiKey) {
      console.log('No OpenRoute API key found, using mock routing');
      return this.generateMockRoute(start, end);
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/v2/directions/${profile}?api_key=${this.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            coordinates: [
              [start.longitude, start.latitude],
              [end.longitude, end.latitude]
            ],
            format: 'geojson',
            options: {
              avoid_features: ['highways'],
              avoid_borders: 'all'
            }
          })
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        const coordinates = feature.geometry.coordinates.map((coord: number[]) => ({
          latitude: coord[1],
          longitude: coord[0]
        }));
        
        return {
          coordinates,
          distance: feature.properties.summary.distance,
          duration: feature.properties.summary.duration
        };
      }
    } catch (error) {
      console.error('OpenRoute directions error:', error);
    }
    
    return this.generateMockRoute(start, end);
  }

  // Reverse geocoding - convert coordinates to address
  async reverseGeocode(coordinate: Coordinate): Promise<GeocodeResult> {
    if (!this.apiKey) {
      console.log('No OpenRoute API key found, using mock geocoding');
      return this.generateMockGeocode(coordinate);
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/geocode/reverse?api_key=${this.apiKey}&point.lon=${coordinate.longitude}&point.lat=${coordinate.latitude}&size=1`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        const properties = feature.properties;
        
        let locationName = '';
        let address = '';
        
        if (properties.locality) {
          locationName = properties.locality;
        } else if (properties.county) {
          locationName = properties.county;
        } else if (properties.region) {
          locationName = properties.region;
        } else if (properties.label) {
          locationName = properties.label;
        } else {
          locationName = 'Unknown Location';
        }

        address = properties.label || `${coordinate.latitude.toFixed(4)}, ${coordinate.longitude.toFixed(4)}`;
        
        return {
          name: locationName,
          address: address,
          coordinates: coordinate
        };
      }
    } catch (error) {
      console.error('OpenRoute geocoding error:', error);
    }
    
    return this.generateMockGeocode(coordinate);
  }

  // Forward geocoding - convert address to coordinates
  async geocode(address: string): Promise<GeocodeResult[]> {
    if (!this.apiKey) {
      console.log('No OpenRoute API key found, using mock geocoding');
      return this.generateMockForwardGeocode(address);
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/geocode/search?api_key=${this.apiKey}&text=${encodeURIComponent(address)}&size=5`
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        return data.features.map((feature: any) => ({
          name: feature.properties.label,
          address: feature.properties.label,
          coordinates: {
            latitude: feature.geometry.coordinates[1],
            longitude: feature.geometry.coordinates[0]
          }
        }));
      }
    } catch (error) {
      console.error('OpenRoute forward geocoding error:', error);
    }
    
    return this.generateMockForwardGeocode(address);
  }

  // Calculate isochrones (travel time areas)
  async getIsochrones(
    coordinate: Coordinate,
    profile: 'driving-car' | 'cycling-regular' | 'foot-walking' = 'driving-car',
    ranges: number[] = [300, 600, 900] // 5, 10, 15 minutes in seconds
  ): Promise<any> {
    if (!this.apiKey) {
      console.log('No OpenRoute API key found, using mock isochrones');
      return this.generateMockIsochrones(coordinate, ranges);
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/v2/isochrones/${profile}?api_key=${this.apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            locations: [[coordinate.longitude, coordinate.latitude]],
            range: ranges,
            range_type: 'time'
          })
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('OpenRoute isochrones error:', error);
      return this.generateMockIsochrones(coordinate, ranges);
    }
  }

  // Mock implementations for when API key is not available
  private generateMockRoute(start: Coordinate, end: Coordinate): RouteResult {
    const distance = this.calculateDistance(start.latitude, start.longitude, end.latitude, end.longitude);
    const coordinates = this.generateMockPolyline(start, end);
    
    return {
      coordinates,
      distance: distance * 1000, // Convert to meters
      duration: distance * 60 // Rough estimate: 1km = 1 minute
    };
  }

  private generateMockGeocode(coordinate: Coordinate): GeocodeResult {
    // Mock location names based on coordinates (Philippines area)
    const mockLocations = [
      'San Jose City, Nueva Ecija',
      'Cabanatuan City, Nueva Ecija',
      'Gapan City, Nueva Ecija',
      'Palayan City, Nueva Ecija',
      'Santa Rosa, Nueva Ecija',
      'Talavera, Nueva Ecija',
      'Munoz, Nueva Ecija',
      'Quezon, Nueva Ecija'
    ];

    const index = Math.floor(Math.abs(coordinate.latitude + coordinate.longitude) * 1000) % mockLocations.length;
    const locationName = mockLocations[index];

    return {
      name: locationName,
      address: `${locationName}, Philippines`,
      coordinates: coordinate
    };
  }

  private generateMockForwardGeocode(address: string): GeocodeResult[] {
    // Mock forward geocoding results
    const mockResults: GeocodeResult[] = [
      {
        name: address,
        address: `${address}, Nueva Ecija, Philippines`,
        coordinates: {
          latitude: 15.4869 + (Math.random() - 0.5) * 0.1,
          longitude: 120.9686 + (Math.random() - 0.5) * 0.1
        }
      }
    ];

    return mockResults;
  }

  private generateMockIsochrones(coordinate: Coordinate, ranges: number[]): any {
    // Mock isochrones data
    return {
      features: ranges.map((range, index) => ({
        type: 'Feature',
        properties: {
          value: range,
          center: [coordinate.longitude, coordinate.latitude]
        },
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [coordinate.longitude - 0.01 * (index + 1), coordinate.latitude - 0.01 * (index + 1)],
            [coordinate.longitude + 0.01 * (index + 1), coordinate.latitude - 0.01 * (index + 1)],
            [coordinate.longitude + 0.01 * (index + 1), coordinate.latitude + 0.01 * (index + 1)],
            [coordinate.longitude - 0.01 * (index + 1), coordinate.latitude + 0.01 * (index + 1)],
            [coordinate.longitude - 0.01 * (index + 1), coordinate.latitude - 0.01 * (index + 1)]
          ]]
        }
      }))
    };
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  private generateMockPolyline(start: Coordinate, end: Coordinate): Coordinate[] {
    const points = [];
    const steps = 10;
    
    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps;
      const lat = start.latitude + (end.latitude - start.latitude) * ratio;
      const lon = start.longitude + (end.longitude - start.longitude) * ratio;
      
      // Add some curve to make it look more realistic
      const curveOffset = Math.sin(ratio * Math.PI) * 0.001;
      points.push({
        latitude: lat + curveOffset,
        longitude: lon + curveOffset
      });
    }
    
    return points;
  }
}

// Export singleton instance
export const openRouteService = new OpenRouteService();
