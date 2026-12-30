import React, { useMemo, useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check, ChevronRight, Wallet } from "lucide-react";
import { useNavigate, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";

import momo from "../../assets/momo.jpg";
import vnpay from "../../assets/vnpay.png";
import { addMyCartItem, clearMyCart, completeMyCart } from "../../api/cart";
import { getAutoDebitOrder, getMyAutoDebitAccount } from "../../api/autoDebit";
import { createMomoPayment } from "../../api/momo";
import { registerZaloCodOrder } from "../../api/zaloCheckout";

const CHECKOUT_KEY = "parentOrderCheckout";
const POLL_INTERVAL = 3000;
const WAIT_NOTICE_DELAY = 60000;
// Giữ khóa khi người dùng rời trang rồi quay lại trong lúc đang tạo đơn.
let checkoutInFlight = false;

const methods = [
  {
    id: "WALLET",
    name: "Thanh toán bằng ví/tạm ứng",
    img: momo, // TODO: Update this icon if it's for internal wallet
  },
  {
    id: "CASH",
    name: "Trả tiền mặt tại căn tin",
    img: vnpay, // TODO: Update this icon
  },
  {
    id: "MOMO",
    name: "Thanh toán qua MoMo",
    img: momo,
  },
];

const pickupTypes = ["Lấy liền", "Ra chơi lấy", "Ra về lấy"];

const readCheckout = () => {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_KEY);
    return { raw, checkout: raw ? JSON.parse(raw) : null };
  } catch {
    return { raw: null, checkout: null };
  }
};

const formatMoney = (value = 0) =>
  `${Number(value || 0).toLocaleString("vi-VN")} đ`;

const getOrderType = (pickupType) =>
  pickupType === "Ra chơi lấy" ? "PRE_ORDER" : "TAKEAWAY";

export default function Payment() {
  const navigate = useNavigate();
  const { refreshHome } = useOutletContext() || {};
  const [{ raw, checkout }] = useState(readCheckout);
  const [method, setMethod] = useState("WALLET");
  const [pickupType, setPickupType] = useState("Lấy liền");
  const [successOrder, setSuccessOrder] = useState(null);
  const [paying, setPaying] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [linkedAccount, setLinkedAccount] = useState(null);
  const [debitResult, setDebitResult] = useState(null);
  const [showWaitNotice, setShowWaitNotice] = useState(false);

  const clearCartPromise = useRef(null);
  const pollController = useRef(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!checkout?.items?.length || checkoutInFlight || clearCartPromise.current) return;
    // Kích hoạt xóa giỏ hàng cũ chạy ngầm ngay khi mở màn hình thanh toán
    clearCartPromise.current = clearMyCart().catch((err) => {
      console.error("Pre-clear cart error:", err);
    });
  }, [checkout]);

  useEffect(() => {
    if (!checkout?.items?.length) return;
    const controller = new AbortController();
    getMyAutoDebitAccount(controller.signal)
      .then((account) => {
        if (!controller.signal.aborted) {
          setLinkedAccount(account ?? null);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [checkout]);

  useEffect(() => {
    if (debitResult?.status !== "PENDING") return;

    const controller = new AbortController();
    pollController.current = controller;
    const noticeTimer = setTimeout(() => {
      if (!controller.signal.aborted) setShowWaitNotice(true);
    }, WAIT_NOTICE_DELAY);
    let pollTimer = setTimeout(poll, POLL_INTERVAL);

    async function poll() {
      if (controller.signal.aborted) return;
      const result = await getAutoDebitOrder(debitResult.orderId, controller.signal)
        .catch(() => null);
      if (controller.signal.aborted) return;

      if (result?.status === "SUCCESS") {
        setDebitResult(null);
        setSuccessOrder(debitResult.orderCode);
        toast.success("Thanh toán thành công");
      } else if (result?.status === "FAILED") {
        setDebitResult({ ...debitResult, status: result.status, errorDesc: result.errorDesc });
      } else {
        pollTimer = setTimeout(poll, POLL_INTERVAL);
      }
    }

    return () => {
      controller.abort();
      clearTimeout(pollTimer);
      clearTimeout(noticeTimer);
      pollController.current = null;
    };
  }, [debitResult]);

  const selectedMethod = useMemo(
    () => methods.find((item) => item.id === method) || methods[0],
    [method]
  );

  const items = checkout?.items || [];
  const total =
    checkout?.total ??
    items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalQuantity = items.reduce((sum, item) => sum + item.qty, 0);
  const student = checkout?.student;
  const isZaloPay = linkedAccount?.bankCode === "ZALOPAY";
  const linkedBankLabel = linkedAccount &&
    `Trích nợ ${isZaloPay ? "ví ZaloPay" : "tài khoản ngân hàng"} •••• ${linkedAccount.sourceNumberLast4}`;

  const closeDebitResult = () => {
    pollController.current?.abort();
    setDebitResult(null);
    navigate("/");
  };

  const handleConfirmPayment = async () => {
    if (!student || items.length === 0) {
      toast.error("Không tìm thấy thông tin đơn hàng");
      navigate("/order");
      return;
    }

    if (submitted || checkoutInFlight) return;
    if (sessionStorage.getItem(CHECKOUT_KEY) !== raw) {
      navigate("/order");
      return;
    }

    checkoutInFlight = true;
    try {
      setPaying(true);
      
      // Chờ tiến trình xóa giỏ hàng chạy trước đó hoàn tất
      if (clearCartPromise.current) {
        await clearCartPromise.current;
      } else {
        await clearMyCart();
      }

      // Thêm tất cả các món trong giỏ hàng song song (Parallel)
      await Promise.all(
        items.map((item) =>
          addMyCartItem({
            productId: item.id,
            quantity: item.qty,
            note: item.note || undefined,
          })
        )
      );

      const result = await completeMyCart({
        branchId: checkout?.branchId || student.branchId,
        paymentMethod: selectedMethod.id,
        orderType: getOrderType(pickupType),
        note: pickupType,
      });

      if (sessionStorage.getItem(CHECKOUT_KEY) === raw) {
        sessionStorage.removeItem(CHECKOUT_KEY);
      }
      const orderId = result?.order?.id;
      if (selectedMethod.id === "CASH" && orderId) {
        registerZaloCodOrder(orderId).catch((error) => {
          console.error("Zalo COD registration error:", error);
        });
      }
      if (!mounted.current) return;
      setSubmitted(true);

      const orderCode = result?.order?.orderCode || orderId || "OK";

      if (selectedMethod.id === "MOMO") {
        const res = await createMomoPayment(result.order.id);
        if (res?.payUrl) {
          const isZalo = /Zalo/i.test(navigator.userAgent);
          if (isZalo) {
            const link = document.createElement("a");
            link.href = res.payUrl;
            link.target = "_parent"; 
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          } else {
            window.location.href = res.payUrl;
          }
          return;
        } else {
          throw new Error("Không lấy được đường dẫn thanh toán MoMo");
        }
      }

      Promise.resolve().then(() => refreshHome?.()).catch(() => {});

      const autoDebit = selectedMethod.id === "WALLET" ? result?.order?.autoDebit : null;
      if (autoDebit && autoDebit.status !== "SUCCESS") {
        setDebitResult({
          orderId,
          orderCode,
          status: autoDebit.status === "FAILED" ? "FAILED" : "PENDING",
          errorDesc: autoDebit.errorDesc,
        });
        return;
      }

      setSuccessOrder(orderCode);
      toast.success(
        selectedMethod.id === "CASH"
          ? "Đã tạo đơn, vui lòng thanh toán tại căn tin"
          : "Thanh toán thành công"
      );
    } catch (error) {
      console.error("Complete cart error:", error);
      toast.error(error.message || "Không thanh toán được đơn hàng");
    } finally {
      checkoutInFlight = false;
      if (mounted.current) setPaying(false);
    }
  };

  if (!checkout || items.length === 0) {
    return (
      <div className="flex min-h-full items-center justify-center bg-slate-100 -m-4 p-4 md:-m-6">
        <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow">
          <h1 className="text-lg font-bold text-gray-800">
            Chưa có đơn cần thanh toán
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Vui lòng quay lại đặt món và chọn sản phẩm trước.
          </p>
          <button
            type="button"
            onClick={() => navigate("/order")}
            className="mt-5 w-full rounded-xl bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            Quay lại đặt món
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-100 -m-4 p-4 md:-m-6 md:p-6">
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate("/order")}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-700 shadow-sm transition hover:bg-gray-100"
            aria-label="Quay lại"
          >
            <ArrowLeft size={20} />
          </button>

          <h1 className="flex-1 text-center text-xl font-bold text-gray-800">
            Thanh toán đơn hàng
          </h1>

          <div className="h-10 w-10" />
        </div>

        <div className="rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-500 p-5 text-white shadow-lg">
          <p className="text-sm opacity-80">Tổng thanh toán</p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <p className="text-3xl font-bold">{formatMoney(total)}</p>
            <p className="text-sm opacity-90">
              {totalQuantity} món cho {student?.name || "học sinh"}
            </p>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-5">
            <div className="rounded-2xl bg-white p-5 shadow">
              <p className="font-semibold text-gray-700">Chi tiết món</p>

              <div className="mt-4 max-h-72 space-y-3 overflow-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 p-3"
                  >
                    <div className="min-w-0">
                      <p className="line-clamp-1 font-medium text-gray-800">
                        {item.name}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {formatMoney(item.price)} x {item.qty}
                      </p>
                      {item.note && (
                        <p className="mt-1 line-clamp-2 text-xs italic text-orange-500">
                          Ghi chú: {item.note}
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 font-semibold text-gray-800">
                      {formatMoney(item.price * item.qty)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow">
              <p className="font-semibold text-gray-700">Hình thức nhận món</p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                {pickupTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setPickupType(type)}
                    className={`rounded-xl border px-3 py-2 font-medium transition ${
                      pickupType === type
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow">
            <p className="font-semibold text-gray-700">
              Chọn phương thức thanh toán
            </p>

            <div className="mt-4 space-y-3">
              {methods.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMethod(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition ${
                    method === item.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.img}
                      alt={item.name}
                      className="h-10 w-10 rounded-lg object-contain"
                    />

                    <span className="font-medium text-gray-800">
                      {item.id === "WALLET" && linkedBankLabel ? linkedBankLabel : item.name}
                    </span>
                  </div>

                  {method === item.id && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500 text-white">
                      <Check size={15} />
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Tạm tính</span>
                <span>{formatMoney(total)}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-gray-200 pt-2 font-bold text-gray-800">
                <span>Cần thanh toán</span>
                <span className="text-blue-600">{formatMoney(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmPayment}
              disabled={paying || submitted}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-500 py-3 font-semibold text-white transition hover:from-blue-600 hover:to-indigo-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {paying ? "Đang xử lý..." : method === "WALLET" && linkedBankLabel
                ? linkedBankLabel
                : `Thanh toán bằng ${selectedMethod.name.replace("Thanh toán bằng ", "")}`}
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>

      {debitResult && createPortal(
        <div className="safe-overlay fixed inset-0 z-[60] flex items-center justify-center bg-black/40">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="debit-result-title"
            className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl"
          >
            <h2 id="debit-result-title" className="text-xl font-bold text-gray-800">
              {debitResult.status === "FAILED"
                ? `Trích nợ ${isZaloPay ? "ví ZaloPay" : "ngân hàng"} thất bại`
                : `Đang chờ ${isZaloPay ? "ZaloPay" : "ngân hàng"} xác nhận`}
            </h2>
            <p className="mt-2 text-sm text-gray-600">Mã đơn</p>
            <p className="mt-3 break-words text-2xl font-bold text-indigo-600">
              {debitResult.orderCode}
            </p>
            {debitResult.status === "FAILED" ? (
              <div className="mt-4 space-y-2 text-sm text-gray-700">
                {debitResult.errorDesc && <p className="break-words text-red-700">{debitResult.errorDesc}</p>}
                <p>Đơn hàng đã được lưu. Vui lòng thanh toán bằng tiền mặt tại căn tin.</p>
              </div>
            ) : showWaitNotice && (
              <p role="status" className="mt-4 text-sm text-gray-700">
                Đơn hàng đã được lưu. Vui lòng không đặt lại và kiểm tra trạng thái trong mục “Lịch sử” sau.
              </p>
            )}
            {(debitResult.status === "FAILED" || showWaitNotice) && (
              <button
                type="button"
                onClick={closeDebitResult}
                className="mt-6 w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700"
              >
                Đóng
              </button>
            )}
          </div>
        </div>,
        document.body
      )}

      {successOrder && createPortal(
        <div className="safe-overlay fixed inset-0 z-[60] flex items-center justify-center bg-black/40">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-green-600">
              <Wallet size={28} />
            </div>
            <h2 className="mt-4 text-xl font-bold text-green-600">
              Thanh toán thành công
            </h2>
            <p className="mt-2 text-sm text-gray-600">Mã đơn</p>
            <p className="mt-3 break-words text-2xl font-bold text-indigo-600">
              {successOrder}
            </p>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="mt-6 w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700"
            >
              OK
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
