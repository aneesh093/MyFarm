import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/page-header";

// Admin pages check the login on every visit, so navigation isn't expected to be instant.
export const instant = false;

export default function NewProductPage() {
  return (
    <>
      <PageHeader
        title="Add product"
        subtitle="After saving, you can add harvest batches for customers to book."
        back={{ href: "/admin", label: "All products" }}
      />
      <ProductForm cancelHref="/admin" />
    </>
  );
}
