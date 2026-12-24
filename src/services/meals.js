import axios from "axios";

// Recipes come from TheMealDB's free public API (no key needed).
const BASE = "https://www.themealdb.com/api/json/v1/1";
const cache = new Map();

// Things assumed to be in every kitchen – never shown as "missing".
const STAPLES = ["salt", "pepper", "water", "oil", "olive oil", "vegetable oil", "sugar", "black pepper", "butter", "flour", "stock", "cumin", "turmeric", "paprika", "garlic powder"];

export const norm = (s) => (s || "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();

export function singular(w) {
  const s = norm(w);
  if (/(us|ss)$/.test(s)) return s;
  return s.replace(/ies$/, "y").replace(/oes$/, "o").replace(/(ch|sh|x)es$/, "$1").replace(/([^s])s$/, "$1");
}

export const isStaple = (ing) => STAPLES.includes(norm(ing));

export function ingredientMatches(ingredient, itemName) {
  const words = (s) => norm(s).split(" ").map(singular).join(" ");
  const a = words(ingredient), b = words(itemName);
  if (a.length < 3 || b.length < 3) return false;
  // whole words only, so "peas" doesn't count as "peanut butter"
  return ` ${a} `.includes(` ${b} `) || ` ${b} `.includes(` ${a} `);
}

function normalize(m) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = m[`strIngredient${i}`];
    if (name && name.trim()) ingredients.push({ name: name.trim(), measure: (m[`strMeasure${i}`] || "").trim() });
  }
  return { id: m.idMeal, name: m.strMeal, thumb: m.strMealThumb, category: m.strCategory, area: m.strArea, instructions: m.strInstructions, ingredients };
}

export async function getMeal(id) {
  if (cache.has(id)) return cache.get(id);
  const { data } = await axios.get(`${BASE}/lookup.php?i=${id}`);
  const meal = data.meals ? normalize(data.meals[0]) : null;
  if (meal) cache.set(id, meal);
  return meal;
}

/** Search by ingredient name ("tomatoes" -> tomato). Returns light meal stubs. */
export async function searchByIngredient(name) {
  const base = singular(name);
  const variants = [...new Set([base.replace(/ /g, "_"), base.split(" ").pop(), base.split(" ")[0]])].filter(Boolean);
  for (const v of variants) {
    const { data } = await axios.get(`${BASE}/filter.php?i=${encodeURIComponent(v)}`);
    if (data.meals) return data.meals.map((m) => ({ id: m.idMeal, name: m.strMeal, thumb: m.strMealThumb }));
  }
  return [];
}

export async function searchByName(q) {
  const { data } = await axios.get(`${BASE}/search.php?s=${encodeURIComponent(q)}`);
  return (data.meals || []).map(normalize);
}

/** Which of a recipe's ingredients does the user already have (and not expired)? */
export function coverage(meal, pantryItems) {
  const have = [], missing = [];
  meal.ingredients.forEach((ing) => {
    if (isStaple(ing.name)) return;
    const owned = pantryItems.some((it) => ingredientMatches(ing.name, it.name));
    (owned ? have : missing).push(ing);
  });
  return { have, missing };
}
