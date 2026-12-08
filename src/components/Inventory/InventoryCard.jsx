import "./InventoryCard.css";
import {
  FaCalendarAlt,
  FaBoxOpen,
  FaTrash,
  FaUtensils,
  FaTag,
} from "react-icons/fa";

export default function InventoryCard({
  item,
  index,
  handleDelete,
  generateRecipes,
}) {
  const getExpiryColor = () => {
    if (!item.expires) return "#999";

    const today = new Date();
    const expiry = new Date(item.expires);

    const diff = Math.ceil(
      (expiry - today) / (1000 * 60 * 60 * 24)
    );

    if (diff <= 2) return "#ff4d4f";
    if (diff <= 5) return "#ffa940";

    return "#52c41a";
  };

  return (
    <div className="inventory-card">

      <div className="inventory-content">

        <h2>{item.name}</h2>

        <span className="category-badge">
          <FaTag />
          {item.category}
        </span>

        <div className="inventory-info">

          <p>
            <FaBoxOpen />
            <strong> Quantity:</strong> {item.quantity}
          </p>

          <p style={{ color: getExpiryColor() }}>
            <FaCalendarAlt />
            <strong> 📅 Expires:</strong> {item.expires}
          </p>

        </div>

        <div className="inventory-buttons">

          <button
            className="recipe-btn"
            onClick={() =>
              generateRecipes(item.name.toLowerCase())
            }
          >
            <FaUtensils />
            Recipes
          </button>

          <button
            className="delete-btn"
            onClick={() => handleDelete(index)}
          >
            <FaTrash />
            Delete
          </button>

        </div>

      </div>

    </div>
  );
}