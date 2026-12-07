# SastiSawari Admin Frontend

Admin Dashboard web application for **SastiSawari**, built with React, Vite, and Tailwind CSS, communicating with the SastiSawari API Gateway (`/api/v1`).

## Tech Stack

- **Framework:** React 18 (`react`, `react-dom`, `react-router-dom`)
- **Build Tool:** Vite 6 (`@vitejs/plugin-react`)
- **Styling:** Tailwind CSS 4 (`@tailwindcss/vite`)
- **Maps & Icons & Exports:** Leaflet (`leaflet`), Lucide Icons (`lucide-react`), jsPDF (`jspdf`, `jspdf-autotable`)

## Prerequisites

- Node.js 20+ and npm (or Docker + Docker Compose for container deployment)
- Running **SastiSawari Backend** API Gateway (default `https://sastisawaribackend.cravedash.co.uk/api/v1` or `http://localhost:5000/api/v1`)

## Environment Setup

Create `.env` from the provided template:

```bash
cp .env.example .env
```

`.env` requires:

```env
# API Gateway base URL (include /api/v1, no trailing slash)
VITE_API_BASE_URL=https://sastisawaribackend.cravedash.co.uk/api/v1
```

> `VITE_API_BASE_URL` is embedded into the production bundle at build time (`Dockerfile` `ARG` / Vite `import.meta.env`). Rebuild whenever you change it.

## Local Development

```bash
npm install
npm run dev
```

- Dev server runs at `http://localhost:5173`.
- Other available scripts from `package.json`:
  - `npm run build` — builds production assets into `dist/`
  - `npm run preview` — previews the built `dist/` bundle locally

## VPS Deployment (Docker Compose)

1. Configure `.env` with your production `VITE_API_BASE_URL`:

   ```bash
   cp .env.example .env
   ```

2. Build and start the Nginx container:

   ```bash
   docker compose up --build -d
   ```

- Container name: `sastisawari-frontend`
- Bound port: `127.0.0.1:3000` -> container port `80` (`nginx:alpine` using `nginx.conf`)
- Reverse-proxy `127.0.0.1:3000` behind your host Nginx/Caddy TLS virtual host.

## Project Structure

```text
src/
├── api/          # API Gateway HTTP client & domain API modules
├── components/   # Reusable UI, layout, map, dropdown & settings components
├── config/       # App configuration helpers
├── data/         # Sidebar navigation & static options/seed definitions
├── hooks/        # Shared React hooks
├── pages/        # Dashboard, rides, drivers, customers, SOS alerts & settings pages
├── store/        # Toast & lightweight client state stores
└── utils/        # Formatting, PDF export & helper utilities
```

## Settings Managed from the Admin Dashboard

Runtime platform credentials and rules are configured in **System Management → Settings**:

- **General Settings** (`/settings/general`): Firebase FCM service account JSON & keys, Google Sign-In OAuth settings
- **App Settings** (`/settings/app`): Region/Country defaults, minimum deposit/withdrawal limits, loyalty points & conversion rules
- **Map Settings** (`/settings/map`): Dynamic map toggle, active map provider (`Mapbox` default or `Google Map`), SDK/server keys, default coordinates
- **SOS & Masked Calling** (`/settings/sos-telephony`): Emergency SOS dispatch via **Twilio SMS** (`twilio_sms`) and Masked Calling Telephony (**Carrier SIP Webhook** default or **Twilio Proxy**)
- **WhatsApp OTP Settings** (`/settings/whatsapp-otp`): Meta Cloud API token, Phone Number ID, template & OTP expiry
- **SMTP Settings** (`/settings/smtp`): Outbound email server configuration
- **Payment** (`/settings/payment`): EasyPaisa, JazzCash, Cash, and Wallet gateway configuration
