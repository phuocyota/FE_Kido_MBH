import React from "react";
import { Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import Home from "./pages/Student/Order";
import Login from "./pages/Admin/Login";
import PortalLogin from "./pages/Login";
import Welcome from "./pages/Student/Welcome";
import CashierOrders from "./pages/Staff/CashierOrders";
import Kitchen from "./pages/Staff/Kitchen";
import PickupDisplay from "./pages/Staff/PickupDisplay";
import RegisterFace from "./components/FaceId/RegisterFace";
import ReviewIndex from "./pages/Review/ReviewIndex";
import ReviewOrder from "./pages/Review/ReviewOrder";
import ReviewKitchen from "./pages/Review/ReviewKitchen";
import ReviewPickup from "./pages/Review/ReviewPickup";

import KitchenRoute from "./routes/KitchenRoute";
import StudentRoute from "./routes/StudentRoute";

const App = () => {

  return (
    <>
      <Toaster
        position="top-right"
        containerClassName="safe-toaster"
        toastOptions={{ className: "safe-toast" }}
        containerStyle={{
          top: "calc(16px + var(--safe-top))",
          right: "calc(16px + var(--safe-right))",
          bottom: "calc(16px + var(--safe-bottom))",
          left: "calc(16px + var(--safe-left))",
        }}
      />

      <Routes>

        <Route path={"/login"} element={<PortalLogin />} />

        {/* STUDENT */}
        <Route path={"/"} element={<Welcome />} />

        <Route
          path={"/order"}
          element={
            <StudentRoute>
              <Home />
            </StudentRoute>
          }
        />

        <Route
          path={"/register"}
          element={<RegisterFace />}
        />

        {/* CASHIER LOGIN */}
        <Route
          path={"/cashier/login"}
          element={<Login />}
        />

        {/* MÀN HÌNH GỌI SỐ (TV) */}
        <Route
          path={"/pickup"}
          element={
            <KitchenRoute>
              <PickupDisplay />
            </KitchenRoute>
          }
        />

        <Route path="/cashier/orders" element={
          <KitchenRoute cashierOnly>
            <CashierOrders />
          </KitchenRoute>
        } />

        {/* KITCHEN */}
        <Route
          path={"/kitchen"}
          element={
            <KitchenRoute>
              <Kitchen />
            </KitchenRoute>
          }
        />

        {/* REVIEW: xem giao diện bằng dữ liệu giả, không cần đăng nhập */}
        <Route path={"/review"} element={<ReviewIndex />} />
        <Route path={"/review/order"} element={<ReviewOrder />} />
        <Route path={"/review/kitchen"} element={<ReviewKitchen />} />
        <Route path={"/review/pickup"} element={<ReviewPickup />} />

      </Routes>
    </>
  );
};

export default App;
