import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { branchApi, productApi, vendingMachineApi } from "../../api";
import { getBranchNameFromToken, getTokenPayload } from "../../api/authSession";

function message(error) {
  const value = error.response?.data?.message ?? (error.isAxiosError ? null : error.message);
  return (
    [value]
      .flat()
      .filter(Boolean)
      .map((text) =>
        text === "CROSS_BRANCH_FORBIDDEN" ? "Bạn không có quyền truy cập chi nhánh này." : text,
      )
      .join("\n") || "Không thể kết nối máy chủ. Vui lòng thử lại."
  );
}

export function useResource(load) {
  const [result, setResult] = useState({});
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let current = true;
    load().then(
      (data) => {
        if (current) setResult({ load, version, data });
      },
      (error) => {
        if (current) setResult({ load, version, error: message(error) });
      },
    );
    return () => {
      current = false;
    };
  }, [load, version]);
  return {
    ...(result.load === load && result.version === version ? result : { loading: true }),
    retry: () => setVersion((v) => v + 1),
  };
}

export function useMutation() {
  const [pending, setPending] = useState(false);
  async function run(action) {
    if (pending) return;
    setPending(true);
    try {
      await action();
    } catch (error) {
      toast.error(message(error));
    } finally {
      setPending(false);
    }
  }
  return { pending, run };
}

export async function branches(branchId) {
  if (branchId) return { [branchId]: getBranchNameFromToken() || branchId };
  const rows = await branchApi.getAll();
  return Object.fromEntries(rows.map((row) => [row.id, row.name]));
}

export async function machineById(id, branchId) {
  const machine = await vendingMachineApi.getById(id);
  if (branchId && machine.branchId !== branchId) throw new Error("CROSS_BRANCH_FORBIDDEN");
  return machine;
}

export async function productsForBranch(branchId) {
  // The product controller prioritizes the token branch over the query.
  const tokenBranch = getTokenPayload()?.branchId;
  if (tokenBranch && tokenBranch !== branchId) {
    throw new Error("Vui lòng chuyển sang chi nhánh của máy để chọn sản phẩm.");
  }
  const options = {};
  for (let page = 1; ; page++) {
    const rows = await productApi.getAll({ branchId, page, size: 100 });
    for (const row of rows) options[row.id] = row.name;
    if (!rows.length || page >= (rows.totalPages || 1)) return options;
  }
}
