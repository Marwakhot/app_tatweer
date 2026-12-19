<p align="center"><img src="docs/images/rawi-logo.svg" alt="Rawi" width="260"></p>
<p align="center"><em>From visitors to opportunity</em></p>

<h3 align="center"><a href="https://app-tatweer.vercel.app/">▶ Open the live app</a> &nbsp;·&nbsp; <a href="https://liwa-sui3.onrender.com/">▶ Open the website</a></h3>

**Rawi** (راوي, Arabic for "storyteller") turns festival visitors into lasting income for the people of Al Dhafra. This is the visitor's mobile app: a digital passport for the Liwa Festival that helps people discover local makers, buy from them and book their events.

![Four screens of the Rawi app: the passport, the makers, the events and the map](docs/images/hero.jpg)

## The idea

A festival brings crowds for a few days. When it ends, local businesses lose touch with those visitors. Rawi keeps the connection going:

1. A **visitor** scans a stall's QR code and collects a stamp in their passport.
2. Stamps unlock **discounts** on tours, workshops and farm visits all year round.
3. The visitor comes back to **book an event or order** from the makers they met.
4. The **local business** gets a lasting customer, not just a festival sale.

## Try it in two minutes

Open **https://app-tatweer.vercel.app/** and choose **Try a demo as a visitor**. No sign-up is needed, and your passport starts with 7 stamps. It works on a phone or a computer. If the app has been idle, the first load can take about a minute.

| Tab | What to try |
|---|---|
| **Passport** | Tap the passport to open it, then tap a stamp |
| **Explore** | Open a shop and look at its products |
| **What's on** | Tap a ticket to see the price your stamps give you |
| **Map** | Tap a pin to see who is there |
| **Abood** | Ask him to "Book 2 tickets for a workshop" |

All people, businesses and figures in the demo are fictional.

## Features

### 🛂 Passport

- **Collect stamps.** Scan the QR code at a stall with the in-app camera.
- **Level up.** More stamps unlock higher levels and bigger discounts on events.
- **Look back.** Tap a stamp to see the shop and what you bought there.
- **Make it yours.** Add your name, photo and home country, or create an account to log in again later.

<p align="center">
  <img src="docs/images/login.webp" alt="The login screen, with a button to try the demo" width="31%">
  <img src="docs/images/passport.webp" alt="The closed passport" width="31%">
  <img src="docs/images/passport-open.webp" alt="The open passport, with a profile page and stamps" width="31%">
</p>

### 🌴 Explore

- **Meet the makers.** Browse the farms, food producers, craft workshops and guides of Al Dhafra.
- **Find what you want.** Search by name or product, filter by type and save your favourites.
- **Order.** Read a shop's story, choose products, and order for pickup or through WhatsApp.

<p align="center">
  <img src="docs/images/explore.webp" alt="The makers of Al Dhafra, shown as cards" width="31%">
  <img src="docs/images/shop.webp" alt="A craft workshop's shop and its products" width="31%">
</p>

### 🎟️ What's on

- **Year-round events.** Find tours, workshops, farm visits and more, hosted by the makers.
- **Stamp offers.** Each host can set their own rewards, up to a free ticket.
- **Book in the app.** Get a ticket code to show at the door, and find it again in **My tickets**.

<p align="center">
  <img src="docs/images/whats-on.webp" alt="Events shown as vintage printed tickets" width="31%">
  <img src="docs/images/event.webp" alt="A farm visit with a 15% stamp discount, ready to book" width="31%">
</p>

### 🗺️ Map

- **All of Al Dhafra in 3D.** See every maker and event on an illustrated map. Pins show the town, not the exact address.
- **Filter it.** Show only makers, events or the stamps you have collected.
- **Go straight there.** Tap a pin to open its shop or event.

<p align="center">
  <img src="docs/images/map.webp" alt="The 3D map of Al Dhafra" width="31%">
  <img src="docs/images/map-pin.webp" alt="A maker selected on the map" width="31%">
</p>

### 🐪 Abood, the camel assistant

- **Just ask.** Tell him what you would like, such as "Order a box of dates".
- **You stay in control.** He prepares the booking or order, and you confirm it.
- **Everything in one place.** He can also show your tickets, orders and stamps.

<p align="center">
  <img src="docs/images/abood.webp" alt="Abood the camel greeting the visitor" width="31%">
  <img src="docs/images/abood-card.webp" alt="Abood with a workshop booking ready to confirm" width="31%">
</p>

## The website

The app is one half of Rawi. The [**website**](https://liwa-sui3.onrender.com/) is for the people behind the festival. Click a card to step straight in, with no password:

- **Organisers** approve businesses and students, record payments and follow the festival's impact.
- **Local businesses** manage their shop, stall QR code, paid gigs and events.
- **Students** tell the makers' stories, and earn fees, commission and certificates.

[![The Rawi website, with a card for the organiser, local business and student](docs/images/website.jpg)](https://liwa-sui3.onrender.com/)

Both use the same data, so an order placed in the app appears in the business's portal.

## How it's built

| Part | Technology |
|---|---|
| App | React, TypeScript and Vite |
| Hosting | Vercel |
| Data | The Rawi website's API (Python, FastAPI and PostgreSQL) |
| QR scanning | In the browser, with nothing to install |
| Abood | Keyword matching in English and some Arabic, using the live shops and events. No AI language model |

## Run it locally

You need Node.js and the Rawi website's API running at `http://localhost:8000`.

```
npm install
npm run dev
```

Then open http://localhost:5173. To use another API, set `LIWA_API` before starting. For the demo passport to start with stamps, the API needs `DEMO_MODE=true`.

Photo credits are listed for the [product images](public/img/products/CREDITS.md).
