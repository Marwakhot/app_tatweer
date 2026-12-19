// The four ways into the demo, in the order the cards show. Organiser, Business (the website's "Farm" card) and Student use the website's
// illustrations and portal colours (web/index.js, web/themes.css). Visitor is new: no illustration yet, and its
// colour is a placeholder until it gets its own.
export type RoleKey = "organiser" | "student" | "business" | "visitor";

export type Role = {
  key: RoleKey;
  title: string;
  who: string;
  desc: string;
  /** The card's illustration in /img/demo (null: a blank tile for now). */
  art: string | null;
  /** A separate hand image that moves on hover. */
  hand: string | null;
  colour: string;   // the card tile and the portal bar
  ink: string;      // text on that colour
  paper: string;    // the portal's page colour
};

export const ROLES: Role[] = [
  { key: "visitor", title: "Visitor", who: "Festival guest", desc: "Passport stamps, events and tickets",
    art: "visitor", hand: "visitor-hand", colour: "#5e37b0", ink: "#fff", paper: "#ece4fa" },
  { key: "student", title: "Student", who: "Young creator", desc: "Collaborations, earnings and a certificate",
    art: "student", hand: null, colour: "#2468b8", ink: "#fff", paper: "#e1ecfa" },
  { key: "business", title: "Business", who: "Nakheel Al Waha Farm", desc: "Products, a stall QR code, gigs and events",
    art: "farm", hand: "farm-hand", colour: "#0b6b60", ink: "#fff", paper: "#dcefe9" },
  { key: "organiser", title: "Organiser", who: "Festival committee", desc: "Approvals, payments and the festival dashboard",
    art: "organiser", hand: "organiser-hand", colour: "#e08c00", ink: "#1c1305", paper: "#fff0c4" },
];
