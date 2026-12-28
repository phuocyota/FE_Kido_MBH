import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { consumeSsoHandoff } from "./utils/ssoHandoff";
import "./index.css";

consumeSsoHandoff();

createRoot(document.getElementById("root")).render(
 
    <BrowserRouter>
      <App />
    </BrowserRouter>
  
);
