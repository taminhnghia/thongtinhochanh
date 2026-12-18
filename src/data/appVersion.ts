export interface ReleaseNote {
  version: string;
  date: string;
  summary: string;
}

export const APP_VERSION = 'v2.7.0';
export const APP_RELEASE_DATE = '17/12/2026';

export const APP_CHANGELOG: ReleaseNote[] = [
  {
    version: 'v2.7.0',
    date: '17/12/2026',
    summary: 'Ra mắt Cổng Gian hàng Trường (tự quản lý hồ sơ trường, đăng/sửa/nhân bản khóa học, phản hồi học viên, mã nhúng & QR) và nâng cấp tương tác Theo dõi trường, Đặt lịch tham quan 1-1, Hỏi đáp trực tiếp.',
  },
  {
    version: 'v2.6.3',
    date: '17/12/2026',
    summary: 'Mở cấu hình allowedHosts trong Vite và thêm vercel.json để chạy ổn định trên Vercel Production & Preview.',
  },
  {
    version: 'v2.6.2',
    date: '17/12/2026',
    summary: 'Tăng kích thước logo và cân chỉnh tỷ lệ hài hòa với tên thương hiệu ở đầu và chân trang.',
  },
  {
    version: 'v2.6.1',
    date: '17/12/2026',
    summary: 'Giữ sạch logo trang chủ, chỉ hiển thị số phiên bản dưới tên tài khoản đăng nhập và ở chân trang.',
  },
  {
    version: 'v2.6.0',
    date: '17/12/2026',
    summary: 'Bổ sung hệ thống hiển thị phiên bản, bộ nhận diện thương hiệu (Logo, Avatar, Thumbnail 16:9, App Icon, Favicon SVG).',
  },
  {
    version: 'v2.5.0',
    date: '17/12/2026',
    summary: 'Tinh gọn giao diện trang chủ, gom cụm Khám phá theo tab, phân trang bảng khóa học và tối ưu kết nối Firestore.',
  },
  {
    version: 'v2.4.0',
    date: '17/12/2026',
    summary: 'Ra mắt Sự kiện & Phòng dạy trực tuyến Live Studio, bộ công cụ học viên & bộ tăng trưởng tuyển sinh cho trường.',
  },
  {
    version: 'v2.3.0',
    date: '17/12/2026',
    summary: 'Chế độ tìm kiếm tập trung, phối 3 màu sáng–xanh navy–đỏ, Lộ trình chuyển nghề theo lương và Kho kiến thức.',
  },
];
