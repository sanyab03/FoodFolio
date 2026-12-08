import "./AddItemForm.css";

const categories = [
  "Vegetables",
  "Fruits",
  "Dairy",
  "Meat",
  "Grains",
  "Snacks",
  "Beverages",
  "Others",
];

export default function AddItemForm({
  formData,
  handleChange,
  handleSubmit,
}) {
  return (
    <div className="add-form">
      <h2>Add New Item</h2>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          name="name"
          placeholder="Item Name"
          value={formData.name}
          onChange={handleChange}
        />

        <input
          type="number"
          name="quantity"
          placeholder="Quantity"
          value={formData.quantity}
          onChange={handleChange}
        />

        <select
          className="category-select"
          name="category"
          value={formData.category}
          onChange={handleChange}
        >
          <option value="">Select Category</option>

          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <input
          type="date"
          name="expires"
          value={formData.expires}
          onChange={handleChange}
        />

        <button type="submit">
          Add Item
        </button>
      </form>
    </div>
  );
}