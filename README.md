# Roam Mobility Hub

## Multimodal trip planning

Choose All modes to search transport types together. Results can be filtered by mode and sorted by duration or price within each currency. Provider failures are reported separately. Add any result to a local trip plan, add manual legs and notes, and export an itinerary or JSON backup. Backups can be imported on another device.

Trip plans are stored in the current browser. They do not reserve tickets or synchronize automatically between devices. Demo estimates remain labeled in trip plans.

## Installable web app and provider workspace

Roam includes a web app manifest, home-screen icons and a versioned service worker. Install from the app button or the browser's Add to Home Screen / Install app menu. The production app shell and demo search work offline after the first successful visit. Live quotes, provider websites and live tracking require a connection.

The directory contains regional links for flights, trains, buses, taxis, bike rides, metro, ferries, car rentals and shuttles. Directory entries are links, not integrated inventory. Fare comparison includes connected provider quotes and user-entered notes, grouped by currency. Demo prices are excluded. Notes stay on the device.

Run `npm test` and `npm run build` to check changes. GitHub Actions runs both on pushes and pull requests. Vercel deploys from the GitHub main branch.

## Vercel deployment

Import this repository into Vercel. The included `vercel.json` builds the Vite frontend and `api/[...path].js` serves the Node API. Set Node.js 22 in project settings if prompted. Demo tracking works without a database on Vercel using a self-contained demo reference. Partner tracking requires `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Configure provider environment variables in the Vercel project settings when approved accounts are available. The default deployment uses demo inventory.

Responsive React + Vite frontend, Node.js API, SQLite session storage and transport provider adapters.

## Run

Use Node.js 22.12 or later. SQLite uses Node's built-in `node:sqlite` module.

```bash
npm install
npm run dev
```

Open the URL printed by Vite. The API is available through the same server.

```bash
npm run build
npm start
```

The production preview listens on http://localhost:3000. Copy `.env.example` to `.env` and set the relevant values to enable integrations. Restart after changing configuration. Do not commit the .env file.

## What works without partner accounts

- Search all five transport modes with sample prices and schedules
- Sort results, swap locations and select travelers
- Create demo journeys and follow simulated progress
- Save journey references in the browser and persist server sessions in SQLite
- Open provider websites for actual searches and bookings

Demo journeys do not issue tickets or charge money. Demo prices are illustrative for all routes.

## Duffel flights

Set `DUFFEL_ACCESS_TOKEN` to your own Duffel token. Flight searches use the Duffel offer request API. Enter IATA codes such as DEL and BOM. A few city names are also mapped locally. Test tokens enable a one-adult sandbox order flow. Live tokens enable live offer search only. Real orders and payment collection require a commercial account, payment integration and an appropriate checkout workflow.

Documentation: https://duffel.com/docs/guides/getting-started-with-flights

## Transit positions

Set `GTFS_RT_URL` to an authorized GTFS Realtime protobuf feed. If the feed uses a bearer token, set `GTFS_RT_TOKEN`. The Live transit dialog polls vehicle positions every 15 seconds and shows feed timestamps. Coverage depends on the feed. This is independent of booking tracking.

## Partner gateways

For an approved transport partner integration, configure a gateway URL per mode using `ROAM_<MODE>_GATEWAY_URL` and its optional token. Configured gateways take precedence over demo and Duffel search. These are application adapter contracts, not existing Ola, Rapido, redBus or IRCTC endpoints. A partner-specific gateway must be supplied and certified by the relevant provider.

The gateway must implement:

- `POST /search` with `{mode, origin, destination, date, travelers}`, returning `{offers: [{id, provider, price, currency, minutes}]}`. Price is the total for all travelers and currency is an ISO currency code.
- `POST /checkout` with `{offerId}`, returning `{checkoutUrl, reference?}`. The URL opens the provider's hosted checkout. The provider handles payment and ticket issuance.
- `GET /tracking/:reference` returning `{status, updatedAt?, latitude?, longitude?}`. Use ISO timestamps for updatedAt. Tracking is available when the gateway returns a reference.

## Architecture

- `src/` contains the responsive React interface, illustrations and CSS.
- `server/api.js` exposes search, demo booking, checkout handoff and tracking endpoints.
- `server/providers.js` contains Duffel, sample inventory and gateway adapters.
- `server/repository.js` stores demo and partner session references in SQLite.
- `server/start.js` serves the production build and API.
- `vite.config.js` connects the same API to the development server.

The preview is intended for local evaluation. Before a public launch, add user accounts and booking ownership, durable multi-instance storage, provider-specific certification, payment and refund operations, consent and privacy workflows, monitoring, operational support and deployment infrastructure. A local server is not a public deployment.
