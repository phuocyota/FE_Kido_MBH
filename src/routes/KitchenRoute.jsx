import React from "react";
import { Navigate } from "react-router-dom";
import { clearAuthSession, getAccessToken, getTokenPayload, getTokenRole } from "../api/session";

export default function KitchenRoute({ children, cashierOnly }) {

  const token = getAccessToken();

  const role = getTokenRole(token);
  const payload = getTokenPayload(token);
  const invalidCashier = cashierOnly && role === "cashier" && !payload?.userId;
  if (!["kitchen", "cashier"].includes(role) || invalidCashier) {
    clearAuthSession();
    return <Navigate to={"/cashier/login"} replace />;
  }

  if (cashierOnly && role !== "cashier") {
    return <Navigate to="/kitchen" replace />;
  }

  return children;
}
