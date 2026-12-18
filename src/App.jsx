import "./components/Management/management.css";
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import AdminLayout from "./components/layout/AdminLayout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Products from "./pages/Products";
import PriceBook from "./pages/PriceBook";
import Account from "./pages/Account";
import StoreInfo from "./pages/StoreInfo";
import ReportEndDay from "./pages/reports/ReportEndDay";
import ReportProduct from "./pages/reports/ReportProduct";
import ListEmployee from "./pages/Employee/ListEmployee";
import TimeSheet from "./pages/Employee/TimeSheet";
import TimeKeeping from "./pages/Employee/TimeKeeping";
import PaySheet from "./pages/Employee/Paysheet";
import Suppliers from "./pages/Suppliers/Suppliers";
import Orders from "./pages/Orders/Orders";
import VendingMachineList from "./pages/VendingMachines/VendingMachineList";
import VendingMachineForm from "./pages/VendingMachines/VendingMachineForm";
import VendingMachineDetail from "./pages/VendingMachines/VendingMachineDetail";
import ProductTrace from "./pages/QR/ProductTrace";
import Trace from "./pages/QR/Trace";
import ProductLookup from "./pages/ProductLookup/ProductLookup";
import BoardingOrder from "./pages/BoardingOrder/BoardingOrder";
import BoardingOrderDemo from "./pages/BoardingOrder/BoardingOrderDemo";
import ReportEmployee from "./pages/reports/ReportEmployee";
import ReportBoarding from "./pages/reports/ReportBoarding";
import WarehouseOverview from "./pages/Stock/WarehouseOverview";
import WarehouseInventory from "./pages/Stock/WarehouseInventory";
import WarehouseTrace from "./pages/Stock/WarehouseTrace";
import StockLots from "./pages/Stock/StockLots";
import StockInList from "./pages/Stock/StockInList";
import StockInCreate from "./pages/Stock/StockInCreate";
import StockOutList from "./pages/Stock/StockOutList";
import StockOutCreate from "./pages/Stock/StockOutCreate";
import StockTransferList from "./pages/Stock/StockTransferList";
import StockTransfer from "./pages/Stock/StockTransfer";
import PaymentVoucher from "./pages/CashManagement/PaymentVoucher";
import CashManagement from "./pages/CashManagement/CashManagement";
import MealItems from "./pages/MealItems/MealItems";
import Customers from "./pages/Customers/Customers";
import WalletTransactions from "./pages/Customers/WalletTransactions";
import { authApi } from "./api";

const PrivateRoute = ({ children }) => {
  if (!authApi.isAuthenticated()) {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("userId");
    localStorage.removeItem("role");
    localStorage.removeItem("isLogin");
    return <Navigate to="/login" replace />;
  }
  return children;
};

const App = () => {
  return (
    <>
      <Toaster position="top-right" />

      <Routes>
        {/* LOGIN (KHÔNG CÓ HEADER) */}
        <Route path="/login" element={<Login />} />
        <Route path="/truyxuat" element={<ProductLookup />} />
        <Route path="/qr" element={<Trace />} />

        <Route path="/trace" element={<Trace />} />
        <Route path="/product-trace" element={<ProductTrace />} />
        <Route path="/boarding-orders/demo" element={<BoardingOrderDemo />} />

        {/* CÁC TRANG CÓ HEADER */}
        <Route
          path="/*"
          element={
            <PrivateRoute>
              <AdminLayout>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/products" element={<Products />} />
                  <Route path="/meal-items" element={<MealItems />} />
                  <Route path="/price-book" element={<PriceBook />} />
                  <Route path="/stock-takes" element={<Navigate to="/warehouse/inventory" replace />} />
                  <Route path="/account" element={<Account />} />
                  <Route path="/store-info" element={<StoreInfo />} />
                  <Route path="/report-end-day" element={<ReportEndDay />} />
                  <Route path="/report-product" element={<ReportProduct />} />
                  <Route path="/report-boarding" element={<ReportBoarding />} />
                  <Route path="/employees" element={<ListEmployee />} />
                  <Route path="/time-sheet" element={<TimeSheet />} />
                  <Route path="/time-keeping" element={<TimeKeeping />} />
                  <Route path="/pay-sheet" element={<PaySheet />} />
                  <Route path="/suppliers" element={<Suppliers />} />
                  <Route path="/customers" element={<Customers />} />
                  <Route path="/wallet-transactions" element={<WalletTransactions />} />
                  <Route path="/orders" element={<Orders />} />
                  <Route path="/vending-machines" element={<VendingMachineList />} />
                  <Route path="/vending-machines/create" element={<VendingMachineForm />} />
                  <Route path="/vending-machines/:id" element={<VendingMachineDetail />} />
                  <Route path="/vending-machines/:id/edit" element={<VendingMachineForm />} />
                  <Route path="/boarding-orders" element={<BoardingOrder />} />
                  <Route path="/report-employee" element={<ReportEmployee />} />
                  <Route path="/warehouse" element={<WarehouseOverview />} />
                  <Route path="/warehouse/inventory" element={<WarehouseInventory />} />
                  <Route path="/warehouse/trace" element={<WarehouseTrace />} />
                  <Route path="/stock-lots" element={<StockLots />} />
                  <Route path="/stock-in" element={<StockInList />} />
                  <Route path="/stock-in/create" element={<StockInCreate />} />
                  <Route path="/stock-out" element={<StockOutList />} />
                  <Route path="/stock-out/create" element={<StockOutCreate />} />
                  <Route path="/stock-sale" element={<StockOutList key="sale" saleMode />} />
                  <Route path="/stock-sale/create" element={<StockOutCreate saleMode />} />
                  <Route path="/cash-management/payment-vouchers" element={<PaymentVoucher />} />
                  <Route path="/stock-transfer" element={<StockTransferList />} />
                  <Route path="/stock-transfer/create" element={<StockTransfer />} />
                  <Route path="/cash-management" element={<CashManagement />} />
                </Routes>
              </AdminLayout>
            </PrivateRoute>
          }
        />
      </Routes>
    </>
  );
};

export default App;
