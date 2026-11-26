import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Check,
  Upload,
  FileText,
  Image as ImageIcon,
  Package,
} from "lucide-react";
import { apiRequest, apiUpload, mediaUrl } from "@/lib/api-client";
import type { ApiError } from "@/lib/api-client";
import { toast } from "sonner";

interface Category {
  id: number;
  name: string;
  slug: string;
  order: number;
  is_active: boolean;
  product_count: number;
}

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

interface FormState {
  title: string;
  summary: string;
  description: string;
  category_id: string;
  product_type: "physical" | "digital";
  price: string;
  compare_at_price: string;
  currency: string;
  stock_quantity: string;
  status: "draft" | "published" | "archived";
  is_featured: boolean;
  badge: string;
  detail_label: string;
}

const emptyForm: FormState = {
  title: "",
  summary: "",
  description: "",
  category_id: "",
  product_type: "physical",
  price: "",
  compare_at_price: "",
  currency: "NGN",
  stock_quantity: "",
  status: "draft",
  is_featured: false,
  badge: "",
  detail_label: "",
};

export default function ProductBuilder() {
  const navigate = useNavigate();
  const { productId } = useParams<{ productId?: string }>();
  const isEditing = Boolean(productId);

  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [isLoadingProduct, setIsLoadingProduct] = useState(isEditing);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);

  useEffect(() => {
    apiRequest<Category[]>("/shop/admin/categories")
      .then(setCategories)
      .catch(() => toast.error("Failed to load categories."))
      .finally(() => setIsLoadingCategories(false));
  }, []);

  useEffect(() => {
    if (!productId) return;
    apiRequest<AdminProduct>(`/shop/admin/products/${productId}`)
      .then((data) => {
        setProduct(data);
        setForm({
          title: data.title,
          summary: data.summary,
          description: data.description,
          category_id: String(data.category_id),
          product_type: data.product_type as "physical" | "digital",
          price: String(data.price),
          compare_at_price: data.compare_at_price
            ? String(data.compare_at_price)
            : "",
          currency: data.currency,
          stock_quantity: String(data.stock_quantity ?? 0),
          status: data.status as "draft" | "published" | "archived",
          is_featured: data.is_featured,
          badge: data.badge ?? "",
          detail_label: data.detail_label ?? "",
        });
      })
      .catch(() => toast.error("Failed to load product."))
      .finally(() => setIsLoadingProduct(false));
  }, [productId]);

  const update = <K extends keyof FormState>(field: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.category_id) return;

    setError(null);
    setIsSubmitting(true);

    const body = {
      title: form.title.trim(),
      summary: form.summary.trim(),
      description: form.description.trim(),
      category_id: Number(form.category_id),
      product_type: form.product_type,
      price: Number(form.price),
      compare_at_price: form.compare_at_price
        ? Number(form.compare_at_price)
        : 0,
      currency: form.currency,
      stock_quantity:
        form.product_type === "physical" ? Number(form.stock_quantity) : 0,
      status: productId ? form.status : "draft",
      is_featured: form.is_featured,
      badge: form.badge.trim(),
      detail_label: form.detail_label.trim(),
    };

    try {
      if (productId) {
        const updated = await apiRequest<AdminProduct>(
          `/shop/admin/products/${productId}`,
          { method: "PATCH", body },
        );
        setProduct(updated);
        toast.success("Product updated.");
      } else {
        const created = await apiRequest<AdminProduct>("/shop/admin/products", {
          method: "POST",
          body,
        });
        toast.success("Product created. Now add an image.");
        // Move into edit mode on the new product so the image/file
        // upload sections become available — these are deliberately
        // separate steps from creation, not bundled into one call.
        navigate(`/dashboard/admin/shop/products/${created.id}/edit`, {
          replace: true,
        });
        return;
      }
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message ?? "Failed to save product.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    if (!product) return;
    setIsUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("image", file); 
      const updated = await apiUpload<AdminProduct>(
        `/shop/admin/products/${product.id}/image`,
        formData,
      );
      setProduct(updated);
      toast.success("Image uploaded.");
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error(apiErr.message ?? "Failed to upload image.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleDigitalFileUpload = async (file: File) => {
    if (!product) return;
    setIsUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const updated = await apiUpload<AdminProduct>(
        `/shop/admin/products/${product.id}/digital-file`,
        formData,
      );
      setProduct(updated);
      toast.success("File uploaded.");
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error(apiErr.message ?? "Failed to upload file.");
    } finally {
      setIsUploadingFile(false);
    }
  };

  if (isLoadingProduct || isLoadingCategories) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-gray-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        <span className="text-sm">Loading...</span>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate("/dashboard/admin/shop/products")}
          className="p-2 rounded-lg hover:bg-gray-200 transition-colors text-gray-500"
          aria-label="Back to products"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-lg font-bold text-[#1a2332]">
            {isEditing ? "Edit product" : "New product"}
          </h1>
          <p className="text-xs text-gray-400 mt-0.5">
            {product?.title ?? "New shop product"}
          </p>
        </div>
      </div>

      {categories.length === 0 && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3 rounded-xl mb-6">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            No categories exist yet. Create one first — every product needs a
            category.
          </span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white border border-gray-100 rounded-xl p-6 space-y-5"
      >
        {error && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
            Title *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. HMO Operations Workbook"
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
            Short summary
          </label>
          <input
            type="text"
            placeholder="One sentence describing the product"
            value={form.summary}
            onChange={(e) => update("summary", e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
            Description
          </label>
          <textarea
            rows={4}
            placeholder="Full product description..."
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Category *
            </label>
            <select
              required
              value={form.category_id}
              onChange={(e) => update("category_id", e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors bg-white"
            >
              <option value="" disabled>
                Select a category
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Product type
            </label>
            <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
              <button
                type="button"
                onClick={() => update("product_type", "physical")}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  form.product_type === "physical"
                    ? "bg-white text-[#1b5e20] shadow-sm"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                Physical
              </button>
              <button
                type="button"
                onClick={() => update("product_type", "digital")}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  form.product_type === "digital"
                    ? "bg-white text-[#1b5e20] shadow-sm"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                Digital
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Price *
            </label>
            <input
              type="number"
              required
              min={0}
              value={form.price}
              onChange={(e) => update("price", e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Compare-at price
            </label>
            <input
              type="number"
              min={0}
              placeholder="Optional"
              value={form.compare_at_price}
              onChange={(e) => update("compare_at_price", e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Currency
            </label>
            <select
              value={form.currency}
              onChange={(e) => update("currency", e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors bg-white"
            >
              <option value="NGN">NGN</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
            </select>
          </div>
        </div>

        {form.product_type === "physical" && (
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Stock quantity
            </label>
            <input
              type="number"
              min={0}
              value={form.stock_quantity}
              onChange={(e) => update("stock_quantity", e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Status
            </label>
            <select
              value={isEditing ? form.status : "draft"}
              disabled={!isEditing}
              onChange={(e) =>
                update(
                  "status",
                  e.target.value as "draft" | "published" | "archived",
                )
              }
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors bg-white disabled:bg-gray-50 disabled:text-gray-400"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
            {!isEditing && (
              <p className="text-[11px] text-gray-400 mt-1">
                New products start as drafts. Publish once the image is
                uploaded.
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Badge text
            </label>
            <input
              type="text"
              placeholder="e.g. Bestseller"
              value={form.badge}
              onChange={(e) => update("badge", e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">
            Detail label{" "}
            <span className="text-gray-400 font-normal">
              (e.g. "320 pages" or "PDF, 4MB")
            </span>
          </label>
          <input
            type="text"
            value={form.detail_label}
            onChange={(e) => update("detail_label", e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1b5e20] transition-colors"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={form.is_featured}
            onChange={(e) => update("is_featured", e.target.checked)}
            className="accent-[#1b5e20]"
          />
          Feature this product in the shop
        </label>

        <button
          type="submit"
          disabled={
            isSubmitting ||
            !form.title.trim() ||
            !form.category_id ||
            categories.length === 0
          }
          className="w-full bg-[#1b5e20] text-white text-sm font-semibold py-3 rounded-xl hover:bg-[#145218] disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Check className="w-4 h-4" />
          )}
          {isEditing ? "Save changes" : "Create product"}
        </button>
      </form>

      {/* Image and digital file — only available once the product exists */}
      {product && (
        <div className="bg-white border border-gray-100 rounded-xl p-6 mt-5 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-[#1a2332] mb-3 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-gray-400" /> Product image
            </h3>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-200 overflow-hidden shrink-0 bg-gray-50 flex items-center justify-center">
                {product.image ? (
                  <img
                    src={mediaUrl(product.image)}
                    alt={product.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Package className="w-6 h-6 text-gray-300" />
                )}
              </div>
              <label
                className={`inline-flex items-center gap-2 text-xs font-semibold cursor-pointer transition-colors ${
                  isUploadingImage
                    ? "text-gray-400 pointer-events-none"
                    : "text-[#1b5e20] hover:text-[#145218]"
                }`}
              >
                {isUploadingImage ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />{" "}
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />{" "}
                    {product.image ? "Change image" : "Upload image"}
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={isUploadingImage}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleImageUpload(file);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          {form.product_type === "digital" && (
            <div className="border-t border-gray-50 pt-5">
              <h3 className="text-sm font-bold text-[#1a2332] mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4 text-gray-400" /> Digital file
              </h3>
              {product.has_digital_file ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-[#1b5e20] font-medium">
                    <Check className="w-4 h-4" /> File uploaded
                  </div>
                  <label
                    className={`text-xs font-semibold cursor-pointer transition-colors ${
                      isUploadingFile
                        ? "text-gray-400 pointer-events-none"
                        : "text-[#1b5e20] hover:text-[#145218]"
                    }`}
                  >
                    {isUploadingFile ? "Uploading..." : "Replace file"}
                    <input
                      type="file"
                      className="hidden"
                      disabled={isUploadingFile}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleDigitalFileUpload(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              ) : (
                <label
                  className={`flex items-center justify-center gap-2 border-2 border-dashed border-gray-200 rounded-xl py-6 cursor-pointer hover:border-[#1b5e20]/40 hover:bg-[#f7faf7] transition-colors group ${
                    isUploadingFile ? "pointer-events-none opacity-60" : ""
                  }`}
                >
                  {isUploadingFile ? (
                    <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                  ) : (
                    <Upload className="w-4 h-4 text-gray-400 group-hover:text-[#1b5e20] transition-colors" />
                  )}
                  <span className="text-sm text-gray-400 group-hover:text-[#1b5e20] transition-colors">
                    {isUploadingFile
                      ? "Uploading..."
                      : "Click to upload the digital file"}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    disabled={isUploadingFile}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleDigitalFileUpload(file);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
