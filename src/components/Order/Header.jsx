
import React, { useState } from "react";
import header1 from "../../assets/header1.png";
import header2 from "../../assets/header2.png";
import header3 from "../../assets/header3.png";
import header4 from "../../assets/header4.webp";

const Money = ({ label, value }) => (
  <div className="shrink-0 rounded-xl bg-blue-800 px-3 py-1.5 leading-tight">
    <p className="text-sm text-blue-100">{label}</p>
    <p className="text-lg font-bold text-amber-300">
      {Number(value).toLocaleString("vi-VN")}đ
    </p>
  </div>
);

export default function Header({ student, amount }) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  return (
    <div className="safe-header shrink-0 bg-blue-700 text-white flex items-center justify-between overflow-hidden">

      {/* LEFT: Banner chạy */}
      <div className="hidden flex-1 overflow-hidden relative h-[70px] lg:block">

        <div className="flex animate-marquee whitespace-nowrap">
          <img src={header1} className="h-[70px] object-cover" />
          <img src={header2} className="h-[70px] object-cover" />

          {/* lặp lại để chạy mượt */}
          <img src={header1} className="h-[70px] object-cover" />
          <img src={header2} className="h-[70px] object-cover" />

          <img src={header3} className="h-[70px] object-cover" />
          <img src={header4} className="h-[70px] object-cover" />

          {/* lặp lại để chạy mượt */} 

          <img src={header3} className="h-[70px] object-cover" />
          <img src={header4} className="h-[70px] object-cover" />
        </div>

      </div>

      {/* RIGHT: Thông tin học sinh */}
      <div className="z-10 flex w-full items-center gap-4 bg-blue-700 px-4 py-2 lg:w-auto">

        {/* 👉 TRƯỜNG HỢP QUÉT QR */}
        {amount != null && !isNaN(amount) && (
          <Money label="Bạn có" value={amount} />
        )}

        {/* 👉 TRƯỜNG HỢP QUẸT THẺ */}
        {student && student.balance != null && (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {student.avatar && !avatarFailed ? (
                <img
                  src={student.avatar}
                  alt=""
                  onError={() => setAvatarFailed(true)}
                  className="h-12 w-12 shrink-0 rounded-full border-2 border-white object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-white bg-blue-500 text-xl font-bold"
                >
                  {student.name?.trim().split(" ").pop()?.[0] || "?"}
                </div>
              )}

              <div className="min-w-0 leading-tight">
                <p className="truncate text-lg font-bold">{student.name}</p>
                <p className="truncate text-sm text-blue-100">
                  {[student.class && `Lớp ${student.class}`, student.school]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>

            <Money label="Số dư" value={student.balance} />
            {student.debtLimit != null && (
              <div className="hidden sm:block">
                <Money label="Hạn mức nợ" value={student.debtLimit} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
