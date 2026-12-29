import { clearAuthSession, saveAuthSession } from "../api/authSession";

const COOKIE_NAME = "kido_canteen_sso";
const ADMIN_ROLES = ["ADMIN", "MANAGER", "SUPERVISOR", "STAFF"];

export const consumeSsoHandoff = () => {
  try {
    const cookie = document.cookie.split(";").map((item) => item.trim())
      .find((item) => item.startsWith(`${COOKIE_NAME}=`));
    if (!cookie) return;

    document.cookie = `${COOKIE_NAME}=; Domain=kidocanteen.kidoedu.vn; Path=/; Max-Age=0; Secure; SameSite=Strict`;

    const data = JSON.parse(decodeURIComponent(cookie.slice(COOKIE_NAME.length + 1)));
    const { accessToken, fullName } = data;
    if (typeof accessToken !== "string") return;

    const parts = accessToken.split(".");
    if (parts.length !== 3 || !parts.every((part) => /^[A-Za-z0-9_-]+$/.test(part))) return;

    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(payload), (char) => char.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    const { userType, email, exp } = claims;
    if (!ADMIN_ROLES.includes(userType)) return;
    if (exp !== undefined && (!Number.isFinite(exp) || exp * 1000 <= Date.now())) return;

    clearAuthSession();
    saveAuthSession({
      accessToken,
      userId: claims.userId ?? data.userId,
      role: userType,
      branchId: claims.branchId ?? data.branchId,
      branchName: claims.branchName ?? data.branchName,
      fullName,
      email,
    });
  } catch {
    // Vẫn khởi động ứng dụng khi dữ liệu hỏng hoặc trình duyệt chặn cookie, storage.
  }
};
