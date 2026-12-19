# Liwa app

The mobile app for Liwa 2026. For now it has the intro (the man and the camel, ported from the website), the
"Who are you at the festival?" demo screen with four cards (Visitor, Student, Business, Organiser), and the visitor's
side, with three tabs:

- **Passport**: tap it to open; it turns sideways to fill the phone, and its pages read straight. The first page is
  the visitor's profile (tap it, or the avatar, to change the name, home country and photo). A stamp for every stall
  scanned: tap one to see the shop and what was bought there. Swipe (or â€¹ â€º) for the next pages. The camera button
  scans a stall's QR code.
- **Explore**: the makers of Al Dhafra, searchable, with a save heart. Each shop lists its products; add them and
  order (the order is recorded for the business, then sent to them on WhatsApp or picked up).
- **What's on**: events as vintage printed tickets with a two-tone drawing of what each is about. Each host sets its own stamp
  offers per event (e.g. 4 stamps for 20% off, 10 stamps for a free ticket; the event's `stamp_offers`), shown on
  the ticket's stub. Booking gives a ticket code; My tickets lists them (cancel too).

The other three cards open an empty screen for now.

It is a React + TypeScript web app (Vite). On a computer it shows inside a phone case in the middle of the screen
(that is the Vercel demo); on a phone it fills the screen. The same code can be wrapped for iOS and Android later
with Capacitor.

## Run it

Start the website's API first (in the TATWEER folder: `.\tasks.ps1 up`, API on http://localhost:8000), then:

```
npm install
npm run dev        # http://localhost:5173, /api is proxied to the API
```

**Demo stamps.** With the API's `DEMO_MODE=true` (in the TATWEER `.env`; recreate the container with
`docker compose up -d api` after changing it), a first-time visitor starts with their own passport holding 7 stamps
(Friend of Liwa, 15% off events, 3 short of Liwa Ambassador; levels: 4 stamps 10%, 7 â†’ 15%, 10 â†’ 20%, 15 â†’ 25%) and a past purchase at the first 4 of those shops, so the
levels, discounts, tickets and stamp details show straight away.
Each browser gets its own. With `DEMO_MODE=false` visitors start empty. `VITE_DEMO=false` turns it off in the app.

To try a scan: log in to the website as a business (e.g. `farm@liwa.test` / `demo1234`), open the stall QR code
and point the app's camera at it (or choose a photo of it). The code changes every 20 seconds.

Testing the intro: `?introAt=4` starts it 4 seconds in, `&introFreeze` holds that frame.

## Deploy on Vercel

Import the folder as a project. `vercel.json` sets the build (`npm run build`, output `dist`).

Before the passport works there, add a rewrite to `vercel.json` that sends `/api/(.*)` to the deployed API
(`https://<your-api>/api/$1`), above the catch-all rewrite. The passport is kept in a cookie, so the API has to be
reached through the app's own domain like this, not called cross-site.

## Where things come from

The intro, logo, card art and colours are copied from the website (`TATWEER/web`: `intro.js`, `index.html`,
`index.js`, `demo.css`, `themes.css`). The app has no backend of its own: it uses the website's API. It uses the
public visitor endpoints: `passport`, `passport/me` and `passport/orders` (added for the app: profile, and the
orders placed with this passport), `passport/stamps` (added to the website for the app: the JSON version of the
stall scan link `/s/{token}`), `producers`, `businesses/{id}`, `businesses/{id}/orders`, `calendar`,
`events/{id}/bookings`, `passport/bookings` and, for the demo, `demo/passport` (also added for the app). Shops and events have no photos in the database yet, so each kind
shows one of the website's Liwa photos (`public/img/places`) until they do.
