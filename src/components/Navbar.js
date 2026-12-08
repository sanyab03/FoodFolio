import { Link, useLocation } from "react-router-dom";
import { FaLeaf } from "react-icons/fa";
import "./Navbar.css";

export default function Navbar() {
  const location = useLocation();

  const isHome = location.pathname === "/";

  return (
    <header className={`navbar ${isHome ? "navbar-dark" : "navbar-light"}`}>

      <Link to="/" className="navbar-logo">
        <FaLeaf />
        <span>FoodFolio</span>
      </Link>

      <nav>
        <ul className="navbar-links">

          <li>
            <Link to="/">Home</Link>
          </li>

          <li>
            <Link to="/inventory">Inventory</Link>
          </li>

          <li>
            <Link to="/shopping">Shopping</Link>
          </li>

          <li>
            <Link to="/nutrition">Nutrition</Link>
          </li>

          <li>
            <Link to="/meal-planner">Meal Planner</Link>
          </li>

          <li>
            <Link to="/donation">Donate</Link>
          </li>

          <li>
            <Link to="/aboutus">About</Link>
          </li>

        </ul>
      </nav>

      <Link to="/signup" className="navbar-btn">
        Get Started
      </Link>

    </header>
  );
}