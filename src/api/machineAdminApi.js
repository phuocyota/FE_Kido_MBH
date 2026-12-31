import axiosInstance from "./axiosConfig";

const base = "/vending-machines";
const unwrap = ({ data }) => data.data ?? data;
const keepNulls = { preserveEmptyData: true };

export const vendingMachineApi = {
  getAll: (params) => axiosInstance.get(base, { params }).then(unwrap),
  getById: (id) => axiosInstance.get(`${base}/${id}`).then(unwrap),
  create: (body) => axiosInstance.post(base, body, keepNulls).then(unwrap),
  update: (id, body) => axiosInstance.patch(`${base}/${id}`, body, keepNulls).then(unwrap),
  saveShelves: (id, body) => axiosInstance.put(`${base}/${id}/shelves`, body, keepNulls).then(unwrap),
  delete: (id) => axiosInstance.delete(`${base}/${id}`),
};
