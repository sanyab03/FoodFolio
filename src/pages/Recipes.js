import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FaSearch } from 'react-icons/fa';
import { Link } from 'react-router-dom';

const Recipes = () => {

  const [ingredient, setIngredient] = useState('');
  const [allMeals, setAllMeals] = useState([]);
  const [displayedMeals, setDisplayedMeals] = useState([]);
  const [error, setError] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [loading, setLoading] = useState(false);


  const nonVegKeywords = [
  'chicken',
  'beef',
  'pork',
  'fish',
  'salmon',
  'lamb',
  'shrimp',
  'crab',
  'bacon',
  'duck',
  'meat',
  'mutton',
  'turkey',
  'salami',
  'egg',
  'sausage',
  'tuna',
  'prawn',
  'anchovy',
  'sardine',
  'squid',
  'octopus',
  'seafood'
];


  // Check ingredients from recipe details
  const isVegetarian = async (meal) => {

  try {

    // First check recipe name
    const mealName = meal.strMeal.toLowerCase();

    const nameHasNonVeg = nonVegKeywords.some(keyword =>
      mealName.includes(keyword)
    );


    if(nameHasNonVeg){
      return false;
    }

    // Then check ingredients
    const response = await axios.get(
      `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${meal.idMeal}`
    );


    const recipe = response.data.meals[0];

    let ingredients = "";
    for(let i=1; i<=20; i++){

      const item = recipe[`strIngredient${i}`];

      if(item){
        ingredients += " " + item.toLowerCase();
      }

    }

    const ingredientHasNonVeg = nonVegKeywords.some(keyword =>
      ingredients.includes(keyword)
    );
    return !ingredientHasNonVeg;

  } catch(error){

    console.log(error);

    return false;

  }

};

  const filterVegMeals = async (meals)=>{
    const vegMeals = [];
    for(const meal of meals){
      const vegetarian = await isVegetarian(meal);

      if(vegetarian){
        vegMeals.push(meal);
      }

    }


    return vegMeals;

  };

  const fetchRecipes = async () => {

    if(!ingredient.trim()){

      setError("Please enter an ingredient.");
      return;

    }

    setLoading(true);
    setError('');

    try{

      const response = await axios.get(
        `https://www.themealdb.com/api/json/v1/1/filter.php?i=${ingredient}`
      );


      const data = response.data;
      if(data.meals){
        setAllMeals(data.meals);
        if(vegOnly){
          const vegMeals = await filterVegMeals(data.meals);

          setDisplayedMeals(vegMeals);

          if(vegMeals.length===0){
            setError(
              "No vegetarian recipes found."
            );
          }


        }
        else{

          setDisplayedMeals(data.meals);

        }
      }
      else{

        setAllMeals([]);
        setDisplayedMeals([]);
        setError(
          "No recipes found."
        );

      }


    }
    catch{

      setError(
        "Error fetching recipes."
      );

    }
    finally{

      setLoading(false);

    }

  };


  useEffect(()=>{


    const updateVegFilter = async()=>{
      if(allMeals.length===0)
        return;
      if(vegOnly){

        setLoading(true);
        const vegMeals = await filterVegMeals(allMeals);
        setDisplayedMeals(vegMeals);
        if(vegMeals.length===0){
          setError(
            "No vegetarian recipes found."
          );
        }
        else{
          setError('');
        }
        setLoading(false);

      }
      else{

        setDisplayedMeals(allMeals);
        setError('');

      }
    };

    updateVegFilter();
  },[vegOnly]);

  const handleKeyPress=(e)=>{
    if(e.key==="Enter"){
      fetchRecipes();
    }

  };

  return (
    <div className="recipes-container">
      <h1 className="recipes-title">
        <span className="highlight">
          Discover Recipes
        </span>
      </h1>
      <p className="recipes-description">
        Discover recipes using your available inventory.
        From chicken to chickpeas, we’ve got you covered!
      </p>

      <div className="search-bar">
        <input

          type="text"
          placeholder="Enter an ingredient"
          value={ingredient}
          onChange={(e)=>setIngredient(e.target.value)}
          onKeyPress={handleKeyPress}

        />
        <button onClick={fetchRecipes}>
          <FaSearch/>
          Search
        </button>

        <div
          style={{
            marginLeft:'1rem',
            display:'flex',
            alignItems:'center',
            gap:'0.5rem'
          }}
        >
          <label className="neumorphic-toggle">

            <input
              type="checkbox"
              checked={vegOnly}
              onChange={()=>setVegOnly(!vegOnly)}

            />
            <span className="slider"></span>

          </label>

          <span style={{fontWeight:'500'}}>
            Veg Only
          </span>

        </div>
      </div>
      {error && 
        <p className="error-message">
          {error}
        </p>
      }
      {loading &&
        <div className="loader">
          Checking recipes...
        </div>
      }

      <div className="recipes-grid">
        {displayedMeals.map((meal)=>(
          <div
            className="recipe-card"
            key={meal.idMeal}
          >
            <Link to={`/recipe/${meal.idMeal}`}>

              <img
                src={meal.strMealThumb}
                alt={meal.strMeal}
                className="recipe-img"

              />

            </Link>
            <div className="recipe-info">
              <h3>
                {meal.strMeal}
              </h3>
              {vegOnly &&
                <span className="veg-badge">
                  🌱 Veg
                </span>
              }
              <Link

                to={`/recipe/${meal.idMeal}`}

                className="recipe-link"

              >
                See Recipe

              </Link>
            </div>
          </div>

        ))}

      </div>


    </div>

  );
};

export default Recipes;