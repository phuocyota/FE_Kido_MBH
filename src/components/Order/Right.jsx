import React from "react";
import { useNavigate } from "react-router-dom";
import bgConfirm from "../../assets/bgr_formXacNhanThanhToan.webp";
import bg_right from "../../assets/right_order.webp";
import {
  updateCartItem,
} from "../../api/cart";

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

  return (
    <div className="w-[40%] bg-white rounded-xl m-3 shadow flex flex-col p-4">

      <h2 className="font-semibold mb-3">🛒 Giỏ hàng</h2>

      <div className="relative flex-1 overflow-hidden">

        {/* NỀN TRẮNG */}
        <div className="absolute inset-0 bg-white" />

        {/* BG RIGHT */}
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            backgroundImage: `url(${bg_right})`,
            backgroundRepeat: "repeat",
            backgroundSize: "200px"
          }}
        />

        {/* CONTENT */}
        <div className="relative z-20 h-full flex flex-col">

          {/* LIST */}
          <div className="flex-1 overflow-auto space-y-3 p-2">
            {cart.length === 0 ? (
              <p className="text-gray-400 text-center mt-10">
                Chưa có món
              </p>
            ) : (
              cart.map((item) => (
                <div key={item.id} className="border border-gray-300 p-3 rounded-xl bg-white">

                  {/* HEADER */}
                  <div className="flex justify-between">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-blue-600 text-sm font-semibold">
                        {item.price.toLocaleString()}đ
                      </p>
                    </div>

                    <button
                      onClick={() => removeFromCart(item)}
                      className="text-red-500 cursor-pointer"
                    >
                      ✖
                    </button>
                  </div>

                  {/* NOTE + QTY */}
                  <div className="flex justify-between mt-2">

                    {/* NOTE */}
                    <div className="flex items-center gap-2">
                      <p className="text-xs italic">
                        {item.note || "Chưa có ghi chú"}
                      </p>

                      <button
                        onClick={() => {
                          setNoteModal(item);
                          setNoteValue(item.note || "");
                        }}
                        className="cursor-pointer"
                      >
                        📝
                      </button>
                    </div>

                    {/* QTY */}
                    <div className="flex gap-2">
                      <button
                        // onClick={() =>
                        //   setCart((prev) =>
                        //     prev.map((p) =>
                        //       p.id === item.id
                        //         ? { ...p, qty: Math.max(1, p.qty - 1) }
                        //         : p
                        //     )
                        //   )
                        // }
                        onClick={() => decreaseQty(item)}
                        className="cursor-pointer"
                      >
                        -
                      </button>

                      {item.qty}

                      <button
                        // onClick={() =>
                        //   setCart((prev) =>
                        //     prev.map((p) =>
                        //       p.id === item.id
                        //         ? { ...p, qty: p.qty + 1 }
                        //         : p
                        //     )
                        //   )
                        // }
                        onClick={() => increaseQty(item)}
                        className="cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                  </div>
                </div>
              ))
            )}
          </div>

          {/* TOTAL */}
          <div className="border-t border-gray-400 p-3 bg-white">
            <div className="flex justify-between font-bold">
              <span>Tổng:</span>
              <span>{total.toLocaleString()}đ</span>
            </div>
            <button
              onClick={handlePayment}
              className="w-full mt-3 bg-blue-600 text-white py-3 rounded-xl cursor-pointer"
            >
              Thanh toán
            </button>

          </div>

        </div>
      </div>

      {noteModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">

          <div className="bg-white rounded-xl p-6 w-[350px]">
            <h2 className="font-semibold mb-3">Nhập ghi chú</h2>

            <textarea
              value={noteValue}
              onChange={(e) => setNoteValue(e.target.value)}
              className="w-full border border-gray-300 rounded p-2 h-24 outline-none"
              placeholder="Ví dụ: ít đá, không đường..."
            />

            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setNoteModal(null)}
                className="px-4 py-2 bg-gray-200 rounded cursor-pointer"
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
                className="px-4 py-2 bg-blue-600 text-white rounded cursor-pointer"
              >
                Lưu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUCCESS MODAL */}
      {successModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">

          <div className="bg-white rounded-2xl p-6 w-[350px] text-center">

            <h2 className="text-xl font-bold text-green-600 mb-2">
              🎉 Thanh toán thành công
            </h2>
            {/* 👉 THÊM TÊN HỌC SINH */}
            <p className="text-gray-700 font-medium mb-2">
              Học sinh: {student?.name || "Không xác định"}
            </p>

            <p className="text-gray-600 mb-4">
              Số thứ tự của bạn
            </p>

            <div className="text-4xl font-bold text-blue-600 mb-6">
              #{successModal}
            </div>

            <button
              onClick={() => {
                setSuccessModal(null);
                navigate("/");
              }}
              className="w-full bg-blue-600 text-white py-3 rounded-xl"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {autoDebitModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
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
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">

          <div
            className="rounded-2xl w-[400px] bg-cover bg-center"
            style={{ backgroundImage: `url(${bgConfirm})` }}
          >

            {/* lớp phủ */}
            <div className=" rounded-2xl p-6">

              <h2 className="text-lg font-bold mb-3">
                🧾 Xác nhận đơn hàng
              </h2>

              <p className="text-sm text-gray-600 mb-3">
                👤 Học sinh: <span className="font-semibold">{student?.name}</span>
              </p>

              {/* LIST */}
              <div className="max-h-60 overflow-auto space-y-2 mb-4">
                {cart.map((item) => (
                  <div key={item.id} className="text-sm pb-1">

                    <div className="flex justify-between">
                      <span>{item.name} x{item.qty}</span>
                      <span>{(item.price * item.qty).toLocaleString()}đ</span>
                    </div>

                    {item.note && (
                      <div className="text-xs text-orange-500 italic mt-1">
                        📝 {item.note}
                      </div>
                    )}

                  </div>
                ))}
              </div>

              {/* TOTAL */}
              <div className="flex justify-between font-bold mb-4 border-t border-gray-300 pt-3">
                <span>Tổng:</span>
                <span className="text-blue-600">
                  {total.toLocaleString()}đ
                </span>
              </div>

              {/* PICKUP */}
              <div className="mb-4">
                <p className="font-semibold mb-2">📦 Hình thức nhận</p>

                <div className="flex gap-2 flex-wrap text-sm">
                  {["Lấy liền", "Ra chơi lấy", "Ra về lấy"].map((type) => (
                    <button
                      key={type}
                      onClick={() => setPickupType(type)}
                      className={`px-3 py-1 rounded-lg border border-gray-300 ${pickupType === type
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100"
                        }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* PAYMENT */}
              <div className="mb-4">
                <p className="font-semibold mb-2">💳 Thanh toán</p>

                <div className="flex gap-2 flex-wrap">
                  {[
                    { key: "card", label: "Quẹt thẻ", disabled: !canPayByWallet },
                    { key: "momo", label: "MoMo" },
                    { key: "cash", label: "Tiền mặt" },
                  ].map((method) => (
                    <button
                      key={method.key}
                      disabled={method.disabled}
                      onClick={() => setPaymentMethod(method.key)}
                      className={`px-3 py-1 rounded-lg border border-gray-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${paymentMethod === method.key
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100"
                        }`}
                    >
                      {method.label}
                    </button>
                  ))}
                </div>

                {!canPayByWallet && (
                  <p className="text-xs text-red-500 mt-2">
                    Số dư ví ({Number(walletAvailable).toLocaleString()}đ) không đủ để thanh toán đơn này. Vui lòng chọn MoMo hoặc tiền mặt.
                  </p>
                )}
              </div>

              {/* BUTTON */}
              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmModal(false)}
                  className="flex-1 bg-gray-200 py-2 rounded text-sm"
                >
                  Hủy
                </button>

                <button
                  onClick={handleConfirmPayment}
                  disabled={isSubmitting}
                  className="flex-1 bg-blue-600 text-white py-2 rounded text-sm disabled:opacity-60"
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
