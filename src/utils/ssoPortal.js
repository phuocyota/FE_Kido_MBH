const kitchen = "https://fe.kitchen.kidocanteen.kidoedu.vn";
const admin = "https://fe.admin.kidocanteen.kidoedu.vn";

const origins = new Map([
  ["STUDENT", "https://fe.parent.kidocanteen.kidoedu.vn"],
  ["KITCHEN", kitchen],
  ["HEAD_CHEF", kitchen],
  ["ADMIN", admin],
  ["MANAGER", admin],
  ["SUPERVISOR", admin],
  ["STAFF", admin],
]);

export const transferSession = (authData) => {
  const { accessToken, userId, userType, branchId, branchName, fullName, employeeId } = authData;
  const origin = origins.get(userType);
  if (!origin) return "Tài khoản chưa được cấp quyền vào trang nào";

  const failure = "Không chuyển được phiên đăng nhập. Vui lòng thử lại.";
  try {
    const value = encodeURIComponent(JSON.stringify({
      accessToken, userId, userType, branchId, branchName, fullName, employeeId,
    }));
    const cookie = `kido_canteen_sso=${value}`;
    document.cookie = `${cookie}; Domain=kidocanteen.kidoedu.vn; Path=/; Max-Age=60; Secure; SameSite=Strict`;
    if (!document.cookie.split(/;\s*/).includes(cookie)) return failure;

    window.location.replace(origin);
    return "";
  } catch {
    return failure;
  }
};
