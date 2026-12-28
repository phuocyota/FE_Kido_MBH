import { API } from "./endpoint";

export const loginPortal = async ({ username, password, deviceId }) => {
  // Đọc status trực tiếp để lỗi 401 khi đăng nhập không xoá phiên hiện tại.
  const response = await fetch(API.AUTH.LOGIN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: username.trim(),
      password,
      deviceId,
    }),
  });

  if (!response.ok) {
    const error = new Error("Đăng nhập thất bại");
    error.status = response.status;
    throw error;
  }

  const payload = await response.json();
  if (!payload?.success || !payload.data?.accessToken) {
    throw new Error("Phản hồi đăng nhập không hợp lệ");
  }

  return payload.data;
};
