import InventoryCard from "./InventoryCard";

export default function InventoryGrid({
  items,
  handleDelete,
  generateRecipes,
}) {
  if (items.length === 0) {
    return (
      <div className="empty-state">
        <h2>No Items Found 🍽️</h2>
        <p>Add some food items to your inventory.</p>
      </div>
    );
  }

  return (
    <div className="inventory-grid">
      {items.map((item, index) => (
        <InventoryCard
          key={item.id || index}
          item={item}
          index={index}
          handleDelete={handleDelete}
          generateRecipes={generateRecipes}
        />
      ))}
    </div>
  );
}