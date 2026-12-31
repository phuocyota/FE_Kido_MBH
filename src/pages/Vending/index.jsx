import React from "react";
import { Navigate, Routes, Route, useLocation } from "react-router-dom";
import { getBranchIdFromToken, getTokenPayload } from "../../api/authSession";
import { MachineList, MachineDetail, MachineForm } from "./MachineAdmin";
import { Dashboard, Reports } from "./Analytics";
import { Catalog } from "./Catalog";
import { Inventory, History, Restock } from "./Inventory";
import { Transactions, Transaction } from "./Transactions";
import { Alerts, Maintenance, Advertising, Settings } from "./Operations";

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
      <Route index element={<Dashboard />} />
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
      <Route path="products" element={<Catalog />} />
      <Route path="products/categories" element={<Catalog categories />} />
      <Route path="inventory" element={<Inventory />} />
      <Route path="inventory/restock" element={<Restock />} />
      <Route path="inventory/history" element={<History />} />
      <Route path="transactions" element={<Transactions />} />
      <Route path="transactions/:id" element={<Transaction />} />
      <Route path="reports" element={<Reports />} />
      <Route path="alerts" element={<Alerts />} />
      <Route path="maintenance" element={<Maintenance />} />
      <Route path="advertising" element={<Advertising />} />
      <Route path="settings" element={<Settings />} />
      <Route path="*" element={redirect} />
    </Routes>
  );
}
