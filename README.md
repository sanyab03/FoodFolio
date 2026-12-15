# FoodFolio — stop wasting food you already paid for

**Live demo:** https://foodfolioo.vercel.app · **Stack:** React 18, React Router, Leaflet, TheMealDB API · **Data:** local-first (browser storage), no backend required

> Households throw away a large share of the food they buy. FoodFolio turns "I forgot about that spinach" into a short loop: *see what's expiring → cook it, donate it, or stop re-buying it → see the money and food you saved.*

## The problem

| | |
|---|---|
| **User** | Urban households (and small food businesses later) who buy fresh food in bulk and lose some of it unused. |
| **Pain** | Items expire unnoticed; people don't know what to cook with what they have; surplus that's still good has no easy outlet; nobody sees what waste costs them. |
| **Job to be done** | "Help me use what I've bought before it goes bad, and tell me if I'm getting better." |

## What the product does

| Step | Feature | Why it exists |
|---|---|---|
| Capture | **Kitchen** – add items in seconds; category and expiry auto-fill from typical shelf life | Capture friction is the #1 risk for any inventory app, so adding an item has to be nearly free |
| Alert | Expiry colouring, "use soon" and "expired" banners, value-at-risk | Turns a passive list into a prompt to act |
| Act | **Used / Wasted** with partial quantities, **Recipes**, **Donate** | Every item ends in an outcome, which is what makes the product measurable |
| Cook | **Meal planner** – recipes ranked by how much of them you already own; one tap adds only missing ingredients to the list | Closes the "what do I cook?" gap and prevents duplicate buying |
| Buy | **Shopping list** – warns when you already own an item; checking out moves purchases into the Kitchen | Closes the loop from planning back to stock |
| Give | **Donate** – eligibility rules per partner (categories, minimum shelf life), pickup window, reserved items, status tracking | Models a real two-sided workflow instead of a "thank you" popup |
| Measure | **Impact** – ₹ saved vs wasted, waste rate, kg rescued, 6-week trend, biggest waste category, CSV export | The north-star metric and its drivers |

## Product metrics (what I'd instrument)

- **North star:** *Food value rescued per active household per week* (₹ used + donated).
- **Outcome:** Waste rate = wasted ₹ ÷ (wasted + used + donated ₹); target a falling 4-week trend.
- **Activation:** user logs ≥ 5 items and resolves ≥ 1 outcome in the first 7 days.
- **Engagement:** share of expiring items that get an outcome before they expire.
- **Funnel:** recipe viewed → added to plan → missing items added to list → bought → items resolved as *Used*.
- **Donation:** requests created → picked up (completion rate), time to pickup.

The Impact page already computes the first two from the event log; `Export CSV` lets you analyse the rest.

## Key product decisions (and trade-offs)

1. **Local-first, no login.** The original app depended on a backend that wasn't deployed. Removing sign-up makes the first-use experience instant and the demo reliable; the cost is no sync across devices. Accounts + sync is the first roadmap item once there is a real backend.
2. **Event log instead of just counters.** Every Used/Wasted/Donated action is stored as an event. That one decision enables the dashboard, CSV export, trends and future insights without migrating data.
3. **Honest estimates.** Prices fall back to category averages and are labelled "est."; weights are estimated from units. The UI says so instead of presenting invented precision.
4. **Donations are modelled, not faked.** Partners are sample listings and "picked up" is simulated; the page says so. The workflow (eligibility, reservation, cancel/complete) is real and ready to connect to actual partners.
5. **Removed the money/password "donation" form.** Food donation shouldn't ask for a password, and a cash field confused the product's purpose.

## Run it

```bash
npm install
npm start        # http://localhost:3000
npm run build
```

Use **Load sample kitchen** on the Kitchen page to see the product with data.

## Roadmap

- [ ] Accounts and cloud sync (Supabase/Firebase) so households can share one kitchen
- [ ] Barcode / receipt scan to cut capture time further
- [ ] Reminders (email / WhatsApp / push) for items expiring tomorrow
- [ ] Real partner onboarding and a partner-side view to confirm pickups
- [ ] "Mark meal cooked" to deduct ingredients automatically
- [ ] Business mode: batches, bulk expiry, tax-friendly donation receipts
