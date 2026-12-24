import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import "../../styles/ff.css";
import { useFood, computeImpact, rupees, dateKey } from "../../store/foodStore";

const pct = (n) => (n === null || n === undefined ? "–" : `${Math.round(n * 100)}%`);

function downloadCsv(events) {
  const rows = [["date", "outcome", "item", "category", "qty", "unit", "value_inr", "kg"]];
  events.forEach((e) => rows.push([dateKey(new Date(e.at)), e.kind, e.name, e.category, e.qty, e.unit, e.value, e.kg]));
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "foodfolio-events.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Impact() {
  const { events, actions } = useFood();
  const m = useMemo(() => computeImpact(events), [events]);

  if (events.length === 0) {
    return (
      <div className="ff-page">
        <h1>Your impact</h1>
        <div className="ff-empty">
          <h2>No outcomes logged yet</h2>
          <p>Every time you mark an item <b>Used</b>, <b>Wasted</b> or <b>Donated</b> on the <Link className="ff-link" to="/inventory">Kitchen</Link> page, it shows up here as money and food saved (or lost).</p>
          <button className="ff-btn" onClick={actions.loadDemo}>Load sample history</button>
        </div>
      </div>
    );
  }

  const max = Math.max(1, ...m.buckets.map((b) => b.rescued + b.wasted));
  const delta = m.thisWeekRate !== null && m.lastWeekRate !== null ? m.thisWeekRate - m.lastWeekRate : null;
  const top = m.wastedByCategory[0];

  const insights = [];
  if (top) insights.push(`Most of your waste is ${top.category} (${rupees(top.value)}). Buy smaller quantities of it, or plan a meal around it earlier in the week.`);
  if (delta !== null) insights.push(Math.round(delta * 100) === 0
    ? "Your waste rate is level with last week."
    : delta < 0
    ? `Your waste rate dropped ${Math.round(-delta * 100)} points vs last week. Keep it up.`
    : `Your waste rate rose ${Math.round(delta * 100)} points vs last week.`);
  if (m.kgDonated > 0) insights.push(`You've redirected ${m.kgDonated.toFixed(1)} kg of food to people who needed it (≈ ${Math.round(m.kgDonated / 0.4)} meals).`);

  return (
    <div className="ff-page">
      <div className="ff-row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1>Your impact</h1>
          <p className="ff-sub">Calculated from every Used / Wasted / Donated action you've logged.</p>
        </div>
        <button className="ff-btn ghost" onClick={() => downloadCsv(events)}>Export CSV</button>
      </div>

      {events.some((e) => e.demo) && (
        <div className="ff-banner amber">
          <span>This includes <b>sample history</b>. Remove it to see only your own numbers.</span>
          <button className="ff-btn sm" onClick={actions.clearDemo}>Remove sample data</button>
        </div>
      )}

      <div className="ff-grid stats">
        <div className="ff-stat green"><b>{rupees(m.rescuedValue)}</b><span>Food value saved (used + donated)</span></div>
        <div className="ff-stat red"><b>{rupees(m.wastedValue)}</b><span>Food value wasted</span></div>
        <div className="ff-stat amber"><b>{pct(m.wasteRate)}</b><span>Waste rate (by value)</span></div>
        <div className="ff-stat"><b>{m.kgRescued.toFixed(1)} kg</b><span>Food kept out of the bin</span></div>
      </div>

      <div className="ff-two">
        <div className="ff-card">
          <h2>Last 6 weeks</h2>
          <div className="ff-bars">
            {m.buckets.map((b) => (
              <div className="ff-bar-col" key={b.label} title={`Saved ${rupees(b.rescued)} · Wasted ${rupees(b.wasted)}`}>
                <div className="ff-bar-stack">
                  <i className="r" style={{ height: `${(b.rescued / max) * 100}%` }} />
                  <i className="w" style={{ height: `${(b.wasted / max) * 100}%` }} />
                </div>
                <small>{b.label}</small>
              </div>
            ))}
          </div>
          <div className="ff-legend"><span><i style={{ background: "var(--ff-green)" }} />Saved</span><span><i style={{ background: "var(--ff-red)" }} />Wasted</span></div>
        </div>

        <div className="ff-card">
          <h2>What you waste most</h2>
          {m.wastedByCategory.length === 0 ? <p className="ff-meta">Nothing wasted. Nice.</p> : (
            <ul className="ff-list">
              {m.wastedByCategory.map((c) => (
                <li key={c.category}>
                  <span className="n">{c.category}</span>
                  <div className="ff-meter" style={{ width: 120 }}><i style={{ width: `${(c.value / m.wastedByCategory[0].value) * 100}%`, background: "var(--ff-red)" }} /></div>
                  <b>{rupees(c.value)}</b>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {insights.length > 0 && (
        <div className="ff-card" style={{ marginTop: 16 }}>
          <h2>What to do next</h2>
          <ul style={{ margin: 0, paddingLeft: 18 }}>{insights.map((t) => <li key={t} style={{ marginBottom: 6 }}>{t}</li>)}</ul>
        </div>
      )}
      <p className="ff-note">Values use the price you entered, or a category average (marked “est.”) when you didn't. Weights are estimated from quantity and unit.</p>
    </div>
  );
}
