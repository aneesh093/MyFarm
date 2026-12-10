import Link from "next/link";
import { ProductForm } from "@/components/admin/product-form";

export default function NewProductPage() {
  return (
    <>
      <Link href="/admin" className="text-sm text-zinc-600 hover:text-zinc-900">← All products</Link>
      <h1 className="mb-4 mt-2 text-2xl font-semibold text-zinc-900">Add product</h1>
      <div className="rounded-xl border border-zinc-200 bg-white p-4">
        <ProductForm />
      </div>
    </>
  );
}
