// Sample data — verify ratings/addresses on Google Maps before sharing.
// `name` is the canonical string sent to the backend and shown in the leaderboard.

export const CLUSTERS = {
  "vincom-ba-trieu": {
    label: "Vincom Bà Triệu",
    coords: [105.8494, 21.0112],
    address: "191 Bà Triệu, Hai Bà Trưng, Hà Nội"
  },
  "vincom-times-city": {
    label: "Times City",
    coords: [105.8677, 20.9953],
    address: "458 Minh Khai, Hai Bà Trưng, Hà Nội"
  }
};

const BA_TRIEU = CLUSTERS["vincom-ba-trieu"];
const TIMES = CLUSTERS["vincom-times-city"];

export const VENUES = [
  {
    id: "lau-thai-mq", name: "Lẩu Thái MQ - Tạ Quang Bửu", category: "Lẩu", cluster: null,
    coords: [105.8478, 21.0003], rating: 4.4, reviews: 860, price: "150k - 220k/người",
    address: "Số 8 Tạ Quang Bửu, Bách Khoa, Hai Bà Trưng, Hà Nội",
    review: "Nước lẩu chua cay đậm vị, cả nhóm sinh viên ăn no nê mà vẫn rẻ."
  },
  {
    id: "bo-nhung-dam-555", name: "Bò Nhúng Dấm 555 - Trần Đại Nghĩa", category: "Lẩu", cluster: null,
    coords: [105.8446, 21.0001], rating: 4.5, reviews: 1240, price: "160k - 230k/người",
    address: "Số 55 Trần Đại Nghĩa, Bạch Mai, Hai Bà Trưng, Hà Nội",
    review: "Bò mềm, nước dấm thơm, ăn mùa đông thì hết sảy."
  },
  {
    id: "lau-ech-phong-o", name: "Lẩu Ếch Phong Ớ - Bạch Mai", category: "Lẩu", cluster: null,
    coords: [105.8515, 21.0045], rating: 4.3, reviews: 410, price: "170k - 250k/người",
    address: "Số 214 Bạch Mai, Hai Bà Trưng, Hà Nội",
    review: "Ếch non thịt ngọt, lẩu cay vừa phải, quán hơi đông tối cuối tuần."
  },
  {
    id: "nuong-nhang", name: "Nướng Nhắng - Đại Cồ Việt", category: "Nướng", cluster: null,
    coords: [105.8462, 21.0069], rating: 4.2, reviews: 530, price: "180k - 260k/người",
    address: "Số 112 Đại Cồ Việt, Hai Bà Trưng, Hà Nội",
    review: "Thịt nướng thơm lừng, ướp đậm đà, đi nhóm 5-6 người là vừa."
  },
  {
    id: "bo-nuong-xuan-xuan", name: "Bò Nướng Xuân Xuân - Lê Thanh Nghị", category: "Nướng", cluster: null,
    coords: [105.8490, 21.0027], rating: 4.6, reviews: 1980, price: "190k - 280k/người",
    address: "Số 21 Lê Thanh Nghị, Bách Khoa, Hai Bà Trưng, Hà Nội",
    review: "Bò nướng tảng mềm tan, nhân viên nhiệt tình, nên đặt bàn trước."
  },
  {
    id: "lau-nam-gia-khanh", name: "Lẩu Nấm Gia Khánh - Trần Đại Nghĩa", category: "Lẩu", cluster: null,
    coords: [105.8448, 20.9978], rating: 4.4, reviews: 720, price: "150k - 210k/người",
    address: "Số 97 Trần Đại Nghĩa, Bạch Mai, Hai Bà Trưng, Hà Nội",
    review: "Nước dùng ngọt thanh từ nấm, rất hợp ngày trời lạnh."
  },
  {
    id: "kichi-kichi-ba-trieu", name: "Kichi-Kichi - Vincom Bà Triệu", category: "Lẩu", cluster: "vincom-ba-trieu",
    coords: BA_TRIEU.coords, rating: 4.3, reviews: 1650, price: "200k - 320k/người",
    address: "Tầng 5, Vincom Center, 191 Bà Triệu, Hai Bà Trưng, Hà Nội",
    review: "Băng chuyền lẩu đủ món, không gian sạch sẽ, hợp đi nhóm bạn."
  },
  {
    id: "gogi-house-ba-trieu", name: "Gogi House - Vincom Bà Triệu", category: "Nướng", cluster: "vincom-ba-trieu",
    coords: BA_TRIEU.coords, rating: 4.5, reviews: 1890, price: "250k - 400k/người",
    address: "Tầng 5, Vincom Center, 191 Bà Triệu, Hai Bà Trưng, Hà Nội",
    review: "Thịt nướng Hàn Quốc ngon, ướp vừa miệng, phục vụ nhanh."
  },
  {
    id: "manwah-ba-trieu", name: "Manwah Taiwanese Hotpot - Vincom Bà Triệu", category: "Lẩu", cluster: "vincom-ba-trieu",
    coords: BA_TRIEU.coords, rating: 4.4, reviews: 1320, price: "280k - 450k/người",
    address: "Tầng 5, Vincom Center, 191 Bà Triệu, Hai Bà Trưng, Hà Nội",
    review: "Nước lẩu Đài Loan thanh nhẹ, có trà sữa và kem miễn phí."
  },
  {
    id: "king-bbq-ba-trieu", name: "King BBQ - Vincom Bà Triệu", category: "Nướng", cluster: "vincom-ba-trieu",
    coords: BA_TRIEU.coords, rating: 4.2, reviews: 980, price: "250k - 380k/người",
    address: "Tầng 5, Vincom Center, 191 Bà Triệu, Hai Bà Trưng, Hà Nội",
    review: "Buffet nướng đa dạng, hút khói tốt nên ăn xong không bị ám mùi."
  },
  {
    id: "hotpot-story-times-city", name: "Hotpot Story - Times City", category: "Lẩu", cluster: "vincom-times-city",
    coords: TIMES.coords, rating: 4.3, reviews: 760, price: "220k - 350k/người",
    address: "Tầng B1, Vincom Mega Mall Times City, 458 Minh Khai, Hai Bà Trưng, Hà Nội",
    review: "Nhiều loại nước lẩu để chọn, topping tươi, bàn rộng thoải mái."
  },
  {
    id: "yakimono-times-city", name: "Yakimono - Times City", category: "Nướng", cluster: "vincom-times-city",
    coords: TIMES.coords, rating: 4.4, reviews: 640, price: "230k - 360k/người",
    address: "Tầng 3, Vincom Mega Mall Times City, 458 Minh Khai, Hai Bà Trưng, Hà Nội",
    review: "Nướng Nhật thơm, thịt bò thái mỏng ăn rất cuốn."
  }
];

// Display helpers: "Brand - Location" -> "Brand" / "Brand — Location".
export const brandOf = (name) => name.split(' - ')[0];
export const prettyName = (name) => name.replace(' - ', ' — ');
