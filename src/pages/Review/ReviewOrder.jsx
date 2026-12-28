import React, { useState } from "react";

import Header from "../../components/Order/Header";
import Left from "../../components/Order/Left";
import Right from "../../components/Order/Right";
import bgImg from "../../assets/anh-can-tin-so-2.webp";
import { MOCK_CATEGORIES, MOCK_STUDENT } from "./mockData";

// Bản xem giao diện của trang /order: dùng dữ liệu giả, giỏ hàng lưu ở state cục bộ
export default function ReviewOrder() {
  const [student] = useState(MOCK_STUDENT);
  const [cart, setCart] = useState([]);
  const [activeCategory, setActiveCategory] = useState("Tất cả");
  const [noteModal, setNoteModal] = useState(null);
  const [noteValue, setNoteValue] = useState("");
  const [confirmModal, setConfirmModal] = useState(false);
  const [successModal, setSuccessModal] = useState(null);
  const [pickupType, setPickupType] = useState("Lấy liền");
  const [paymentMethod, setPaymentMethod] = useState("card");

  const categories = ["Tất cả", ...MOCK_CATEGORIES.map((c) => c.name)];
  const products = MOCK_CATEGORIES.flatMap((c) =>
    c.products.map((p) => ({ ...p, categoryName: c.name }))
  );
  const filteredProducts = products.filter(
    (p) => activeCategory === "Tất cả" || p.categoryName === activeCategory
  );

  const addToCart = (item) => {
    setCart((prev) =>
      prev.some((p) => p.id === item.id)
        ? prev.map((p) => (p.id === item.id ? { ...p, qty: p.qty + 1 } : p))
        : [...prev, { id: item.id, name: item.name, price: item.price, qty: 1, note: "" }]
    );
  };
  const removeFromCart = (item) => setCart((prev) => prev.filter((p) => p.id !== item.id));
  const increaseQty = (item) =>
    setCart((prev) => prev.map((p) => (p.id === item.id ? { ...p, qty: p.qty + 1 } : p)));
  const decreaseQty = (item) =>
    setCart((prev) =>
      prev
        .map((p) => (p.id === item.id ? { ...p, qty: p.qty - 1 } : p))
        .filter((p) => p.qty > 0)
    );

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const walletAvailable =
    Math.max(0, Number(student.balance) || 0) + Math.max(0, Number(student.debtLimit) || 0);
  const canPayByWallet = total <= walletAvailable;

  const handlePayment = () => {
    if (cart.length === 0) {
      alert("Chưa có món");
      return;
    }
    setPaymentMethod(canPayByWallet ? "card" : "cash");
    setConfirmModal(true);
  };

  const handleConfirmPayment = () => {
    setConfirmModal(false);
    setSuccessModal(Math.floor(Math.random() * 900) + 100);
    setCart([]);
  };

  return (
    <div
      className="h-dvh flex flex-col bg-cover bg-center"
      style={{
        backgroundImage: `linear-gradient(rgba(219, 234, 254, 0.85), rgba(219, 234, 254, 0.85)), url(${bgImg})`,
      }}
    >
      <Header student={student} />

      <div className="safe-body order-body flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row">
        <Left
          categories={categories}
          activeCategory={activeCategory}
          setActiveCategory={setActiveCategory}
          products={filteredProducts}
          addToCart={addToCart}
        />

        <Right
          cart={cart}
          setCart={setCart}
          removeFromCart={removeFromCart}
          increaseQty={increaseQty}
          decreaseQty={decreaseQty}
          total={total}
          student={student}
          noteModal={noteModal}
          setNoteModal={setNoteModal}
          noteValue={noteValue}
          setNoteValue={setNoteValue}
          handlePayment={handlePayment}
          confirmModal={confirmModal}
          setConfirmModal={setConfirmModal}
          handleConfirmPayment={handleConfirmPayment}
          isSubmitting={false}
          successModal={successModal}
          setSuccessModal={setSuccessModal}
          pickupType={pickupType}
          setPickupType={setPickupType}
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
          canPayByWallet={canPayByWallet}
          walletAvailable={walletAvailable}
        />
      </div>
    </div>
  );
}
