import { clearAuthSession, getTokenPayload, saveAuthSession } from "../api/session.js";

const COOKIE_NAME = "kido_canteen_sso";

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

    const claims = getTokenPayload(accessToken);
    if (claims?.userType !== "CASHIER") return;
    const { exp } = claims;
    if (exp !== undefined && (!Number.isFinite(exp) || exp * 1000 <= Date.now())) return;

    clearAuthSession();
    saveAuthSession({
      accessToken,
      userId: claims.userId ?? data.userId,
      userType: claims.userType,
      fullName,
      deviceId: claims.deviceId || "web-browser",
    });
    window.history.replaceState(null, "", "/kitchen");
  } catch {
    // Vẫn khởi động ứng dụng khi dữ liệu hỏng hoặc trình duyệt chặn cookie, storage.
  }
};
