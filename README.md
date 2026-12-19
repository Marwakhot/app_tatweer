# RAWI

**From visitors to opportunity.** RAWI is a mobile app for visitors to the Liwa 2026 festival. It helps them discover
the local makers of Al Dhafra, buy from them, and book their events, with a digital passport that rewards every stall
they visit.

### [Try the live app: app-tatweer.vercel.app](https://app-tatweer.vercel.app/)

Choose **Try a demo as a visitor**. No account is needed, and your passport starts with 7 stamps so you can see the
rewards right away. It works on a phone or a computer.

## Features

### Passport
- Scan the QR code at a stall to collect its stamp.
- Collect stamps to level up and earn bigger discounts on events.
- Tap a stamp to see the shop and what you bought there.
- Add your name, photo and home country to your profile page.

### Explore
- Browse the makers of Al Dhafra: farms, dates, food, crafts and more.
- Search by name or product, and save your favourites.
- Open a shop to read its story, see its products and place an order, for pickup or through WhatsApp.

### What's on
- Find tours, workshops, farm visits and other events hosted by the makers.
- Use your stamps for discounts. Each host sets their own offers, up to a free ticket.
- Book a place and get a ticket code to show at the door. **My tickets** keeps them all together.

### Map
- See every maker and event on an illustrated 3D map of Al Dhafra.
- Filter by makers, events or the stamps you have collected.
- Tap a pin to go to that shop or event.

### Abud, the camel assistant
- Tell Abud what you want, such as "Book 2 tickets for a workshop" or "Order a box of dates".
- He finds the options and prepares the booking or order for you to confirm.
- He can also show your tickets, orders and stamps.

## A two-minute tour

1. Open the [live app](https://app-tatweer.vercel.app/) and choose **Try a demo as a visitor**.
2. Tap the passport to open it, then tap a stamp.
3. In **Explore**, open a shop and look at its products.
4. In **What's on**, open a ticket to see the discount your stamps give you.
5. In **Map**, tap a pin.
6. In **Abud**, ask "What's on this weekend?"

## How it's built

- **App:** React, TypeScript and Vite, hosted on Vercel.
- **Data:** shops, events, bookings, orders and passports come from the RAWI website's API.
- **QR scanning:** runs in the browser, with nothing to install.
- **Abud:** matches keywords in English and some Arabic against the live shops and events. He does not use an AI
  language model.

## Run it locally

You need Node.js and the RAWI website's API running at `http://localhost:8000`.

```
npm install
npm run dev
```

Then open http://localhost:5173. To use an API at another address, set `LIWA_API` before starting. For the demo
passport to start with stamps, the API needs `DEMO_MODE=true`.
