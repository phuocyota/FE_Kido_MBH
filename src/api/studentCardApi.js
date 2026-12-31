import axiosInstance from "./axiosConfig";

const base = "/student-cards";
const unwrap = ({ data }) => data.data ?? data;

export const studentCardApi = {
  getStudents: (params) => axiosInstance.get(`${base}/students`, { params }).then(unwrap),
  create: (body) => axiosInstance.post(base, body).then(unwrap),
  updateStatus: (id, status) => axiosInstance.patch(`${base}/${id}`, { status }).then(unwrap),
  delete: (id) => axiosInstance.delete(`${base}/${id}`).then(unwrap),
};
