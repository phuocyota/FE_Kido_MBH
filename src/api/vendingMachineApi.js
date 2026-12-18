import { vendingMachineData } from "../datas/vendingMachineData.js";

const STORAGE_KEY = "mock.vendingMachines";

function saveMachines(machines) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(machines));
}

function readMachines() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved !== null) {
    try {
      const machines = JSON.parse(saved);
      if (Array.isArray(machines)) return machines;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }

  const machines = structuredClone(vendingMachineData.machines);
  saveMachines(machines);
  return machines;
}

function normalize(value) {
  return String(value ?? "").trim().toLocaleLowerCase("vi-VN");
}

function findMachine(machines, id) {
  const machine = machines.find((item) => item.id === id);
  if (!machine) throw new Error("Không tìm thấy máy bán hàng.");
  return machine;
}

function assertUnique(machines, { id, code, serial }) {
  const duplicate = machines.some((item) =>
    item.id !== id && (normalize(item.code) === normalize(code) || normalize(item.serial) === normalize(serial))
  );
  if (duplicate) throw new Error("Mã máy hoặc số serial đã tồn tại.");
}

// Replace the facade methods with backend calls when the vending API is available.
export const vendingMachineApi = {
  async list({ branchId, status, search } = {}) {
    const keyword = normalize(search);
    return readMachines().filter((machine) =>
      (!branchId || String(machine.branchId) === String(branchId)) &&
      (!status || (machine.active ? machine.status : "INACTIVE") === status) &&
      (!keyword || [machine.name, machine.code, machine.serial, machine.location].some((value) =>
        normalize(value).includes(keyword)
      ))
    );
  },

  async getById(id) {
    return findMachine(readMachines(), id);
  },

  async create(payload) {
    const machines = readMachines();
    const machine = { ...payload, id: crypto.randomUUID(), active: true, lastSeenAt: null };
    assertUnique(machines, machine);
    saveMachines([machine, ...machines]);
    return machine;
  },

  async update(id, payload) {
    const machines = readMachines();
    const current = findMachine(machines, id);
    const machine = { ...current, ...payload, id, active: current.active, lastSeenAt: current.lastSeenAt };
    assertUnique(machines, machine);
    saveMachines(machines.map((item) => item.id === id ? machine : item));
    return machine;
  },

  async setActive(id, active) {
    const machines = readMachines();
    const machine = findMachine(machines, id);
    machine.active = active;
    saveMachines(machines);
    return machine;
  },

  async listTransactions(machineId) {
    return structuredClone(vendingMachineData.transactions.filter((item) => item.machineId === machineId));
  },

  async listAlerts(machineId) {
    return structuredClone(vendingMachineData.alerts.filter((item) => item.machineId === machineId));
  },
};
