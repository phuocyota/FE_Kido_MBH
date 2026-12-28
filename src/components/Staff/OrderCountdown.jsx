import React, { useEffect, useState } from "react";
import { Timer } from "lucide-react";

function remaining(createdAt) {
  return Math.max(0, 15 * 60 * 1000 - (Date.now() - (createdAt || Date.now())));
}

export default function OrderCountdown({ createdAt, compact = false }) {
  const [timeLeft, setTimeLeft] = useState(() => remaining(createdAt));

  useEffect(() => {
    const interval = setInterval(() => setTimeLeft(remaining(createdAt)), 1000);
    return () => clearInterval(interval);
  }, [createdAt]);

  const seconds = Math.floor(timeLeft / 1000);
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const urgent = timeLeft < 5 * 60 * 1000;

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1 font-semibold tabular-nums ${urgent ? "text-red-700" : "text-blue-700"}`}>
        <Timer size={16} aria-hidden /> {time}
      </span>
    );
  }

  return (
    <p className={`text-[11px] font-bold mt-1 flex items-center gap-1 w-fit px-1.5 py-0.5 rounded ${urgent ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-500'}`}>
      <span>⏱</span> {time}
    </p>
  );
}
