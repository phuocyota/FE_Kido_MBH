import { kitchenRequest } from "./client";
import { API } from "./endpoint";
import { normalizeOrderStatus } from "../constants/orderStatus";

const unwrapList = (response) => {
  const payload = response?.data ?? response;

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.orders)) return payload.orders;
  if (Array.isArray(payload?.rows)) return payload.rows;
  if (Array.isArray(payload?.data)) return payload.data;

  return [];
};

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const normalizePickupType = (order) => {
  const rawValue =
    order?.pickupType ||
    order?.pickup_type ||
    order?.pickup ||
    order?.note ||
    order?.orderNote ||
    order?.deliveryNote ||
    "";

  const value = String(rawValue || "").trim();
  const normalized = value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ");

  if (!normalized) return "Lấy liền";
  if (normalized.includes("ra choi")) return "Ra chơi lấy";
  if (normalized.includes("ra ve")) return "Ra về lấy";
  if (normalized.includes("lay lien") || normalized.includes("lay ngay")) return "Lấy liền";
  if (normalized === "takeaway" || normalized === "take away") return "Lấy liền";

  return value;
};

const getOrderItems = (order) =>
  order?.items ||
  order?.orderItems ||
  order?.OrderItems ||
  order?.details ||
  order?.orderDetails ||
  [];

export const normalizeOrderItem = (item) => {
  const product = item.product || item.Product || {};
  const quantity = toNumber(item.quantity ?? item.qty ?? 1);
  const price = toNumber(item.unitPrice ?? item.price ?? product.price);

  return {
    id: item.id || item.productId || product.id,
    productId: item.productId || product.id,
    name: product.name || item.productName || item.name || "Mon",
    price,
    qty: quantity,
    quantity,
    note: item.note || "",
  };
};

// paymentMethod từ backend -> giá trị dùng trên FE
const PAYMENT_METHOD_FE = {
  WALLET: "card",
  CASH: "cash",
  MOMO: "momo",
};

export const normalizePaymentMethod = (value) =>
  PAYMENT_METHOD_FE[String(value || "").toUpperCase()] || "unknown";

export const normalizeOrder = (order, fallbackStatus) => {
  const student = order.student || order.Student || order.user || order.User || {};
  const customer = order.customer || order.Customer || {};
  const createdAt = order.createdAt || order.created_at || order.orderTime;
  const items = getOrderItems(order).map(normalizeOrderItem);
  const total =
    order.total ??
    order.totalAmount ??
    order.amount ??
    items.reduce((sum, item) => sum + item.price * item.qty, 0);

  return {
    ...order,
    id: order.orderNumber || order.code || order.id,
    orderKey: order.id || order.orderId || order.orderNumber || order.code,
    studentId: order.studentId || student.id || student.cardId,
    studentName: customer.fullName || student.name || student.fullName || order.studentName || order.customerName,
    status: normalizeOrderStatus(order.status, fallbackStatus),
    paymentMethod: normalizePaymentMethod(order.paymentMethod),
    pickupType: normalizePickupType(order),
    createdAt: createdAt ? new Date(createdAt).getTime() : Date.now(),
    total: toNumber(total),
    items,
  };
};

export const getPendingCashOrders = async () => {
  const response = await kitchenRequest(API.ORDERS.PENDING_CASH);
  return unwrapList(response).map((order) => normalizeOrder(order, "PENDING_PAYMENT"));
};

export const getPreparingOrders = async () => {
  const response = await kitchenRequest(API.ORDERS.PREPARING);
  return unwrapList(response).map((order) => normalizeOrder(order, "PREPARING"));
};

export const getDoneOrders = async () => {
  const response = await kitchenRequest(API.ORDERS.DONE);
  return unwrapList(response).map((order) => normalizeOrder(order, "DONE"));
};

export const getReadyToPickupOrders = async () => {
  const response = await kitchenRequest(API.ORDERS.READY_TO_PICKUP);
  return unwrapList(response).map((order) => normalizeOrder(order, "READY_TO_PICKUP"));
};

export const getActiveKitchenOrders = async () => {
  const [pendingCashOrders, preparingOrders] = await Promise.all([
    getPendingCashOrders(),
    getPreparingOrders(),
  ]);

  return [...pendingCashOrders, ...preparingOrders];
};

export const getKitchenOrders = async () => {
  const [activeOrders, doneOrders] = await Promise.all([
    getActiveKitchenOrders(),
    getDoneOrders(),
  ]);

  return [...activeOrders, ...doneOrders];
};

export const updateOrderToReadyToPickup = async (orderId) => {
  const response = await kitchenRequest(API.ORDERS.UPDATE_READY_TO_PICKUP(orderId), {
    method: "PUT",
  });
  return normalizeOrder(response?.data || response, "READY_TO_PICKUP");
};

export const updateOrderToDone = async (orderId) => {
  const response = await kitchenRequest(API.ORDERS.UPDATE_DONE(orderId), {
    method: "PUT",
  });
  return normalizeOrder(response?.data || response, "DONE");
};

export const cancelOrder = (orderId, reason) =>
  kitchenRequest(API.ORDERS.CANCEL(orderId), {
    method: "PUT",
    body: JSON.stringify({ reason }),
  });

export const receiveCashPayment = async (orderId, amount) => {
  const response = await kitchenRequest(API.ORDERS.RECEIVE_CASH(orderId), {
    method: "POST",
    body: JSON.stringify({ amount: Number(amount) }),
  });
  return normalizeOrder(response?.data || response, "PREPARING");
};

export async function getBranchOrders({ page, status }, signal) {
  const params = new URLSearchParams({ page, size: 10 });
  if (status) params.set("status", status);
  const response = await kitchenRequest(`${API.ORDERS.LIST}?${params}`, { signal });
  const { total, page: current, size } = response.data;
  return {
    total, page: Number(current), pages: Math.max(1, Math.ceil(total / size)),
    orders: unwrapList(response).map(row => ({
      ...normalizeOrder(row),
      status: row.status,
      paymentMethod: row.paymentMethod,
    })),
  };
}

export async function createCashOrder(cashierId, items, amount) {
  const response = await kitchenRequest(API.ORDERS.LIST, {
    method: "POST",
    body: JSON.stringify({
      cashierId, items, paymentMethod: "CASH",
      payment: { method: "CASH", amount },
    }),
  });
  if (response?.success === false) throw Object.assign(new Error(response.message), { response });
  return response.data;
}
