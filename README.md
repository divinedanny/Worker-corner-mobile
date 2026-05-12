# WorkersCorner Mobile App

React Native cross-platform mobile app for WorkersCorner - a multi-tiered service marketplace. This is a **unified binary** that serves three roles: **Customers** (search & book services), **Talent/Individuals** (complete jobs), and **Providers** (manage individuals and services).

## Features

### Customer Flow
- **Service Search**: Map + List dual views with PostGIS proximity search
- **Filters**: Classification, Industry, Profession, Price, Radius
- **Booking Checkout**: Duration picker, price breakdown, Stripe PaymentSheet
- **Booking Tracking**: Real-time status timeline with worker GPS tracking
- **Debt Settlement**: Pay outstanding balances via Stripe
- **Cancellation Warning**: Fee countdown timer (< 60 min window)
- **Rating**: 5-star rating + review + optional tip

### Talent/Individual Flow
- **Profile Completion**: 3-step wizard (personal details, documents, review)
- **Service Management**: Add/manage services with dynamic pricing
- **Booking Management**: Accept/reject, movement tracking, completion
- **Execution Flow**: Start Job -> Arrived -> Complete

### Provider Flow
- **Dashboard**: Stats, pending approvals, recent bookings
- **Individual Management**: Approve/reject assigned individuals
- **Booking Queue**: Accept bookings on behalf of agency
- **Earnings View**: Daily/weekly/monthly earnings

### Shared Features
- **Real-Time Chat**: WebSocket messaging per booking thread
- **Push Notifications**: FCM deep-linking for all booking states
- **Unread Badges**: Real-time badge on Chat tab
- **Deep Linking**: All notification types route to correct screens

## Tech Stack

- **Framework**: React Native 0.73+
- **Navigation**: React Navigation 6 (Stack + Bottom Tabs + Drawer)
- **State**: Zustand + AsyncStorage persistence
- **Maps**: react-native-maps (Google Maps / Apple Maps)
- **Payments**: @stripe/stripe-react-native (PaymentSheet)
- **Chat**: Socket.io-client with reconnection logic
- **Push**: @react-native-firebase/messaging
- **Images**: react-native-fast-image
- **Lists**: FlashList for 60fps scrolling
- **Location**: @react-native-community/geolocation

## Quick Start

### Prerequisites
- Node.js 20+
- React Native CLI
- Xcode (iOS) / Android Studio (Android)
- CocoaPods (iOS)
- Stripe account
- Firebase project with FCM configured

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Install iOS dependencies (Mac only)
cd ios && pod install && cd ..

# 3. Set up environment
cp .env.example .env
# Edit .env with your API_BASE_URL, WS_URL, STRIPE_PUBLISHABLE_KEY, GOOGLE_MAPS_API_KEY

# 4. Start Metro bundler
npx react-native start

# 5. Run on device/simulator
npx react-native run-ios      # iOS
npx react-native run-android  # Android
```

### Environment Variables

```env
API_BASE_URL=https://api.workerscorner.com/api/v1
WS_URL=wss://api.workerscorner.com/ws
STRIPE_PUBLISHABLE_KEY=pk_test_...
GOOGLE_MAPS_API_KEY=your-google-maps-api-key
```

### Build for Release

```bash
# iOS - TestFlight
fastlane ios beta

# iOS - App Store
fastlane ios release

# Android - Play Console Internal
fastlane android beta

# Android - Play Store
fastlane android release
```

### Testing

```bash
# Unit tests
npm test

# Lint
npm run lint

# Type check
npx tsc --noEmit
```

## Project Structure

```
src/
├── navigation/          # Root, Auth, Customer, Talent, Provider stacks
│   ├── RootNavigator.tsx
│   ├── AuthStack.tsx
│   ├── CustomerStack.tsx
│   ├── TalentStack.tsx
│   ├── ProviderStack.tsx
│   └── linking.ts
├── screens/
│   ├── auth/            # Login, Register, ForgotPassword
│   ├── customer/        # Home, Search, Booking, Chat, Profile
│   ├── talent/          # Dashboard, Services, Bookings, Execution
│   └── provider/        # Dashboard, Individuals, Bookings, Chat
├── components/
│   ├── common/          # Button, Input, Dropdown, Avatar
│   ├── chat/            # MessageBubble, MessageList, ChatInput
│   ├── booking/         # BookingCard, RatingModal, StatusBadge
│   ├── provider/        # ProviderCard
│   └── ...
├── hooks/               # useAuth, useApi, useWebSocket, usePushNotifications
├── services/            # API clients (REST + WebSocket)
├── stores/              # Zustand global state
├── types/               # TypeScript interfaces
├── constants/           # Colors, Typography, Spacing
└── utils/               # Validation, Helpers, Performance
```

## Screenshots

| Customer Home | Search Map | Booking Checkout | Chat |
|---|---|---|---|
| | | | |

## Permissions

- **Location**: Required for geospatial search and worker tracking
- **Camera**: Required for document upload (profile/certifications)
- **Photo Library**: Required for document selection
- **Notifications**: Required for push notifications

## License
Proprietary - WorkersCorner Team
