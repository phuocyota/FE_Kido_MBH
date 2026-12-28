import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Banknote,
  CircleCheck,
  CreditCard,
  Minus,
  Pencil,
  Plus,
  ShoppingBasket,
  Smartphone,
  Trash2,
} from "lucide-react";
import {
  updateCartItem,
} from "../../api/cart";

const formatMoney = (value) => `${Number(value).toLocaleString("vi-VN")}đ`;

const OVERLAY =
  "safe-overlay [--overlay-gap:1rem] fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60";
const DIALOG =
  "flex max-h-full w-full flex-col overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl";
const PRIMARY_BUTTON =
  "h-14 flex-1 cursor-pointer rounded-xl bg-blue-600 text-lg font-bold text-white transition-colors active:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60";
const SECONDARY_BUTTON =
  "h-14 flex-1 cursor-pointer rounded-xl bg-slate-100 text-lg font-semibold text-slate-700 transition-colors active:bg-slate-200";
const ICON_BUTTON =
  "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors";
const optionClass = (selected) =>
  `flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 px-2 py-2 text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
    selected
      ? "border-blue-600 bg-blue-600 text-white"
      : "border-slate-200 bg-white text-slate-700 active:bg-slate-100"
  }`;

export default function Right({
  cart,
  setCart,
  total,

  removeFromCart,     // 👈 thêm
  increaseQty,        // 👈 thêm
  decreaseQty,

  student,

  noteModal,
  setNoteModal,
  noteValue,
  setNoteValue,

  handlePayment,
  confirmModal,
  setConfirmModal,
  handleConfirmPayment,
  isSubmitting,
  successModal,
  setSuccessModal,
  autoDebitModal,
  closeAutoDebitModal,
  pickupType,
  setPickupType,
  paymentMethod,
  setPaymentMethod,
  canPayByWallet = true,
  walletAvailable = 0,
}) {

  const navigate = useNavigate();
  const autoDebitFailed = autoDebitModal?.status === "FAILED";

  const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="order-cart flex h-[44%] shrink-0 flex-col overflow-hidden rounded-2xl bg-white shadow-md lg:h-auto lg:w-[380px] 2xl:w-[460px]">

      <h2 className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 text-xl font-bold text-slate-900">
        <ShoppingBasket size={24} className="text-blue-600" aria-hidden="true" />
        Giỏ hàng
        {itemCount > 0 && (
          <span className="ml-auto text-base font-semibold text-slate-600">
            {itemCount} món
          </span>
        )}
      </h2>

      {/* LIST */}
      <div className="cart-items min-h-0 flex-1 overflow-y-auto px-4">
        {cart.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 py-4 text-center">
            <ShoppingBasket size={56} className="hidden text-slate-300 lg:block" aria-hidden="true" />
            <p className="text-lg font-semibold text-slate-700">Chưa có món</p>
            <p className="text-base text-slate-600">Chạm vào món em thích để thêm vào giỏ</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {cart.map((item) => (
              <li key={item.id} className="py-3">

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg font-semibold leading-snug text-slate-900">{item.name}</p>
                    <p className="text-sm text-slate-600">{formatMoney(item.price)}</p>
                  </div>
                  <p className="shrink-0 text-lg font-bold text-blue-700">
                    {formatMoney(item.price * item.qty)}
                  </p>
                </div>

                {item.note && (
                  <p className="mt-1 break-words text-sm text-amber-800">Ghi chú: {item.note}</p>
                )}

                {/* NOTE + QTY */}
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Xóa ${item.name}`}
                    onClick={() => removeFromCart(item)}
                    className={`${ICON_BUTTON} text-red-600 active:bg-red-100`}
                  >
                    <Trash2 size={22} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setNoteModal(item);
                      setNoteValue(item.note || "");
                    }}
                    className="flex h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-base font-medium text-slate-700 transition-colors active:bg-slate-200"
                  >
                    <Pencil size={18} aria-hidden="true" />
                    Ghi chú
                  </button>

                  <div className="ml-auto flex items-center">
                    <button
                      type="button"
                      aria-label={`Bớt ${item.name}`}
                      onClick={() => decreaseQty(item)}
                      className={`${ICON_BUTTON} bg-slate-100 text-slate-800 active:bg-slate-300`}
                    >
                      <Minus size={22} />
                    </button>
                    <span className="w-10 text-center text-xl font-bold">{item.qty}</span>
                    <button
                      type="button"
                      aria-label={`Thêm ${item.name}`}
                      onClick={() => increaseQty(item)}
                      className={`${ICON_BUTTON} bg-blue-600 text-white active:bg-blue-800`}
                    >
                      <Plus size={22} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* TOTAL */}
      <div className="border-t border-slate-200 p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-lg font-semibold text-slate-700">Tổng cộng</span>
          <span className="text-2xl font-bold text-slate-900">{formatMoney(total)}</span>
        </div>
        <button
          type="button"
          onClick={handlePayment}
          disabled={cart.length === 0}
          className="h-14 w-full cursor-pointer rounded-xl bg-blue-600 text-xl font-bold text-white transition-colors active:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600"
        >
          Thanh toán
        </button>
      </div>

      {noteModal && (
        <div className={OVERLAY}>

          <div className={`${DIALOG} max-w-[440px] p-6`}>
            <h2 className="text-2xl font-bold">Ghi chú món</h2>
            <p className="mb-4 text-base text-slate-600">{noteModal.name}</p>

            <textarea
              value={noteValue}
              onChange={(e) => setNoteValue(e.target.value)}
              aria-label="Ghi chú món"
              className="h-28 w-full shrink-0 rounded-xl border border-slate-300 p-3 text-lg outline-none placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-200"
              placeholder="Ví dụ: ít đá, không đường..."
            />

            <div className="mt-4 flex gap-3">
              <button
                onClick={() => setNoteModal(null)}
                className={SECONDARY_BUTTON}
              >
                Hủy
              </button>

              <button
                onClick={async () => {

                  try {

                    await updateCartItem(
                      noteModal.cartItemId,
                      {
                        quantity: noteModal.qty,
                        note: noteValue,
                      }
                    );

                    setCart((prev) =>
                      prev.map((p) =>
                        p.id === noteModal.id
                          ? {
                            ...p,
                            note: noteValue,
                          }
                          : p
                      )
                    );

                    setNoteModal(null);

                  } catch (error) {

                    alert(
                      error?.message ||
                      "Không cập nhật được ghi chú"
                    );

                  }
                }}
                className={PRIMARY_BUTTON}
              >
                Lưu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUCCESS MODAL */}
      {successModal && (
        <div className={OVERLAY}>

          <div className={`${DIALOG} max-w-[440px] p-6 text-center`}>

            <CircleCheck size={64} className="mx-auto shrink-0 text-green-600" aria-hidden="true" />
            <h2 className="mt-3 text-2xl font-bold">
              Đặt món thành công
            </h2>
            {/* 👉 THÊM TÊN HỌC SINH */}
            <p className="mt-1 text-lg text-slate-600">
              Học sinh: {student?.name || "Không xác định"}
            </p>

            <div className="my-5 rounded-2xl bg-blue-50 px-4 py-5">
              <p className="text-lg font-semibold text-slate-700">Số thứ tự của em</p>
              <p className="break-words text-7xl font-bold leading-tight text-blue-700">
                #{successModal}
              </p>
            </div>

            <button
              onClick={() => {
                setSuccessModal(null);
                navigate("/");
              }}
              className={`${PRIMARY_BUTTON} flex-none`}
            >
              OK
            </button>
          </div>
        </div>
      )}

      {autoDebitModal && (
        <div className="safe-overlay fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auto-debit-title"
            className="bg-white rounded-2xl p-6 w-[350px] text-center"
          >
            <div aria-live="polite">
              <h2
                id="auto-debit-title"
                className={`text-xl font-bold mb-2 ${autoDebitFailed ? "text-red-600" : "text-blue-600"}`}
              >
                {autoDebitFailed
                  ? "Ngân hàng trừ tiền không thành công"
                  : "Đang chờ ngân hàng xác nhận"}
              </h2>
              <p className="text-gray-600">Số thứ tự của bạn</p>
              <p className="text-4xl font-bold text-blue-600 my-3 break-words">
                #{autoDebitModal.orderNumber}
              </p>
              {autoDebitFailed && (
                <>
                  {autoDebitModal.errorDesc && (
                    <p className="text-sm text-red-600 mb-2 break-words">{autoDebitModal.errorDesc}</p>
                  )}
                  <p className="text-gray-700">
                    Đơn hàng vẫn giữ số thứ tự này. Vui lòng thanh toán bằng tiền mặt tại quầy.
                  </p>
                </>
              )}
              {!autoDebitFailed && autoDebitModal.canClose && (
                <p className="text-gray-700">
                  Đơn hàng đã được lưu. Vui lòng không đặt lại đơn và nhờ nhân viên hỗ trợ.
                </p>
              )}
            </div>
            {(autoDebitFailed || autoDebitModal.canClose) && (
              <button
                onClick={() => {
                  closeAutoDebitModal();
                  navigate("/");
                }}
                className="w-full mt-4 bg-blue-600 text-white py-3 rounded-xl"
              >
                Đóng
              </button>
            )}
          </div>
        </div>
      )}

      {/* confirm modal */}
      {confirmModal && (
        <div className={OVERLAY}>

          <div className={`${DIALOG} max-w-[520px]`}>

            <div className="px-6 pt-6">
              <h2 className="text-2xl font-bold">Xác nhận đơn hàng</h2>
              {student?.name && (
                <p className="text-base text-slate-600">
                  Học sinh: <span className="font-semibold text-slate-900">{student.name}</span>
                </p>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">

              {/* LIST */}
              <ul className="space-y-2 rounded-2xl bg-slate-50 p-4">
                {cart.map((item) => (
                  <li key={item.id} className="text-base">
                    <div className="flex justify-between gap-3">
                      <span>
                        <span className="font-bold text-blue-700">{item.qty}×</span> {item.name}
                      </span>
                      <span className="shrink-0 font-semibold">{formatMoney(item.price * item.qty)}</span>
                    </div>

                    {item.note && (
                      <p className="break-words text-sm text-amber-800">Ghi chú: {item.note}</p>
                    )}
                  </li>
                ))}
              </ul>

              {/* PICKUP */}
              <p className="mb-2 mt-5 text-lg font-bold">Khi nào em lấy món?</p>
              <div className="grid grid-cols-3 gap-2">
                {["Lấy liền", "Ra chơi lấy", "Ra về lấy"].map((type) => (
                  <button
                    key={type}
                    aria-pressed={pickupType === type}
                    onClick={() => setPickupType(type)}
                    className={optionClass(pickupType === type)}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {/* PAYMENT */}
              <p className="mb-2 mt-5 text-lg font-bold">Thanh toán bằng</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: "card", label: "Quẹt thẻ", icon: <CreditCard size={24} aria-hidden="true" />, disabled: !canPayByWallet },
                  { key: "momo", label: "MoMo", icon: <Smartphone size={24} aria-hidden="true" /> },
                  { key: "cash", label: "Tiền mặt", icon: <Banknote size={24} aria-hidden="true" /> },
                ].map(({ key, label, icon, disabled }) => (
                  <button
                    key={key}
                    disabled={disabled}
                    aria-pressed={paymentMethod === key}
                    onClick={() => setPaymentMethod(key)}
                    className={optionClass(paymentMethod === key)}
                  >
                    {icon}
                    {label}
                  </button>
                ))}
              </div>

              {!canPayByWallet && (
                <p className="mt-2 text-base font-medium text-red-600">
                  Số dư ví ({formatMoney(walletAvailable)}) không đủ để thanh toán đơn này. Vui lòng chọn MoMo hoặc tiền mặt.
                </p>
              )}
            </div>

            <div className="border-t border-slate-200 px-6 py-4">
              {/* TOTAL */}
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-lg font-semibold text-slate-700">Tổng cộng</span>
                <span className="text-2xl font-bold text-blue-700">{formatMoney(total)}</span>
              </div>

              {/* BUTTON */}
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmModal(false)}
                  className={SECONDARY_BUTTON}
                >
                  Hủy
                </button>

                <button
                  onClick={handleConfirmPayment}
                  disabled={isSubmitting}
                  className={PRIMARY_BUTTON}
                >
                  {isSubmitting ? "Đang xử lý..." : "Xác nhận"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
