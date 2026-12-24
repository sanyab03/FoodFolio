import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/ff.css";
import {
  useFood, CATEGORIES, UNITS, SHELF_DAYS, addDaysKey, daysLeft, expiryLabel, urgency, guessCategory, rupees,
} from "../store/foodStore";

const blank = { name: "", quantity: "1", unit: "pcs", category: "", expires: "", cost: "" };

function ItemCard({ item, actions }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState(null); // "used" | "wasted" | null
  const [qty, setQty] = useState(String(item.quantity));
  const days = daysLeft(item.expires);
  const level = item.status === "reserved" ? "reserved" : urgency(days);

  const confirm = () => {
    const q = Number(qty);
    if (!q || q <= 0) return;
    actions.resolve(item.id, mode, q);
    setMode(null);
  };

  return (
    <div className={`ff-item ${level}`}>
      <h3>
        <span>{item.name}</span>
        <span className="ff-tag">{item.category}</span>
      </h3>
      <div className={`ff-exp ${urgency(days)}`}>{expiryLabel(days)}</div>
      <div className="ff-meta">
        {item.quantity} {item.unit} · {rupees(item.cost)}{item.costEstimated ? " (est.)" : ""}
      </div>

      {item.status === "reserved" ? (
        <div className="ff-meta">Reserved for a donation pickup — <Link className="ff-link" to="/donation">track it</Link></div>
      ) : mode ? (
        <div className="ff-actions" style={{ alignItems: "center" }}>
          <span className="ff-meta">{mode === "used" ? "Used" : "Wasted"}:</span>
          <input className="ff-input" style={{ width: 80 }} type="number" min="0" step="any" value={qty} onChange={(e) => setQty(e.target.value)} />
          <span className="ff-meta">{item.unit}</span>
          <button className="ff-btn sm" onClick={confirm}>Confirm</button>
          <button className="ff-btn sm ghost" onClick={() => setMode(null)}>Cancel</button>
        </div>
      ) : (
        <div className="ff-actions">
          <button className="ff-btn sm" onClick={() => { setQty(String(item.quantity)); setMode("used"); }}>Used</button>
          <button className="ff-btn sm ghost" onClick={() => { setQty(String(item.quantity)); setMode("wasted"); }}>Wasted</button>
          {days !== null && days >= 1 && (
            <button className="ff-btn sm ghost" onClick={() => navigate("/donation", { state: { itemId: item.id } })}>Donate</button>
          )}
          <button className="ff-btn sm ghost" onClick={() => navigate("/meal-planner", { state: { ingredient: item.name } })}>Recipes</button>
          <button className="ff-btn sm ghost" title="Remove (added by mistake – not counted as waste)" onClick={() => actions.deleteItem(item.id)}>✕</button>
        </div>
      )}
    </div>
  );
}

export default function InventoryWithRecipes() {
  const { items, events, actions } = useFood();
  const [form, setForm] = useState(blank);
  const [expiryTouched, setExpiryTouched] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("expiry");
  const [onlyUrgent, setOnlyUrgent] = useState(false);

  const stats = useMemo(() => {
    const active = items.filter((i) => i.status === "active");
    const expired = active.filter((i) => daysLeft(i.expires) < 0);
    const soon = active.filter((i) => { const d = daysLeft(i.expires); return d >= 0 && d <= 3; });
    return {
      total: active.length, expired: expired.length, soon: soon.length,
      atRisk: [...expired, ...soon].reduce((t, i) => t + i.cost, 0),
    };
  }, [items]);

  const visible = useMemo(() => {
    let list = items.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()));
    if (category !== "All") list = list.filter((i) => i.category === category);
    if (onlyUrgent) list = list.filter((i) => i.status === "active" && daysLeft(i.expires) <= 3);
    const by = {
      expiry: (a, b) => daysLeft(a.expires) - daysLeft(b.expires),
      name: (a, b) => a.name.localeCompare(b.name),
      value: (a, b) => b.cost - a.cost,
    }[sort];
    return [...list].sort(by);
  }, [items, search, category, sort, onlyUrgent]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // typing a name guesses the category; picking a category pre-fills a typical expiry date.
  const onName = (v) => {
    setForm((f) => {
      const guess = guessCategory(v);
      const category = f.category && f.categoryManual ? f.category : guess;
      return { ...f, name: v, category, expires: expiryTouched ? f.expires : category ? addDaysKey(SHELF_DAYS[category]) : "" };
    });
  };
  const onCategory = (v) =>
    setForm((f) => ({ ...f, category: v, categoryManual: true, expires: expiryTouched ? f.expires : v ? addDaysKey(SHELF_DAYS[v]) : "" }));

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    actions.addItem(form);
    setForm(blank);
    setExpiryTouched(false);
  };

  const isEmpty = items.length === 0 && events.length === 0;

  return (
    <div className="ff-page">
      <h1>Your kitchen</h1>
      <p className="ff-sub">Add what you buy, act on what's about to expire, and FoodFolio keeps score of the food and money you save.</p>

      {isEmpty ? (
        <div className="ff-empty">
          <h2>Nothing here yet</h2>
          <p>Add your first item below, or load a sample kitchen with a few weeks of history to see how everything fits together.</p>
          <button className="ff-btn" onClick={actions.loadDemo}>Load sample kitchen</button>
        </div>
      ) : (
        <>
          <div className="ff-grid stats">
            <div className="ff-stat"><b>{stats.total}</b><span>Items in stock</span></div>
            <div className="ff-stat amber"><b>{stats.soon}</b><span>Expiring in ≤ 3 days</span></div>
            <div className="ff-stat red"><b>{stats.expired}</b><span>Already expired</span></div>
            <div className="ff-stat"><b>{rupees(stats.atRisk)}</b><span>Value at risk</span></div>
          </div>

          {stats.expired > 0 && (
            <div className="ff-banner red">
              <span><b>{stats.expired} item{stats.expired > 1 ? "s have" : " has"} expired.</b> Log them so your waste stats stay honest.</span>
              <button className="ff-btn danger sm" onClick={actions.wasteExpired}>Log all as wasted</button>
            </div>
          )}
          {stats.soon > 0 && (
            <div className="ff-banner amber">
              <span><b>{stats.soon} item{stats.soon > 1 ? "s" : ""} to use soon.</b> Plan a meal around them or donate before they go.</span>
              <button className="ff-btn sm" onClick={() => setOnlyUrgent((v) => !v)}>{onlyUrgent ? "Show everything" : "Show only these"}</button>
            </div>
          )}
        </>
      )}

      <div className="ff-card" style={{ marginBottom: 18 }}>
        <h2>Add an item</h2>
        <form onSubmit={submit} className="ff-row" style={{ alignItems: "flex-end" }}>
          <label className="ff-label">Name<input className="ff-input" value={form.name} onChange={(e) => onName(e.target.value)} placeholder="e.g. Spinach" required /></label>
          <label className="ff-label">Qty<input className="ff-input" style={{ width: 80 }} type="number" min="0" step="any" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} /></label>
          <label className="ff-label">Unit<select className="ff-select" value={form.unit} onChange={(e) => set("unit", e.target.value)}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></label>
          <label className="ff-label">Category<select className="ff-select" value={form.category} onChange={(e) => onCategory(e.target.value)}><option value="">Auto</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="ff-label">Expires<input className="ff-input" type="date" value={form.expires} onChange={(e) => { setExpiryTouched(true); set("expires", e.target.value); }} /></label>
          <label className="ff-label">Price ₹ (optional)<input className="ff-input" style={{ width: 110 }} type="number" min="0" value={form.cost} onChange={(e) => set("cost", e.target.value)} /></label>
          <button className="ff-btn" type="submit">Add</button>
        </form>
        <p className="ff-note" style={{ marginBottom: 0 }}>Category and expiry are pre-filled from typical shelf life — adjust if your pack says otherwise. Without a price, a category average is used and marked “est.”.</p>
      </div>

      {items.length > 0 && (
        <>
          <div className="ff-row" style={{ marginBottom: 14 }}>
            <input className="ff-input" style={{ flex: 1, minWidth: 180 }} placeholder="Search items…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="ff-select" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option>All</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select className="ff-select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="expiry">Sort: expiring first</option>
              <option value="value">Sort: highest value</option>
              <option value="name">Sort: name</option>
            </select>
          </div>

          {visible.length === 0 ? (
            <div className="ff-empty"><p>No items match these filters.</p></div>
          ) : (
            <div className="ff-grid cards">
              {visible.map((it) => <ItemCard key={it.id} item={it} actions={actions} />)}
            </div>
          )}
        </>
      )}

      {items.some((i) => i.demo) && (
        <p className="ff-note" style={{ marginTop: 24 }}>
          Showing sample data. <button className="ff-btn ghost sm" onClick={actions.clearDemo}>Remove sample data</button>
        </p>
      )}
    </div>
  );
}
