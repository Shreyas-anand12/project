# RescueGrid

RescueGrid is a real-time emergency response operations dashboard and public incident reporting platform built with **React**, **Vite**, **Leaflet**, and **Supabase**, with optional **Gemini** AI verification and dispatch assistance via Netlify Functions.

## Features

- **Dispatcher Command Center (`/`)**: Authenticated dashboard with live incident feed, dispatch queue management, resource tracking, AI report analysis, AI shift assistant chat, and multi-language support (English + 22 Eighth Schedule Indian languages).
- **Public Emergency Reporting (`/report`)**: No-login public intake form with emergency category selection, GPS capture, optional photo attachment, and instant report ID generation.
- **Report & Live Vehicle Tracking (`/track` & `/track/:id`)**: Enter any Report ID (e.g. `RG-1048`) to track dispatch status in real time, view the incident and assigned response vehicle on an interactive Leaflet map with live ETA/distance, and opt in to browser notifications.
- **Public Live Map (`/map`)**: Real-time public map of active incidents sorted by severity.

## Tech Stack

- **Frontend**: React 18, Vite 5, Leaflet & React-Leaflet
- **Backend / Realtime**: Supabase (Auth, PostgreSQL, Realtime `postgres_changes`)
- **Serverless AI**: Netlify Functions (`netlify/functions/analyze.mjs`) + Google Gemini API

## Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

For AI verification and chat in Netlify deployment, configure these server-side environment variables in Netlify:

- `GEMINI_API_KEY`
- `SUPABASE_URL` (optional fallback to `VITE_SUPABASE_URL`)
- `SUPABASE_SERVICE_ROLE_KEY`

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
