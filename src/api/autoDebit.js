import { apiRequest } from "./client";
import { API } from "./endpoint";

const request = async (path, options) => {
  const res = await apiRequest(path, options);
  return res && Object.hasOwn(res, "data") ? res.data : res;
};

export const getMyAutoDebitAccount = (signal) =>
  request(API.AUTO_DEBIT.MY_ACCOUNT, { signal });

export const registerAutoDebitAccount = (account) =>
  request(API.AUTO_DEBIT.ACCOUNTS, {
    method: "POST",
    body: JSON.stringify(account),
  });

export const confirmAutoDebitAccount = (id, otp) =>
  request(API.AUTO_DEBIT.CONFIRM(id), {
    method: "POST",
    body: JSON.stringify({ otp }),
  });

export const checkAutoDebitAccount = (id, signal) =>
  request(API.AUTO_DEBIT.CHECK(id), { method: "POST", signal });

export const cancelAutoDebitAccount = (id) =>
  request(API.AUTO_DEBIT.CANCEL(id), { method: "POST" });

export const confirmAutoDebitCancellation = (id, otp) =>
  request(API.AUTO_DEBIT.CONFIRM_CANCEL(id), {
    method: "POST",
    body: JSON.stringify({ otp }),
  });

export const getAutoDebitOrder = (orderId, signal) =>
  request(API.AUTO_DEBIT.ORDER(orderId), { signal });
