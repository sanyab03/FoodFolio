import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import './RecipeDetail.css';

const RecipeDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [meal, setMeal] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMeal = async () => {
      setMeal(null);
      setError('');
      try {
        const response = await axios.get(
          `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`
        );
        const found = response.data.meals?.[0];
        if (found) setMeal(found);
        else setError('Recipe not found.');
      } catch {
        setError('Failed to fetch recipe.');
      }
    };

    fetchMeal();
  }, [id]);

  if (error) return <p className="loading-text">{error}</p>;
  if (!meal) return <p className="loading-text">Loading...</p>;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <button className="modal-close" onClick={() => (location.key === 'default' ? navigate('/meal-planner') : navigate(-1))}>
          &times;
        </button>
        <div
          className="modal-header"
          style={{ backgroundImage: `url(${meal.strMealThumb})` }}
        >
          <h2>{meal.strMeal}</h2>
        </div>
        <div className="modal-body">
          <div className="ingredients-column">
            <h3>Ingredients</h3>
            <ul>
              {Array.from({ length: 20 }).map((_, i) => {
                const ing = meal[`strIngredient${i + 1}`];
                const measure = meal[`strMeasure${i + 1}`];
                return ing && ing.trim() ? (
                  <li key={i}>
                    {measure} {ing}
                  </li>
                ) : null;
              })}
            </ul>
          </div>
          <div className="instructions-column">
            <h3>Instructions</h3>
            <p>{meal.strInstructions}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecipeDetail;
