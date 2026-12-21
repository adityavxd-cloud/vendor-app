# Swift Secretary – Vendor Backend

Node.js + Express + MongoDB (Mongoose) backend for the Swift Secretary Vendor mobile app.

## Project layout

```
vendor app/                  <- React Native (Expo) frontend (existing, unchanged UI)
backend/                     <- this backend
  src/
    config/                  env + mongoose connection
    controllers/             auth, vendor, services, location, dashboard
    middleware/              JWT auth, validation, multer uploads, error handler
    models/                  User, VendorProfile, Service, Booking, OtpToken, PasswordResetToken
    routes/                  /api/auth, /api/vendor, /api/services, /api/location, /api/dashboard
    services/                otpService, mailService, serviceCatalog, seedServices
    utils/                   apiResponse, asyncHandler, mask, profileCompletion
  uploads/                   uploaded photos/documents (gitignored)
  test/api.test.js           API test suite (in-memory MongoDB)
  server.js                  entry point
```

## Requirements

- Node.js 18+ (developed on Node 22)
- MongoDB 6+ (local `mongod`, MongoDB Atlas, or Docker)

## Setup

```bash
cd backend
cp .env.example .env
npm install
```

Edit `.env`:

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/swift_secretary` for local MongoDB, or your Atlas connection string |
| `JWT_SECRET` | Long random string, e.g. `openssl rand -hex 32` |
| `PORT` | Default `5001` |
| `CORS_ORIGINS` | Allowed origins (comma separated) |
| `OTP_PROVIDER` / `OTP_WEBHOOK_URL` | `none` by default — OTP endpoints return `503 OTP_NOT_CONFIGURED` until a real SMS/email gateway is configured |
| `EMAIL_PROVIDER` / `SMTP_*` | `none` by default — forgot-password returns a `devResetToken` in development for testing |

## Run

```bash
npm run dev      # nodemon + real MongoDB from .env
# or, without installing MongoDB (in-memory, data resets on restart):
npm run dev:memory
# or production-style:
npm start
```

The server seeds the 8 service categories on startup.

## Test

```bash
npm test         # spins up mongodb-memory-server, runs supertest suite (18 tests)
```

## API overview (base: `http://<host>:5001/api`)

### Auth — `/api/auth`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/signup` | no | `{name, mobile, email, password}` → `{user, token}` |
| POST | `/login` | no | `{mobile\|email, password}` → verifies credentials, emails a 6-digit OTP, returns `{challengeId, maskedEmail, expiresInMinutes}` — **no JWT yet** |
| POST | `/verify-otp` | no | `{challengeId, otp}` → issues `{user, token}` only after correct OTP (5 min expiry, 5 attempts, single-use) |
| POST | `/resend-otp` | no | `{challengeId}` → new OTP; 30s cooldown (429 `RESEND_COOLDOWN`) |
| POST | `/forgot-password` | no | `{email}` → reset token (dev returns `devResetToken`) |
| POST | `/reset-password` | no | `{token, password}` |
| POST | `/send-otp` | no | `{channel, identifier, purpose: signup}` — `purpose: login` rejected (passwordless login disabled) |
| POST | `/logout` | yes | Stateless — client discards JWT |
| GET | `/me` | yes | Current user |

**Login is two-step**: `POST /auth/login` (email/mobile + password) → OTP emailed via SMTP → `POST /auth/verify-otp` `{challengeId, otp}` → JWT. In development without SMTP, `devOtp` is returned in the response for testing. Configure `EMAIL_PROVIDER=smtp` + `SMTP_*` to send real emails.

### Vendor profile — `/api/vendor` (auth required)
| Method | Path | Description |
|---|---|---|
| GET | `/profile` | Full profile; PAN/Aadhaar/account **always masked** |
| PUT | `/profile` | Partial update; masked sensitive values are ignored server-side |
| PUT | `/service-areas` | Replace service areas array |
| POST | `/profile/photo` | Multipart `photo` field → profile image |
| POST | `/documents` | Multipart `document` field + `documentType: pan\|aadhaar` |

### Services — `/api/services`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | no | All 8 service categories |
| GET | `/mine` | yes | Vendor's selected service ids |
| PUT | `/mine` | yes | `{serviceIds: [...]}` |

### Location — `/api/location` (auth required)
| Method | Path | Description |
|---|---|---|
| PUT | `/current` | `{latitude, longitude, online, consent}` — coordinates stored only with consent |
| GET | `/current` | Last known location + online/consent status |
| PUT | `/online-status` | `{online}` |

### Dashboard — `/api/dashboard` (auth required)
| Method | Path | Description |
|---|---|---|
| GET | `/summary` | Profile, services, areas, booking stats, earnings, recent bookings |
| GET | `/bookings` | All vendor bookings |
| PATCH | `/bookings/:id` | `{status: pending\|accepted\|completed\|cancelled}` |

### Files — `/api/files/:filename` (auth required)
Serves uploaded profile photos and documents.

## Sample requests

```bash
# Sign up
curl -X POST http://localhost:5001/api/auth/signup \
  -H 'Content-Type: application/json' \
  -d '{"name":"Ramesh Kumar","mobile":"9876543210","email":"ramesh@example.com","password":"Secret@123"}'

# Login
curl -X POST http://localhost:5001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"mobile":"9876543210","password":"Secret@123"}'

# Authenticated profile fetch (use token from login)
curl http://localhost:5001/api/vendor/profile \
  -H 'Authorization: Bearer <JWT>'
```

## Connect the React Native app

The app auto-detects the backend:

- `src/services/api/apiClient.ts` derives `http://<your-mac-ip>:5001/api` from the Expo dev server host (`Constants.expoConfig.hostUri`), so a physical device on the same Wi-Fi works with zero config.
- To override, set `EXPO_PUBLIC_API_URL=http://<host>:5001/api` before `npx expo start`.
- Android emulator: use `http://10.0.2.2:5001/api`.
- iOS simulator: `http://localhost:5001/api` works.

API modules: `src/services/api/{apiClient,authApi,vendorApi,profileApi,servicesApi,locationApi,dashboardApi}.ts`.

## Security notes

- Passwords hashed with bcrypt (cost 10); JWT signed with `JWT_SECRET` (7d expiry).
- PAN, Aadhaar and bank account numbers are masked in every API response and masked/invalid values are ignored on update.
- Auth endpoints are rate-limited (30 req / 15 min).
- Uploads restricted to JPG/PNG/WEBP/PDF, max 5 MB, stored outside web root and served only via authenticated `/api/files/:filename`.
- Location coordinates are stored only when `consent: true` is sent; no background tracking exists.
- OTP and email delivery are disabled unless a real provider is configured — the API refuses rather than simulating delivery.
- Never commit `.env` or `JWT_SECRET`.
