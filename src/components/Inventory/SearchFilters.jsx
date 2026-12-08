import "./SearchFilters.css";

const categories = [
  "All",
  "Vegetables",
  "Fruits",
  "Dairy",
  "Meat",
  "Grains",
  "Snacks",
  "Beverages",
  "Others",
];

export default function SearchFilters({
  search,
  setSearch,
  category,
  setCategory,
}) {
  return (
    <div className="search-filters">

      <input className="filter-input"
        type="text"
        placeholder="🔍 Search by food name..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <select
        className="filter-select"
        value={category}
        onChange={(e)=>setCategory(e.target.value)}
        >
        {categories.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      <button
        className="clear-btn"
        onClick={() => {
          setSearch("");
          setCategory("All");
        }}
      >
        Clear
      </button>

    </div>
  );
}