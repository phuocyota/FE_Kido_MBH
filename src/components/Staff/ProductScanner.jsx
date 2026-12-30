import React, { useEffect, useEffectEvent, useRef, useState } from "react";
import jsQR from "jsqr";
import readerUrl from "zxing-wasm/reader/zxing_reader.wasm?url";
import { Camera, ImageUp, SwitchCamera } from "lucide-react";
import { isLotExpired, readLotReference } from "../../utils/productQr";
import { traceProduct } from "../../api/products";

let readerLoading, readBarcodes;

async function loadReader() {
  const reader = await import("zxing-wasm/reader");
  await reader.prepareZXingModule({
    overrides: { locateFile: () => readerUrl },
    fireImmediately: true,
  });
  readBarcodes = reader.readBarcodes;
}

async function decodePixels(pixels, { upload = false } = {}) {
  // Keep camera frames flowing through jsQR while the local WASM loads.
  readerLoading ??= loadReader().catch(() => {});
  if (upload) await readerLoading;
  if (readBarcodes) {
    try {
      const [result] = await readBarcodes(pixels, {
        formats: ["QRCode"], maxNumberOfSymbols: 1, tryHarder: true,
      });
      if (result?.text || !upload) return result?.text;
    } catch { /* Retry this frame with jsQR. */ }
  }
  const { data, width, height } = pixels;
  return jsQR(data, width, height, { inversionAttempts: upload ? "attemptBoth" : "dontInvert" })?.data;
}

function decodeImage(source, width, height) {
  const scale = Math.min(1, 1600 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return decodePixels(ctx.getImageData(0, 0, canvas.width, canvas.height), { upload: true });
}

async function readImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return await decodeImage(image, image.naturalWidth, image.naturalHeight);
  } catch {
    throw new Error("Không đọc được ảnh QR.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Smooth before stretching contrast so sensor noise stays below QR module contrast.
function enhanceFrame({ data, width }) {
  const gray = new Uint8ClampedArray(data.length / 4);
  for (let i = 0; i < gray.length; i++) {
    const p = i * 4;
    gray[i] = (data[p] + 2 * data[p + 1] + data[p + 2]) / 4;
  }
  let low = 255, high = 0;
  for (let i = width + 1; i < gray.length - width - 1; i++) {
    if (i % width === 0 || i % width === width - 1) continue;
    let sum = 0;
    for (let j = i - width; j <= i + width; j += width) {
      sum += gray[j - 1] + gray[j] + gray[j + 1];
    }
    data[i * 4] = sum / 9;
    const value = data[i * 4];
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  const gain = Math.min(3, 255 / (high - low));
  for (let p = 0; p < data.length; p += 4) {
    data[p] = data[p + 1] = data[p + 2] = (data[p] - low) * gain;
  }
}

function exposureController(track) {
  let next = 0, baseline;
  return async data => {
    if (performance.now() < next) return;
    next = Infinity;
    try {
      const range = track.getCapabilities?.().exposureCompensation;
      const current = track.getSettings?.().exposureCompensation;
      if (!range || !Number.isFinite(current)) return;
      baseline ??= current;
      let sum = 0, count = 0;
      for (let p = 0; p < data.length; p += 4 * 127) {
        sum += (data[p] + 2 * data[p + 1] + data[p + 2]) / 4;
        count++;
      }
      const mean = sum / count;
      const step = range.step || 0.5;
      const target = mean < 60 ? Math.min(range.max, current + step)
        : mean > 130 ? Math.max(baseline, current - step) : current;
      if (target !== current) await track.applyConstraints({ advanced: [{ exposureCompensation: target }] });
    } catch { /* Exposure control is optional. */ } finally {
      next = performance.now() + 1000;
    }
  };
}

const passesPerCycle = 3;

function createFrameDecoder(track) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const adjustExposure = exposureController(track);
  let pass = 0;
  return source => {
    const { videoWidth: width, videoHeight: height } = source;
    // Start with the entire object-cover preview, then zoom, then enhance the full view.
    const full = Math.min(width, height);
    const side = pass === 1 ? full / 2 : full;
    const enhance = pass === 2;
    pass = (pass + 1) % passesPerCycle;
    const size = Math.min(full, 720);
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = canvas.height = size;
    }
    ctx.drawImage(source, (width - side) / 2, (height - side) / 2, side, side, 0, 0, size, size);
    const pixels = ctx.getImageData(0, 0, size, size);
    if (enhance) {
      adjustExposure(pixels.data);
      enhanceFrame(pixels);
    }
    return decodePixels(pixels);
  };
}

async function enableContinuousFocus(stream) {
  try {
    const [track] = stream.getVideoTracks();
    if (track?.getCapabilities?.().focusMode?.includes("continuous")) {
      await track.applyConstraints({ advanced: [{ focusMode: "continuous" }] });
    }
  } catch { /* Some devices advertise focus modes they cannot apply. */ }
}

async function resolveProduct(code, products, signal, cache) {
  const direct = products.find(product => product.code === code);
  if (direct) return direct;
  const reference = readLotReference(code);
  if (!reference) throw new Error("Mã QR không hợp lệ.");
  const { product, lot } = cache.get(reference) ?? await traceProduct(reference, signal);
  if (!product) throw new Error("Không xác định được sản phẩm từ mã này.");
  if (isLotExpired(lot?.expiresAt, Date.now())) {
    throw new Error(`Lô ${product.name} đã hết hạn.`);
  }
  const available = products.find(item => item.id === product.id);
  if (!available) throw new Error(`${product.name} đã hết hàng hoặc không bán tại chi nhánh này.`);
  if (!signal.aborted) cache.set(reference, { product, lot });
  return available;
}

const cameraKey = "cashier.cameraFacingMode";

function readCameraMode() {
  try {
    if (localStorage.getItem(cameraKey) === "user") return "user";
  } catch { /* Storage is optional. */ }
  return "environment";
}

function CameraPreview({ facingMode, onScan, onError }) {
  const [mirrored, setMirrored] = useState(false);
  const previous = useRef(null);
  const opening = useRef(Promise.resolve());
  const video = useRef(null);
  const scan = useEffectEvent(onScan);
  const fail = useEffectEvent(onError);

  useEffect(() => {
    const session = new AbortController();
    const { signal } = session;
    const source = video.current;
    let stream, timer, decodeFrame, lastSeen;
    let misses = 0;
    const stop = () => stream?.getTracks().forEach(track => track.stop());

    async function frame() {
      if (signal.aborted) return;
      try {
        if (source.readyState >= 2 && source.videoWidth) {
          const code = await decodeFrame(source);
          if (signal.aborted) return;
          if (code) {
            misses = 0;
            if (code !== previous.current?.code) {
              const entry = { code, pending: true };
              previous.current = entry;
              scan(code, signal).finally(() => { entry.pending = false; });
            }
            lastSeen = performance.now();
          } else if (previous.current) {
            // On slow devices only one pass per cycle may read a held label.
            misses++;
            if (misses >= passesPerCycle && performance.now() - lastSeen >= 800) {
              previous.current = null;
            }
          }
        }
        timer = setTimeout(frame, 60);
      } catch {
        if (!signal.aborted) fail("Không đọc được camera. Hãy tải ảnh QR hoặc nhập mã.");
      }
    }

    async function start() {
      if (signal.aborted) return;
      if (!window.isSecureContext) return fail("Camera cần HTTPS hoặc localhost. Hãy tải ảnh QR hoặc nhập mã.");
      if (!navigator.mediaDevices?.getUserMedia) return fail("Trình duyệt không hỗ trợ camera.");
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (signal.aborted) return stop();
        const actual = stream.getVideoTracks()[0]?.getSettings?.().facingMode || facingMode;
        setMirrored(actual === "user");
        source.srcObject = stream;
        await source.play();
        if (signal.aborted) return;
        try {
          localStorage.setItem(cameraKey, facingMode);
        } catch { /* Storage is optional. */ }
        enableContinuousFocus(stream);
        decodeFrame = createFrameDecoder(stream.getVideoTracks()[0]);
        // Camera startup time does not count as time without a code.
        lastSeen = performance.now();
        frame();
      } catch (error) {
        if (signal.aborted) return;
        const messages = {
          NotAllowedError: "Chưa được cấp quyền camera. Hãy cho phép truy cập camera hoặc tải ảnh QR.",
          NotFoundError: "Không tìm thấy camera. Hãy tải ảnh QR hoặc nhập mã.",
        };
        fail(messages[error.name] || "Không mở được camera. Hãy tải ảnh QR hoặc nhập mã.");
      }
    }
    // getUserMedia cannot be aborted. Stop a late stream before opening the next.
    opening.current = opening.current.then(start);
    return () => {
      session.abort();
      if (previous.current?.pending) previous.current = null;
      source.srcObject = null;
      clearTimeout(timer);
      stop();
    };
  }, [facingMode]);

  return <video ref={video} aria-label="Camera quét QR" muted playsInline className={`${mirrored ? "-scale-x-100 " : ""}mx-auto block aspect-square w-full max-w-64 bg-slate-900 object-cover ring-2 ring-blue-600 ring-offset-2`} />;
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

export default function ProductScanner({ products, onScan, scanMessage, onPending }) {
  const [facingMode, setFacingMode] = useState(readCameraMode);
  const toggleCamera = () => setFacingMode(mode => mode === "user" ? "environment" : "user");
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const controller = useRef(null);
  const audio = useRef(null);
  const references = useRef(new Map());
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

  async function scan(input, signal = controller.current.signal) {
    onPending(count => count + 1);
    try {
      const code = typeof input === "string" ? input.trim() : await readImage(input);
      if (signal.aborted) return;
      if (!code) throw new Error("Không tìm thấy mã QR trong ảnh.");
      const product = await resolveProduct(code, products, signal, references.current);
      if (signal.aborted) return;
      onScan(product);
      beep(audio.current).catch(() => {});
      setFeedback({ error: false });
    } catch (error) {
      const messages = { 404: "Không tìm thấy mã lô.", 409: "Mã trùng nhiều lô. Hãy quét mã khác." };
      if (!signal.aborted) setFeedback({ error: true, message: messages[error.status] || error.message });
    } finally {
      onPending(count => count - 1);
    }
  }

  return (
    <div className="cash-scanner space-y-2">
      <div className="cash-tools space-y-2">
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
            <Camera size={18} /> <span>{open ? "Đóng camera" : "Quét mã QR"}</span>
          </button>
          {open && (
            <button type="button" className="flex min-h-11 items-center gap-2 rounded-xl bg-blue-50 px-3" onClick={toggleCamera}>
              <SwitchCamera size={18} /> <span>Đổi camera</span>
            </button>
          )}
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-blue-50 px-3 focus-within:ring">
            <ImageUp size={18} /> <span>Tải ảnh QR</span>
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
      </div>
      {open && <CameraPreview facingMode={facingMode} onScan={scan} onError={message => {
        setOpen(false);
        setFacingMode(readCameraMode());
        setFeedback({ error: true, message });
      }} />}
      {feedback && <p role="status" className={feedback.error ? "text-red-700" : "text-emerald-700"}>{feedback.error ? feedback.message : scanMessage}</p>}
    </div>
  );
}
