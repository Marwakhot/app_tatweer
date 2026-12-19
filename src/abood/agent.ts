// What Abood, the camel agent, understands. A message goes in; out comes what he says and what he puts in the chat for
// the visitor to act on: events he can book, a booking ready to confirm, tickets, products he can order, an order
// ready to confirm, orders, the passport. He works from the same API as the rest of the app, so what he books or
// orders shows up under What's on and in the shops as well.
//
// He matches words (English, and some Arabic) and reads the live event and shop lists; there is no AI service behind
// him. To put a language model behind him later, replace `think` with a call that returns the same Reply.

import {
  getCalendar, getMyOrders, getProducers, getStorefront, getTickets,
  type CalEvent, type MyOrder, type Passport, type Product, type ProducerCard, type Ticket,
} from "../api";
import { EVENT_TYPES } from "../visitor/labels";

export const AGENT_NAME = "Abood";

export type Line = { product: Product; qty: number };
export type Card =
  | { kind: "events"; events: CalEvent[]; qty: number }
  | { kind: "book"; event: CalEvent; qty: number }
  | { kind: "tickets"; tickets: Ticket[]; cancel?: boolean }
  | { kind: "products"; items: { shop: ProducerCard; name: string; price: string }[]; qty: number }
  | { kind: "order"; shop: { id: string; name: string }; lines: Line[]; others: Product[] }
  | { kind: "orders"; orders: MyOrder[] }
  | { kind: "passport"; data: Passport };
export type Reply = { say: string; card?: Card; chips?: string[] };

export const STARTERS = ["Book 2 tickets for a workshop", "What's on this weekend?", "Order a box of dates", "Show my tickets", "How many stamps do I have?"];

// ------------------------------------------------------------------ words

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "").replace(/[^\p{L}\p{N}.\s]/gu, " ").replace(/\s+/g, " ").trim();
const has = (text: string, words: string[]) =>
  words.some((w) => (/^[a-z0-9 ]+$/.test(w) ? new RegExp(`(^| )${w}( |$)`).test(text) : text.includes(w)));

const W = {
  greet: ["hi", "hello", "hey", "salam", "salaam", "marhaba", "ahlan", "good morning", "good evening", "مرحبا", "السلام", "اهلا", "أهلا"],
  help: ["help", "what can you do", "who are you", "how does this work", "what is this", "مساعدة"],
  thanks: ["thanks", "thank you", "thx", "shukran", "great", "perfect", "شكرا"],
  cancel: ["cancel", "refund", "drop my", "الغاء", "إلغاء"],
  tickets: ["my tickets", "my ticket", "my bookings", "my booking", "what did i book", "what have i booked", "ticket code", "booked", "تذاكري"],
  orders: ["my orders", "my order", "order status", "what did i order", "what have i ordered", "طلباتي"],
  passport: ["stamp", "stamps", "passport", "level", "tier", "discount", "ambassador", "points", "جواز", "ختم", "أختام", "اختام"],
  book: ["book", "booking", "reserve", "reservation", "ticket", "tickets", "seat", "seats", "sign me up", "sign up", "register", "join", "attend", "go to", "احجز", "حجز", "تذكرة", "تذاكر"],
  buy: ["buy", "order", "purchase", "get me", "send me", "deliver", "اشتري", "اطلب", "شراء"],
  events: ["event", "events", "whats on", "what is on", "happening", "activity", "activities", "things to do", "schedule", "فعالية", "فعاليات"],
  shops: ["shop", "shops", "store", "maker", "makers", "product", "products", "sell", "sells", "souvenir", "gift", "متجر", "تسوق"],
  free: ["free", "no charge", "مجاني"],
  family: ["family", "kids", "children", "child", "kid friendly", "عائلة", "أطفال"],
};
const EVENT_WORDS: [string, string[]][] = [
  ["workshop", ["workshop", "workshops", "class", "classes", "lesson", "learn", "ورشة"]],
  ["tour", ["tour", "tours", "trip", "walk", "safari", "جولة"]],
  ["farm_visit", ["farm visit", "farm visits", "visit a farm"]],
  ["harvest", ["harvest", "picking"]],
  ["heritage_site", ["heritage", "history", "fort", "museum", "تراث"]],
  ["seasonal_event", ["seasonal", "festival"]],
];
const NUMBERS: Record<string, number> = { a: 1, an: 1, one: 1, single: 1, two: 2, couple: 2, pair: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  "واحد": 1, "اثنين": 2, "ثلاثة": 3, "أربعة": 4, "اربعة": 4, "خمسة": 5 };
const COUNTED = "tickets?|people|persons?|adults?|guests?|seats?|places?|spots?|of us|pax|boxes|box|bottles?|jars?|packs?|pieces?|pcs|bags?|kg|kilos?|x";

const STOP = new Set(("a an the i me my we our us you your to of for in on at and or is are was be do does did can could would should will want wanna need " +
  "like love please show take bring find get go see look looking where what whats which who how any some there here this that it its with about from " +
  "near one place places thing things tell more much many really good best nice new today tonight tomorrow weekend week next this coming " +
  "book booking reserve ticket tickets seat seats buy order purchase send deliver people person persons adult adults guest guests box boxes " +
  "under below less than max budget aed dhs dirham dirhams price cost cheap event events shop shops store sign up join attend " +
  "monday tuesday wednesday thursday friday saturday sunday mon tue wed thu fri sat sun morning afternoon evening abood abud hey hi please " +
  "family kids children free couple pair two three four five six seven eight nine ten also just only all some them him her me").split(" "));
const singular = (t: string) => t.replace(/(ies)$/, "y").replace(/(?<!s)s$/, "");
const terms = (text: string) => norm(text).split(" ").filter((t) => t.length >= 3 && !STOP.has(t) && !/^\d/.test(t)).map(singular);
const hits = (hay: string, ts: string[]) => { const h = norm(hay); return ts.filter((t) => h.includes(t)).length; };

/** How many tickets or items they asked for, if they said. */
export function quantity(text: string): number | null {
  // leave out money and times, so "under 60 aed" or "at 4 pm" isn't a count
  const t = norm(text).replace(/(?:under|below|less than|max|maximum|up to|budget of|budget|cheaper than|aed|dhs|dirhams?) ?\d+(?:\.\d+)?/g, " ")
    .replace(/\d+(?:\.\d+)? ?(?:aed|dhs|dirhams?|درهم|am|pm|oclock|stamps?)/g, " ").replace(/\s+/g, " ").trim();
  const fam = t.match(/family of (\d+|\w+)/); if (fam) return toNum(fam[1]);
  if (/me and my (wife|husband|friend|son|daughter|mum|mom|dad|partner|brother|sister)/.test(t) || /(^| )(both of us|the two of us|for two)( |$)/.test(t)) return 2;
  const m = t.match(new RegExp(`(?:^| )(\\d{1,2}|${Object.keys(NUMBERS).join("|")}) (?:\\w+ )?(?:${COUNTED})(?: |$)`))
    ?? t.match(/(?:for|x) (\d{1,2})(?! ?(?:aed|dhs|dirham|dhs|am|pm))(?: |$)/);
  if (m) return toNum(m[1]);
  // "buy 2 sadu coaster sets", "book three for the tour": a small number on its own
  const any = t.match(new RegExp(`(?:^| )(\\d{1,2}|${Object.keys(NUMBERS).filter((k) => k.length > 2).join("|")})(?: |$)`));
  return any ? toNum(any[1]) : null;
}
const toNum = (s: string) => { const n = /^\d+$/.test(s) ? parseInt(s, 10) : NUMBERS[s] ?? NaN; return Number.isFinite(n) && n > 0 && n <= 20 ? n : null; };

/** A budget, if they gave one: "under 50", "100 aed", "AED 80". */
export function budget(text: string): number | null {
  const t = norm(text);
  const m = t.match(/(?:aed|dhs|dirhams?) ?(\d+(?:\.\d+)?)/) ?? t.match(/(\d+(?:\.\d+)?) ?(?:aed|dhs|dirhams?|درهم)/)
    ?? t.match(/(?:under|below|less than|max|maximum|up to|budget of|budget|cheaper than) (\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : null;
}

// ------------------------------------------------------------------ dates (the festival runs on Dubai time)

const dubaiDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Dubai" });
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
function dateFilter(text: string): { label: string; test: (e: CalEvent) => boolean } | null {
  const t = norm(text), now = new Date(), today = dubaiDay(now);
  const plus = (n: number) => dubaiDay(new Date(now.getTime() + n * 86400000));
  if (has(t, ["today", "tonight", "اليوم"])) return { label: "today", test: (e) => dubaiDay(new Date(e.starts_at)) === today };
  if (has(t, ["tomorrow", "بكرة", "غدا"])) return { label: "tomorrow", test: (e) => dubaiDay(new Date(e.starts_at)) === plus(1) };
  if (has(t, ["weekend", "this weekend"])) {
    const days = Array.from({ length: 8 }, (_, i) => plus(i)).filter((d) => [0, 6].includes(new Date(`${d}T12:00:00+04:00`).getUTCDay())).slice(0, 2);
    return { label: "this weekend", test: (e) => days.includes(dubaiDay(new Date(e.starts_at))) };
  }
  const wd = DAYS.find((d) => has(t, [d, d.slice(0, 3)]));
  if (wd) {
    const want = DAYS.indexOf(wd);
    const day = Array.from({ length: 8 }, (_, i) => plus(i)).find((d) => new Date(`${d}T12:00:00+04:00`).getUTCDay() === want)!;
    return { label: `on ${wd[0].toUpperCase()}${wd.slice(1)}`, test: (e) => dubaiDay(new Date(e.starts_at)) === day };
  }
  if (has(t, ["this week", "next few days", "soon"])) return { label: "this week", test: (e) => new Date(e.starts_at).getTime() - now.getTime() < 7 * 86400000 };
  return null;
}

// ------------------------------------------------------------------ what he knows (fetched as he needs it)

export type Memory = { producers: ProducerCard[] | null; lastEvents: CalEvent[]; lastQty: number | null };
async function events() { return (await getCalendar({})).items.filter((e) => !e.started && new Date(e.ends_at).getTime() > Date.now()); }
async function producers(mem: Memory) { if (!mem.producers) mem.producers = (await getProducers({})).items; return mem.producers; }

const typeName = (t: string) => EVENT_TYPES.find(([k]) => k === t)?.[1].toLowerCase() ?? "events";

/** Turn a shop and a product name from the list into the real product (the list has no ids), ready to order. */
export async function orderCard(shop: ProducerCard, name: string, qty: number): Promise<Card> {
  const s = await getStorefront(shop.id);
  const p = s.products.find((x) => x.name_en === name) ?? s.products.find((x) => norm(x.name_en).includes(norm(name))) ?? s.products[0];
  return { kind: "order", shop: { id: shop.id, name: shop.name_en }, lines: [{ product: p, qty }], others: s.products.filter((x) => x.id !== p.id) };
}

// ------------------------------------------------------------------ the answer

export async function think(raw: string, passport: Passport | null, mem: Memory): Promise<Reply> {
  const text = norm(raw);
  const is = (k: keyof typeof W) => has(text, W[k]);
  const qty = quantity(raw), money = budget(raw), when = dateFilter(raw);
  const type = EVENT_WORDS.find(([, ws]) => has(text, ws))?.[0];
  const ts = terms(raw);

  if (!text) return { say: "Tell me what you'd like and I'll take care of it.", chips: STARTERS };

  // follow-ups on the events he just showed: "the first one", "book it", "the pottery one"
  const pick = /(first|1st|top) one|^(the )?first|that one|book it|^(yes|yeah|yep|sure|ok|okay)( please)?$/.test(text);
  if (pick && mem.lastEvents.length) {
    const e = mem.lastEvents.find((x) => hits(`${x.title_en} ${x.host.name_en}`, ts) > 0) ?? (/second|2nd/.test(text) ? mem.lastEvents[1] : mem.lastEvents[0]);
    if (e) return bookReply(e, qty ?? mem.lastQty ?? 1);
  }

  if (is("cancel")) {
    const tickets = (await getTickets()).filter((t) => t.can_cancel && t.status === "booked");
    if (!tickets.length) return { say: "You don't have any tickets I can cancel right now.", chips: ["Show my tickets", "What's on this weekend?"] };
    const match = tickets.filter((t) => hits(`${t.event.title_en} ${t.host.name_en}`, ts) > 0);
    const list = match.length ? match : tickets;
    return { say: list.length === 1 ? "This is the one? Tap cancel and I'll release the seats." : "Which booking should I cancel?", card: { kind: "tickets", tickets: list, cancel: true } };
  }

  if (is("tickets") && !(is("book") && !has(text, ["my ticket", "my tickets", "my booking", "my bookings"]))) {
    const tickets = (await getTickets()).filter((t) => t.status !== "cancelled");
    if (!tickets.length) return { say: "No tickets yet. Want me to find something to book?", chips: ["What's on this weekend?", "Book 2 tickets for a workshop"] };
    return { say: `Here ${tickets.length === 1 ? "is your ticket" : `are your ${tickets.length} tickets`}. Show the code at the door.`, card: { kind: "tickets", tickets } };
  }

  if (is("orders")) {
    const orders = await getMyOrders();
    if (!orders.length) return { say: "You haven't ordered anything yet. Shall I find you something?", chips: ["Order a box of dates", "Find honey"] };
    return { say: `Here ${orders.length === 1 ? "is your order" : `are your ${orders.length} orders`}.`, card: { kind: "orders", orders } };
  }

  // ----- booking and finding events
  const wantsEvents = is("book") || is("events") || !!type || !!when || (is("family") && !is("buy")) || (is("free") && !is("buy"));
  if (wantsEvents && !(is("buy") && !is("book"))) {
    const all = await events();
    let list = all;
    if (type) list = list.filter((e) => e.type === type);
    if (when) list = list.filter(when.test);
    if (is("family")) list = list.filter((e) => e.family_friendly);
    if (is("free")) list = list.filter((e) => parseFloat(e.your_price_aed) === 0);
    const named = list.map((e) => ({ e, s: hits(e.title_en, ts) * 2 + hits(e.host.name_en, ts) + hits(e.description_en ?? "", ts) * .3 })).filter((x) => x.s >= 1).sort((a, b) => b.s - a.s);
    if (named.length) list = named.map((x) => x.e);
    const n = qty ?? 1;
    const overBudget = money !== null ? list.filter((e) => parseFloat(e.your_price_aed) * (qty ?? 1) > money) : [];
    if (money !== null) list = list.filter((e) => parseFloat(e.your_price_aed) * (qty ?? 1) <= money);

    const what = `${type ? typeName(type) : "events"}${is("family") ? " for families" : ""}${when ? ` ${when.label}` : ""}`;
    if (!list.length) {
      const why = money !== null && overBudget.length ? ` within AED ${money}${qty ? ` for ${qty}` : ""}` : "";
      const alt = all.slice(0, 3);
      mem.lastEvents = alt; mem.lastQty = n;
      return { say: `I couldn't find any ${what}${why}.${alt.length ? " These are coming up soon:" : ""}`, card: alt.length ? { kind: "events", events: alt, qty: n } : undefined, chips: ["What's on this weekend?", "Show free events"] };
    }
    const sure = list.length === 1 || (named.length > 0 && named[0].s >= 2 && (named.length === 1 || named[0].s > named[1].s));
    if (is("book") && sure) return bookReply(list[0], n);
    const shown = list.slice(0, 4);
    mem.lastEvents = shown; mem.lastQty = n;
    const lead = is("book")
      ? `I found ${list.length} ${what}${money !== null ? ` within AED ${money}` : ""}. Which one should I book${qty ? ` for ${qty}` : ""}?`
      : `Here's what's on${when ? ` ${when.label}` : ""}${type ? `: ${typeName(type)}` : ""}. I can book any of them for you.`;
    return { say: lead, card: { kind: "events", events: shown, qty: n } };
  }

  // ----- passport
  if (is("passport") && passport) {
    const next = passport.next_tier;
    const say = next
      ? `You have ${passport.stamps} stamps${passport.tier ? ` and you're a ${passport.tier.name_en}` : ""}. ${next.min_stamps - passport.stamps} more gets you to ${next.name_en}.`
      : `You have ${passport.stamps} stamps${passport.tier ? `, ${passport.tier.name_en}: the top level!` : "."}`;
    return { say, card: { kind: "passport", data: passport } };
  }

  // ----- shopping: find products across the makers and order them
  if (is("buy") || is("shops") || ts.length) {
    const ps = await producers(mem);
    const items: { shop: ProducerCard; name: string; price: string; s: number }[] = [];
    for (const shop of ps) for (const p of shop.products) {
      const s = hits(p.name_en, ts) * 3 + hits(shop.name_en, ts) * 2 + hits(shop.story_en ?? "", ts) * .3;
      if (s > 0) items.push({ shop, name: p.name_en, price: p.price_aed, s });
    }
    items.sort((a, b) => b.s - a.s);
    let found = items;
    if (money !== null) found = found.filter((i) => parseFloat(i.price) * (qty ?? 1) <= money);
    if (found.length) {
      const n = qty ?? 1;
      const top = found[0];
      if (is("buy") && (found.length === 1 || top.s > found[1].s)) {
        const card = await orderCard(top.shop, top.name, n);
        return { say: `${top.name} from ${top.shop.name_en}. Check the order and I'll send it to them.`, card };
      }
      return { say: is("buy") ? "A few makers have that. Which should I order?" : "Here's where you can get that. I can order it for you.",
        card: { kind: "products", items: found.slice(0, 5), qty: n } };
    }
    if (is("buy") || is("shops")) return { say: "I couldn't find that at any of the makers. Try another word, like dates, honey or pottery.", chips: ["Order a box of dates", "Find honey", "Show crafts"] };
  }

  if (is("thanks")) return { say: "Any time! I'm here if you need anything else.", chips: STARTERS.slice(0, 3) };
  if (is("greet")) return { say: `Marhaba! I'm ${AGENT_NAME}. I can book events, order from the makers and keep track of your tickets. What can I do for you?`, chips: STARTERS };
  if (is("help")) return { say: "Tell me what you want and I'll do it here: book tickets for an event, order dates or crafts from a maker, show or cancel your tickets, or check your stamps.", chips: STARTERS };
  return { say: "Hmm, I didn't catch that. I can book events and order from the makers. Try one of these:", chips: STARTERS };
}

function bookReply(e: CalEvent, qty: number): Reply {
  if (e.my_booking?.status === "booked") return { say: `You already have a ticket for ${e.title_en} (code ${e.my_booking.ticket_code}). Want something else?`, chips: ["Show my tickets", "What else is on?"] };
  if (e.locked && e.min_tier) return { say: `${e.title_en} is for ${e.min_tier.name_en} passports and up. Collect more stamps and I'll book it for you!`, chips: ["How many stamps do I have?", "What else is on?"] };
  if (e.seats_left !== null && e.seats_left <= 0) return { say: `${e.title_en} is sold out, sorry. Shall I look for something similar?`, chips: [`Find ${typeName(e.type)}`] };
  const n = e.seats_left !== null ? Math.min(qty, e.seats_left) : qty;
  const short = n < qty ? ` Only ${e.seats_left} seats are left, so I've set it to ${n}.` : "";
  return { say: `${e.title_en}, ${n === 1 ? "one ticket" : `${n} tickets`}. Have a look and I'll book it.${short}`, card: { kind: "book", event: e, qty: n } };
}
