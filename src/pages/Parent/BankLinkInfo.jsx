import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import terms from "./epayTerms.txt?raw";

const [title, ...paragraphs] = terms.trim().split(/\r?\n/);

export function RegistrationFee() {
  return (
    <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-950">
      <strong>Phí đăng ký 1.100đ</strong> được trích từ tài khoản MB liên kết
      chỉ <strong>một lần</strong>, vào lần đăng ký thành công đầu tiên.
    </p>
  );
}

export default function BankLinkInfo({ onClose, onAccept }) {
  const dialog = useRef(null);
  const content = useRef(null);
  const [hasRead, setHasRead] = useState(false);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  useEffect(() => {
    if (hasRead) return;
    const element = content.current;
    const checkEnd = () => {
      const { scrollTop, clientHeight, scrollHeight } = element;
      if (clientHeight > 0 && scrollTop + clientHeight >= scrollHeight - 1) {
        setHasRead(true);
      }
    };
    const observer = new ResizeObserver(checkEnd);
    observer.observe(element);
    element.addEventListener("scroll", checkEnd);
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", checkEnd);
    };
  }, [hasRead]);

  const heading = "Điều khoản EPAY";

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      role="dialog"
      aria-label={heading}
      className="[inset:var(--safe-edges)] m-auto w-[calc(var(--safe-width)-1.5rem)] max-w-xl rounded-3xl bg-white text-gray-800 shadow-xl backdrop:bg-slate-950/50"
    >
      <div className="flex max-h-[min(85dvh,var(--safe-height))] flex-col">
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-200 p-4">
          <h2 className="text-base font-bold">{heading}</h2>
          <button
            type="button"
            aria-label="Đóng điều khoản"
            className="shrink-0 rounded-full bg-gray-100 p-2.5 hover:bg-gray-200"
            onClick={() => dialog.current.close()}
          >
            <X size={20} />
          </button>
        </header>
        <div ref={content} tabIndex={0} className="min-h-0 overflow-y-auto overscroll-contain p-4 text-sm leading-6">
          <article className="space-y-3 break-words">
            <h3 className="text-center font-bold">{title.trim()}</h3>
            {paragraphs.map((line, index) => {
              if (!line.trim()) return null;
              return /^(Điều \d+|11|12)\./.test(line)
                ? <h4 key={index} className="font-bold">{line}</h4>
                : <p key={index} className="whitespace-pre-wrap [tab-size:2]">{line}</p>;
            })}
          </article>
        </div>
        <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-gray-200 bg-white p-4 text-sm font-semibold">
          <button
            type="button"
            className="rounded-xl bg-gray-100 px-4 py-3 hover:bg-gray-200"
            onClick={() => dialog.current.close()}
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={!hasRead}
            className="rounded-xl bg-blue-600 px-4 py-3 text-white enabled:hover:bg-blue-700 disabled:opacity-50"
            onClick={() => {
              onAccept();
              dialog.current.close();
            }}
          >
            Tôi đã đọc và đồng ý
          </button>
        </footer>
      </div>
    </dialog>
  );
}
