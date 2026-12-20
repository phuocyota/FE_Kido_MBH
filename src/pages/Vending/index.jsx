import React from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Dashboard, Reports } from "./Analytics";
import { Machines, Machine, Simulator } from "./Machines";
import VendingMachineForm from "./VendingMachineForm";
import { Catalog } from "./Catalog";
import { Inventory, History, Restock } from "./Inventory";
import { Transactions, Transaction } from "./Transactions";
import { Accounts, Account, TopUps } from "./Wallets";
import { Alerts, Maintenance, Advertising, Settings } from "./Operations";
import { Missing } from "../../components/Vending/common";
export default function Vending() {
  const { pathname } = useLocation();
  return (
    <Routes key={pathname}>
      <Route index element={<Dashboard />} />
      <Route path="machines" element={<Machines />} />
      <Route path="machines/new" element={<VendingMachineForm />} />
      <Route path="machines/:id" element={<Machine />} />
      <Route path="machines/:id/edit" element={<VendingMachineForm />} />
      <Route path="machines/:id/simulator" element={<Simulator />} />
      <Route path="products" element={<Catalog />} />
      <Route path="products/categories" element={<Catalog categories />} />
      <Route path="inventory" element={<Inventory />} />
      <Route path="inventory/restock" element={<Restock />} />
      <Route path="inventory/history" element={<History />} />
      <Route path="transactions" element={<Transactions />} />
      <Route path="transactions/:id" element={<Transaction />} />
      <Route path="cards" element={<Accounts />} />
      <Route path="cards/top-ups" element={<TopUps />} />
      <Route path="cards/:id" element={<Account />} />
      <Route path="customers" element={<Accounts customers />} />
      <Route path="customers/:id" element={<Account customers />} />
      <Route path="reports" element={<Reports />} />
      <Route path="alerts" element={<Alerts />} />
      <Route path="maintenance" element={<Maintenance />} />
      <Route path="advertising" element={<Advertising />} />
      <Route path="settings" element={<Settings />} />
      <Route path="*" element={<Missing />} />
    </Routes>
  );
}
