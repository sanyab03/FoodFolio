import React, { useState } from "react";
import { Link } from "react-router-dom";
import "../../styles/ff.css";
import { useFood, UNITS } from "../../store/foodStore";
import { ingredientMatches } from "../../services/meals";

export default function Shopping() {
  const { shopping, items, actions } = useFood();
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("pcs");

  const have = (n) => items.find((i) => i.status === "active" && ingredientMatches(n, i.name));
  const dup = name.trim() ? have(name) : null;
  const checked = shopping.filter((s) => s.checked);

  const add = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    actions.addToShopping([{ name: name.trim(), quantity: Number(quantity) || 1, unit }]);
    setName(""); setQuantity("1");
  };

  return (
    <div className="ff-page">
      <h1>Shopping list</h1>
      <p className="ff-sub">Build it from your meal plan or add things by hand. When you're back from the shop, one tap puts everything into your kitchen with a sensible expiry date.</p>

      <div className="ff-card" style={{ marginBottom: 16 }}>
        <form className="ff-row" onSubmit={add} style={{ alignItems: "flex-end" }}>
          <label className="ff-label" style={{ flex: 1, minWidth: 160 }}>Item<input className="ff-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tomatoes" /></label>
          <label className="ff-label">Qty<input className="ff-input" style={{ width: 80 }} type="number" min="0" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
          <label className="ff-label">Unit<select className="ff-select" value={unit} onChange={(e) => setUnit(e.target.value)}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></label>
          <button className="ff-btn" type="submit">Add</button>
        </form>
        {dup && <p className="ff-note" style={{ color: "var(--ff-amber)", marginBottom: 0 }}>Heads up: you already have <b>{dup.name}</b> ({dup.quantity} {dup.unit}) in your kitchen.</p>}
      </div>

      {shopping.length === 0 ? (
        <div className="ff-empty">
          <h2>Your list is empty</h2>
          <p>Plan some meals and FoodFolio will add only the ingredients you don't already have.</p>
          <Link className="ff-btn" to="/meal-planner" style={{ textDecoration: "none", display: "inline-block" }}>Go to meal planner</Link>
        </div>
      ) : (
        <div className="ff-card">
          <ul className="ff-list">
            {shopping.map((s) => {
              const owned = !s.checked && have(s.name);
              return (
                <li key={s.id} className={s.checked ? "done" : ""}>
                  <input type="checkbox" checked={s.checked} onChange={() => actions.toggleShopping(s.id)} aria-label={`Bought ${s.name}`} />
                  <span className="n">{s.name} <span className="ff-meta">· {s.quantity} {s.unit}</span>{owned && <span className="ff-meta" style={{ color: "var(--ff-amber)" }}> · you may already have this</span>}</span>
                  {s.source === "planner" && <span className="src">from meal plan</span>}
                  <button className="ff-btn sm ghost" onClick={() => actions.removeShopping(s.id)} aria-label={`Remove ${s.name}`}>✕</button>
                </li>
              );
            })}
          </ul>
          <div className="ff-row" style={{ marginTop: 14, justifyContent: "space-between" }}>
            <span className="ff-meta">{checked.length} of {shopping.length} bought</span>
            <button className="ff-btn" disabled={checked.length === 0} onClick={actions.checkoutShopping}>
              Add {checked.length || ""} bought item{checked.length === 1 ? "" : "s"} to my kitchen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
