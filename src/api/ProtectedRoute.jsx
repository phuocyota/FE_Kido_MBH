import React from "react";
import { Navigate } from "react-router-dom";
import { isTokenExpired } from "../utils/ssoHandoff";

export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem("accessToken");

  if (isTokenExpired(token)) {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("userId");
    return <Navigate to="/login" replace />;
  }

  if (!token) {
    return <Navigate to="/login" />;
  }

  return children;
}