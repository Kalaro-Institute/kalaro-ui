import { useState, useEffect } from "react";
import { ShoppingBag, Loader2, AlertCircle, Search } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { toast } from "sonner";
import { OrderDetailModal } from "./OrderDetailModal";

export interface OrderItem {
  id: number;
  product_id: number;
  title: string;
  product_type: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  downloadable: boolean;
}

export interface Delivery {
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
}

export interface AdminOrder {
  reference: string;
  status: string;
  fulfillment_status: string;
  total: number;
  currency: string;
  payment_provider: string;
  paid_at: string | null;
  created_at: string;
  requires_delivery: boolean;
  delivery: Delivery | null;
  manual_payment_status: string | null;
  items: OrderItem[];
  id: number;
  user_id: number;
  user_email: string;
  admin_note: string;
  manual_proof_url: string | null;
  manual_bank_reference: string | null;
  manual_review_note: string | null;
}

// Best-guess color coding — falls back to grey for any value not listed,
// so nothing breaks once the real status set is confirmed.
function statusBadge(status: string) {
  const map: Record<string, string> = {
    paid: "bg-[#e8f5e9] text-[#1b5e20]",
    pending: "bg-amber-50 text-amber-600",
    failed: "bg-red-50 text-red-600",
    cancelled: "bg-gray-100 text-gray-500",
    refunded: "bg-gray-100 text-gray-500",
  };
  return map[status?.toLowerCase()] ?? "bg-gray-100 text-gray-500";
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ShopOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  const fetchOrders = () => {
    setIsLoading(true);
    apiRequest<AdminOrder[]>("/shop/admin/orders")
      .then(setOrders)
      .catch(() => {
        setError(true);
        toast.error("Failed to load orders.");
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const statuses = Array.from(new Set(orders.map((o) => o.status))).filter(
    Boolean,
  );

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      o.reference.toLowerCase().includes(q) ||
      o.user_email.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="p-5 sm:p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-lg font-bold text-[#1a2332]">Shop orders</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {orders.length} order{orders.length !== 1 ? "s" : ""}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by reference or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm outline-none focus:border-[#1b5e20] transition-colors bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1b5e20] transition-colors bg-white"
        >
          <option value="all">All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          <span className="text-sm">Loading orders...</span>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-2">
          <AlertCircle className="w-7 h-7" />
          <p className="text-sm">Failed to load orders. Please refresh.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-200 rounded-xl px-6 py-16 text-center">
          <ShoppingBag className="w-10 h-10 mx-auto mb-3 text-gray-300" />
          <p className="text-sm font-semibold text-gray-500">
            {orders.length === 0
              ? "No orders yet"
              : "No orders match your search"}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Reference
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide hidden sm:table-cell">
                  Customer
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide hidden sm:table-cell">
                  Total
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide hidden sm:table-cell">
                  Fulfillment
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide hidden sm:table-cell">
                  Placed
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors cursor-pointer"
                >
                  <td className="px-5 py-3.5">
                    <span className="text-sm font-mono font-medium text-[#1a2332]">
                      {order.reference}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 hidden sm:table-cell">
                    <span className="text-sm text-gray-600">
                      {order.user_email}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 hidden sm:table-cell">
                    <span className="text-sm font-medium text-[#1a2332]">
                      {order.currency} {Number(order.total).toLocaleString()}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-1 rounded-full ${statusBadge(
                        order.status,
                      )}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 hidden sm:table-cell">
                    <span className="text-sm text-gray-500">
                      {order.fulfillment_status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 hidden sm:table-cell">
                    <span className="text-sm text-gray-500">
                      {formatDate(order.created_at)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdated={(updated) => {
            setOrders((prev) =>
              prev.map((o) => (o.id === updated.id ? updated : o)),
            );
            setSelectedOrder(updated);
          }}
        />
      )}
    </div>
  );
}
