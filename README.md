# QR Pay

A mobile payment application that lets users scan QR codes to transfer money between bank accounts.

## Features

- **User Registration & Login** — Secure JWT-based authentication
- **Bank Account Management** — Add and manage multiple bank accounts
- **QR Code Scanning** — Scan QR codes to identify payment recipients
- **Money Transfer** — Enter an amount and send money instantly
- **QR Code Generation** — Generate QR codes for your accounts to receive payments
- **Transaction History** — View all past transactions

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile App | React Native + Expo (TypeScript) |
| Backend API | Node.js + Express (TypeScript) |
| Database | SQLite (dev) / PostgreSQL (prod) |
| Auth | JWT tokens |
| QR Scanning | expo-camera |

## Project Structure

```
├── backend/               # Express REST API
│   └── src/
│       ├── db/            # Database setup & migrations
│       ├── middleware/     # Auth & error handling
│       ├── models/        # TypeScript types
│       ├── routes/        # API route handlers
│       └── index.ts       # Server entry point
├── mobile/                # React Native Expo app
│   ├── app/               # Expo Router screens
│   │   ├── (tabs)/        # Tab navigation screens
│   │   ├── login.tsx      # Login screen
│   │   └── register.tsx   # Registration screen
│   └── src/
│       ├── context/       # React context (auth)
│       ├── services/      # API client
│       └── types/         # Shared types
└── package.json           # Root workspace config
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator / Android Emulator or physical device with Expo Go

### Backend Setup

```bash
cd backend
cp .env.example .env     # Configure your environment
npm install
npm run dev              # Starts on http://localhost:3000
```

### Mobile App Setup

```bash
cd mobile
npm install
npx expo start           # Opens Expo dev tools
```

Scan the QR code with Expo Go (Android) or use the Camera app (iOS) to open the app.

### Environment Variables

**Backend** (`.env`):
- `PORT` — Server port (default: 3000)
- `JWT_SECRET` — Secret key for signing JWT tokens (**change this!**)
- `DATABASE_URL` — Path to SQLite database file

**Mobile** (environment):
- `EXPO_PUBLIC_API_URL` — Backend API URL (default: `http://localhost:3000/api`)

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/accounts` | List bank accounts |
| POST | `/api/accounts` | Add bank account |
| DELETE | `/api/accounts/:id` | Remove bank account |
| GET | `/api/qr/generate/:accountId` | Generate QR payload |
| POST | `/api/qr/validate` | Validate scanned QR data |
| POST | `/api/transfers` | Send money |
| GET | `/api/transfers` | Transaction history |

## How It Works

1. **Register** and add your bank account(s)
2. **Share** your QR code (from Profile tab) for others to pay you
3. **Scan** someone's QR code using the Scan & Pay tab
4. **Enter** the amount, select your source account, and hit Send
5. Money is transferred and both parties see the transaction in history
