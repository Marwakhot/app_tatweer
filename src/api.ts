// The website's public visitor API (TATWEER app/routers/public.py). A visitor has no account: the API keeps their
// passport in an httpOnly cookie, which the browser sends because the app and the API share an origin
// (Vite's proxy in development, a Vercel rewrite when deployed).

export type Tier = { id: string; name_en: string; name_ar: string; min_stamps: number; discount_percent: string };

export type Producer = {
  id: string;
  name_en: string;
  name_ar: string | null;
  category: string;
  area: string | null;
  followed_via: "stamp" | "manual";
  stamped_at: string | null;
};

export type Passport = {
  holder?: { display_name: string; number: string; issued_at: string; home_country: string | null; photo: string | null; email: string | null };
  stamps: number;
  tier: Tier | null;
  next_tier: Tier | null;
  producers: Producer[];
};

export type StampResult = { new: boolean; business_id: string; business_name_en: string; stall_label: string; passport: Passport };

export class ApiError extends Error {
  constructor(message: string, readonly code: string) { super(message); }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(path, { credentials: "include", ...init, headers: { "content-type": "application/json", ...init?.headers } });
  } catch {
    throw new ApiError("Can't reach Liwa right now. Check your connection and try again.", "OFFLINE");
  }
  const body = await r.json().catch(() => null);
  if (!r.ok) {
    const e = body?.error;
    if (!e && r.status >= 500) throw new ApiError("Can't reach Liwa right now. Try again in a moment.", "OFFLINE");
    throw new ApiError(e?.message || "Something went wrong. Try again.", e?.code || "ERROR");
  }
  return body as T;
}

export const getPassport = () => call<Passport>("/api/v1/public/passport");

/** Demo only: a passport of this browser's own that already holds a week of stamps. The API refuses (404) unless
 * it runs with DEMO_MODE=true. */
/** A visitor's account on the website (their passport with an email and password); both set the passport cookie. */
export const registerPassport = (body: { display_name: string; email: string; password: string; home_country: string | null }) =>
  call<Passport>("/api/v1/public/passport/register", { method: "POST", body: JSON.stringify(body) });
export const loginPassport = (email: string, password: string) =>
  call<Passport>("/api/v1/public/passport/login", { method: "POST", body: JSON.stringify({ email, password }) });
export const logoutPassport = () => call<void>("/api/v1/public/passport/logout", { method: "POST" });

export const startDemoPassport = () => call<Passport>("/api/v1/public/demo/passport", { method: "POST" });

/** Whether a first-time visitor starts with the demo stamps. On for the demo build; set VITE_DEMO=false to turn off. */
export const DEMO = import.meta.env.VITE_DEMO !== "false";

/** Stamp the passport with what the camera read off a stall's QR code (its scan link or token). */
export const stampPassport = (code: string) =>
  call<StampResult>("/api/v1/public/passport/stamps", { method: "POST", body: JSON.stringify({ code }) });

/** The profile on the passport's data page. Only the fields given change; "" removes a photo or country. */
export const updateProfile = (patch: { display_name?: string; home_country?: string; photo?: string }) =>
  call<Passport>("/api/v1/public/passport/me", { method: "PATCH", body: JSON.stringify(patch) });

export type OrderLine = { product_id: string; name: string; name_ar: string | null; qty: number; unit_price: string };
export type MyOrder = {
  id: string; reference: string; business_id: string; business_name_en: string | null; items: OrderLine[];
  total_aed: string; status: "pending" | "confirmed" | "fulfilled" | "cancelled"; channel: string; created_at: string;
};

/** Orders this passport placed (newest first), or only one shop's. */
export const getMyOrders = (businessId?: string) =>
  call<MyOrder[]>(`/api/v1/public/passport/orders${businessId ? `?business_id=${encodeURIComponent(businessId)}` : ""}`);

// ------------------------------------------------------------------ Explore: the makers and their shops

export type ProducerCard = {
  id: string; name_en: string; category: string; area: string | null; story_en: string | null;
  logo_url: string | null; cover_url: string | null; welcomes_visitors: boolean;
  rating_avg: string; rating_count: number;
  products: { name_en: string; price_aed: string; unit: string | null }[];
  product_count: number; story_count: number; followers: number; saved: boolean;
};

export type Product = {
  id: string; name_en: string; description_en: string | null; price_aed: string; unit: string | null; image_url: string | null;
};

export type Storefront = {
  business: {
    id: string; name_en: string; category: string; area: string | null; story_en: string | null; address_text: string | null;
    opening_hours: Record<string, { open: string; close: string }[]> | null; logo_url: string | null; cover_url: string | null;
    rating_avg: string; rating_count: number; welcomes_visitors: boolean;
  };
  products: Product[];
  content_posts: { id: string; platform: string; url: string; caption_en: string | null; posted_at: string; creator_first_name: string }[];
  stories: { id: string; notes_en: string | null; topic?: string; creator_first_name?: string; [k: string]: unknown }[];
};

export type OrderResult = { reference: string; total_aed: string; whatsapp_url: string | null };

export const getProducers = (q: { q?: string; category?: string }) => {
  const p = new URLSearchParams({ page_size: "50" });
  if (q.q) p.set("q", q.q);
  if (q.category) p.set("category", q.category);
  return call<{ items: ProducerCard[]; total: number }>(`/api/v1/public/producers?${p}`);
};
export const getStorefront = (id: string) => call<Storefront>(`/api/v1/public/businesses/${id}`);
export const saveProducer = (id: string, on: boolean) =>
  fetch(`/api/v1/public/passport/saved/${id}`, { method: on ? "POST" : "DELETE", credentials: "include" });
export const placeOrder = (businessId: string, body: {
  customer_name: string; customer_phone: string; channel: "whatsapp" | "pickup"; items: { product_id: string; qty: number }[];
}) => call<OrderResult>(`/api/v1/public/businesses/${businessId}/orders`, { method: "POST", body: JSON.stringify(body) });

// ------------------------------------------------------------------ What's on: events, booking and tickets

export type CalEvent = {
  id: string; title_en: string; description_en: string | null; type: string; interests: string[]; area: string | null;
  location_text: string | null; starts_at: string; ends_at: string; duration_minutes: number | null;
  family_friendly: boolean; min_age: number | null; accessibility_notes_en: string | null; gives_stamp: boolean;
  host: { id: string; name_en: string; category: string; cover_url: string | null };
  from_your_producers: boolean; base_price_aed: string; discount_percent: string; your_price_aed: string;
  capacity: number | null; seats_left: number | null; min_tier: Tier | null; locked: boolean; started: boolean;
  my_booking: { id: string; ticket_code: string; party_size: number; status: string; total_aed: string } | null;
  /** The host's own offers for this event (percent 100 = a free ticket); null when it uses the level discount. */
  stamp_offers: StampOffer[] | null;
  offer: StampOffer | null;        // the offer this visitor's price comes from
  next_offer: StampOffer | null;   // the next better one, with more stamps
};

export type StampOffer = { stamps: number; percent: number };

export type Calendar = { passport: { stamps: number; tier: Tier | null; next_tier: Tier | null }; items: CalEvent[]; total: number };

export type Ticket = {
  id: string; ticket_code: string; party_size: number; status: string; total_aed: string; unit_price_aed: string;
  discount_percent_applied: string; checked_in_at: string | null; booked_at: string; upcoming: boolean; can_cancel: boolean;
  event: { id: string; title_en: string; type: string; area: string | null; location_text: string | null; starts_at: string; ends_at: string; gives_stamp: boolean };
  host: { id: string; name_en: string };
};

export const getCalendar = (q: { type?: string; family?: boolean }) => {
  const p = new URLSearchParams({ page_size: "100" });
  if (q.type) p.set("type", q.type);
  if (q.family) p.set("family", "true");
  return call<Calendar>(`/api/v1/public/calendar?${p}`);
};
export const bookEvent = (id: string, party_size: number, name?: string) =>
  call<{ ticket_code: string; total_aed: string; status: string }>(`/api/v1/public/events/${id}/bookings`,
    { method: "POST", body: JSON.stringify({ party_size, ...(name ? { name } : {}) }) });
export const getTickets = () => call<Ticket[]>("/api/v1/public/passport/bookings");
export const cancelTicket = (id: string) => call<{ status: string }>(`/api/v1/public/passport/bookings/${id}/cancel`, { method: "POST" });
