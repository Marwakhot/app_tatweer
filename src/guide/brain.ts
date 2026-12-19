// What the camel guide understands. A question goes in; out comes what he says and, when there is somewhere to go, a
// route: the buttons he walks to and presses, in order. It runs in the app with no AI service behind it: it matches
// words (English, and a few Arabic ones) and looks shops and events up in the same lists the Explore and What's on
// tabs show. To put a language model behind him later, replace `answer` with a call that returns the same Reply.

import type { CalEvent, ProducerCard } from "../api";
import { CATEGORIES, EVENT_TYPES } from "../visitor/labels";

export type Tab = "passport" | "explore" | "whatson" | "map";
export const TAB_ORDER: Tab[] = ["passport", "explore", "whatson", "map"];

/** Something the guide asks the visitor app to do that has no button of its own to press. */
export type GuideCommand =
  | { kind: "shop"; id: string }
  | { kind: "event"; id: string }
  | { kind: "mapShop"; id: string }
  | { kind: "mapEvent"; id: string };

/** Where the camel walks: one of the tab buttons, or any element in the visitor screen (optionally with this text). */
export type Target = { tab: Tab } | { sel: string; text?: string };

export type Step = {
  to?: Target;
  /** "press": he presses the element he walked to. Otherwise the command runs once he gets there. */
  then: "press" | GuideCommand;
  /** Don't press it if it is already chosen (a filter that is on, the passport that is already open). */
  unlessOn?: boolean;
};

export type Route = { steps: Step[]; arrive: string };
export type Chip = { label: string; ask?: string; route?: Route; say?: string };
export type Reply = { say: string; route?: Route; chips?: Chip[]; home?: boolean };

export type Knowledge = { producers: ProducerCard[]; events: CalEvent[] };

export const GUIDE_NAME = "Rafeeq";

export const STARTERS: Chip[] = [
  { label: "Collect a stamp", ask: "scan a stall" },
  { label: "What's on?", ask: "events" },
  { label: "Find dates", ask: "dates" },
  { label: "My tickets", ask: "my tickets" },
  { label: "Show me the map", ask: "map" },
];

const MORE: Chip[] = [
  { label: "My stamps", ask: "open my passport" },
  { label: "Shop the makers", ask: "shops" },
  { label: "Workshops", ask: "workshops" },
  { label: "Edit my profile", ask: "profile" },
];

const tabStep = (tab: Tab): Step => ({ to: { tab }, then: "press" });

// ------------------------------------------------------------------ words

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const has = (text: string, words: string[]) => words.some((w) => (/^[a-z ]+$/.test(w) ? new RegExp(`(^| )${w}( |$)`).test(text) : text.includes(w)));

const W = {
  greet: ["hi", "hello", "hey", "salam", "assalamu alaikum", "salaam", "marhaba", "ahlan", "good morning", "good evening", "مرحبا", "السلام", "اهلا", "أهلا"],
  help: ["help", "what can you do", "who are you", "how does this work", "how do i use", "what is this", "your name", "مساعدة"],
  bye: ["thanks", "thank you", "thx", "shukran", "bye", "goodbye", "see you", "go away", "close", "thats all", "شكرا", "مع السلامة"],
  scan: ["scan", "qr", "camera", "collect a stamp", "collect stamp", "get a stamp", "get stamped", "stamp a stall", "stall code", "مسح", "كاميرا", "امسح"],
  profile: ["profile", "my name", "my photo", "my picture", "avatar", "home country", "change my name", "edit me", "account", "الملف"],
  passport: ["passport", "my stamps", "stamps", "stamp", "level", "tier", "discount", "ambassador", "friend of liwa", "pages", "how many stamps", "جواز", "ختم", "أختام", "اختام"],
  tickets: ["my tickets", "ticket", "tickets", "my booking", "my bookings", "booked", "cancel", "ticket code", "تذكرة", "تذاكر"],
  events: ["event", "events", "whats on", "what is on", "happening", "book", "booking", "schedule", "today", "tonight", "tomorrow", "weekend", "activity", "activities", "things to do", "fun", "فعالية", "فعاليات"],
  shops: ["shop", "shops", "store", "stores", "buy", "purchase", "maker", "makers", "producer", "producers", "product", "products", "order", "souvenir", "souvenirs", "gift", "gifts", "market", "متجر", "متاجر", "تسوق", "شراء"],
  map: ["map", "where", "location", "directions", "direction", "navigate", "how do i get", "near me", "nearby", "find on the map", "3d", "خريطة", "وين", "أين"],
};

// Explore's category chips, and the words that lead to each.
const CATEGORY_WORDS: [string, string[]][] = [
  ["farm", ["farm", "farms", "vegetables", "eggs", "fresh", "مزرعة"]],
  ["date_grower", ["date", "dates", "rutab", "khalas", "palm", "تمر", "تمور"]],
  ["food", ["food", "eat", "hungry", "snack", "snacks", "lunch", "breakfast", "dinner", "sweets", "dessert", "طعام", "أكل"]],
  ["crafts", ["craft", "crafts", "handmade", "weaving", "sadu", "pottery", "basket", "art", "حرف"]],
  ["family_business", ["family business", "family run", "family shop"]],
  ["tour_guide", ["guide", "guides", "tour guide", "safari", "desert trip"]],
  ["experience", ["experience", "experiences", "class", "classes", "lesson"]],
];
// What's on's filter chips.
const EVENT_WORDS: [string, string[]][] = [
  ["tour", ["tour", "tours", "trip"]],
  ["workshop", ["workshop", "workshops", "class", "classes", "learn", "lesson", "ورشة"]],
  ["farm_visit", ["farm visit", "farm visits", "visit a farm"]],
  ["harvest", ["harvest", "picking", "pick dates"]],
  ["heritage_site", ["heritage", "history", "fort", "museum", "تراث"]],
  ["seasonal_event", ["seasonal", "festival", "season"]],
];
const FAMILY = ["family", "kids", "children", "child", "kid friendly", "عائلة", "أطفال"];

const STOP = new Set(("a an the i me my we our you your to of for in on at and or is are was be do does did can could would should will want wanna " +
  "need like love please show take bring find get go see look looking where what whats which who how any some there here this that it its " +
  "with about from near me some one place places thing things buy shop shops store event events map tab page open let lets im i am tell " +
  "more much many really good best nice new today tonight tomorrow guide help").split(" "));

const label = (list: [string, string][], key: string) => list.find(([k]) => k === key)?.[1] ?? key;

// ------------------------------------------------------------------ looking things up

function terms(text: string) {
  return norm(text).split(" ").filter((t) => t.length >= 3 && !STOP.has(t)).map((t) => t.replace(/(ies)$/, "y").replace(/(?<!s)s$/, ""));
}
function score(hay: string, ts: string[], weight: number) {
  const h = norm(hay);
  return ts.reduce((n, t) => n + (h.includes(t) ? weight : 0), 0);
}

type Hit = { kind: "shop"; p: ProducerCard; s: number } | { kind: "event"; e: CalEvent; s: number };

// Words that name a kind of thing (dates, workshops) open that filter, so they don't count as a shop's or event's name.
const GENERIC = new Set([...CATEGORY_WORDS, ...EVENT_WORDS].flatMap(([, ws]) => ws).concat(FAMILY).flatMap(terms));

function lookUp(text: string, k: Knowledge | null): Hit[] {
  if (!k) return [];
  const ts = terms(text);
  if (!ts.length) return [];
  const own = ts.filter((t) => !GENERIC.has(t));
  const hits: Hit[] = [];
  for (const p of k.producers) {
    const s = score(p.name_en, own, 4) + score(p.products.map((x) => x.name_en).join(" "), ts, 2) + score(p.area ?? "", ts, 1) + score(p.story_en ?? "", ts, .5);
    if (s >= 2) hits.push({ kind: "shop", p, s });
  }
  for (const e of k.events) {
    const s = score(e.title_en, own, 4) + score(e.host.name_en, own, 3) + score(e.interests.join(" "), ts, 1.5) + score(e.description_en ?? "", ts, .5);
    if (s >= 2) hits.push({ kind: "event", e, s });
  }
  return hits.sort((a, b) => b.s - a.s);
}

const hitName = (h: Hit) => (h.kind === "shop" ? h.p.name_en : h.e.title_en);

function routeTo(h: Hit, onMap: boolean): Route {
  if (onMap) {
    return h.kind === "shop"
      ? { steps: [tabStep("map"), { then: { kind: "mapShop", id: h.p.id } }], arrive: `There's ${h.p.name_en} on the map. Tap its pin for more.` }
      : { steps: [tabStep("map"), { then: { kind: "mapEvent", id: h.e.id } }], arrive: `Here's where ${h.e.title_en} happens.` };
  }
  return h.kind === "shop"
    ? { steps: [tabStep("explore"), { then: { kind: "shop", id: h.p.id } }], arrive: `Welcome to ${h.p.name_en}! Add what you like and order from here.` }
    : { steps: [tabStep("whatson"), { then: { kind: "event", id: h.e.id } }], arrive: `Here's ${h.e.title_en}. You can book it right here.` };
}

// ------------------------------------------------------------------ the answer

export function answer(raw: string, k: Knowledge | null, tab: Tab): Reply {
  const text = norm(raw);
  if (!text) return { say: "Ask me anything about the festival, or pick one of these.", chips: STARTERS };

  const is = (key: keyof typeof W) => has(text, W[key]);
  const wantsMap = is("map");
  const hits = lookUp(raw, k);
  const top = hits[0];
  const named = !!top && top.s >= 3;
  const strong = !!top && (named || top.s >= 2);

  if (is("bye") && text.split(" ").length <= 5) return { say: "Ma'a salama! Tap my face whenever you need me.", home: true };

  if (is("scan")) {
    return { say: "Let's get you a stamp. Follow me to the camera!",
      route: { steps: [tabStep("passport"), { to: { sel: ".v-cam" }, then: "press" }], arrive: "Point it at the QR code on the stall's screen." } };
  }
  if (is("profile")) {
    return { say: "Your profile is on the first page of your passport. This way!",
      route: { steps: [tabStep("passport"), { to: { sel: ".v-me" }, then: "press" }], arrive: "Change your name, country or photo here." } };
  }
  if (is("tickets") && !(named && top.kind === "event")) {
    return { say: "Your tickets are under What's on. Off we go!",
      route: { steps: [tabStep("whatson"), { to: { sel: ".won-seg button", text: "My tickets" }, then: "press", unlessOn: true }],
        arrive: "Here are your tickets. Show the code at the door." } };
  }

  // a shop or event named outright goes first
  if (named && !is("passport")) return pickHit(hits, top, wantsMap);

  if (wantsMap) {
    return { say: "The map of Al Dhafra is this way. Every maker and event is on it.",
      route: { steps: [tabStep("map")], arrive: "Drag to look around, and tap a pin to open it." } };
  }

  // events, with a filter if one fits
  const eventType = EVENT_WORDS.find(([, ws]) => has(text, ws))?.[0];
  const family = has(text, FAMILY);
  const category = CATEGORY_WORDS.find(([, ws]) => has(text, ws))?.[0];
  const shopping = is("shops");
  if (is("events") || (eventType && !shopping && !(category && category !== "experience" && category !== "tour_guide")) || (family && !shopping && !category)) {
    const steps: Step[] = [tabStep("whatson"), { to: { sel: ".won-seg button", text: "Upcoming" }, then: "press", unlessOn: true }];
    if (eventType) steps.push({ to: { sel: ".won-chips button", text: label(EVENT_TYPES, eventType) }, then: "press", unlessOn: true });
    if (family) steps.push({ to: { sel: ".won-chips button", text: "Family" }, then: "press", unlessOn: true });
    const what = eventType ? label(EVENT_TYPES, eventType).toLowerCase() : family ? "family events" : "everything coming up";
    return { say: `Let me show you ${what}. Follow me!`, route: { steps, arrive: "Tap a ticket to see more and book it. Stamps get you money off!" } };
  }

  if (category || shopping) {
    const steps: Step[] = [tabStep("explore")];
    if (category) steps.push({ to: { sel: ".v-chip", text: label(CATEGORIES, category) }, then: "press", unlessOn: true });
    const what = category ? label(CATEGORIES, category).toLowerCase() : "the makers of Al Dhafra";
    return { say: `To the shops! I'll find ${what} for you.`, route: { steps, arrive: "Tap a shop to see what they sell. The heart saves it for later." } };
  }

  // something a maker sells or an event is about
  if (strong && !is("passport")) return pickHit(hits, top, wantsMap);

  if (is("passport")) {
    return { say: "Your passport holds all your stamps. Let's open it!",
      route: { steps: [tabStep("passport"), { to: { sel: ".pp-face--front" }, then: "press", unlessOn: true }],
        arrive: "Swipe for more pages, and tap a stamp to see what you bought." } };
  }

  if (is("greet")) return { say: `Marhaba! I'm ${GUIDE_NAME}, your camel guide. Tell me what you're after and I'll walk you there.`, chips: STARTERS };
  if (is("help")) {
    return { say: "I know every corner of this app. Ask me to collect a stamp, find a maker, book an event or show you the map, and I'll take you there.",
      chips: [...STARTERS.slice(0, 3), ...MORE.slice(0, 2)] };
  }

  const here = tab === "passport" ? "your passport" : tab === "explore" ? "the shops" : tab === "whatson" ? "the events" : "the map";
  return { say: `Hmm, my hump doesn't know that one${k ? "" : " yet"}. We're on ${here} now. Try one of these?`, chips: [...STARTERS.slice(0, 3), ...MORE] };
}

function pickHit(hits: Hit[], top: Hit, wantsMap: boolean): Reply {
  const close = hits.filter((h) => h.s >= top.s - 1).slice(0, 4);
  if (close.length > 1 && top.s < 6) {
    return { say: "I know a few places for that. Which one?", chips: close.map((h) => ({ label: hitName(h), route: routeTo(h, wantsMap), say: `${hitName(h)}? Follow me!` })) };
  }
  return { say: wantsMap ? `I'll show you where ${hitName(top)} is. Yalla!` : `${hitName(top)}, good choice. Follow me!`, route: routeTo(top, wantsMap) };
}
