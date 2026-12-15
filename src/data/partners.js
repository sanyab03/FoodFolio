// SAMPLE partner directory for Delhi NCR. These are illustrative listings used to model the
// donation workflow – no real organisation is contacted. Replace with onboarded partners
// (see README → "What to do next").
export const PARTNERS = [
  {
    id: "p1", name: "Delhi Food Bank", type: "NGO", area: "Connaught Place",
    lat: 28.6315, lng: 77.2167, hours: "9:00 – 18:00",
    accepts: ["Vegetables", "Fruits", "Grains", "Dairy", "Snacks", "Beverages", "Others"],
    minDaysLeft: 2, note: "Needs at least 2 days of shelf life. Sealed dairy only.",
  },
  {
    id: "p2", name: "Community Hunger Helpers", type: "Community kitchen", area: "Saket",
    lat: 28.5245, lng: 77.2066, hours: "10:00 – 20:00",
    accepts: ["Vegetables", "Fruits", "Grains", "Meat", "Dairy"],
    minDaysLeft: 1, note: "Cooks same-day, so short-dated produce and meat are fine if refrigerated.",
  },
  {
    id: "p3", name: "No Waste India", type: "Food redistribution", area: "Dwarka",
    lat: 28.5921, lng: 77.046, hours: "8:00 – 17:00",
    accepts: ["Vegetables", "Fruits", "Grains", "Snacks", "Beverages"],
    minDaysLeft: 3, note: "Packaged and dry goods preferred.",
  },
  {
    id: "p4", name: "Hope Meals Network", type: "Charity group", area: "Karol Bagh",
    lat: 28.6519, lng: 77.1909, hours: "Open 24×7",
    accepts: ["Vegetables", "Fruits", "Grains", "Meat", "Dairy", "Snacks", "Beverages", "Others"],
    minDaysLeft: 1, note: "Best for evening restaurant/home surplus drop-offs.",
  },
];

export const PICKUP_WINDOWS = ["9:00 – 12:00", "12:00 – 15:00", "15:00 – 18:00", "18:00 – 21:00"];
