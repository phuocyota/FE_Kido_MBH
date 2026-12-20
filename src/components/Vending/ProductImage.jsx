import React from "react";

const colors = {
  cola: "#dc3545",
  blue: "#2563eb",
  orange: "#f97316",
  water: "#0891b2",
  cookie: "#4338ca",
  snack: "#ea580c",
  yellow: "#eab308",
  bread: "#b77936",
  milk: "#059669",
};

export default function ProductImage({ image, large = false }) {
  const color = colors[image] || colors.cola;
  const bag = ["cookie", "snack", "yellow", "bread"].includes(image);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      className={large ? "size-14 self-center" : "mr-2 inline-block size-9 align-middle"}
    >
      <rect width="48" height="48" rx="9" fill={color} opacity=".1" />
      <ellipse cx="24" cy="40" rx="12" ry="2" fill="#334155" opacity=".13" />
      <g fill={color}>
        {bag ? (
          <path d="M12 9h24l-1 6 1 24H12l1-24z" />
        ) : image === "water" ? (
          <path d="M20 7h8v6q6 4 6 8v15q0 4-4 4H18q-4 0-4-4V21q0-4 6-8Z" />
        ) : image === "milk" ? (
          <path d="M14 15l5-7h11l5 7v24H14Z" />
        ) : (
          <rect x="14" y="8" width="20" height="31" rx="5" />
        )}
      </g>
      <path
        d="M18 12h12M17 24q7-7 14-3M17 29q7-7 14-3"
        fill="none"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity=".8"
      />
      <path d="M17 16v18" stroke="white" opacity=".18" strokeWidth="3" />
    </svg>
  );
}
