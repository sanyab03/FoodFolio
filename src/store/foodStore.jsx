import React, { createContext, useContext, useEffect, useMemo, useReducer } from "react";

/**
 * FoodFolio data layer (local-first).
 *
 * Everything the app knows lives in one persisted state object:
 *   items      – pantry items (status: "active" | "reserved" for a pending donation pickup)
 *   events     – an immutable log of outcomes: "used" | "wasted" | "donated"
 *              (this log is what powers the Impact dashboard / success metrics)
 *   plan       – meal plan keyed by date -> slot -> meal
 *   shopping   – shopping list
 *   donations  – pickup requests to partners
 */

const KEY = "foodfolio:v2";

export const CATEGORIES = ["Vegetables", "Fruits", "Dairy", "Meat", "Grains", "Snacks", "Beverages", "Others"];
export const UNITS = ["pcs", "kg", "g", "L", "ml", "pack"];

// Typical shelf life (days) used to pre-fill expiry so adding an item takes seconds.
export const SHELF_DAYS = {
  Vegetables: 5, Fruits: 5, Dairy: 7, Meat: 3, Grains: 180, Snacks: 60, Beverages: 90, Others: 30,
};

// Rough ₹ value per item when the user doesn't enter a price (flagged as an estimate in the UI).
const DEFAULT_COST = {
  Vegetables: 40, Fruits: 60, Dairy: 60, Meat: 200, Grains: 80, Snacks: 50, Beverages: 60, Others: 50,
};

const GUESS = [
  ["Dairy", ["milk", "curd", "yogurt", "yoghurt", "paneer", "cheese", "butter", "cream", "ghee", "egg"]],
  ["Meat", ["chicken", "mutton", "fish", "prawn", "beef", "pork", "lamb", "meat", "salmon"]],
  ["Fruits", ["apple", "banana", "mango", "orange", "grape", "papaya", "berry", "lemon", "melon", "pomegranate", "guava"]],
  ["Vegetables", ["tomato", "onion", "potato", "spinach", "carrot", "cabbage", "capsicum", "pepper", "peas", "cauliflower", "okra", "brinjal", "garlic", "ginger", "coriander", "cucumber", "mushroom", "broccoli", "lettuce", "beans", "palak"]],
  ["Grains", ["rice", "wheat", "atta", "flour", "dal", "lentil", "oats", "pasta", "bread", "noodle", "chickpea", "rajma", "poha", "suji"]],
  ["Beverages", ["juice", "tea", "coffee", "soda", "cola", "drink"]],
  ["Snacks", ["biscuit", "chips", "namkeen", "chocolate", "cookie", "snack"]],
];

export function guessCategory(name) {
  const n = (name || "").toLowerCase();
  if (!n.trim()) return "";
  // Match word endings ("eggplant" is not "egg"). The match ending last wins
  // ("orange juice" is a drink), then the longest ("chickpeas" over "peas").
  let best = null;
  for (const [cat, words] of GUESS) {
    for (const w of words) {
      const stem = w.endsWith("y") ? `${w.slice(0, -1)}(?:y|ies)` : `${w}(?:es|s)?`;
      for (const m of n.matchAll(new RegExp(`${stem}\\b`, "g"))) {
        const end = m.index + m[0].length;
        if (!best || end > best.end || (end === best.end && m[0].length > best.length)) {
          best = { cat, end, length: m[0].length };
        }
      }
    }
  }
  return best ? best.cat : "";
}

/* ---------- date + unit helpers ---------- */

const pad = (n) => String(n).padStart(2, "0");
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDaysKey = (n, from = new Date()) => {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + n);
  return dateKey(d);
};
export function parseKey(key) {
  const [y, m, d] = (key || "").split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function daysLeft(expires, now = new Date()) {
  if (!expires) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((parseKey(expires) - today) / 86400000);
}
export function urgency(days) {
  if (days === null) return "ok";
  if (days < 0) return "expired";
  if (days <= 2) return "urgent";
  if (days <= 5) return "soon";
  return "ok";
}
export function expiryLabel(days) {
  if (days === null) return "No expiry set";
  if (days < 0) return `Expired ${-days} day${days === -1 ? "" : "s"} ago`;
  if (days === 0) return "Expires today";
  if (days === 1) return "Expires tomorrow";
  return `Expires in ${days} days`;
}
export function toKg(qty, unit) {
  const q = Number(qty) || 0;
  switch (unit) {
    case "kg": case "L": return q;
    case "g": case "ml": return q / 1000;
    case "pack": return q * 0.4;
    default: return q * 0.25;
  }
}
export const rupees = (n) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function makeItem({ name, quantity, unit = "pcs", category, expires, cost, demo }) {
  const cat = category || guessCategory(name) || "Others";
  const hasCost = cost !== "" && cost !== undefined && cost !== null && Number(cost) > 0;
  return {
    id: uid(),
    name: String(name).trim(),
    quantity: Number(quantity) || 1,
    unit,
    category: cat,
    expires: expires || addDaysKey(SHELF_DAYS[cat] ?? 30),
    cost: hasCost ? Number(cost) : DEFAULT_COST[cat] ?? 50,
    costEstimated: !hasCost,
    status: "active",
    addedAt: new Date().toISOString(),
    ...(demo ? { demo: true } : {}),
  };
}

function makeEvent(item, kind, qty, at = new Date().toISOString(), demo) {
  const frac = Math.min(1, qty / item.quantity);
  return {
    id: uid(),
    kind,
    name: item.name,
    category: item.category,
    qty,
    unit: item.unit,
    value: Math.round(item.cost * frac),
    kg: Math.round(toKg(qty, item.unit) * 100) / 100,
    at,
    ...(demo ? { demo: true } : {}),
  };
}

/* ---------- demo data (clearly flagged, removable) ---------- */

function demoState() {
  const items = [
    { name: "Milk", quantity: 1, unit: "L", category: "Dairy", expires: addDaysKey(1), cost: 68 },
    { name: "Spinach", quantity: 250, unit: "g", category: "Vegetables", expires: addDaysKey(1), cost: 30 },
    { name: "Yogurt", quantity: 2, unit: "pack", category: "Dairy", expires: addDaysKey(-1), cost: 80 },
    { name: "Tomatoes", quantity: 6, unit: "pcs", category: "Vegetables", expires: addDaysKey(3), cost: 45 },
    { name: "Chicken", quantity: 500, unit: "g", category: "Meat", expires: addDaysKey(2), cost: 190 },
    { name: "Bananas", quantity: 6, unit: "pcs", category: "Fruits", expires: addDaysKey(2), cost: 50 },
    { name: "Paneer", quantity: 200, unit: "g", category: "Dairy", expires: addDaysKey(4), cost: 85 },
    { name: "Bread", quantity: 1, unit: "pack", category: "Grains", expires: addDaysKey(3), cost: 45 },
    { name: "Basmati Rice", quantity: 5, unit: "kg", category: "Grains", expires: addDaysKey(150), cost: 600 },
    { name: "Onions", quantity: 2, unit: "kg", category: "Vegetables", expires: addDaysKey(12), cost: 70 },
  ].map((i) => makeItem({ ...i, demo: true }));

  // Six weeks of past outcomes so the Impact page isn't empty on day one.
  const past = [
    [2, "used", "Vegetables", "Cauliflower", 1, "kg", 60], [3, "wasted", "Dairy", "Curd", 1, "pack", 40],
    [5, "used", "Meat", "Chicken", 500, "g", 190], [9, "wasted", "Vegetables", "Coriander", 100, "g", 20],
    [10, "used", "Fruits", "Apples", 4, "pcs", 120], [12, "donated", "Grains", "Bread", 2, "pack", 90],
    [16, "wasted", "Fruits", "Papaya", 1, "pcs", 70], [17, "used", "Dairy", "Paneer", 200, "g", 85],
    [20, "wasted", "Dairy", "Milk", 1, "L", 68], [23, "used", "Vegetables", "Spinach", 250, "g", 30],
    [26, "donated", "Vegetables", "Potatoes", 3, "kg", 90], [29, "wasted", "Meat", "Fish", 400, "g", 220],
    [33, "used", "Grains", "Rice", 2, "kg", 160], [36, "wasted", "Vegetables", "Cabbage", 1, "pcs", 40],
    [39, "used", "Dairy", "Yogurt", 2, "pack", 80],
  ].map(([ago, kind, category, name, quantity, unit, cost]) => {
    const item = { name, category, quantity, unit, cost };
    const at = new Date(Date.now() - ago * 86400000).toISOString();
    return makeEvent(item, kind, quantity, at, true);
  });

  return { items, events: past };
}

/* ---------- reducer ---------- */

const empty = { items: [], events: [], plan: {}, shopping: [], donations: [] };

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...empty, ...JSON.parse(raw) };
    // migrate the v1 inventory (plain array in localStorage "inventory")
    const legacy = JSON.parse(localStorage.getItem("inventory") || "[]");
    if (Array.isArray(legacy) && legacy.length) {
      return {
        ...empty,
        items: legacy.filter((i) => i && i.name).map((i) =>
          makeItem({ name: i.name, quantity: i.quantity, category: i.category, expires: i.expires })
        ),
      };
    }
  } catch { /* corrupted storage – start fresh */ }
  return empty;
}

function resolveItem(state, id, kind, qty) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return state;
  const q = Math.max(0, Math.min(Number(qty) || item.quantity, item.quantity));
  if (q === 0) return state;
  const ev = makeEvent(item, kind, q, undefined, item.demo);
  const remaining = Math.round((item.quantity - q) * 1000) / 1000;
  const items =
    remaining <= 0
      ? state.items.filter((i) => i.id !== id)
      : state.items.map((i) => (i.id === id ? { ...i, quantity: remaining, cost: i.cost - ev.value } : i));
  return { ...state, items, events: [ev, ...state.events] };
}

function reducer(state, a) {
  switch (a.type) {
    case "ADD_ITEM":
      return { ...state, items: [a.item, ...state.items] };
    case "UPDATE_ITEM":
      return { ...state, items: state.items.map((i) => (i.id === a.id ? { ...i, ...a.patch } : i)) };
    case "DELETE_ITEM": // "I added this by mistake" – no outcome is recorded
      return { ...state, items: state.items.filter((i) => i.id !== a.id) };
    case "RESOLVE":
      return resolveItem(state, a.id, a.kind, a.qty);
    case "WASTE_EXPIRED": {
      let s = state;
      state.items.filter((i) => i.status === "active" && daysLeft(i.expires) < 0).forEach((i) => {
        s = resolveItem(s, i.id, "wasted", i.quantity);
      });
      return s;
    }
    case "SET_MEAL":
      return { ...state, plan: { ...state.plan, [a.date]: { ...(state.plan[a.date] || {}), [a.slot]: a.meal } } };
    case "CLEAR_MEAL": {
      const day = { ...(state.plan[a.date] || {}) };
      delete day[a.slot];
      return { ...state, plan: { ...state.plan, [a.date]: day } };
    }
    case "SHOP_ADD": {
      const existing = new Set(state.shopping.map((s) => s.name.toLowerCase()));
      const fresh = a.entries.filter((e) => !existing.has(e.name.toLowerCase()));
      return { ...state, shopping: [...fresh, ...state.shopping] };
    }
    case "SHOP_TOGGLE":
      return { ...state, shopping: state.shopping.map((s) => (s.id === a.id ? { ...s, checked: !s.checked } : s)) };
    case "SHOP_REMOVE":
      return { ...state, shopping: state.shopping.filter((s) => s.id !== a.id) };
    case "SHOP_CHECKOUT": {
      const bought = state.shopping.filter((s) => s.checked);
      return {
        ...state,
        items: [...bought.map((s) => makeItem({ name: s.name, quantity: s.quantity, unit: s.unit, category: s.category })), ...state.items],
        shopping: state.shopping.filter((s) => !s.checked),
      };
    }
    case "REQUEST_DONATION": {
      const ids = new Set(a.request.items.map((i) => i.id));
      return {
        ...state,
        donations: [a.request, ...state.donations],
        items: state.items.map((i) => (ids.has(i.id) ? { ...i, status: "reserved", requestId: a.request.id } : i)),
      };
    }
    case "DONATION_PICKED_UP": {
      const req = state.donations.find((d) => d.id === a.id);
      if (!req || req.status !== "requested") return state;
      let s = state;
      req.items.forEach((i) => {
        const live = s.items.find((x) => x.id === i.id);
        if (live) s = resolveItem(s, i.id, "donated", live.quantity);
      });
      return { ...s, donations: s.donations.map((d) => (d.id === a.id ? { ...d, status: "picked_up", completedAt: new Date().toISOString() } : d)) };
    }
    case "DONATION_CANCEL": {
      const req = state.donations.find((d) => d.id === a.id);
      if (!req || req.status !== "requested") return state;
      return {
        ...state,
        donations: state.donations.map((d) => (d.id === a.id ? { ...d, status: "cancelled" } : d)),
        items: state.items.map((i) => (i.requestId === a.id ? { ...i, status: "active", requestId: undefined } : i)),
      };
    }
    case "LOAD_DEMO": {
      const d = demoState();
      return { ...state, items: [...d.items, ...state.items], events: [...d.events, ...state.events] };
    }
    case "CLEAR_DEMO":
    {
      const demoIds = new Set(state.items.filter((i) => i.demo).map((i) => i.id));
      return {
        ...state,
        items: state.items.filter((i) => !i.demo),
        events: state.events.filter((e) => !e.demo),
        donations: state.donations
          .map((d) => ({ ...d, items: d.items.filter((i) => !demoIds.has(i.id)) }))
          .filter((d) => d.items.length > 0),
      };
    }
    case "RESET":
      return empty;
    default:
      return state;
  }
}

/* ---------- impact analytics (pure) ---------- */

export function computeImpact(events, weeks = 6, now = Date.now()) {
  const sum = (arr, f) => arr.reduce((t, e) => t + f(e), 0);
  const by = (k) => events.filter((e) => e.kind === k);
  const used = by("used"), wasted = by("wasted"), donated = by("donated");
  const rescuedValue = sum(used, (e) => e.value) + sum(donated, (e) => e.value);
  const wastedValue = sum(wasted, (e) => e.value);
  const total = rescuedValue + wastedValue;

  const buckets = Array.from({ length: weeks }, (_, i) => ({ label: i === 0 ? "This wk" : `${i}w ago`, rescued: 0, wasted: 0 })).reverse();
  events.forEach((e) => {
    const ago = Math.floor((now - new Date(e.at).getTime()) / (7 * 86400000));
    if (ago < 0 || ago >= weeks) return;
    const b = buckets[weeks - 1 - ago];
    if (e.kind === "wasted") b.wasted += e.value; else b.rescued += e.value;
  });

  const cat = {};
  wasted.forEach((e) => { cat[e.category] = (cat[e.category] || 0) + e.value; });
  const wastedByCategory = Object.entries(cat).map(([category, value]) => ({ category, value })).sort((a, b) => b.value - a.value);

  const last = buckets[weeks - 1], prev = buckets[weeks - 2];
  const rate = (b) => (b && b.rescued + b.wasted > 0 ? b.wasted / (b.rescued + b.wasted) : null);

  return {
    rescuedValue, wastedValue,
    wasteRate: total ? wastedValue / total : null,
    kgRescued: sum(used, (e) => e.kg) + sum(donated, (e) => e.kg),
    kgWasted: sum(wasted, (e) => e.kg),
    kgDonated: sum(donated, (e) => e.kg),
    donatedCount: donated.length,
    buckets, wastedByCategory,
    thisWeekRate: rate(last), lastWeekRate: rate(prev),
    count: events.length,
  };
}

/* ---------- provider ---------- */

const FoodContext = createContext(null);

export function FoodProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota / private mode */ }
  }, [state]);

  const actions = useMemo(() => ({
    addItem: (f) => dispatch({ type: "ADD_ITEM", item: makeItem(f) }),
    updateItem: (id, patch) => dispatch({ type: "UPDATE_ITEM", id, patch }),
    deleteItem: (id) => dispatch({ type: "DELETE_ITEM", id }),
    resolve: (id, kind, qty) => dispatch({ type: "RESOLVE", id, kind, qty }),
    wasteExpired: () => dispatch({ type: "WASTE_EXPIRED" }),
    setMeal: (date, slot, meal) => dispatch({ type: "SET_MEAL", date, slot, meal }),
    clearMeal: (date, slot) => dispatch({ type: "CLEAR_MEAL", date, slot }),
    addToShopping: (entries) =>
      dispatch({ type: "SHOP_ADD", entries: entries.map((e) => ({ id: uid(), checked: false, quantity: 1, unit: "pcs", category: guessCategory(e.name) || "Others", source: "manual", ...e })) }),
    toggleShopping: (id) => dispatch({ type: "SHOP_TOGGLE", id }),
    removeShopping: (id) => dispatch({ type: "SHOP_REMOVE", id }),
    checkoutShopping: () => dispatch({ type: "SHOP_CHECKOUT" }),
    requestDonation: (request) => dispatch({ type: "REQUEST_DONATION", request: { id: uid(), status: "requested", createdAt: new Date().toISOString(), ...request } }),
    markPickedUp: (id) => dispatch({ type: "DONATION_PICKED_UP", id }),
    cancelDonation: (id) => dispatch({ type: "DONATION_CANCEL", id }),
    loadDemo: () => dispatch({ type: "LOAD_DEMO" }),
    clearDemo: () => dispatch({ type: "CLEAR_DEMO" }),
    reset: () => dispatch({ type: "RESET" }),
  }), []);

  const value = useMemo(() => ({ ...state, actions }), [state, actions]);
  return <FoodContext.Provider value={value}>{children}</FoodContext.Provider>;
}

export const useFood = () => useContext(FoodContext);
