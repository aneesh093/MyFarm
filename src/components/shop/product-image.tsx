import { LeafMark } from "@/components/logo";
import type { Product } from "@/lib/types";

export function ProductImage({ product, className = "" }: { product: Product; className?: string }) {
  if (product.image_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={product.image_url} alt={product.name} className={`${className} object-cover`} />
    );
  }
  return (
    <div className={`${className} flex items-center justify-center bg-gradient-to-br from-leaf-50 to-cream-dark`}>
      <LeafMark className="h-14 w-14 opacity-30" />
    </div>
  );
}
