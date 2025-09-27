# OpenRouteService API Setup Guide

## Overview

OpenRouteService is a free alternative to Google Maps API that provides:
- **Geocoding** - Convert coordinates to addresses
- **Directions** - Calculate routes and distances
- **Free Tier** - 2,000 requests per day for free
- **No Credit Card Required** - Unlike Google Maps

## 1. Get OpenRouteService API Key

### Step 1: Create Account
1. Go to [OpenRouteService](https://openrouteservice.org/)
2. Click "Get API Key" or "Sign Up"
3. Create a free account (no credit card required)

### Step 2: Get API Key
1. After signing up, go to your dashboard
2. Copy your API key
3. Note: Free tier includes 2,000 requests per day

## 2. Add API Key to Your Project

### Option 1: Environment Variable (Recommended)
Create a `.env` file in your project root:

```bash
EXPO_PUBLIC_OPENROUTE_API_KEY=your_api_key_here
```

### Option 2: Direct Configuration
Add to your app configuration:

```typescript
const OPENROUTE_API_KEY = 'your_api_key_here';
```

## 3. API Endpoints Used

### Geocoding (Reverse)
```
GET https://api.openrouteservice.org/geocode/reverse
```

**Parameters:**
- `api_key` - Your API key
- `point.lon` - Longitude
- `point.lat` - Latitude
- `size` - Number of results (1 for single result)

**Example Response:**
```json
{
  "features": [
    {
      "properties": {
        "locality": "San Jose City",
        "county": "Nueva Ecija",
        "region": "Central Luzon",
        "label": "San Jose City, Nueva Ecija, Philippines"
      }
    }
  ]
}
```

### Directions
```
POST https://api.openrouteservice.org/v2/directions/driving-car
```

**Request Body:**
```json
{
  "coordinates": [
    [120.9686, 15.4869],
    [120.9686, 15.4869]
  ],
  "format": "geojson",
  "options": {
    "avoid_features": ["highways"]
  }
}
```

**Example Response:**
```json
{
  "features": [
    {
      "properties": {
        "summary": {
          "distance": 45500,
          "duration": 3600
        }
      },
      "geometry": {
        "type": "LineString",
        "coordinates": [
          [120.9686, 15.4869],
          [120.9700, 15.4870]
        ]
      }
    }
  ]
}
```

## 4. Current Implementation

The RouteMapCreator component now supports:

### With API Key:
- **Real geocoding** - Gets actual location names
- **Real routing** - Calculates actual road distances
- **Real polylines** - Shows actual road paths

### Without API Key (Fallback):
- **Mock geocoding** - Uses predefined city names
- **Mock routing** - Uses Haversine formula
- **Mock polylines** - Generates curved lines

## 5. API Limits and Costs

### Free Tier:
- **2,000 requests per day**
- **No credit card required**
- **Perfect for development and small apps**

### Paid Plans:
- **Standard**: $49/month for 100,000 requests
- **Professional**: $99/month for 500,000 requests
- **Enterprise**: Custom pricing

## 6. Features Comparison

| Feature | OpenRouteService | Google Maps | Mock (Fallback) |
|---------|------------------|-------------|-----------------|
| **Cost** | Free (2k/day) | $5/1k requests | Free |
| **Accuracy** | High | Very High | Low |
| **Real Routes** | ✅ | ✅ | ❌ |
| **Real Geocoding** | ✅ | ✅ | ❌ |
| **Setup** | Easy | Complex | None |

## 7. Testing the Implementation

### Test with API Key:
1. Add your API key to `.env`
2. Restart your app
3. Create a route on the map
4. Check console logs for "OpenRoute API" messages

### Test without API Key:
1. Remove or comment out the API key
2. Restart your app
3. Create a route on the map
4. Check console logs for "mock" messages

## 8. Troubleshooting

### Common Issues:

**"No OpenRoute API key found"**
- Check your `.env` file
- Make sure the variable name is `EXPO_PUBLIC_OPENROUTE_API_KEY`
- Restart your development server

**"OpenRoute geocoding error"**
- Check your API key is valid
- Verify you haven't exceeded daily limits
- Check your internet connection

**"OpenRoute directions error"**
- Ensure your API key has directions access
- Check the coordinates are valid
- Verify the request format

### Debug Mode:
Add this to see detailed API responses:

```typescript
console.log('OpenRoute Response:', data);
```

## 9. Production Considerations

### Rate Limiting:
- Implement request caching
- Add retry logic for failed requests
- Monitor API usage

### Error Handling:
- Always have fallback to mock data
- Show user-friendly error messages
- Log errors for debugging

### Performance:
- Cache geocoding results
- Use request debouncing
- Optimize polyline rendering

## 10. Alternative APIs

If OpenRouteService doesn't work for you:

1. **Mapbox** - Similar to OpenRouteService
2. **HERE Maps** - Good free tier
3. **TomTom** - Reliable routing
4. **Mock Implementation** - Always works, no API needed

The current implementation gracefully falls back to mock data if any API fails, ensuring your app always works!
