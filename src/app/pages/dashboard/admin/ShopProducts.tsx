import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  ShoppingBag,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  Tag,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import type { ApiError } from "@/lib/api-client";
import { toast } from "sonner";
import { ConfirmDialog } from "@/app/components/ConfirmDialog";
import { mediaUrl } from "@/lib/api-client";

interface AdminProduct {
  id: number;
  title: string;
  slug: string;
  summary: string;
  image: string;
  category_id: number;
  category_name: string;
  product_type: string;
  price: number;
  compare_at_price: number;
  currency: string;
  in_stock: boolean;
  is_featured: boolean;
  badge: string;
  detail_label: string;
  description: string;
  status: string;
  stock_quantity: number;
  has_digital_file: boolean;
  created_at: string;
  updated_at: string;
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    published: "bg-[#e8f5e9] text-[#1b5e20]",
    draft: "bg-gray-100 text-gray-500",
    archived: "bg-red-50 text-red-600",
  };
  return map[status] ?? "bg-gray-100 text-gray-500";
}

export default function ShopProducts() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState<AdminProduct | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    apiRequest<AdminProduct[]>("/shop/admin/products")
      .then(setProducts)
      .catch(() => {
        setError(true);
        toast.error("Failed to load products.");
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleDelete = async () => {
    if (!deletingProduct) return;
    setIsDeleting(true);
    try {
      await apiRequest(`/shop/admin/products/${deletingProduct.id}`, {
        method: "DELETE",
      });
      toast.success("Product deleted.");
      setProducts((prev) => prev.filter((p) => p.id !== deletingProduct.id));
      setDeletingProduct(null);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error(apiErr.message ?? "Failed to delete product.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="p-5 sm:p-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-lg font-bold text-[#1a2332]">Shop products</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {products.length} product{products.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("/dashboard/admin/shop/categories")}
            className="flex items-center gap-2 border border-gray-200 text-gray-700 text-sm font-semibold px-4 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Tag className="w-4 h-4" /> Categories
          </button>
          <button
            onClick={() => navigate("/dashboard/admin/shop/products/new")}
            className="flex items-center gap-2 bg-[#1b5e20] text-white text-sm font-semibold px-4 py-2.5 rounded-lg hover:bg-[#145218] transition-colors"
          >
            <Plus className="w-4 h-4" /> New product
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          <span className="text-sm">Loading products...</span>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-2">
          <AlertCircle className="w-7 h-7" />
          <p className="text-sm">Failed to load products. Please refresh.</p>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-200 rounded-xl px-6 py-16 text-center">
          <ShoppingBag className="w-10 h-10 mx-auto mb-3 text-gray-300" />
          <p className="text-sm font-semibold text-gray-500 mb-1">
            No products yet
          </p>
          <p className="text-xs text-gray-400 mb-5">
            Create your first product to populate the shop.
          </p>
          <button
            onClick={() => navigate("/dashboard/admin/shop/products/new")}
            className="bg-[#1b5e20] text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-[#145218] transition-colors"
          >
            New product
          </button>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Product
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide hidden sm:table-cell">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide hidden sm:table-cell">
                  Price
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide hidden sm:table-cell">
                  Stock
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Status
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors group"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#e8f5e9] shrink-0 overflow-hidden">
                        {p.image ? (
                          <img
                            src={mediaUrl(p.image)}
                            alt={p.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ShoppingBag className="w-4 h-4 text-[#1b5e20]" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1a2332] truncate max-w-[200px]">
                          {p.title}
                        </p>
                        <p className="text-xs text-gray-400 truncate max-w-[200px]">
                          {p.product_type}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 hidden sm:table-cell">
                    <span className="text-sm text-gray-500">
                      {p.category_name}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 hidden sm:table-cell">
                    <span className="text-sm font-medium text-[#1a2332]">
                      {p.currency} {Number(p.price).toLocaleString()}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 hidden sm:table-cell">
                    <span className="text-sm text-gray-500">
                      {p.product_type === "digital" ? "—" : p.stock_quantity}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-1 rounded-full ${statusBadge(
                        p.status,
                      )}`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() =>
                          navigate(
                            `/dashboard/admin/shop/products/${p.id}/edit`,
                          )
                        }
                        className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 hover:text-[#1b5e20]"
                        aria-label="Edit product"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeletingProduct(p)}
                        className="p-1.5 rounded-lg hover:bg-red-50 transition-colors text-gray-400 hover:text-red-500"
                        aria-label="Delete product"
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

      {deletingProduct && (
        <ConfirmDialog
          title="Delete this product?"
          message={`"${deletingProduct.title}" will be permanently removed from the shop. This cannot be undone.`}
          isConfirming={isDeleting}
          onConfirm={handleDelete}
          onCancel={() => setDeletingProduct(null)}
        />
      )}
    </div>
  );
}
