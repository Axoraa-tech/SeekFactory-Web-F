"use client";

import { PageHeader } from "@/features/admin/ui";
import { CategoryOrder } from "@/features/admin/category-order";

/** Admin: add, delete and order the categories buyers and factories see. */
export default function AdminCategoriesPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Categories"
        subtitle="Add or delete main categories and subcategories, and set the order buyers see. Changes are saved straight to the database."
      />
      <CategoryOrder />
    </div>
  );
}
