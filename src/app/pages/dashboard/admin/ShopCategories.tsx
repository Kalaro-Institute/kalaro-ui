import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  Tag,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  X,
  Check,
  ArrowRight,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import type { ApiError } from "@/lib/api-client";
import { toast } from "sonner";
import { ConfirmDialog } from "@/app/components/ConfirmDialog";

interface Category {
  id: number;
  name: string;
  slug: string;
  order: number;
  is_active: boolean;
  product_count: number;
}

function CategoryFormModal({
  initial,
  nextOrder,
  onClose,
  onSaved,
}: {
  initial?: Category;
  nextOrder: number;
  onClose: () => void;
  onSaved: (category: Category) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [order, setOrder] = useState(
    initial ? String(initial.order) : String(nextOrder),
  );
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const body = {
        name: name.trim(),
        order: Number(order),
        is_active: isActive,
      };
      const category = initial
        ? await apiRequest<Category>(`/shop/admin/categories/${initial.id}`, {
            method: "PATCH",
            body,
          })
        : await apiRequest<Category>("/shop/admin/categories", {
            method: "POST",
            body,
          });
      toast.success(initial ? "Category updated." : "Category created.");
      onSaved(category);
      onClose();
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message ?? "Failed to save category.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden font-[Poppins,sans-serif]">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h2 className="text-base font-bold text-[#1a2332]">
            {initial ? "Edit category" : "New category"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-400"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Category name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Books"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Display order
            </label>
            <input
              type="number"
              min={0}
              value={order}
              onChange={(e) => setOrder(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#1b5e20]"
            />
            Active (visible in the shop)
          </label>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-gray-200 text-gray-700 text-sm font-semibold py-2.5 rounded-xl hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="flex-1 bg-[#1b5e20] text-white text-sm font-semibold py-2.5 rounded-xl hover:bg-[#145218] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ShopCategories() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCategories = () => {
    setIsLoading(true);
    apiRequest<Category[]>("/shop/admin/categories")
      .then(setCategories)
      .catch(() => {
        setError(true);
        toast.error("Failed to load categories.");
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleDelete = async () => {
    if (!deletingCategory) return;
    setIsDeleting(true);
    try {
      await apiRequest(`/shop/admin/categories/${deletingCategory.id}`, {
        method: "DELETE",
      });
      toast.success("Category deleted.");
      setCategories((prev) => prev.filter((c) => c.id !== deletingCategory.id));
      setDeletingCategory(null);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error(apiErr.message ?? "Failed to delete category.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="p-5 sm:p-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-lg font-bold text-[#1a2332]">Shop categories</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {categories.length} categor
            {categories.length !== 1 ? "ies" : "y"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("/dashboard/admin/shop/products")}
            className="flex items-center gap-2 border border-gray-200 text-gray-700 text-sm font-semibold px-4 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Products <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-[#1b5e20] text-white text-sm font-semibold px-4 py-2.5 rounded-lg hover:bg-[#145218] transition-colors"
          >
            <Plus className="w-4 h-4" /> New category
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          <span className="text-sm">Loading categories...</span>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-2">
          <AlertCircle className="w-7 h-7" />
          <p className="text-sm">Failed to load categories. Please refresh.</p>
        </div>
      ) : categories.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-200 rounded-xl px-6 py-16 text-center">
          <Tag className="w-10 h-10 mx-auto mb-3 text-gray-300" />
          <p className="text-sm font-semibold text-gray-500 mb-1">
            No categories yet
          </p>
          <p className="text-xs text-gray-400 mb-5">
            Create a category before adding products — every product needs one.
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="bg-[#1b5e20] text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-[#145218] transition-colors"
          >
            New category
          </button>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Products
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Status
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {categories
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((cat) => (
                  <tr
                    key={cat.id}
                    className="border-b border-gray-50 last:border-0 group"
                  >
                    <td className="px-5 py-3.5">
                      <span className="text-sm font-medium text-[#1a2332]">
                        {cat.name}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-sm text-gray-500">
                        {cat.product_count}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-[10px] font-semibold px-2.5 py-1 rounded-full ${
                          cat.is_active
                            ? "bg-[#e8f5e9] text-[#1b5e20]"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {cat.is_active ? "active" : "inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => setEditingCategory(cat)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 hover:text-[#1b5e20]"
                          aria-label="Edit category"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingCategory(cat)}
                          className="p-1.5 rounded-lg hover:bg-red-50 transition-colors text-gray-400 hover:text-red-500"
                          aria-label="Delete category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <CategoryFormModal
          nextOrder={categories.length + 1}
          onClose={() => setShowForm(false)}
          onSaved={(cat) => setCategories((prev) => [...prev, cat])}
        />
      )}
      {editingCategory && (
        <CategoryFormModal
          initial={editingCategory}
          nextOrder={editingCategory.order}
          onClose={() => setEditingCategory(null)}
          onSaved={(updated) =>
            setCategories((prev) =>
              prev.map((c) => (c.id === updated.id ? updated : c)),
            )
          }
        />
      )}
      {deletingCategory && (
        <ConfirmDialog
          title="Delete this category?"
          message={`"${deletingCategory.name}" will be permanently removed. ${
            deletingCategory.product_count > 0
              ? `${deletingCategory.product_count} product${
                  deletingCategory.product_count !== 1 ? "s" : ""
                } currently in this category will lose their category assignment (set to none) and will need to be manually reassigned afterward. This cannot be undone.`
              : "This cannot be undone."
          }`}
          isConfirming={isDeleting}
          onConfirm={handleDelete}
          onCancel={() => setDeletingCategory(null)}
        />
      )}
    </div>
  );
}
