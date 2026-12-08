import "../../pages/InventoryWithRecipe.css";

import { Link } from "react-router-dom";

export default function RecipeCard({ meal }) {
  return (
    <div className="recipe-card">
      <img
        className="recipe-img"
        src={meal.strMealThumb}
        alt={meal.strMeal}
      />

      <div className="recipe-info">
        <h3>{meal.strMeal}</h3>

        <Link className="recipe-link" to={`/recipe/${meal.idMeal}`}>
          View
        </Link>
      </div>
    </div>
  );
}