import { useState } from "react";
import {
  X,
  Loader2,
  Check,
  XCircle,
  AlertCircle,
  Package,
  Truck,
  FileImage,
} from "lucide-react";
import { apiRequest, mediaUrl } from "@/lib/api-client";
import type { ApiError } from "@/lib/api-client";
import { toast } from "sonner";
import { ConfirmDialog } from "@/app/components/ConfirmDialog";
import type { AdminOrder } from "@/app/pages/dashboard/admin/ShopOrders";

interface Props {
  order: AdminOrder;
  onClose: () => void;
  onUpdated: (order: AdminOrder) => void;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function OrderDetailModal({ order, onClose, onUpdated }: Props) {
  const [fulfillmentStatus, setFulfillmentStatus] = useState(
    order.fulfillment_status,
  );
  const [adminNote, setAdminNote] = useState(order.admin_note ?? "");
  const [isSavingNote, setIsSavingNote] = useState(false);

  const [reviewNote, setReviewNote] = useState("");
  const [isReviewing, setIsReviewing] = useState(false);

  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const [showRefundConfirm, setShowRefundConfirm] = useState(false);
  const [restockOnRefund, setRestockOnRefund] = useState(true);
  const [isRefunding, setIsRefunding] = useState(false);

  const hasManualPayment = Boolean(
    order.manual_proof_url || order.manual_bank_reference,
  );
  const manualPendingReview =
    hasManualPayment &&
    order.manual_payment_status?.toLowerCase() === "pending";

  const handleSaveFulfillment = async () => {
    setIsSavingNote(true);
    try {
      const updated = await apiRequest<AdminOrder>(
        `/shop/admin/orders/${order.id}`,
        {
          method: "PATCH",
          body: {
            fulfillment_status: fulfillmentStatus,
            admin_note: adminNote,
          },
        },
      );
      toast.success("Order updated.");
      onUpdated(updated);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error(apiErr.message ?? "Failed to update order.");
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleReviewManual = async (approve: boolean) => {
    setIsReviewing(true);
    try {
      const updated = await apiRequest<AdminOrder>(
        `/shop/admin/orders/${order.id}/review-manual`,
        {
          method: "POST",
          body: { approve, note: reviewNote.trim() },
        },
      );
      toast.success(approve ? "Payment approved." : "Payment rejected.");
      onUpdated(updated);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error(apiErr.message ?? "Failed to review payment.");
    } finally {
      setIsReviewing(false);
    }
  };

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      const updated = await apiRequest<AdminOrder>(
        `/shop/admin/orders/${order.id}/cancel`,
        { method: "POST" },
      );
      toast.success("Order cancelled.");
      onUpdated(updated);
      setShowCancelConfirm(false);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error(apiErr.message ?? "Failed to cancel order.");
    } finally {
      setIsCancelling(false);
    }
  };

  const handleRefund = async () => {
    setIsRefunding(true);
    try {
      const updated = await apiRequest<AdminOrder>(
        `/shop/admin/orders/${order.id}/refund`,
        { method: "POST", body: { restock: restockOnRefund } },
      );
      toast.success("Order refunded.");
      onUpdated(updated);
      setShowRefundConfirm(false);
    } catch (err) {
      const apiErr = err as ApiError;
      toast.error(apiErr.message ?? "Failed to refund order.");
    } finally {
      setIsRefunding(false);
    }
  };

  const canCancel = !["cancelled", "refunded"].includes(
    order.status?.toLowerCase(),
  );
  const canRefund = ["paid"].includes(order.status?.toLowerCase());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden font-[Poppins,sans-serif]">
        <div className="flex items-start justify-between px-6 py-5 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-bold text-[#1a2332] font-mono">
              {order.reference}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {order.user_email} · Placed {formatDate(order.created_at)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-400"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Items */}
          <div>
            <h3 className="text-sm font-bold text-[#1a2332] mb-3 flex items-center gap-2">
              <Package className="w-4 h-4 text-gray-400" /> Items
            </h3>
            <div className="border border-gray-100 rounded-xl overflow-hidden">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 px-4 py-3 border-b border-gray-50 last:border-0"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#1a2332] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-gray-400">
                      {item.quantity} × {order.currency}{" "}
                      {Number(item.unit_price).toLocaleString()} ·{" "}
                      {item.product_type}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#1a2332] shrink-0">
                    {order.currency} {Number(item.line_total).toLocaleString()}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between px-4 py-3 bg-[#f7faf7]">
                <span className="text-sm font-bold text-[#1a2332]">Total</span>
                <span className="text-sm font-bold text-[#1a2332]">
                  {order.currency} {Number(order.total).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Delivery */}
          {order.requires_delivery && order.delivery && (
            <div>
              <h3 className="text-sm font-bold text-[#1a2332] mb-3 flex items-center gap-2">
                <Truck className="w-4 h-4 text-gray-400" /> Delivery
              </h3>
              <div className="bg-[#f7faf7] rounded-xl p-4 text-sm text-gray-600 space-y-1">
                <p className="font-medium text-[#1a2332]">
                  {order.delivery.name}
                </p>
                <p>{order.delivery.phone}</p>
                <p>{order.delivery.address}</p>
                <p>
                  {order.delivery.city}, {order.delivery.state}
                </p>
              </div>
            </div>
          )}

          {/* Manual payment review */}
          {hasManualPayment && (
            <div>
              <h3 className="text-sm font-bold text-[#1a2332] mb-3 flex items-center gap-2">
                <FileImage className="w-4 h-4 text-gray-400" /> Manual payment
              </h3>
              <div className="bg-[#f7faf7] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Status</span>
                  <span className="font-semibold text-[#1a2332]">
                    {order.manual_payment_status}
                  </span>
                </div>
                {order.manual_bank_reference && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Bank reference</span>
                    <span className="font-mono text-[#1a2332]">
                      {order.manual_bank_reference}
                    </span>
                  </div>
                )}
                {order.manual_proof_url && (
                  <a
                    href={mediaUrl(order.manual_proof_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs text-[#1b5e20] font-semibold hover:underline"
                  >
                    View payment proof
                  </a>
                )}
                {order.manual_review_note && (
                  <p className="text-xs text-gray-500 italic">
                    Previous note: {order.manual_review_note}
                  </p>
                )}

                {manualPendingReview && (
                  <div className="pt-2 border-t border-gray-200 space-y-2">
                    <textarea
                      rows={2}
                      placeholder="Review note (optional)"
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#1b5e20] transition-colors resize-none bg-white"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleReviewManual(true)}
                        disabled={isReviewing}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-[#1b5e20] text-white text-xs font-semibold py-2 rounded-lg hover:bg-[#145218] disabled:opacity-60 transition-colors"
                      >
                        {isReviewing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        Approve
                      </button>
                      <button
                        onClick={() => handleReviewManual(false)}
                        disabled={isReviewing}
                        className="flex-1 flex items-center justify-center gap-1.5 border border-red-200 text-red-600 text-xs font-semibold py-2 rounded-lg hover:bg-red-50 disabled:opacity-60 transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Fulfillment + admin note */}
          <div>
            <h3 className="text-sm font-bold text-[#1a2332] mb-3">
              Fulfillment
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Fulfillment status
                </label>
                {/* Free text for now — swap to a <select> once the real
                    set of fulfillment_status values is confirmed. */}
                <input
                  type="text"
                  value={fulfillmentStatus}
                  onChange={(e) => setFulfillmentStatus(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1b5e20] transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Admin note
                </label>
                <textarea
                  rows={2}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#1b5e20] transition-colors resize-none"
                />
              </div>
              <button
                onClick={handleSaveFulfillment}
                disabled={isSavingNote}
                className="bg-[#1b5e20] text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-[#145218] disabled:opacity-60 transition-colors flex items-center gap-2"
              >
                {isSavingNote ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                Save
              </button>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-gray-100 shrink-0 flex items-center gap-3">
          {canCancel && (
            <button
              onClick={() => setShowCancelConfirm(true)}
              className="text-sm font-semibold text-red-600 hover:underline"
            >
              Cancel order
            </button>
          )}
          {canRefund && (
            <button
              onClick={() => setShowRefundConfirm(true)}
              className="text-sm font-semibold text-red-600 hover:underline"
            >
              Refund order
            </button>
          )}
        </div>
      </div>

      {showCancelConfirm && (
        <ConfirmDialog
          title="Cancel this order?"
          message={`Order ${order.reference} will be marked as cancelled. This cannot be undone.`}
          confirmLabel="Cancel order"
          confirmingLabel="Cancelling..."
          isConfirming={isCancelling}
          onConfirm={handleCancel}
          onCancel={() => setShowCancelConfirm(false)}
        />
      )}

      {showRefundConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowRefundConfirm(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden font-[Poppins,sans-serif]">
            <div className="p-6">
              <div className="w-11 h-11 rounded-full bg-red-50 flex items-center justify-center mb-4">
                <AlertCircle className="w-5 h-5 text-red-500" />
              </div>
              <h3 className="text-base font-bold text-[#1a2332] mb-1.5">
                Refund this order?
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed mb-4">
                Order {order.reference} will be refunded. This cannot be undone.
              </p>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={restockOnRefund}
                  onChange={(e) => setRestockOnRefund(e.target.checked)}
                  className="accent-[#1b5e20]"
                />
                Restock the returned item(s)
              </label>
            </div>
            <div className="flex items-center gap-3 px-6 pb-6">
              <button
                onClick={() => setShowRefundConfirm(false)}
                disabled={isRefunding}
                className="flex-1 border border-gray-200 text-gray-700 text-sm font-semibold py-2.5 rounded-xl hover:bg-gray-50 disabled:opacity-60 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRefund}
                disabled={isRefunding}
                className="flex-1 bg-red-500 text-white text-sm font-semibold py-2.5 rounded-xl hover:bg-red-600 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
              >
                {isRefunding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Refund"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
