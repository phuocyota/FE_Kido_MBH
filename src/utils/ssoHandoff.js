const cookiePrefix = "kido_canteen_sso=";

function readPayload(token) {
  if (typeof token !== "string" || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) {
    return null;
  }

  const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

export function isTokenExpired(token) {
  try {
    const exp = readPayload(token)?.exp;
    return Number.isFinite(exp) && exp <= Date.now() / 1000;
  } catch {
    return false;
  }
}

export function consumeSsoHandoff() {
  try {
    const cookie = document.cookie.split(/;\s*/).find((item) => item.startsWith(cookiePrefix));
    if (!cookie) return;

    document.cookie = cookiePrefix + "; Domain=kidocanteen.kidoedu.vn; Path=/; Max-Age=0; Secure; SameSite=Strict";

    const data = JSON.parse(decodeURIComponent(cookie.slice(cookiePrefix.length)));
    const payload = readPayload(data.accessToken);
    if (payload?.userType !== "STUDENT") return;
    const { exp } = payload;
    if (exp !== undefined && (!Number.isFinite(exp) || exp <= Date.now() / 1000)) return;

    const userId = payload.userId ?? data.userId;
    saveStudentSession(userId, data.accessToken);
  } catch {
    // Vẫn khởi động ứng dụng nếu cookie bị hỏng hoặc trình duyệt chặn lưu trữ.
  }
}

export function saveStudentSession(userId, accessToken) {
  if (!Number.isFinite(userId) && !(typeof userId === "string" && userId.trim())) {
    throw new Error("Mã người dùng không hợp lệ");
  }

  sessionStorage.removeItem("parentOrderCheckout");
  localStorage.removeItem("parent_branch_id");
  localStorage.removeItem("parent_advance_limit");
  const previousId = localStorage.getItem("userId");
  localStorage.setItem("userId", userId);
  try {
    localStorage.setItem("accessToken", accessToken);
  } catch (error) {
    // Tránh ghép token cũ với học sinh mới khi hết dung lượng.
    if (previousId === null) localStorage.removeItem("userId");
    else localStorage.setItem("userId", previousId);
    throw error;
  }
}
