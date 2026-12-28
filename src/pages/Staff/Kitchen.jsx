import React, { useCallback, useEffect, useState, useRef, useSyncExternalStore } from "react";
import MobileOrders from "../../components/Staff/MobileOrders";
import CashOrders from "../../components/Staff/CashOrders";
import PendingOrders from "../../components/Staff/PendingOrders";
import DoneOrders from "../../components/Staff/DoneOrders";
import bgCantin from "../../assets/anh-can-tin-so-2.webp";
import { getActiveKitchenOrders, getReadyToPickupOrders, updateOrderToReadyToPickup, updateOrderToDone, receiveCashPayment, cancelOrder } from "../../api/orders";
import { useNavigate } from "react-router-dom";
import StaffHeader from "../../components/Staff/StaffHeader"; 
import { clearAuthSession, getAccessToken, isKitchenToken } from "../../api/session";
import { disconnectSocket } from "../../api/socket";
import useOrderSocket from "../../hooks/useOrderSocket";


export default function Kitchen() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [confirmModal, setConfirmModal] = useState(null);
  const [loadError, setLoadError] = useState("");

  const bufferRef = useRef("");
  const ordersRef = useRef([]);


const fullName =
  localStorage.getItem("fullName") || "Nhân viên";

const avatar =
  localStorage.getItem("avatar") ||
  "https://i.pravatar.cc/150";
  // đăng xuất 
  
  
  const handleLogout = () => {

  disconnectSocket();
  clearAuthSession();

  navigate("/cashier/login");
};

 


useEffect(() => {

  const token =
    getAccessToken();

  if (!token || !isKitchenToken(token)) {
    clearAuthSession();
    navigate("/cashier/login");
    return;
  }

}, [navigate]);

 

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  // ================= LOAD DATA =================
  const isMountedRef = useRef(true);
  const loadingRef = useRef(false);
  const reloadQueuedRef = useRef(false);

  const loadOrders = useCallback(async () => {
    // Gộp các lần gọi chồng nhau: đang tải thì chỉ đánh dấu tải lại 1 lần nữa
    if (loadingRef.current) {
      reloadQueuedRef.current = true;
      return;
    }
    loadingRef.current = true;

    try {
      const [activeData, readyPickupData] = await Promise.all([
        getActiveKitchenOrders(),
        getReadyToPickupOrders(),
      ]);

      if (isMountedRef.current) {
        setOrders([...activeData, ...readyPickupData]);
        setLoadError("");
      }
    } catch (error) {
      console.error("Khong tai duoc danh sach order kitchen", error);

      if (isMountedRef.current) {
        setLoadError(error?.message || "Khong tai duoc danh sach don hang");
      }
    } finally {
      loadingRef.current = false;
      if (reloadQueuedRef.current && isMountedRef.current) {
        reloadQueuedRef.current = false;
        loadOrders();
      }
    }
  }, []);

  // Realtime: có event đơn hàng -> tải lại danh sách; reconnect -> tải bù
  const { connected: socketConnected } = useOrderSocket({
    onChange: loadOrders,
    onReconnect: loadOrders,
  });

  useEffect(() => {
    isMountedRef.current = true;
    loadOrders();
    return () => {
      isMountedRef.current = false;
    };
  }, [loadOrders]);

  // Polling dự phòng: 3s khi mất socket, 30s khi socket đang kết nối
  useEffect(() => {
    const interval = setInterval(loadOrders, socketConnected ? 30000 : 3000);
    return () => clearInterval(interval);
  }, [loadOrders, socketConnected]);

  // ================= SCAN THẺ =================
  useEffect(() => {
    let timeout;

    const handleKeyDown = (e) => {

      // nhập số
      if (e.key >= "0" && e.key <= "9") {
        bufferRef.current += e.key;

        clearTimeout(timeout);
        timeout = setTimeout(() => {
          bufferRef.current = "";
        }, 500);
      }

      // enter = quét xong
      if (e.key === "Enter") {
        if (bufferRef.current.length > 0) {
          handleScan(bufferRef.current);
          bufferRef.current = "";
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // ================= HANDLE SCAN =================
  const handleScan = (cardId) => {


    // tìm đơn theo studentId
    const foundOrder = ordersRef.current.find(
      o =>
        String(o.studentId) === String(cardId) &&
        o.status !== "cancelled"
    );

    if (foundOrder) {
      setConfirmModal(foundOrder);
    } else {
      alert("❌ Sai thẻ học sinh hoặc không có đơn");
    }
  };

  // ================= UPDATE ORDER =================
  const updateOrder = async (order, action, extra = {}) => {
    let updated = [];

    try {
      if (action === "pending") {
        // Thanh toán tiền mặt - gọi API receive-cash
        if (order.status === "cash") {
          await receiveCashPayment(order.orderKey, extra.amount ?? order.total);
        }
        updated = orders.map(o =>
          o.orderKey === order.orderKey
            ? { ...o, status: "pending" }
            : o
        );
      }

      else if (action === "done") {
        // Gọi API để chuyển sang READY_TO_PICKUP
        await updateOrderToReadyToPickup(order.orderKey);
        updated = orders.map(o =>
          o.orderKey === order.orderKey
            ? { ...o, status: "done" }
            : o
        );
      }

      else if (action === "remove") {
        // Gọi API để chuyển sang DONE
        await updateOrderToDone(order.orderKey);
        updated = orders.filter(o => o.orderKey !== order.orderKey);
      }

      else if (action === "cancel") {
        await cancelOrder(order.orderKey, extra.reason || "Không có lý do");
        updated = orders.filter(o => o.orderKey !== order.orderKey);
      }

      setOrders(updated);
      setConfirmModal(null);
    } catch (error) {
      console.error(`Lỗi cập nhật đơn hàng (${action}):`, error);
      const message = error?.message?.includes("ORDER_ALREADY_SENT_TO_KITCHEN")
        ? "Đơn đã thanh toán và chuyển vào bếp nên không hủy được"
        : error?.message;
      alert(`❌ Lỗi cập nhật trạng thái: ${message || "Thử lại"}`);
    }
  };

  return (
    <div
  className="h-dvh flex flex-col bg-cover bg-center"
  style={{ backgroundImage: `url(${bgCantin})` }}
>
<StaffHeader
  fullName={fullName}
  avatar={avatar}
  onLogout={handleLogout}
/>

      {/* 3 CỘT */}
      {loadError && (
        <div className="safe-error fixed top-3 left-1/2 -translate-x-1/2 z-50 rounded bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow">
          {loadError}
        </div>
      )}

      <KitchenContent
        orders={orders}
        confirmModal={confirmModal}
        setConfirmModal={setConfirmModal}
        updateOrder={updateOrder}
      />
    </div>
  );
}

const mobileQuery = window.matchMedia("(width < 768px)");
function subscribe(listener) {
  mobileQuery.addEventListener("change", listener);
  return () => mobileQuery.removeEventListener("change", listener);
}

function canCancel(order) {
  return (order.status === "cash" || order.status === "pending") &&
    Date.now() - order.createdAt <= 15 * 60 * 1000;
}

export function KitchenContent({ orders, confirmModal, setConfirmModal, updateOrder }) {
  const mobile = useSyncExternalStore(subscribe, () => mobileQuery.matches);
  const [cashInput, setCashInput] = useState("");
  const [cancelModal, setCancelModal] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const groups = {
    cash: orders.filter(o => o.status === "cash"),
    pending: orders.filter(o => o.status === "pending"),
    done: orders.filter(o => o.status === "done"),
  };
  const onPaid = order => updateOrder(order, "pending");
  const onDone = order => updateOrder(order, "done");
  const onPickup = order => updateOrder(order, "remove");

  return (
    <>
      {mobile ? (
        <MobileOrders groups={groups} onSelect={setConfirmModal} onDone={onDone} onPickup={onPickup} />
      ) : (
        <div className="safe-body kitchen-columns flex flex-1 min-h-0 overflow-hidden">
          <CashOrders orders={groups.cash} onSelect={setConfirmModal} onPaid={onPaid} />
          <PendingOrders orders={groups.pending} onSelect={setConfirmModal} onDone={onDone} />
          <DoneOrders orders={groups.done} onSelect={setConfirmModal} onPickup={onPickup} />
        </div>
      )}

      {/* ================= MODAL ================= */}
      {confirmModal && (
        <div inert={!!cancelModal} className="safe-overlay kitchen-overlay fixed inset-0 bg-black/40 flex items-center justify-center z-50">

          <div role="dialog" aria-modal="true" aria-labelledby="order-title" className="bg-white rounded-2xl p-6 w-[420px] relative shadow-lg">

            {/* CLOSE */}
            <button
              onClick={() => {
                setConfirmModal(null);
                if (mobile) setCashInput("");
              }}
              aria-label="Đóng"
              className="absolute top-3 right-3 text-gray-400 hover:text-black"
            >
              ✖
            </button>

            <h2 id="order-title" className="text-xl font-bold mb-3">
              🧾 Thông tin đơn hàng
            </h2>

            {/* 👤 */}
            <p className="text-gray-600 mb-2">
              👤 {confirmModal.studentName}
            </p>

            {/* ID */}
            <p className="font-bold text-gray-700 mb-3 border-b border-gray-300 pb-2">
              #{confirmModal.id}
            </p>


            {/* DANH SÁCH MÓN */}
            {confirmModal.items.map(item => (
              <div key={item.id} className="text-sm mb-1">
                <div className="flex justify-between">
                  <span>{item.name} x{item.qty}</span>
                  <span className="max-md:shrink-0">{(item.price * item.qty).toLocaleString()}đ</span>
                </div>

                {item.note && (
                  <div className="max-md:text-sm max-md:text-orange-800 text-xs text-orange-500 italic">
                    📝 {item.note}
                  </div>
                )}
              </div>
            ))}

            {/* 💳 THANH TOÁN */}
            <div className="mb-2 text-sm">
              <span className="font-semibold">Thanh toán: </span>

              {confirmModal.paymentMethod === "card" && (
                <span className="bg-blue-100 text-blue-600 px-2 py-1 rounded ml-2 text-xs max-md:text-sm">
                  💳 Quẹt thẻ
                </span>
              )}

              {confirmModal.paymentMethod === "cash" && (
                <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded ml-2 text-xs max-md:text-sm">
                  💵 Tiền mặt
                </span>
              )}

              {confirmModal.paymentMethod === "momo" && (
                <span className="bg-pink-100 text-pink-600 px-2 py-1 rounded ml-2 text-xs max-md:text-sm">
                  📱 MoMo
                </span>
              )}

              {confirmModal.paymentMethod === "unknown" && (
                <span className="bg-gray-200 text-gray-600 px-2 py-1 rounded ml-2 text-xs max-md:text-sm">
                  Không rõ
                </span>
              )}
            </div>

            {/* 📦 HÌNH THỨC NHẬN */}
            <div className="mb-3 text-sm">
              <span className="font-semibold">Nhận món: </span>

              {confirmModal.pickupType === "Lấy liền" && (
                <span className="bg-blue-100 text-blue-600 px-2 py-1 rounded ml-2 text-xs max-md:text-sm">
                  Lấy liền
                </span>
              )}

              {confirmModal.pickupType === "Ra chơi lấy" && (
                <span className="bg-purple-100 text-purple-600 px-2 py-1 rounded ml-2 text-xs max-md:text-sm">
                  Ra chơi lấy
                </span>
              )}

              {confirmModal.pickupType === "Ra về lấy" && (
                <span className="bg-gray-200 text-gray-700 px-2 py-1 rounded ml-2 text-xs max-md:text-sm">
                  Ra về lấy
                </span>
              )}
            </div>



            {/* TOTAL */}
            <div className="font-bold mt-3 flex justify-between border-t border-gray-300 pt-2">
              <span>Tổng:</span>
              <span className="text-blue-600">
                {confirmModal.total.toLocaleString()}đ
              </span>
            </div>

            {/* BUTTON */}
            <div className="mt-4 grid gap-2 max-md:contents">

              {canCancel(confirmModal) && (
                <button
                  onClick={() => setCancelModal(confirmModal)}
                  className="max-md:block max-md:ml-auto max-md:my-2 max-md:bg-transparent max-md:text-red-700 max-md:px-2 bg-red-300 text-white py-2 rounded font-semibold"
                >
                  {!mobile && "❌ "}Hủy đơn
                </button>
              )}

              {/* 💵 CHỜ THANH TOÁN */}
              {confirmModal.status === "cash" && (
                <>
                  <div className="space-y-2 max-md:mt-2">

                    {/* 💵 INPUT */}
                    <input
                      type="number"
                      inputMode="numeric"
                      aria-label="Tiền khách đưa"
                      placeholder="Nhập tiền khách đưa..."
                      value={cashInput}
                      onChange={(e) => setCashInput(e.target.value)}
                      className="w-full px-3 py-2 border rounded"
                    />

                    {/* ⚡ MỆNH GIÁ NHANH */}
                    <div className="grid grid-cols-3 gap-2">
                      {[10000, 20000, 30000, 40000, 50000, "full"].map(v => (
                        <button
                          key={v}
                          onClick={() => {
                            if (v === "full") {
                              setCashInput(confirmModal.total); // 💥 nhận đủ
                            } else {
                              setCashInput(v);
                            }
                          }}
                          className="bg-gray-100 py-2 rounded text-sm hover:bg-gray-200"
                        >
                          {v === "full" ? "Nhận đủ" : `${v.toLocaleString()}đ`}
                        </button>

                      ))}
                    </div>

                    {/* 💰 TIỀN THỐI */}
                    <div className="text-sm">
                      <span className="text-gray-600">Tiền thối lại: </span>
                      <span className="font-bold text-green-600 ml-2">
                        {cashInput
                          ? Math.max(0, Number(cashInput) - confirmModal.total).toLocaleString()
                          : 0}đ
                      </span>
                    </div>
                  </div>
                  <div className="max-md:mt-3 sheet-actions">
                    <button
                      onClick={() => {
                        updateOrder(confirmModal, "pending", { amount: Number(cashInput) });
                        setCashInput("");
                      }}
                      disabled={Number(cashInput) < confirmModal.total}
                      className={`w-full py-2 rounded font-semibold text-white ${Number(cashInput) < confirmModal.total
                        ? "bg-gray-400"
                        : "bg-yellow-500 max-md:bg-orange-700"
                        }`}
                    >
                      Xác nhận đã thanh toán
                    </button>
                  </div>
                </>
              )}
              {/* 🍳 CHỜ CHẾ BIẾN */}
              {confirmModal.status === "pending" && (
                <div className="max-md:mt-3 sheet-actions grid grid-cols-2 gap-2">

                  <button
                    onClick={() => updateOrder(confirmModal, "done")}
                    className="bg-blue-600 text-white py-2 rounded font-semibold"
                  >
                    Hoàn thành
                  </button>

                  <button
                    onClick={() => updateOrder(confirmModal, "remove")}
                    className="bg-green-600 text-white py-2 rounded font-semibold"
                  >
                    Đã nhận món
                  </button>

                </div>
              )}

              {/* 🎉 CHỜ LẤY MÓN */}
              {confirmModal.status === "done" && (
                <button
                  onClick={() => updateOrder(confirmModal, "remove")}
                  className="max-md:mt-3 sheet-actions w-full bg-green-600 text-white py-2 rounded font-semibold"
                >
                  Đã nhận món
                </button>
              )}

            </div>

          </div>
        </div>
      )}

      {/* ================= HỦY ĐƠN MODAL ================= */}
      {cancelModal && (
        <div className="safe-overlay kitchen-overlay fixed inset-0 bg-black/40 flex items-center justify-center z-50">

          <div role="dialog" aria-modal="true" aria-labelledby="cancel-title" className="bg-white rounded-2xl p-5 w-[380px] relative">

            {/* ❌ NÚT X */}
            <button
              onClick={() => {
                setCancelModal(null);
                setCancelReason("");
              }}
              aria-label="Đóng"
              className="absolute top-3 right-3 text-gray-400 hover:text-black text-lg"
            >
              ✖
            </button>

            <h2 id="cancel-title" className="text-lg font-bold mb-3">
              Lý do hủy đơn
            </h2>

            {/* INPUT */}
            <textarea
              aria-label="Lý do hủy đơn"
              placeholder="Nhập lý do..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full border rounded p-2 mb-3"
            />

            {/* GỢI Ý */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              {[
                "Hết món",
                "Nhập sai đơn",
                "Khách không lấy",
                "Lỗi hệ thống"
              ].map(reason => (
                <button
                  key={reason}
                  onClick={() => setCancelReason(reason)}
                  className="bg-gray-100 py-2 rounded text-sm hover:bg-gray-200"
                >
                  {reason}
                </button>
              ))}
            </div>

            {/* BUTTON */}
            <div className="max-md:mt-3 sheet-actions flex gap-2">
              <button
                onClick={() => {
                  setCancelModal(null);
                  setCancelReason("");
                }}
                className="flex-1 bg-gray-300 py-2 rounded"
              >
                Đóng
              </button>

              <button
                onClick={() => {
                  updateOrder(cancelModal, "cancel", {
                    reason: cancelReason
                  });

                  setCancelModal(null);
                  setCancelReason("");
                  if (mobile) setCashInput("");
                }}

                className="flex-1 bg-red-500 text-white py-2 rounded"
              >
                Xác nhận hủy
              </button>
            </div>

          </div>
        </div>
      )}

    </>
  );
}
