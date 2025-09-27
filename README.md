# Abang Mobile App

A React Native vehicle tracking and management system built with Expo, TypeScript, and Supabase.

## Features

- 🔐 User authentication with Supabase
- 🗺️ Real-time vehicle tracking on interactive maps
- 📊 Dashboard with vehicle statistics
- 🚗 Vehicle management and status monitoring
- 📱 Cross-platform mobile app (iOS & Android)
- 🔄 Real-time updates via Supabase subscriptions

## Tech Stack

- **Framework**: React Native with Expo
- **Language**: TypeScript
- **Backend**: Supabase (Database, Auth, Real-time)
- **Maps**: React Native Maps
- **Navigation**: React Navigation
- **State Management**: React Hooks & Context

## Project Structure

```
abang_mobile/
├── App.tsx                  # Entry point
├── app.json                 # Expo config
├── package.json
├── tsconfig.json
├── .env.example             # Environment variables template
│
├── src/                     # Main source code
│   ├── api/                 
│   │   └── supabase.ts      # Supabase client instance
│   │
│   ├── components/          # Reusable UI components
│   │   ├── MapView.tsx      # Custom Map wrapper
│   │   ├── VehicleMarker.tsx
│   │   └── Loader.tsx
│   │
│   ├── hooks/               # Custom React hooks
│   │   ├── useAuth.ts       # Manage user login state
│   │   └── useLiveTracking.ts # Subscribe to realtime updates
│   │
│   ├── navigation/          # Navigation (React Navigation)
│   │   └── AppNavigator.tsx
│   │
│   ├── screens/             # Screens (Pages)
│   │   ├── AuthScreen.tsx
│   │   ├── HomeScreen.tsx
│   │   ├── MapScreen.tsx
│   │   └── ProfileScreen.tsx
│   │
│   ├── types/               # TypeScript types
│   │   ├── supabase.ts      # Generated types from Supabase
│   │   └── index.ts         # Shared types (Vehicle, Driver, etc.)
│   │
│   ├── utils/               # Utility helpers
│   │   ├── formatDate.ts
│   │   └── location.ts
│   │
│   └── config/              # App-level configs
│       ├── theme.ts         # Colors, fonts
│       └── constants.ts     # Static values
│
└── assets/                  # Images, fonts, icons
    ├── images/
    └── fonts/
```

## Setup Instructions

### 1. Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)
- Supabase account
- Google Maps API key (optional, for enhanced map features)

### 2. Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd abang_mobile

# Install dependencies
npm install

# Install additional dependencies
npx expo install @react-native-async-storage/async-storage @react-navigation/stack
```

### 3. Environment Configuration

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Update `.env` with your Supabase credentials:
```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

### 4. Supabase Setup

1. Create a new Supabase project
2. Set up the database schema:

```sql
-- Create vehicles table
CREATE TABLE vehicles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('motorcycle', 'car', 'truck')),
  plate_number TEXT NOT NULL UNIQUE,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
  driver_id UUID REFERENCES drivers(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create drivers table
CREATE TABLE drivers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  license_number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Create policies (adjust based on your auth requirements)
CREATE POLICY "Allow all operations for authenticated users" ON vehicles
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON drivers
  FOR ALL USING (auth.role() = 'authenticated');
```

3. Enable real-time subscriptions:
```sql
-- Enable real-time for vehicles table
ALTER PUBLICATION supabase_realtime ADD TABLE vehicles;
```

### 5. Run the App

```bash
# Start the development server
npm start

# Run on specific platforms
npm run android  # Android
npm run ios      # iOS
npm run web      # Web
```

## Usage

1. **Authentication**: Sign up or sign in with email and password
2. **Dashboard**: View vehicle statistics and recent activity
3. **Map**: See real-time vehicle locations on an interactive map
4. **Profile**: Manage account settings and sign out

## Development

### Adding New Features

1. Create new components in `src/components/`
2. Add new screens in `src/screens/`
3. Create custom hooks in `src/hooks/`
4. Define types in `src/types/`
5. Add utilities in `src/utils/`

### Code Style

- Use TypeScript for all files
- Follow React Native best practices
- Use the theme system for consistent styling
- Implement proper error handling
- Add loading states for async operations

## Deployment

### Building for Production

```bash
# Build for Android
npx expo build:android

# Build for iOS
npx expo build:ios
```

### Environment Variables

Make sure to set the correct environment variables in your production environment:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support, email support@abang.com or create an issue in the repository.