import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "../../styles/ff.css";
import { useFood, addDaysKey, parseKey, daysLeft, expiryLabel } from "../../store/foodStore";
import { getMeal, searchByIngredient, searchByName, coverage } from "../../services/meals";

const SLOTS = ["lunch", "dinner"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function MealPlanner() {
  const { items, plan, shopping, actions } = useFood();
  const location = useLocation();

  const pantry = useMemo(() => items.filter((i) => i.status === "active" && daysLeft(i.expires) >= 0), [items]);
  const expiring = useMemo(
    () => [...pantry].filter((i) => daysLeft(i.expires) <= 4).sort((a, b) => daysLeft(a.expires) - daysLeft(b.expires)),
    [pantry]
  );

  const [selected, setSelected] = useState(location.state?.ingredient || "");
  const [query, setQuery] = useState("");
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [target, setTarget] = useState({ date: addDaysKey(0), slot: "dinner" });

  const days = Array.from({ length: 7 }, (_, i) => addDaysKey(i));

  // default suggestion source: the item that expires first
  useEffect(() => {
    if (!selected && !query && expiring[0]) setSelected(expiring[0].name);
  }, [expiring, selected, query]);

  useEffect(() => {
    const term = query.trim() || selected;
    if (!term) { setMeals([]); setLoading(false); setError(""); return; }
    let cancelled = false;
    setLoading(true); setError("");
    (async () => {
      try {
        let found;
        if (query.trim()) found = await searchByName(term);
        else {
          const stubs = await searchByIngredient(term);
          found = (await Promise.all(stubs.slice(0, 9).map((s) => getMeal(s.id)))).filter(Boolean);
        }
        if (!cancelled) {
          setMeals(found.slice(0, 9));
          if (found.length === 0) setError(`No recipes found for “${term}”. Try a simpler word.`);
        }
      } catch {
        if (!cancelled) setError("Couldn't reach the recipe service. Check your connection and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selected, query]);

  const ranked = useMemo(
    () => meals.map((m) => ({ meal: m, cov: coverage(m, pantry) }))
      .sort((a, b) => a.cov.missing.length / (a.meal.ingredients.length || 1) - b.cov.missing.length / (b.meal.ingredients.length || 1)),
    [meals, pantry]
  );

  const planMeal = (meal) => {
    actions.setMeal(target.date, target.slot, { id: meal.id, name: meal.name, thumb: meal.thumb, ingredients: meal.ingredients });
  };

  const plannedMeals = days.flatMap((d) => SLOTS.map((s) => plan[d]?.[s]).filter(Boolean));
  const [added, setAdded] = useState(null);
  const addAll = () => {
    const seen = new Set();
    const entries = [];
    plannedMeals.forEach((m) => coverage(m, pantry).missing.forEach((x) => {
      if (!seen.has(x.name.toLowerCase())) { seen.add(x.name.toLowerCase()); entries.push({ name: x.name, source: "planner", note: x.measure }); }
    }));
    const listed = new Set(shopping.map((s) => s.name.toLowerCase()));
    const fresh = entries.filter((e) => !listed.has(e.name.toLowerCase()));
    actions.addToShopping(fresh);
    setAdded({ count: fresh.length, missing: entries.length });
  };

  return (
    <div className="ff-page">
      <h1>Meal planner</h1>
      <p className="ff-sub">Plan the week around what's about to expire. Recipes show how much you already have; one tap adds only the missing ingredients to your shopping list.</p>

      <div className="ff-week">
        {days.map((d, i) => {
          const dt = parseKey(d);
          return (
            <div key={d} className={`ff-day ${i === 0 ? "today" : ""}`}>
              <h4>{i === 0 ? "Today" : DAY_NAMES[dt.getDay()]} <span className="ff-meta">{dt.getDate()}/{dt.getMonth() + 1}</span></h4>
              {SLOTS.map((s) => {
                const m = plan[d]?.[s];
                const isTarget = target.date === d && target.slot === s;
                return (
                  <div key={s} className={`ff-slot ${m ? "filled" : ""}`} style={isTarget ? { outline: "2px solid var(--ff-green)" } : undefined}>
                    <small>{s}</small>
                    {m ? (
                      <>
                        <Link className="ff-link" to={`/recipe/${m.id}`}>{m.name}</Link><br />
                        <button onClick={() => actions.clearMeal(d, s)}>Remove</button>
                      </>
                    ) : (
                      <button style={{ color: "var(--ff-green)" }} onClick={() => setTarget({ date: d, slot: s })}>{isTarget ? "Selected ✓" : "+ Choose"}</button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="ff-row" style={{ margin: "14px 0 24px", justifyContent: "space-between" }}>
        <span className="ff-meta">{plannedMeals.length} meal{plannedMeals.length === 1 ? "" : "s"} planned this week</span>
        <div className="ff-row">
          {added !== null && <span className="ff-meta">{added.missing === 0 ? "You already have everything." : added.count === 0 ? "Everything missing is already on your list." : `${added.count} item${added.count === 1 ? "" : "s"} added.`} <Link className="ff-link" to="/shopping">View list</Link></span>}
          <button className="ff-btn" disabled={plannedMeals.length === 0} onClick={addAll}>Add missing ingredients to shopping list</button>
        </div>
      </div>

      <div className="ff-card">
        <h2>Find a recipe</h2>
        {expiring.length > 0 && (
          <>
            <p className="ff-meta" style={{ margin: "0 0 8px" }}>Use these first:</p>
            <div className="ff-row" style={{ marginBottom: 12, gap: 8 }}>
              {expiring.slice(0, 8).map((i) => (
                <button key={i.id} className={`ff-chip ${selected === i.name && !query ? "on" : daysLeft(i.expires) <= 2 ? "warn" : ""}`}
                  onClick={() => { setQuery(""); setSelected(i.name); }} title={expiryLabel(daysLeft(i.expires))}>
                  {i.name} · {daysLeft(i.expires)}d
                </button>
              ))}
            </div>
          </>
        )}
        <div className="ff-row" style={{ marginBottom: 14 }}>
          <input className="ff-input" style={{ flex: 1, minWidth: 200 }} placeholder="…or search any dish or ingredient" value={query} onChange={(e) => setQuery(e.target.value)} />
          <span className="ff-meta">Adding to: <b>{target.date === addDaysKey(0) ? "Today" : DAY_NAMES[parseKey(target.date).getDay()]} {target.slot}</b></span>
        </div>

        {pantry.length === 0 && <p className="ff-meta">Your kitchen is empty, so every recipe will show all ingredients as missing. <Link className="ff-link" to="/inventory">Add items</Link> for smarter suggestions.</p>}
        {loading && <p className="ff-meta">Finding recipes…</p>}
        {error && <p className="ff-meta" style={{ color: "var(--ff-red)" }}>{error}</p>}

        <div className="ff-grid cards">
          {ranked.map(({ meal, cov }) => {
            const total = cov.have.length + cov.missing.length;
            return (
              <div key={meal.id} className="ff-recipe">
                <img src={meal.thumb} alt={meal.name} loading="lazy" />
                <div>
                  <h3>{meal.name}</h3>
                  <span className="ff-meta">You have {cov.have.length} of {total} ingredients{cov.missing.length === 0 ? " 🎉" : ""}</span>
                  <div className="ff-meter"><i style={{ width: `${total ? (cov.have.length / total) * 100 : 0}%` }} /></div>
                  {cov.missing.length > 0 && <span className="ff-note">Missing: {cov.missing.slice(0, 4).map((m) => m.name).join(", ")}{cov.missing.length > 4 ? ` +${cov.missing.length - 4}` : ""}</span>}
                  <div className="ff-actions">
                    <button className="ff-btn sm" onClick={() => planMeal(meal)}>Add to plan</button>
                    <Link className="ff-btn sm ghost" style={{ textDecoration: "none" }} to={`/recipe/${meal.id}`}>View</Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
