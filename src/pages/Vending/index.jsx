import React from "react";
import { Navigate, Routes, Route, useLocation } from "react-router-dom";
import { getBranchIdFromToken, getTokenPayload } from "../../api/authSession";
import { MachineList, MachineDetail, MachineForm } from "./MachineAdmin";

export default function Vending() {
  const { pathname } = useLocation();
  const token = getTokenPayload();
  const role = token?.userType || token?.role || localStorage.getItem("role");
  const branchId = role === "ADMIN" ? "" : token?.branchId || getBranchIdFromToken();
  const writable = role === "ADMIN" || role === "MANAGER";
  const redirect = <Navigate to="/vending/machines" replace />;
  const scoped = role === "ADMIN" || !!branchId;
  const form = writable && scoped ? <MachineForm branchId={branchId} /> : redirect;
  return (
    <Routes key={pathname}>
      <Route
        path="machines"
        element={
          scoped ? (
            <MachineList branchId={branchId} writable={writable} />
          ) : (
            <p role="alert">Tài khoản chưa có chi nhánh.</p>
          )
        }
      />
      <Route path="machines/new" element={form} />
      <Route
        path="machines/:id"
        element={scoped ? <MachineDetail branchId={branchId} writable={writable} /> : redirect}
      />
      <Route path="machines/:id/edit" element={form} />
      <Route path="*" element={redirect} />
    </Routes>
  );
}
