import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { consumeSsoHandoff } from "./utils/ssoHandoff";
import "./index.css";

consumeSsoHandoff();

// Tab mở trước khi deploy có thể yêu cầu chunk cũ đã bị xóa.
window.addEventListener("vite:preloadError", (event) => {
  const key = "parent:lastPreloadReload";
  const now = Date.now();
  try {
    if (now - Number(sessionStorage.getItem(key)) < 10_000) return;
    sessionStorage.setItem(key, String(now));
  } catch {
    return;
  }

  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById("root")).render(
 
    <BrowserRouter>
      <App />
    </BrowserRouter>
  
);
