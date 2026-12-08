import "./App.css";
import React from "react";
import { Route, Routes } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import InventoryWithRecipes from "./pages/InventoryWithRecipes";
import Donation from "./pages/Donation";
import AboutUs from "./pages/AboutUs";
import RecipeDetail from "./pages/RecipeDetail";

import SignUp from "./pages/SignUp";
import Login from "./pages/Login";

import { AuthProvider } from "./AuthContext";

// NEW PAGES (Create these files later)
import Shopping from "./pages/Shopping/Shopping";
import Nutrition from "./pages/Nutrition/Nutrition";
import MealPlanner from "./pages/MealPlanner/MealPlanner";

function App() {
  return (
    <AuthProvider>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/inventory" element={<InventoryWithRecipes />} />
        <Route path="/shopping" element={<Shopping />} />
        <Route path="/nutrition" element={<Nutrition />} />
        <Route path="/meal-planner" element={<MealPlanner />} />
        <Route path="/donation" element={<Donation />} />
        <Route path="/aboutus" element={<AboutUs />} />
        <Route path="/recipe/:id" element={<RecipeDetail />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<Login />} />
      </Routes>

      <Footer />
    </AuthProvider>
  );
}

export default App;