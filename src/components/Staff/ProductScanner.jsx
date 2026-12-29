import React, { useEffect, useEffectEvent, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, ImageUp } from "lucide-react";
import { isLotExpired, readLotReference } from "../../utils/productQr";
import { traceProduct } from "../../api/products";

function decode(source, width, height) {
  const scale = Math.min(1, 1600 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(pixels.data, pixels.width, pixels.height)?.data;
}

async function readImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return decode(image, image.naturalWidth, image.naturalHeight);
  } catch {
    throw new Error("Không đọc được ảnh QR.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function resolveProduct(code, products, signal) {
  const direct = products.find(product => product.code === code);
  if (direct) return direct;
  const reference = readLotReference(code);
  if (!reference) throw new Error("Mã QR không hợp lệ.");
  const { product, lot } = await traceProduct(reference, signal);
  if (!product) throw new Error("Không xác định được sản phẩm từ mã này.");
  if (isLotExpired(lot?.expiresAt, Date.now())) {
    throw new Error(`Lô ${product.name} đã hết hạn.`);
  }
  const available = products.find(item => item.id === product.id);
  if (!available) throw new Error(`${product.name} đã hết hàng hoặc không bán tại chi nhánh này.`);
  return available;
}

function CameraPreview({ onScan, onError }) {
  const video = useRef(null);
  const scan = useEffectEvent(onScan);
  const fail = useEffectEvent(onError);

  useEffect(() => {
    let cancelled = false, stream, timer, previous;
    let emptyFrames = 0;
    const stop = () => stream?.getTracks().forEach(track => track.stop());

    async function frame() {
      if (cancelled) return;
      try {
        const source = video.current;
        if (source.readyState >= 2 && source.videoWidth) {
          const code = decode(source, source.videoWidth, source.videoHeight);
          if (cancelled) return;
          // Một khung hình bị mờ không đồng nghĩa với việc mã đã rời camera.
          if (code) {
            if (code !== previous) scan(code);
            previous = code;
            emptyFrames = 0;
          } else if (++emptyFrames >= 3) {
            previous = null;
          }
        }
        timer = setTimeout(frame, 250);
      } catch {
        if (!cancelled) fail("Không đọc được camera. Hãy tải ảnh QR hoặc nhập mã.");
      }
    }

    async function start() {
      if (!window.isSecureContext) return fail("Camera cần HTTPS hoặc localhost. Hãy tải ảnh QR hoặc nhập mã.");
      if (!navigator.mediaDevices?.getUserMedia) return fail("Trình duyệt không hỗ trợ camera.");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (cancelled) return stop();
        video.current.srcObject = stream;
        await video.current.play();
        frame();
      } catch (error) {
        if (cancelled) return;
        const messages = {
          NotAllowedError: "Chưa được cấp quyền camera. Hãy cho phép truy cập camera hoặc tải ảnh QR.",
          NotFoundError: "Không tìm thấy camera. Hãy tải ảnh QR hoặc nhập mã.",
        };
        fail(messages[error.name] || "Không mở được camera. Hãy tải ảnh QR hoặc nhập mã.");
      }
    }
    start();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      stop();
    };
  }, []);

  return <video ref={video} aria-label="Camera quét QR" muted playsInline className="h-56 w-full rounded-xl bg-slate-900 object-contain" />;
}

async function beep(context) {
  if (!context) return;
  if (context.state !== "running") await context.resume();
  if (context.state !== "running") return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.frequency.value = 1400;
  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.12);
}

export default function ProductScanner({ products, onAdd, onPending }) {
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const controller = useRef(null);
  const latest = useRef(0);
  const audio = useRef(null);
  useEffect(() => {
    const session = new AbortController();
    controller.current = session;
    return () => {
      session.abort();
      const context = audio.current;
      audio.current = null;
      try {
        context?.close().catch(() => {});
      } catch { /* Audio is optional. */ }
    };
  }, []);

  // iOS requires a user gesture to unlock audio before camera frames arrive.
  function enableAudio() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      audio.current ??= new AudioContext();
      audio.current.resume().catch(() => {});
    } catch { /* Scanning must work without audio. */ }
  }

  async function scan(input) {
    const { signal } = controller.current;
    const sequence = ++latest.current;
    onPending(count => count + 1);
    try {
      const code = typeof input === "string" ? input.trim() : await readImage(input);
      if (signal.aborted) return;
      if (!code) throw new Error("Không tìm thấy mã QR trong ảnh.");
      const product = await resolveProduct(code, products, signal);
      if (signal.aborted) return;
      onAdd(product);
      beep(audio.current).catch(() => {});
      if (sequence === latest.current) setFeedback({ message: `Đã thêm 1 × ${product.name}` });
    } catch (error) {
      const messages = { 404: "Không tìm thấy mã lô.", 409: "Mã trùng nhiều lô. Hãy quét mã khác." };
      if (!signal.aborted) setFeedback({ error: true, message: messages[error.status] || error.message });
    } finally {
      onPending(count => count - 1);
    }
  }

  return (
    <div className="space-y-2">
      <form className="flex gap-2" onSubmit={event => {
        event.preventDefault();
        const input = event.currentTarget.elements.code;
        if (input.value.trim()) {
          enableAudio();
          scan(input.value);
        }
        input.value = "";
        input.focus();
      }}>
        <input name="code" aria-label="Mã sản phẩm hoặc mã lô" autoComplete="off" placeholder="Quét hoặc nhập mã + Enter" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3" />
        <button className="min-h-11 rounded-xl bg-blue-700 px-4 font-semibold text-white">Thêm</button>
      </form>
      <div className="flex flex-wrap gap-2 text-sm font-semibold text-blue-800">
        <button className="flex min-h-11 items-center gap-2 rounded-xl bg-blue-50 px-3" aria-expanded={open} onClick={() => {
          if (!open) enableAudio();
          setFeedback(null);
          setOpen(!open);
        }}>
          <Camera size={18} /> {open ? "Đóng camera" : "Quét mã QR"}
        </button>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-blue-50 px-3 focus-within:ring">
          <ImageUp size={18} /> Tải ảnh QR
          <input type="file" accept="image/*" className="sr-only" onClick={enableAudio} onChange={e => {
            const file = e.target.files[0];
            e.target.value = "";
            if (file) {
              enableAudio();
              scan(file);
            }
          }} />
        </label>
      </div>
      {open && <CameraPreview onScan={scan} onError={message => { setOpen(false); setFeedback({ error: true, message }); }} />}
      {feedback && <p role="status" className={feedback.error ? "text-red-700" : "text-emerald-700"}>{feedback.message}</p>}
    </div>
  );
}
