import React, {
  useMemo,
  useState,
} from "react";

import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Utensils,
} from "lucide-react";

function ProductImage({ src }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center bg-blue-50 text-blue-300">
        <Utensils size={44} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="aspect-[4/3] w-full object-cover"
    />
  );
}

export default function Left({
  categories = [],
  activeCategory,
  setActiveCategory,
  products = [],
  addToCart,
}) {
  // SEARCH
  const [search, setSearch] =
    useState("");

  // FILTER PRODUCTS
  const filteredProducts =
  useMemo(() => {

    return products.filter(
      (item) => {

        const matchSearch =
          item.name
            .toLowerCase()
            .includes(
              search.toLowerCase()
            );

        return matchSearch;
      }
    );

  }, [
    products,
    search,
  ]);

  const scrollCategories = (left) =>
    document
      .getElementById("category-scroll")
      ?.scrollBy({ left, behavior: "smooth" });

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-md">

      <div className="order-filters flex flex-col gap-3 border-b border-slate-200 p-3 md:flex-row md:items-center">

        {/* CATEGORY */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            aria-label="Xem nhóm món phía trước"
            onClick={() => scrollCategories(-200)}
            className="hidden h-12 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-600 active:bg-slate-200 md:flex"
          >
            <ChevronLeft size={24} />
          </button>

          <div
            id="category-scroll"
            className="flex flex-1 gap-2 overflow-x-auto scrollbar-hide"
          >
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={activeCategory === c}
                onClick={() => setActiveCategory(c)}
                className={`h-12 cursor-pointer whitespace-nowrap rounded-xl px-5 text-base font-semibold transition-colors ${
                  activeCategory === c
                    ? "bg-blue-600 text-white"
                    : "bg-slate-100 text-slate-700 active:bg-slate-200"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label="Xem nhóm món tiếp theo"
            onClick={() => scrollCategories(200)}
            className="hidden h-12 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-600 active:bg-slate-200 md:flex"
          >
            <ChevronRight size={24} />
          </button>
        </div>

        {/* SEARCH */}
        <label className="flex h-12 items-center gap-2 rounded-xl border border-slate-300 px-3 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-200 md:w-52">
          <Search size={20} className="shrink-0 text-slate-500" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm món..."
            className="w-full min-w-0 text-base outline-none placeholder:text-slate-500"
          />
        </label>
      </div>

      {/* PRODUCTS */}
      <div className="grid min-h-0 flex-1 auto-rows-max grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 overflow-y-auto bg-slate-50 p-3 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] 2xl:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
        {filteredProducts.length === 0 && (
          <div className="col-span-full flex flex-col items-center gap-3 py-16 text-lg font-medium text-slate-600">
            <Utensils size={48} className="text-slate-300" aria-hidden="true" />
            Không có món để hiển thị
          </div>
        )}

        {/* Thẻ món là div (không phải button) để máy đọc thẻ gửi Enter không vô tình thêm món */}
        {filteredProducts.map((item) => (
          <div
            key={item.id}
            onClick={() => addToCart(item)}
            className="flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition active:scale-[0.97] active:border-blue-600 motion-reduce:transition-none"
          >
            <ProductImage src={item.image} />

            <div className="flex flex-1 flex-col p-3">
              <p className="line-clamp-2 min-h-[2.75em] text-lg font-semibold leading-snug text-slate-900">
                {item.name}
              </p>

              <div className="mt-2 flex items-end justify-between">
                <div className="leading-tight">
                  <p className="text-sm text-slate-600">{item.unit}</p>
                  <p className="text-xl font-bold text-blue-700">
                    {Number(item.price).toLocaleString("vi-VN")}đ
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-900"
                >
                  <Plus size={24} strokeWidth={2.5} />
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
