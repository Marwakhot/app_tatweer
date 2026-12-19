// Words and pictures for the API's codes (categories, areas, event types), shared by Explore and What's on.
// No shop or event has its own photo yet, so each kind gets one of the website's Liwa photos until it does.

export const CATEGORIES: [string, string][] = [
  ["farm", "Farms"], ["date_grower", "Dates"], ["food", "Food"], ["crafts", "Crafts"],
  ["family_business", "Family"], ["tour_guide", "Tours"], ["experience", "Experiences"],
];
export const categoryName = (c: string) => CATEGORIES.find(([k]) => k === c)?.[1] ?? "Other";

const AREAS: Record<string, string> = {
  liwa: "Liwa", madinat_zayed: "Madinat Zayed", ghayathi: "Ghayathi", ruwais: "Ruwais", mirfa: "Mirfa", sila: "Sila", delma: "Delma Island",
};
export const areaName = (a: string | null) => (a && AREAS[a]) || "Al Dhafra";

export const EVENT_TYPES: [string, string][] = [
  ["tour", "Tours"], ["workshop", "Workshops"], ["farm_visit", "Farm visits"], ["harvest", "Harvest"],
  ["heritage_site", "Heritage"], ["seasonal_event", "Seasonal"],
];
export const eventTypeName = (t: string) => EVENT_TYPES.find(([k]) => k === t)?.[1].replace(/s$/, "") ?? "Event";

const CATEGORY_PHOTO: Record<string, string> = {
  farm: "rub-sunset", date_grower: "liwa-dates", food: "ch-festival", crafts: "ch-crafts", family_business: "ch-stories",
  tour_guide: "sarab", experience: "ch-desert",
};
/** A shop's own cover photo, else one of the website's Liwa photos for its kind of business. */
export const shopPhoto = (category: string, own?: string | null) => own || `/img/places/${CATEGORY_PHOTO[category] ?? "liwa-sunset"}.jpg`;

/** A product's photo: its own, else the demo photo for that product (public/img/products, see CREDITS.md there), else the shop's. */
export const productPhoto = (name: string, own: string | null, category: string) =>
  own || (PRODUCT_PHOTOS.has(slug(name)) ? `/img/products/${slug(name)}.jpg` : shopPhoto(category));
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const PRODUCT_PHOTOS = new Set<string>(["balaleet", "birdwatching-morning", "camel-milk-1l", "camel-milk-chocolate", "camel-milk-soap", "chebab-pancakes-x6", "date-maamoul-x12", "date-paste", "date-syrup", "dhow-model-making", "farm-eggs-x30", "fresh-herbs-bundle", "fresh-rutab-500g", "goat-cheese", "harees-family-pot", "honey-comb", "khalas-dates-1kg", "laban", "lulu-dates-1kg", "luqaimat-box", "mini-loom-kit", "palm-frond-basket", "pearl-diving-story-session", "pearl-opening", "photography-trip", "pottery-class", "private-family-tour", "regag-bread-x5", "sadu-coaster-set", "sadu-weaving-class", "saffron-tea-mix", "salt-flats-tour", "samar-honey-250g", "seasonal-vegetable-box", "sidr-honey-500g", "stuffed-dates-gift-box", "sunrise-dune-walk", "water-jug-jahla", "woven-wall-hanging", "zaatar-manakish"]);

export const aed = (v: string | number) => {
  const n = typeof v === "number" ? v : parseFloat(v);
  return `AED ${Number.isInteger(n) ? n : n.toFixed(2)}`;
};

const DUBAI = { timeZone: "Asia/Dubai" } as const;
export const dayMonth = (iso: string) => {
  const d = new Date(iso);
  return { day: d.toLocaleDateString("en-GB", { ...DUBAI, day: "numeric" }), month: d.toLocaleDateString("en-GB", { ...DUBAI, month: "short" }).toUpperCase(),
           weekday: d.toLocaleDateString("en-GB", { ...DUBAI, weekday: "short" }) };
};
export const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { ...DUBAI, hour: "numeric", minute: "2-digit", hour12: true });
export const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { ...DUBAI, weekday: "long", day: "numeric", month: "long" });

/** "22 . 12 . 26", the way a printed ticket shows its date. */
export const dotDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { ...DUBAI, day: "2-digit", month: "2-digit", year: "2-digit" }).split("/").join(" . ");
