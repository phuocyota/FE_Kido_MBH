// Dữ liệu giả cho các trang /review (chỉ xem giao diện, không gọi API)
import banhMi from "../../assets/banhmi.jpg";
import suaChua from "../../assets/sua_chua_nho.jpg";
import traChanh from "../../assets/trachanh.jpg";

export const MOCK_STUDENT = {
  id: "HS001",
  name: "Nguyễn Văn An",
  school: "Kido School",
  class: "5A",
  balance: 85000,
  debtLimit: 50000,
  avatar: "https://i.pravatar.cc/150?img=12",
};

export const MOCK_CATEGORIES = [
  {
    name: "Đồ ăn",
    products: [
      { id: 1, name: "Bánh mì thịt", price: 20000, unit: "ổ", image: banhMi },
      { id: 2, name: "Xôi gà", price: 25000, unit: "hộp" },
      { id: 3, name: "Cơm chiên", price: 30000, unit: "đĩa" },
      { id: 4, name: "Mì xào bò", price: 35000, unit: "đĩa" },
      { id: 5, name: "Bánh bao", price: 15000, unit: "cái" },
    ],
  },
  {
    name: "Đồ uống",
    products: [
      { id: 6, name: "Sữa tươi", price: 10000, unit: "hộp" },
      { id: 7, name: "Trà đào", price: 18000, unit: "ly", image: traChanh },
      { id: 8, name: "Nước cam", price: 20000, unit: "ly" },
    ],
  },
  {
    name: "Ăn vặt",
    products: [
      { id: 9, name: "Bánh flan", price: 12000, unit: "hũ" },
      { id: 10, name: "Sữa chua", price: 10000, unit: "hũ", image: suaChua },
    ],
  },
];

const minutesAgo = (m) => Date.now() - m * 60 * 1000;

export const MOCK_ORDERS = [
  {
    id: 101, orderKey: "o101", status: "cash", studentId: "HS001",
    studentName: "Nguyễn Văn An", pickupType: "Lấy liền", createdAt: minutesAgo(2),
    items: [
      { id: 1, name: "Bánh mì thịt", qty: 1, price: 20000, note: "Không hành" },
      { id: 6, name: "Sữa tươi", qty: 2, price: 10000 },
    ],
  },
  {
    id: 102, orderKey: "o102", status: "cash", studentId: "HS002",
    studentName: "Trần Thị Bình", pickupType: "Ra chơi lấy", createdAt: minutesAgo(5),
    items: [{ id: 3, name: "Cơm chiên", qty: 1, price: 30000 }],
  },
  {
    id: 103, orderKey: "o103", status: "pending", studentId: "HS003",
    studentName: "Lê Minh Châu", pickupType: "Lấy liền", createdAt: minutesAgo(8),
    items: [
      { id: 4, name: "Mì xào bò", qty: 1, price: 35000, note: "Ít cay" },
      { id: 7, name: "Trà đào", qty: 1, price: 18000 },
    ],
  },
  {
    id: 104, orderKey: "o104", status: "pending", studentId: "HS004",
    studentName: "Phạm Gia Huy", pickupType: "Ra về lấy", createdAt: minutesAgo(20),
    items: [{ id: 2, name: "Xôi gà", qty: 2, price: 25000 }],
  },
  {
    id: 105, orderKey: "o105", status: "done", studentId: "HS005",
    studentName: "Võ Ngọc Diệp", pickupType: "Ra chơi lấy", createdAt: minutesAgo(25),
    items: [
      { id: 9, name: "Bánh flan", qty: 2, price: 12000 },
      { id: 10, name: "Sữa chua", qty: 1, price: 10000 },
    ],
  },
].map((o) => ({ ...o, total: o.items.reduce((s, i) => s + i.price * i.qty, 0) }));
