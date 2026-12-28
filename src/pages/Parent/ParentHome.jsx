import React, { useEffect, useState, useRef, useCallback } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { Home, History, BarChart, CreditCard, Landmark, Gauge, Menu, LogOut, UtensilsCrossed, MessageSquare } from "lucide-react";
// import { Sparkles } from "lucide-react";
// Moved to public/images/ to avoid bundling (430KB)
// const bg = "/images/anh-can-tin-so-2.jpg";
import bg from "../../assets/can-tin-so.png";
import defaultAvatar from "../../assets/avatar.png";
import { buildAssetUrl } from "../../api/client";
import { getParentHome } from "../../api/parent";
import { Pencil } from "lucide-react";

const DEFAULT_AVATAR = defaultAvatar;

export default function ParentHome() {
  const [open, setOpen] = useState(false);
  const [homeData, setHomeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef(null);
  const scrollRef = useRef(null);
  const fabRef = useRef(null);
  const isDragging = useRef(false);

  const dragStartPos = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e) => {
    isDragging.current = false;
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    
    if (fabRef.current) {
      fabRef.current.style.transition = 'none';
      fabRef.current.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e) => {
    if (!fabRef.current) return;
    const dx = e.clientX - dragStartPos.current.x;
    const dy = e.clientY - dragStartPos.current.y;
    
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      isDragging.current = true;
    }

    if (isDragging.current) {
      fabRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    }
  };

  const handlePointerUp = (e) => {
    if (fabRef.current) {
      fabRef.current.releasePointerCapture(e.pointerId);
      
      if (isDragging.current) {
        const rect = fabRef.current.getBoundingClientRect();
        
        let newLeft = rect.left;
        let newTop = rect.top;
        
        newLeft = Math.max(0, Math.min(newLeft, window.innerWidth - rect.width));
        newTop = Math.max(0, Math.min(newTop, window.innerHeight - rect.height));

        fabRef.current.style.transform = 'none';
        fabRef.current.style.left = `${newLeft}px`;
        fabRef.current.style.top = `${newTop}px`;
        fabRef.current.style.right = 'auto';
        fabRef.current.style.bottom = 'auto';
      }
      
      fabRef.current.style.transition = 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)';
    }
  };

  const handleClick = (e) => {
    if (isDragging.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    setOpen(true);
  };

const [previewAvatar, setPreviewAvatar] = useState(null);
const [avatarError, setAvatarError] = useState("");

  const fetchHome = useCallback(async () => {
    try {
      setError("");
      const data = await getParentHome();
      setHomeData(data);
      if (data?.user?.branchId) {
        localStorage.setItem("parent_branch_id", data.user.branchId);
      }
      localStorage.removeItem("parent_advance_limit");
    } catch (err) {
      console.error("Fetch parent home error:", err);
      setError(err.message || "Không tải được dữ liệu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHome();
  }, [fetchHome]);

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("userId");
    localStorage.removeItem("parent_branch_id");
    localStorage.removeItem("parent_advance_limit");
    navigate("/login");
  };

  const user = homeData?.user;
  const avatarSrc = previewAvatar || buildAssetUrl(user?.avatarUrl) || DEFAULT_AVATAR;

  const menu = [
    { name: "Trang chủ", path: "", icon: Home },
    { name: "Đặt món căn tin", path: "order", icon: UtensilsCrossed,  },
    {
      name: "Đặt món bán trú",
      path: "boarding-order",
      icon: UtensilsCrossed,
    },
    {
      name: "Phản ánh món ăn",
      path: "food-feedback",
      icon: MessageSquare,
    },
    // {
    //     name: "AI Dinh dưỡng",
    //     path: "nutrition-ai",
    //     icon: Sparkles,
    // },
    { name: "Lịch sử", path: "history", icon: History },
    { name: "Thống kê", path: "stats", icon: BarChart },
    { name: "Nạp tiền", path: "topup", icon: CreditCard },
    { name: "Hạn mức chi tiêu", path: "spending-limit", icon: Gauge },
    { name: "Liên kết ngân hàng", path: "bank-link", icon: Landmark },
  ];

  const mobileMenu = menu.filter((item) => item.path !== "nutrition-ai");

  const handleAvatarChange = (event) => {
  const file = event.target.files?.[0];

  if (!file) return;

  setAvatarError("");

  // Chỉ cho phép ảnh
  if (!file.type.startsWith("image/")) {
    setAvatarError("Vui lòng chọn tệp hình ảnh.");
    return;
  }

  // Giới hạn 5MB
  const MAX_SIZE = 5 * 1024 * 1024;

  if (file.size > MAX_SIZE) {
    setAvatarError("Ảnh không được vượt quá 5MB.");
    return;
  }

  // Preview ảnh
  const preview = URL.createObjectURL(file);

  setPreviewAvatar(preview);

  // ===========================
  // Sau này sẽ gọi API ở đây
  
  // ===========================
};

  return (
    <div
      className="min-h-screen relative bg-cover bg-center"
      style={{ backgroundImage: `url(${bg})` }}
    >
      <div className="absolute inset-0 pointer-events-none">
        <div className="w-full h-full backdrop-blur-sm [mask-image:radial-gradient(circle_at_center,transparent_40%,black_100%)]" />
      </div>

      <div className="relative min-h-[100dvh] flex items-center justify-center px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:p-4">
        <div className="w-full max-w-6xl min-h-0 h-[calc(100dvh-1.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] sm:h-[calc(100dvh-2rem)] flex gap-2">
          <div className="hidden md:flex w-64 bg-white rounded-2xl p-4 flex-col shadow-[0_10px_40px_rgba(0,0,0,0.2)] border border-gray-100">
            <div className="flex flex-col items-center mb-6 border-b border-gray-200 pb-4">

  <div className="relative">

    <img
      src={avatarSrc}
      alt={user?.fullName || "Student avatar"}
      className="w-16 h-16 rounded-full border-2 border-blue-500 shadow object-cover"
    />

    <button
      type="button"
      onClick={() => fileInputRef.current?.click()}
      className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg hover:bg-blue-700 transition"
    >
      <Pencil size={15} />
    </button>

    <input
      ref={fileInputRef}
      type="file"
      accept="image/png,image/jpeg,image/jpg,image/webp"
      className="hidden"
      onChange={handleAvatarChange}
    />

  </div>

  <p className="mt-3 font-semibold text-gray-800 text-center">
    {user?.fullName || (loading ? "Đang tải..." : "Học sinh")}
  </p>

  {avatarError && (
    <p className="mt-2 text-xs text-red-500 text-center">
      {avatarError}
    </p>
  )}

</div>

            <div className="flex min-h-0 flex-col gap-2 overflow-y-auto">
              {menu.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    end={item.path === ""}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition ${
                        isActive
                          ? "bg-blue-600 text-white shadow-md"
                          : "text-gray-700 hover:bg-blue-50"
                      }`
                    }
                  >
                    <Icon size={18} />
                    {item.name}
                  </NavLink>
                );
              })}

              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-red-600 hover:bg-red-50 transition cursor-pointer"
              >
                <LogOut size={18} />
                Đăng xuất
              </button>
            </div>
          </div>

          <div className="relative min-h-0 flex-1 flex flex-col bg-white/60 backdrop-blur-sm md:backdrop-blur-3xl rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.2)] border border-white/50 overflow-hidden">
            {/* Ambient Background Blobs */}
            <div className="absolute top-0 left-0 w-80 h-80 bg-purple-300/40 rounded-full blur-3xl pointer-events-none -translate-x-1/4 -translate-y-1/4"></div>
            <div className="absolute top-1/3 right-0 w-96 h-96 bg-blue-300/30 rounded-full blur-3xl pointer-events-none translate-x-1/3"></div>
            <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-pink-300/30 rounded-full blur-3xl pointer-events-none translate-y-1/4"></div>

            <div 
              ref={scrollRef}
              className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-6 [WebkitOverflowScrolling:touch]"
            >
              <Outlet context={{ homeData, loading, error, refreshHome: fetchHome }} />
            </div>
          </div>
        </div>

        {/* Floating Speed Dial Container (Mobile Only) */}
        <div
          ref={fabRef}
          className={`md:hidden fixed right-6 z-50 flex flex-col items-end pointer-events-none ${
            location.pathname.includes("/order") ? "bottom-[80px]" : "bottom-6"
          }`}
          style={{ transition: "all 0.2s" }}
        >
          {/* Speed Dial Menu Items */}
          <div
            className={`flex max-h-[calc(100dvh-10rem)] flex-col gap-3 mb-3 overflow-y-auto p-1 transition-all duration-150 origin-bottom ${
              open ? "scale-100 opacity-100 pointer-events-auto" : "scale-0 opacity-0 pointer-events-none"
            }`}
          >
            {mobileMenu.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.name} className="flex items-center gap-3 justify-end">
                  <span className="bg-white px-3 py-1.5 rounded-lg shadow-md text-sm font-medium text-gray-700 whitespace-nowrap">
                    {item.name}
                  </span>
                  <button
                    aria-label={item.name}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpen(false);
                      navigate(item.path);
                    }}
                    className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg text-blue-600 hover:bg-blue-50 active:scale-95 transition-transform"
                  >
                    <Icon size={20} />
                  </button>
                </div>
              );
            })}
            
            <div className="flex items-center gap-3 justify-end">
              <span className="bg-white px-3 py-1.5 rounded-lg shadow-md text-sm font-medium text-red-600 whitespace-nowrap">
                Đăng xuất
              </span>
              <button
                aria-label="Đăng xuất"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                  handleLogout();
                }}
                className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg text-red-600 hover:bg-red-50 active:scale-95 transition-transform"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>

          {/* <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              navigate("nutrition-ai");
            }}
            className={`mb-3 flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-white shadow-[0_8px_30px_rgba(16,185,129,0.35)] ring-2 ring-emerald-200 transition-all duration-150 hover:scale-105 active:scale-95 pointer-events-auto ${
              location.pathname.includes("/nutrition-ai") ? "bg-emerald-600 ring-emerald-300" : ""
            }`}
            aria-label="Mở AI Dinh dưỡng"
          >
            <Sparkles size={24} />
          </button> */}

          {/* Main FAB */}
          <button
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onClick={handleClick}
            className={`w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-[0_8px_30px_rgba(0,0,0,0.15)] border-2 border-white ring-2 ring-blue-500 transition-all duration-150 overflow-hidden touch-none pointer-events-auto ${
              open ? "scale-90 opacity-80 pointer-events-auto" : "hover:scale-105 active:scale-95"
            }`}
          >
            <img src="/kido.jpg" alt="Menu" className="w-full h-full object-cover pointer-events-none" />
          </button>
        </div>

        {/* Backdrop for closing speed dial */}
        {open && (
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/20 z-40 md:hidden transition-opacity duration-300"
          />
        )}
      </div>
    </div>
  );
}
