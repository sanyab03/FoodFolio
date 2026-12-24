import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../styles/ff.css";
import { useFood, addDaysKey, daysLeft, expiryLabel, rupees } from "../store/foodStore";
import { PARTNERS, PICKUP_WINDOWS } from "../data/partners";

const STATUS_LABEL = { requested: "Pickup requested", picked_up: "Picked up", cancelled: "Cancelled" };

export default function Donation() {
  const { items, donations, actions } = useFood();
  const location = useLocation();
  const preselect = location.state?.itemId;

  const [partnerId, setPartnerId] = useState("");
  const [picked, setPicked] = useState(() => new Set(preselect ? [preselect] : []));
  const [date, setDate] = useState(addDaysKey(1));
  const [window_, setWindow] = useState(PICKUP_WINDOWS[0]);
  const [contact, setContact] = useState({ name: "", phone: "", address: "" });
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);

  const partner = PARTNERS.find((p) => p.id === partnerId);
  const available = items.filter((i) => i.status === "active" && daysLeft(i.expires) >= 1);

  // An item is donatable to a partner only if they take its category and it has enough shelf life.
  const eligibility = (item) => {
    if (!partner) return { ok: true };
    if (!partner.accepts.includes(item.category)) return { ok: false, why: `${partner.name} doesn't take ${item.category.toLowerCase()}` };
    if (daysLeft(item.expires) < partner.minDaysLeft) return { ok: false, why: `needs ≥ ${partner.minDaysLeft} day${partner.minDaysLeft > 1 ? "s" : ""} left` };
    return { ok: true };
  };

  const chosen = available.filter((i) => picked.has(i.id) && eligibility(i).ok);
  const chosenValue = chosen.reduce((t, i) => t + i.cost, 0);
  const canSubmit = partner && date && chosen.length > 0 && contact.name.trim() && contact.phone.trim().length >= 8 && contact.address.trim();

  const toggle = (id) => setPicked((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const submit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    actions.requestDonation({
      partnerId: partner.id, partnerName: partner.name, date, window: window_, contact, note,
      items: chosen.map((i) => ({ id: i.id, name: i.name, quantity: i.quantity, unit: i.unit, cost: i.cost })),
    });
    setPicked(new Set()); setNote(""); setDone(true);
    setTimeout(() => setDone(false), 4000);
  };

  /* map of partners (circle markers avoid the default-icon bundling issue) */
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const markers = useRef({});
  useEffect(() => {
    const map = L.map(mapEl.current).setView([28.6139, 77.209], 10);
    mapRef.current = map;
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '© <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors', maxZoom: 18,
    }).addTo(map);
    PARTNERS.forEach((p) => {
      const m = L.circleMarker([p.lat, p.lng], { radius: 9, color: "#1f6e45", fillColor: "#2f9e63", fillOpacity: 0.9, weight: 2 }).addTo(map);
      m.bindPopup(`<b>${p.name}</b><br/>${p.area} · ${p.hours}`);
      m.on("click", () => setPartnerId(p.id));
      markers.current[p.id] = m;
    });
    return () => { map.remove(); mapRef.current = null; };
  }, []);
  useEffect(() => {
    Object.entries(markers.current).forEach(([id, m]) => m.setStyle({ fillColor: id === partnerId ? "#d64545" : "#2f9e63" }));
    if (partner && mapRef.current) mapRef.current.setView([partner.lat, partner.lng], 12);
  }, [partnerId, partner]);

  const history = useMemo(() => donations, [donations]);

  return (
    <div className="ff-page">
      <h1>Donate surplus food</h1>
      <p className="ff-sub">Pick items from your kitchen that are still good, choose a nearby partner, and schedule a pickup. Items are held for the pickup and logged as donated once it's done.</p>

      <div className="ff-banner amber">
        <span><b>Demo workflow.</b> Partners below are sample listings and no one is contacted — “Mark as picked up” simulates the partner's confirmation.</span>
      </div>

      <div className="ff-two">
        <div>
          <div className="ff-map" ref={mapEl} />
          <div className="ff-grid" style={{ marginTop: 12 }}>
            {PARTNERS.map((p) => (
              <button key={p.id} type="button" onClick={() => setPartnerId(p.id)}
                className="ff-card" style={{ textAlign: "left", cursor: "pointer", borderColor: p.id === partnerId ? "var(--ff-green)" : undefined, boxShadow: p.id === partnerId ? "0 0 0 2px #cdeedd" : undefined }}>
                <b>{p.name}</b> <span className="ff-tag">{p.type}</span>
                <div className="ff-meta">{p.area} · {p.hours}</div>
                <div className="ff-note">{p.note}</div>
              </button>
            ))}
          </div>
        </div>

        <form className="ff-card" onSubmit={submit}>
          <h2>1 · Choose items</h2>
          {available.length === 0 ? (
            <p className="ff-meta">Nothing donatable right now — items need at least a day left. Add some on the Kitchen page.</p>
          ) : (
            <ul className="ff-list" style={{ marginBottom: 14 }}>
              {available.map((i) => {
                const el = eligibility(i);
                return (
                  <li key={i.id} style={{ opacity: el.ok ? 1 : 0.5 }}>
                    <input type="checkbox" disabled={!el.ok} checked={picked.has(i.id) && el.ok} onChange={() => toggle(i.id)} aria-label={`Donate ${i.name}`} />
                    <span className="n">{i.name} <span className="ff-meta">· {i.quantity} {i.unit} · {expiryLabel(daysLeft(i.expires))}</span>
                      {!el.ok && <span className="ff-meta" style={{ color: "var(--ff-red)" }}> · {el.why}</span>}</span>
                  </li>
                );
              })}
            </ul>
          )}

          <h2>2 · Pickup details</h2>
          <div className="ff-grid" style={{ gap: 10 }}>
            <label className="ff-label">Partner<select className="ff-select" value={partnerId} onChange={(e) => setPartnerId(e.target.value)} required>
              <option value="">Select a partner (or tap the map)</option>{PARTNERS.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.area}</option>)}</select></label>
            <div className="ff-row">
              <label className="ff-label">Date<input className="ff-input" type="date" min={addDaysKey(0)} value={date} onChange={(e) => setDate(e.target.value)} /></label>
              <label className="ff-label">Window<select className="ff-select" value={window_} onChange={(e) => setWindow(e.target.value)}>{PICKUP_WINDOWS.map((w) => <option key={w}>{w}</option>)}</select></label>
            </div>
            <input className="ff-input" placeholder="Your name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
            <input className="ff-input" placeholder="Phone" inputMode="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
            <input className="ff-input" placeholder="Pickup address" value={contact.address} onChange={(e) => setContact({ ...contact, address: e.target.value })} />
            <input className="ff-input" placeholder="Note for the driver (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="ff-row" style={{ marginTop: 14, justifyContent: "space-between" }}>
            <span className="ff-meta">{chosen.length} item{chosen.length === 1 ? "" : "s"} · {rupees(chosenValue)}</span>
            <button className="ff-btn" type="submit" disabled={!canSubmit}>Request pickup</button>
          </div>
          {done && <p className="ff-meta" style={{ color: "var(--ff-green)" }}>Pickup requested. Track it below.</p>}
        </form>
      </div>

      <h2 style={{ marginTop: 32 }}>Your pickups</h2>
      {history.length === 0 ? (
        <p className="ff-meta">No donations yet.</p>
      ) : (
        <div className="ff-grid cards">
          {history.map((d) => (
            <div key={d.id} className="ff-card">
              <div className="ff-row" style={{ justifyContent: "space-between" }}>
                <b>{d.partnerName}</b><span className={`ff-status ${d.status}`}>{STATUS_LABEL[d.status]}</span>
              </div>
              <div className="ff-meta">{d.date} · {d.window}</div>
              <div style={{ margin: "8px 0", fontSize: "0.9rem" }}>{d.items.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(", ")}</div>
              {d.status === "requested" && (
                <div className="ff-actions">
                  <button className="ff-btn sm" onClick={() => actions.markPickedUp(d.id)}>Mark as picked up</button>
                  <button className="ff-btn sm ghost" onClick={() => actions.cancelDonation(d.id)}>Cancel</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
