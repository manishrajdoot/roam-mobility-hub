# Roam Mobility Hub

Roam is a responsive, installable travel workspace built with React, Vite, React Three Fiber, Leaflet and a Node.js API. It combines route planning, a geographic overview, provider discovery, saved itineraries and connected fare search.

## Run locally

Use Node.js 22.12 or later.

```sh
npm install
npm run dev
npm test
npm run build
npm start
```

The development server includes the API. The production server defaults to port 3000. Copy `.env.example` to `.env` for local integrations. Configure the same environment variables in Vercel for production.

## Maps and navigation

The map uses OpenStreetMap tiles with attribution. For production traffic, configure a suitable tile provider through `VITE_MAP_TILE_URL` and `VITE_MAP_ATTRIBUTION` at build time. Tile availability depends on the provider.

Known cities have approximate coordinates. Users can place map pins or enable GPS after granting browser permission. Set `ORS_API_KEY` to enable worldwide place lookup and driving, cycling and walking directions through OpenRouteService. Without it, dashed lines are geographic overviews. Voice and notification controls are available for returned directions. Browser location updates require an open page and may pause in the background.

Set `UBER_CLIENT_ID` to enable Uber route deep links when coordinates are available. Google Maps directions include the entered origin and destination. Other providers are listed in the directory. Provider login, payment and booking are completed on the provider's own site.

## Fares and booking

Without connected providers, search returns no live quotes. Set `DUFFEL_ACCESS_TOKEN` for Duffel flight offer search. Use IATA codes such as DEL and BOM. Test tokens support sandbox orders only. Live tokens support offer search. Ticket issuance and payments require a commercial integration.

For approved partner inventory, configure `ROAM_<MODE>_GATEWAY_URL` and its optional token. Modes include flight, train, bus, taxi and bike. The gateway contract is:

- `POST /search` receives `{mode, origin, destination, date, travelers}` and returns `{offers: [{id, provider, price, currency, minutes}]}`. Price is the total for all travelers.
- `POST /checkout` receives `{offerId}` and returns `{checkoutUrl, reference?}`. The provider hosts checkout.
- `GET /tracking/:reference` returns `{status, updatedAt?, latitude?, longitude?}`.

These are Roam adapter contracts. Each provider requires its own approved integration. On Vercel, partner tracking requires `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Demo inventory is disabled by default and can be enabled for local testing with `ROAM_DEMO_MODE=true`.

## Transit and saved plans

The Trip planner includes a local smart planner with budget allocations, day-by-day prompts and transport suggestions. Its overview, travel wallet and reminders are stored on the current device. Calendar reminders can be exported as ICS files. Browser reminders run while the app is open and depend on browser support and permission. The Hindi toggle translates the main search and travel tools. Other screens currently use English.

Set `GTFS_RT_URL` to an authorized GTFS Realtime feed and optionally `GTFS_RT_TOKEN` to its bearer token. Live transit refreshes every 15 seconds. Coverage depends on the feed. Trip plans and manually entered fare notes are stored on the current device. Plans can be exported and imported.

## Architecture

- `src/` contains the React interface, map, globe, trip planner and provider directory.
- `server/` contains API handlers, mapping and transport adapters, and session storage.
- `api/` exposes the API on Vercel.
- `vite.config.js` connects the development server to the API.
- GitHub Actions runs tests and builds. Vercel deploys the main branch.

The upstream [ECC repository](https://github.com/affaan-m/ecc) is connected as the local Git remote `ecc` for development reference. It is an agent development toolkit and is not required at runtime. Git remotes are local to each clone.

## Operational scope

Provider coverage depends on contracts and configured credentials. Vehicle positions are available only through connected feeds or partners. Production booking operations also require appropriate account ownership, payments, support and refund processes.
