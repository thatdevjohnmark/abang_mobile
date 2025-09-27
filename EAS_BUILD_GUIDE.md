# EAS Build Guide for Abang Mobile

This guide will help you build and deploy your Abang Mobile React Native app using Expo Application Services (EAS).

## Prerequisites

1. **Expo CLI**: Install the latest version
   ```bash
   npm install -g @expo/cli
   ```

2. **EAS CLI**: Install EAS CLI
   ```bash
   npm install -g eas-cli
   ```

3. **Expo Account**: Create an account at [expo.dev](https://expo.dev)

4. **Apple Developer Account** (for iOS builds)
5. **Google Play Console Account** (for Android builds)

## Initial Setup

### 1. Login to Expo
```bash
eas login
```

### 2. Initialize EAS Project
```bash
eas build:configure
```

### 3. Set up Environment Variables

Create a `.env` file in your project root (copy from `env.example`):
```bash
cp env.example .env
```

Fill in your actual values:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_key
EXPO_PUBLIC_OPENROUTE_API_KEY=your_openroute_key
```

### 4. Update EAS Project ID

After running `eas build:configure`, update the `projectId` in `app.json`:
```json
{
  "expo": {
    "extra": {
      "eas": {
        "projectId": "your-actual-project-id"
      }
    }
  }
}
```

## Build Profiles Explained

### Development Build
- **Purpose**: For testing with development client
- **Distribution**: Internal only
- **Features**: Includes development tools, debugging enabled
- **Command**: `npm run build:dev`

### Preview Build
- **Purpose**: For internal testing and QA
- **Distribution**: Internal only
- **Features**: Production-like but with internal distribution
- **Command**: `npm run build:preview`

### Production Build
- **Purpose**: For app store submission
- **Distribution**: App stores
- **Features**: Optimized, minified, production-ready
- **Command**: `npm run build:prod`

## Building Your App

### Android Builds

#### Development Build (APK)
```bash
npm run build:android:dev
```

#### Preview Build (APK)
```bash
npm run build:android:preview
```

#### Production Build (AAB for Play Store)
```bash
npm run build:android:prod
```

### iOS Builds

#### Development Build
```bash
npm run build:ios:dev
```

#### Preview Build
```bash
npm run build:ios:preview
```

#### Production Build (for App Store)
```bash
npm run build:ios:prod
```

### Cross-Platform Builds

#### Build for both platforms (development)
```bash
npm run build:dev
```

#### Build for both platforms (production)
```bash
npm run build:prod
```

## App Store Submission

### Android (Google Play Store)

1. **Build production AAB**:
   ```bash
   npm run build:android:prod
   ```

2. **Submit to Play Store**:
   ```bash
   npm run submit:android
   ```

### iOS (Apple App Store)

1. **Build production IPA**:
   ```bash
   npm run build:ios:prod
   ```

2. **Submit to App Store**:
   ```bash
   npm run submit:ios
   ```

## Environment-Specific Builds

### Development Environment
- Uses development Supabase URL
- Debug logging enabled
- Development client features

### Production Environment
- Uses production Supabase URL
- Optimized performance
- Production-ready configuration

## Important Configuration Notes

### Bundle Identifiers
- **iOS**: `com.abang.mobile`
- **Android**: `com.abang.mobile`

### Permissions
The app requires these permissions:
- **Location**: For tracking and map features
- **Camera**: For profile pictures
- **Storage**: For image uploads
- **Notifications**: For ride updates

### Deep Linking
- **Scheme**: `abangmobile://`
- **Auth callback**: `abangmobile://auth/callback`
- **Email confirmation**: `abangmobile://auth/confirm`

## Troubleshooting

### Common Build Issues

#### 1. Environment Variables Not Loading
**Problem**: Environment variables not available in build
**Solution**: Ensure variables start with `EXPO_PUBLIC_` prefix

#### 2. Supabase Connection Issues
**Problem**: App can't connect to Supabase in production
**Solution**: 
- Verify production Supabase URL
- Check RLS policies
- Ensure proper environment variables

#### 3. Location Permissions
**Problem**: Location features not working
**Solution**: 
- Check permission descriptions in `app.json`
- Verify location plugin configuration
- Test on physical device

#### 4. Map Rendering Issues
**Problem**: Maps not displaying correctly
**Solution**:
- Verify API keys are set
- Check network connectivity
- Ensure proper map configuration

### Build Failures

#### Android Build Failures
```bash
# Clear build cache
eas build --clear-cache --platform android

# Check build logs
eas build:list
eas build:view [build-id]
```

#### iOS Build Failures
```bash
# Clear build cache
eas build --clear-cache --platform ios

# Check provisioning profiles
eas credentials
```

### Debugging Production Builds

1. **Enable remote debugging** (development builds only)
2. **Check crash reports** in EAS dashboard
3. **Monitor performance** with Flipper or similar tools
4. **Test on multiple devices** and OS versions

## Best Practices

### 1. Version Management
- Increment version in `app.json` for each release
- Use semantic versioning (1.0.0, 1.0.1, etc.)
- Update build numbers for iOS

### 2. Testing
- Always test preview builds before production
- Test on both iOS and Android
- Test all major features and user flows

### 3. Security
- Never commit API keys to version control
- Use environment variables for sensitive data
- Regularly rotate API keys

### 4. Performance
- Optimize images and assets
- Use production builds for performance testing
- Monitor app size and loading times

## Monitoring and Updates

### Over-the-Air Updates
```bash
# Send update to all users
npm run update

# Send update to specific channel
eas update --channel production
```

### Build Monitoring
- Check build status in EAS dashboard
- Monitor build times and success rates
- Set up notifications for build failures

## Support and Resources

- [EAS Build Documentation](https://docs.expo.dev/build/introduction/)
- [Expo CLI Reference](https://docs.expo.dev/workflow/expo-cli/)
- [App Store Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play Policies](https://support.google.com/googleplay/android-developer/answer/9859348)

## Quick Commands Reference

```bash
# Login to Expo
eas login

# Configure project
eas build:configure

# Build development
npm run build:dev

# Build production
npm run build:prod

# Submit to stores
npm run submit:android
npm run submit:ios

# Send OTA update
npm run update

# View build status
eas build:list

# View specific build
eas build:view [build-id]
```

---

**Note**: Replace placeholder values (like `your-eas-project-id`, API keys, etc.) with your actual values before building.
