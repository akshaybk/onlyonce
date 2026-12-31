# OnlyOnce

**Private group chat with no sign-up.** Create a room, share its ID privately, and start talking. Messages are encrypted in your browser, and the app keeps no chat archive.

[**Open OnlyOnce**](https://onlyonce-delta.vercel.app) · [Privacy](#what-happens-to-your-messages) · [Run locally](#run-locally)

## Start chatting

| Create a room | Join a room |
| --- | --- |
| 1. Open OnlyOnce and select **Create room**. | 1. Open OnlyOnce and select **Join room**. |
| 2. Copy the generated room ID. | 2. Paste the room ID you received. |
| 3. Enter a name or leave it blank, then select **Create room**. | 3. Enter a name or leave it blank, then select **Join room**. |
| 4. Send the app link and room ID privately to your guests. | 4. Look for **You joined the chat**. |

You can also select **Copy ID** inside the room. Leave your name blank to appear as **Anonymous**. Everyone in the room sees when someone joins or leaves.

> **Keep the room ID private.** Anyone with it can join. Display names are unverified, so two people can use the same name. If the ID reaches someone you don't trust, create a new room.

## What you can share

| Feature | How to use it |
| --- | --- |
| **Text** | Type a message and press **Enter** or select **Send**. |
| **Voice** | Allow microphone access, record for up to 60 seconds, then select **Stop**. Listen before choosing **Send** or **Cancel**. |
| **Media** | Choose a photo, video, or audio file up to 2 MiB. Check the filename and select **Send**. |
| **Location** | Allow location access and review the coordinates and estimated accuracy. **Send** shares one location without tracking your movements. |

Media playback depends on your browser. Supported formats include JPEG, PNG, GIF, WebP, MP4, WebM, MP3, Ogg audio, and WAV. Files can contain embedded details such as where a photo was taken. Opening a location in Google Maps sends those coordinates to Google.

## What happens to your messages?

- **When you send a message**, your browser encrypts it before it reaches the server. The server forwards it to connected participants without saving a chat history.
- **When someone joins**, they see new messages only. Earlier messages aren't replayed.
- **When you leave, refresh, or disconnect**, your local chat clears. Other participants keep their own views until they leave or disconnect. Anyone can save a copy or take a screenshot.

The hosting provider can observe IP addresses, connection times, and traffic volume. OnlyOnce doesn't verify identities or guarantee that copies have been erased from other devices.

## Using the hosted app

The [live demo](https://onlyonce-delta.vercel.app) has a **five-minute connection limit**. Keep the room ID handy so you can rejoin after a disconnect. Previous messages won't return.

If two people enter the same ID but can't see each other, the host may have connected them to different servers. Rooms use the memory of a single server process. For longer sessions, use a persistent Node.js server as described below.

## Run locally

Install [Node.js](https://nodejs.org/) 22 or newer and Git. In a terminal, run

```sh
git clone https://github.com/akshaybk/onlyonce.git
cd onlyonce
npm ci
npm start
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) in two tabs. Create a room in the first tab, then join it from the second using the same ID. No database, API keys, or account setup is required.

### Testing

Run `npm test` to check encrypted delivery, room isolation, join and leave notices, media transfer, location sharing, and cleanup with simulated clients. To test the hosted demo with synthetic data, set `TEST_LIVE=1` before running the tests. Check microphone recording, GPS permissions, and media playback separately on a real device.

### Deployment

- **Persistent server** — Run `npm start` as a single process behind an HTTPS proxy that supports WebSocket upgrades at `/api/live`. Set `HOST` and `PORT` to change the listening address. Browser encryption, location, and microphone access require HTTPS or a trusted local origin.
- **Vercel** — Import the repository using the **Other** preset or run `npx vercel --prod`. The configuration serves `public/` and uses `api/live.js` to load the relay from `server.js`. The hosted limits above apply.

<details>
<summary><strong>Encryption and security details</strong></summary>

The browser generates a random 144-bit room ID. It derives an AES-256-GCM key using HKDF-SHA-256 and sends a separate SHA-256 routing identifier to the relay. Each encrypted payload uses a random 96-bit initialization vector. Presence labels use separate authenticated data.

The relay holds active sockets and encrypted display names in memory. The client releases temporary media URLs when the chat clears. The design relies on the browser code delivered by the host and has no forward secrecy. Someone who obtains the room ID could decrypt previously captured traffic. The project has not undergone an independent security audit.

</details>
