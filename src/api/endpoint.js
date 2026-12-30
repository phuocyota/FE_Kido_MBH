import { API_BASE_URL } from "./client";

const withApiPrefix = (path) => {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return API_BASE_URL.endsWith("/api")
    ? `${API_BASE_URL}${normalizedPath}`
    : `${API_BASE_URL}/api${normalizedPath}`;
};

export const API = {
  AUTH: {
    LOGIN: `${API_BASE_URL}/auth/login`,
    ZALO_ACCOUNTS: `${API_BASE_URL}/auth/zalo/accounts`,
    ZALO_LOGIN: `${API_BASE_URL}/auth/zalo/login`,
    ZALO_LINK: `${API_BASE_URL}/auth/zalo/link`,
    ZALO_UNLINK: `${API_BASE_URL}/auth/zalo/unlink`,
  }, 

 
  STUDENT: {
    UPLOAD_AVATAR: `${API_BASE_URL}/upload/single`,
    DETAIL: (id) => `${API_BASE_URL}/users/${id}`,
    UPDATE_AVATAR: (id) => `${API_BASE_URL}/users/${id}`,
    UPDATE_PROFILE: (id) => `${API_BASE_URL}/users/${id}`,
  },

  PARENT: {
    HOME: withApiPrefix("/parent/home"),
    SPENDING_LIMIT: withApiPrefix("/parent/spending-limit"),
  },

  CUSTOMER: {
    DETAIL: (id) => withApiPrefix(`/customers/${id}`),
  },

  PRODUCTS: {
    FULL: withApiPrefix("/products/full"),
  },

  ORDERS: {
    CANCEL: (id) => withApiPrefix(`/orders/${id}/cancel`),
    STATUS_LOGS: (orderId) => withApiPrefix(`/orders/${orderId}/status-logs`),
  },

  CART: {
    CLEAR_ME: withApiPrefix("/cart/me/clear"),
    ADD_ME_ITEM: withApiPrefix("/cart/me/items"),
    COMPLETE_ME: withApiPrefix("/cart/me/complete"),
  },

  AUTO_DEBIT: {
    MY_ACCOUNT: withApiPrefix("/auto-debit/accounts/me"),
    ACCOUNTS: withApiPrefix("/auto-debit/accounts"),
    CONFIRM: (id) => withApiPrefix(`/auto-debit/accounts/${id}/confirm`),
    CHECK: (id) => withApiPrefix(`/auto-debit/accounts/${id}/check`),
    CANCEL: (id) => withApiPrefix(`/auto-debit/accounts/${id}/cancel`),
    CONFIRM_CANCEL: (id) => withApiPrefix(`/auto-debit/accounts/${id}/cancel/confirm`),
    ORDER: (orderId) => withApiPrefix(`/auto-debit/orders/${orderId}`),
  },

  ZALO_CHECKOUT: {
    COD_PARAMS: (orderId) => withApiPrefix(`/zalo-checkout/orders/${orderId}/cod-params`),
    LINK: (orderId) => withApiPrefix(`/zalo-checkout/orders/${orderId}/link`),
  },

  MOMO: {
    CREATE: (orderId) => withApiPrefix(`/momo/create/${orderId}`),
    TOPUP: withApiPrefix("/momo/topup"),
  },

  WALLETS: {
    TRANSACTIONS: (customerId) => withApiPrefix(`/wallets/customer/${customerId}/transactions`),
  },

  MEAL_ITEMS: {
    WEEK_PLAN: withApiPrefix("/meal-items/week-plan"),
  },

  CUSTOMER_MEAL_ITEMS: {
    LIST: withApiPrefix("/customer-meal-items"),
    CREATE: withApiPrefix("/customer-meal-items"),
    SELECT_ME: withApiPrefix("/customer-meal-items/me/select"),
    UPDATE: (id) => withApiPrefix(`/customer-meal-items/${id}`),
    DELETE: (id) => withApiPrefix(`/customer-meal-items/${id}`),
  },
};
