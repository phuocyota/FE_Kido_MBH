import React from "react";
import bg from "../assets/anh-can-tin-so-2.webp";
import logo from "../assets/kido.webp";
import PortalLoginForm from "../components/PortalLoginForm";

export default function Login() {
  return (
    <div
      className="safe-page relative flex h-dvh w-full overflow-y-auto bg-cover bg-center"
      style={{
        backgroundImage: `linear-gradient(rgba(23, 37, 84, 0.35), rgba(23, 37, 84, 0.35)), url(${bg})`,
      }}
    >
      <div className="m-auto w-full max-w-[480px] rounded-3xl bg-white p-6 text-center text-slate-900 shadow-2xl sm:p-8">
        <img src={logo} alt="Kido" className="mx-auto h-24 w-24 rounded-2xl object-cover" />
        <PortalLoginForm />
      </div>
    </div>
  );
}
