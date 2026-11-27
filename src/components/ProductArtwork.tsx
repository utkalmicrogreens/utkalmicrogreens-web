import { MicrogreenProduct } from '../data/products';

interface ProductArtworkProps {
  product: MicrogreenProduct;
  className?: string;
}

export function ProductArtwork({ product, className = '' }: ProductArtworkProps) {
  return (
    <div
      className={`overflow-hidden ${className}`}
      style={{ backgroundColor: product.trayBg }}
    >
      <img
        src={product.image}
        alt={`${product.name} (${product.botanicalName}) micro-greens`}
        className="w-full h-full object-cover block"
        loading="lazy"
      />
    </div>
  );
}
