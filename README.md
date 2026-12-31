# OnlyOnce

[Open OnlyOnce](https://onlyonce-delta.vercel.app) · Anonymous group chat with no account, database, or message history service.

## Start a room

1. Open the app, optionally choose a display name, and create a room.
2. Copy the generated room ID and share it privately. Anyone with it can read new messages and send messages as any display name.
3. Others open the same site, select **Join room**, and paste the ID. New arrivals see no earlier messages. Everyone already connected sees join and leave notices.

Use **Voice** to record up to 60 seconds, stop, listen, and send or cancel. **Media** accepts JPEG, PNG, GIF, WebP, MP4, WebM, MP3, Ogg audio, WAV and MP4 audio up to 2 MiB. Playback depends on browser codecs. Original files may include metadata such as GPS coordinates. **Location** requests a single position and shows coordinates and estimated accuracy before sending. Opening the map link shares the coordinates with Google Maps.

## Privacy and limits

- The browser generates a random 144-bit room secret. It sends a SHA-256 routing identifier to the WebSocket relay and derives an AES-256-GCM key with HKDF-SHA-256. Each encrypted payload has a random 96-bit IV. Names in presence events are encrypted separately with additional authenticated data.
- The relay keeps sockets and encrypted presence labels in memory while connected. It forwards ciphertext without a database or file uploads. Hosting infrastructure can observe connection metadata, timing, traffic size and IP addresses.
- Leaving, refreshing or disconnecting clears the local view and revokes temporary media URLs. Other participants retain their own views and can make copies. There is no guarantee of secure erasure from devices. A leaked room ID can expose captured traffic. Use a fresh room if the ID is compromised.
- No identity verification, moderation, forward secrecy or independent security audit. Users trust the site serving the browser code. Only invite people you trust.
- The Vercel function has a 300-second maximum duration. When a connection ends, rejoin with the saved room ID. Rooms are local to one process. Under scaling, different instances can split a room. For longer sessions and consistent routing, run a single persistent Node process behind HTTPS with WebSocket upgrades enabled. There is no fixed participant count in the app, but bandwidth and memory limit capacity.

## Run locally

Use Node.js 22 or newer. From the repository root run

```sh
npm ci
npm test
npm start
```

Open http://127.0.0.1:5173 in two tabs. HOST and PORT override the bind address and port. Microphone, location and Web Crypto require HTTPS or a trusted localhost context.

## Deploy

Import this repository into Vercel with the Other framework preset or run `npx vercel --prod`. The static client lives in `public/`. The Node WebSocket endpoint at `/api/live` reuses `server.js`. No application secrets are required.

The integration test runs simulated clients against a local relay. Setting TEST_LIVE=1 targets the linked public deployment with synthetic data. It checks encrypted transport, room isolation, presence, attachment transfer, location sharing and cleanup. It does not exercise physical microphones, GPS hardware or browser codec playback.
