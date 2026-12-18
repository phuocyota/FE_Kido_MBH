import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Save } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { vendingMachineApi } from "../../api/vendingMachineApi";
import FormPageHeader from "../../components/Management/FormPageHeader";
import ShelfEditor from "../../components/VendingMachines/ShelfEditor";
import { MockBadge, ShelfGrid } from "../../components/VendingMachines/VendingMachineDisplay";
import {
  INPUT_CLASS, MACHINE_PATH, MACHINE_STATUSES, PAYMENT_METHODS, PRIMARY_BUTTON, SECONDARY_BUTTON,
  loadVendingProducts, makeShelf, useVendingBranches,
} from "../../components/VendingMachines/vendingMachineUtils";

const STEPS = ["Thông tin máy", "Cấu hình kệ", "Thanh toán", "Kiểm tra & lưu"];
const MACHINE_FIELDS = [
  { name: "name", label: "Tên máy", required: true },
  { name: "code", label: "Mã máy", required: true },
  { name: "location", label: "Địa điểm", required: true },
  { name: "manager", label: "Phụ trách" },
  { name: "model", label: "Model" },
  { name: "serial", label: "Số serial", required: true },
];
const STATUS_OPTIONS = Object.entries(MACHINE_STATUSES).filter(([value]) => value !== "INACTIVE");

function newDraft() {
  return {
    ...Object.fromEntries(MACHINE_FIELDS.map(({ name }) => [name, ""])),
    branchId: "",
    branchName: "",
    status: "OFFLINE",
    shelves: [makeShelf(0)],
    paymentMethods: [],
  };
}

function validateStep(draft, step) {
  if (step === 0) {
    for (const { name, label, required } of MACHINE_FIELDS) {
      if (required && !draft[name].trim()) return `Vui lòng nhập ${label.toLowerCase()}.`;
    }
    if (!draft.branchId) return "Vui lòng chọn canteen.";
  }
  if (step === 1) {
    for (const slot of draft.shelves.flatMap((shelf) => shelf.slots)) {
      const { code, capacity, quantity, lowThreshold, priceOverride } = slot;
      const validInteger = (value, min) => value !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= min;
      if (!validInteger(capacity, 1)) return `Sức chứa ô ${code} phải là số nguyên lớn hơn 0.`;
      if (!validInteger(quantity, 0) || Number(quantity) > Number(capacity)) return `Tồn kho ô ${code} phải là số nguyên từ 0 đến sức chứa.`;
      if (!validInteger(lowThreshold, 0)) return `Ngưỡng cảnh báo ô ${code} phải là số nguyên không âm.`;
      if (priceOverride != null && priceOverride !== "" && !validInteger(priceOverride, 0)) return `Giá bán riêng ô ${code} phải là số nguyên không âm.`;
    }
  }
  if (step === 2 && !draft.paymentMethods.length) return "Vui lòng chọn ít nhất một phương thức thanh toán.";
  return "";
}

function MachineFields({ draft, initial, branches, onChange }) {
  const missingBranch = initial?.branchId && !branches.some((branch) => String(branch.id) === String(initial.branchId));
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {MACHINE_FIELDS.map(({ name, label, required }) => (
        <label key={name} className="grid content-start gap-1.5 text-sm font-medium">
          <span>{label} {required && <span className="text-rose-600">*</span>}</span>
          <input className={INPUT_CLASS} required={required} value={draft[name]} onChange={(event) => onChange({ [name]: event.target.value })} />
        </label>
      ))}
      <label className="grid gap-1.5 text-sm font-medium">
        <span>Canteen <span className="text-rose-600">*</span></span>
        <select
          className={INPUT_CLASS}
          required
          value={draft.branchId}
          onChange={(event) => {
            const branch = branches.find((item) => String(item.id) === event.target.value);
            if (branch) onChange({ branchId: branch.id, branchName: branch.name });
            else if (missingBranch && String(initial.branchId) === event.target.value) {
              onChange({ branchId: initial.branchId, branchName: initial.branchName });
            } else onChange({ branchId: "", branchName: "" });
          }}
        >
          <option value="">Chọn canteen</option>
          {missingBranch && <option value={initial.branchId}>{initial.branchName}</option>}
          {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Trạng thái máy
        <select className={INPUT_CLASS} value={draft.status} onChange={(event) => onChange({ status: event.target.value })}>
          {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>
  );
}

function Wizard({ initial }) {
  const navigate = useNavigate();
  const branches = useVendingBranches();
  const [draft, setDraft] = useState(() => initial ?? newDraft());
  const [products, setProducts] = useState(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const backPath = initial ? `${MACHINE_PATH}/${initial.id}` : MACHINE_PATH;
  const branchName = branches.find((branch) => String(branch.id) === String(draft.branchId))?.name || draft.branchName;

  useEffect(() => {
    let cancelled = false;
    loadVendingProducts().then((data) => {
      if (!cancelled) setProducts(data);
    }).catch(() => {
      if (cancelled) return;
      setProducts([]);
      toast.error("Không thể tải danh sách sản phẩm.");
    });
    return () => { cancelled = true; };
  }, []);

  const updateDraft = (patch) => {
    setDraft((current) => ({ ...current, ...patch }));
    setError("");
  };

  const moveTo = (index) => {
    setError("");
    setStep(index);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    if (step < STEPS.length - 1) {
      const message = validateStep(draft, step);
      if (message) setError(message);
      else moveTo(step + 1);
      return;
    }

    for (let index = 0; index < STEPS.length - 1; index += 1) {
      const message = validateStep(draft, index);
      if (!message) continue;
      setStep(index);
      setError(message);
      return;
    }

    const payload = {
      ...Object.fromEntries(MACHINE_FIELDS.map(({ name }) => [name, draft[name].trim()])),
      branchId: draft.branchId,
      branchName,
      status: draft.status,
      paymentMethods: draft.paymentMethods,
      shelves: draft.shelves.map((shelf) => ({
        ...shelf,
        slots: shelf.slots.map((slot) => ({
          ...slot,
          capacity: Number(slot.capacity),
          quantity: Number(slot.quantity),
          lowThreshold: Number(slot.lowThreshold),
          priceOverride: slot.priceOverride == null || slot.priceOverride === "" ? null : Number(slot.priceOverride),
        })),
      })),
    };

    try {
      setSaving(true);
      const saved = initial
        ? await vendingMachineApi.update(initial.id, payload)
        : await vendingMachineApi.create(payload);
      toast.success(initial ? "Đã cập nhật máy bán hàng." : "Đã thêm máy bán hàng.");
      navigate(`${MACHINE_PATH}/${saved.id}`, { replace: true });
    } catch (error) {
      const message = error.message === "Mã máy hoặc số serial đã tồn tại."
        ? error.message
        : "Không thể lưu máy bán hàng.";
      if (message === error.message) setStep(0);
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="erp-page">
      <FormPageHeader title={initial ? "Sửa máy bán hàng" : "Thêm máy bán hàng"} onBack={() => navigate(backPath)} backDisabled={saving}>
        <MockBadge />
      </FormPageHeader>
      <form className="erp-panel" onSubmit={submit} noValidate>
        <ol aria-label="Các bước cấu hình máy" className="grid grid-cols-2 gap-2 border-b border-slate-100 p-4 md:grid-cols-4">
          {STEPS.map((label, index) => (
            <li key={label} aria-current={step === index ? "step" : undefined}>
              <button
                type="button"
                disabled={index >= step || saving}
                onClick={() => moveTo(index)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold ${step === index ? "bg-blue-50 text-blue-800" : "text-slate-600 enabled:cursor-pointer enabled:hover:bg-slate-50"}`}
              >
                <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs ${index <= step ? "bg-blue-600 text-white" : "bg-slate-100"}`}>
                  {index < step ? <Check size={14} /> : index + 1}
                </span>
                {label}
              </button>
            </li>
          ))}
        </ol>

        <div className="space-y-4 p-4 md:p-5">
          {step === 0 && <MachineFields draft={draft} initial={initial} branches={branches} onChange={updateDraft} />}
          {step === 1 && <ShelfEditor shelves={draft.shelves} onChange={(shelves) => updateDraft({ shelves })} products={products ?? []} productsLoading={products === null} />}
          {step === 2 && (
            <fieldset className="grid gap-2 sm:grid-cols-3">
              <legend className="mb-3 text-sm font-semibold text-slate-900">Phương thức thanh toán</legend>
              {Object.entries(PAYMENT_METHODS).map(([value, label]) => (
                <label key={value} className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm font-medium">
                  <input
                    type="checkbox"
                    className="size-4 accent-blue-600"
                    checked={draft.paymentMethods.includes(value)}
                    onChange={(event) => updateDraft({
                      paymentMethods: event.target.checked
                        ? [...draft.paymentMethods, value]
                        : draft.paymentMethods.filter((method) => method !== value),
                    })}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
          )}
          {step === 3 && (
            <>
              <dl className="grid grid-cols-2 gap-3 text-sm lg:grid-cols-3">
                {[
                  ...MACHINE_FIELDS.map(({ name, label }) => [label, draft[name]]),
                  ["Canteen", branchName],
                  ["Trạng thái máy", MACHINE_STATUSES[draft.status]],
                  ["Thanh toán", draft.paymentMethods.map((method) => PAYMENT_METHODS[method]).join(", ")],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="break-words font-semibold text-slate-800">{value || "—"}</dd>
                  </div>
                ))}
              </dl>
              <div className="border-t border-slate-100 pt-4">
                <ShelfGrid shelves={draft.shelves} />
              </div>
            </>
          )}
          {error && <p role="alert" className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 p-4">
          {step === 0
            ? <Link className={SECONDARY_BUTTON} to={backPath}>Hủy</Link>
            : <button type="button" className={SECONDARY_BUTTON} disabled={saving} onClick={() => moveTo(step - 1)}><ArrowLeft size={16} /> Quay lại bước trước</button>}
          <button type="submit" className={PRIMARY_BUTTON} disabled={saving}>
            {step === STEPS.length - 1
              ? <><Save size={16} /> {saving ? "Đang lưu…" : "Lưu máy"}</>
              : <>Tiếp tục <ArrowRight size={16} /></>}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function VendingMachineForm() {
  const { id } = useParams();
  const [loaded, setLoaded] = useState(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    vendingMachineApi.getById(id).then((machine) => {
      if (!cancelled) setLoaded({ id, machine });
    }).catch((error) => {
      if (!cancelled) setLoaded({ id, error: error.message === "Không tìm thấy máy bán hàng."
        ? error.message
        : "Không thể tải thông tin máy bán hàng." });
    });
    return () => { cancelled = true; };
  }, [id]);

  if (!id) return <Wizard key="create" />;
  if (loaded?.id === id && loaded.machine) return <Wizard key={id} initial={loaded.machine} />;

  return (
    <div className="erp-page">
      <FormPageHeader title="Sửa máy bán hàng"><MockBadge /></FormPageHeader>
      <div className="erp-panel space-y-3 p-5">
        <p role="status">{loaded?.id === id ? loaded.error : "Đang tải thông tin máy…"}</p>
        <Link className={SECONDARY_BUTTON} to={MACHINE_PATH}>Về danh sách</Link>
      </div>
    </div>
  );
}
