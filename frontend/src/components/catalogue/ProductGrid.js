import { ProductCard } from "./ProductCard";

export function ProductGrid({ products = [] }) {
  if (products.length === 0) {
    return null;
  }

  return (
    <div
      data-testid="product-grid"
      data-animate-group="stagger"
      className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
    >
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
