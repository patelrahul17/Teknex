function ProductTicker({ products }) {
  const tickerProducts = [...products, ...products];

  return (
    <div className="ticker-wrapper">
      <div className="ticker-track">
        {tickerProducts.map((product, index) => (
          <div
            key={`${product.id}-${index}`}
            className="ticker-item"
          >
            <img
              src={product.image}
              alt={product.name}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default ProductTicker;