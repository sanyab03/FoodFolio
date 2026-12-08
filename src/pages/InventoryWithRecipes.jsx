import React, { useState, useEffect } from "react";
import axios from "axios";
import "./InventoryWithRecipe.css";

import InventoryGrid from "../components/Inventory/InventoryGrid";
import AddItemForm from "../components/Inventory/AddItemForm";
import RecipeGrid from "../components/Inventory/RecipeGrid";
import SearchFilters from "../components/Inventory/SearchFilters";

export default function InventoryWithRecipes() {
  const [items, setItems] = useState(() =>
    JSON.parse(localStorage.getItem("inventory") || "[]")
  );

  const [formData, setFormData] = useState({
  name: "",
  quantity: "",
  expires: "",
  category: "",
});

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");


  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ingredientTarget, setIngredientTarget] = useState("");
  const [isVegOnly, setIsVegOnly] = useState(false);

  useEffect(() => {

  const savedRecipes = JSON.parse(
    localStorage.getItem("generatedRecipes")
  );

  const savedIngredient =
    localStorage.getItem("ingredientTarget");

  if (savedRecipes) {
    setRecipes(savedRecipes);
  }

  if (savedIngredient) {
    setIngredientTarget(savedIngredient);
  }

}, []);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (
    !formData.name.trim() ||
    !formData.quantity.trim() ||
    !formData.category.trim() ||
    !formData.expires.trim()
    ) {
    return;
}

    const updated = [...items, formData];

    setItems(updated);

    localStorage.setItem("inventory", JSON.stringify(updated));

    setFormData({
    name: "",
    quantity: "",
    expires: "",
    category: "",
    image: "",
  });
  };

  const handleDelete = (idx) => {
    const updated = items.filter((_, i) => i !== idx);

    setItems(updated);

    localStorage.setItem("inventory", JSON.stringify(updated));
  };

  const  generateRecipes = async (ingredient) => {
    setIngredientTarget(ingredient);

    if (!ingredient) return;

    setLoading(true);
    setError("");
    setRecipes([]);

    try {
      const { data } = await axios.get(
        `https://www.themealdb.com/api/json/v1/1/filter.php?i=${ingredient}`
      );

      if (!data.meals) throw new Error();

      const detailPromises = data.meals
        .slice(0, 15)
        .map((meal) =>
          axios
            .get(
              `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${meal.idMeal}`
            )
            .then((res) => res.data.meals[0])
        );

      const detailed = await Promise.all(detailPromises);

      const accurate = detailed.filter((meal) =>
        Array.from({ length: 20 }).some((_, i) => {
          const ing =
            meal[`strIngredient${i + 1}`]?.toLowerCase() || "";

          return ing.includes(ingredient.toLowerCase());
        })
      );

      const finalRecipes = accurate.slice(0,12);

      setRecipes(finalRecipes);

      localStorage.setItem(
        "generatedRecipes",
        JSON.stringify(finalRecipes)
      );

      localStorage.setItem(
        "ingredientTarget",
        ingredient
      );
    } catch {
      setError("Sorry, no matching recipes right now.");
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter((item) => {
  const matchesSearch = item.name
    .toLowerCase()
    .includes(search.toLowerCase());

  const matchesCategory =
    category === "All" ||
    item.category.toLowerCase() === category.toLowerCase();

  return matchesSearch && matchesCategory;
});

  const displayedRecipes = isVegOnly
    ? recipes.filter((meal) => {
        const ingredients = Array.from({ length: 20 })
          .map((_, i) => meal[`strIngredient${i + 1}`]?.toLowerCase())
          .filter(Boolean);

        return !ingredients.some((ingredient) =>
          [
            "meat",
            "chicken",
            "mutton",
            "beef",
            "pork",
            "egg",
            "turkey",
            "bacon",
            "lamb",
          ].some((nonVeg) => ingredient.includes(nonVeg))
        );
      })
    : recipes;

  return (
    <div className="inventory-container">
      <h1 className="inventory-title">Inventory & Recipes</h1>
    
    <SearchFilters
    search={search}
    setSearch={setSearch}
    category={category}
    setCategory={setCategory}
  />

      <InventoryGrid
    items={filteredItems}
    handleDelete={handleDelete}
    generateRecipes={generateRecipes}
       />

      <AddItemForm
        formData={formData}
        handleChange={handleChange}
        handleSubmit={handleSubmit}
      />

      <section className="recipes-container">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <h2 className="recipes-title">
            Recipes using{" "}
            <span className="highlight">
              {ingredientTarget || "your items"}
            </span>
          </h2>

          <label className="veg-toggle">
            <div className="neumorphic-toggle">
              <input
                type="checkbox"
                checked={isVegOnly}
                onChange={() => setIsVegOnly((prev) => !prev)}
              />
              <span className="slider"></span>
            </div>

            <span className="toggle-text">
              {isVegOnly ? "Veg Only" : "All"}
            </span>
          </label>
        </div>

        {loading && <p className="loader">Finding tasty ideas…</p>}

        {error && <p className="error-message">{error}</p>}

        <RecipeGrid recipes={displayedRecipes} />
      </section>
    </div>
  );
}