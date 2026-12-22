/**
 * Versioned administrative division catalog for Local Education Discovery.
 * Supports future updates without hardcoding deprecated ward/district layouts.
 */

export interface AdminDivisionUnit {
  code: string;
  name: string;
  type: 'thanh-pho' | 'tinh';
  region: 'Bắc' | 'Trung' | 'Nam';
  sampleWardsOrAreas: string[];
  lat: number;
  lng: number;
}

export const ADMIN_DIVISIONS_VERSION = '2026.1-vn-ref';
export const ADMIN_DIVISIONS_EFFECTIVE_NOTE =
  'Danh mục địa giới hành chính có phiên bản (tham chiếu 2026). Vui lòng xác nhận địa chỉ cơ sở đào tạo trực tiếp trước khi di chuyển.';

export const ADMIN_DIVISIONS: AdminDivisionUnit[] = [
  {
    code: 'VN-SG',
    name: 'TP.HCM',
    type: 'thanh-pho',
    region: 'Nam',
    sampleWardsOrAreas: ['Phường Bến Nghé', 'Phường Sài Gòn', 'Phường An Phú', 'Phường Linh Trung', 'Phường Tân Phong', 'Phường Thảo Điền'],
    lat: 10.7769,
    lng: 106.7009,
  },
  {
    code: 'VN-HN',
    name: 'Hà Nội',
    type: 'thanh-pho',
    region: 'Bắc',
    sampleWardsOrAreas: ['Phường Bách Khoa', 'Phường Dịch Vọng Hậu', 'Phường Hàng Trống', 'Phường Trung Hòa', 'Phường Láng Hạ'],
    lat: 21.0285,
    lng: 105.8542,
  },
  {
    code: 'VN-DN',
    name: 'Đà Nẵng',
    type: 'thanh-pho',
    region: 'Trung',
    sampleWardsOrAreas: ['Phường Hải Châu', 'Phường Hòa Khánh Bắc', 'Phường Mỹ An', 'Phường Thạc Gián'],
    lat: 16.0544,
    lng: 108.2022,
  },
  {
    code: 'VN-CT',
    name: 'Cần Thơ',
    type: 'thanh-pho',
    region: 'Nam',
    sampleWardsOrAreas: ['Phường Xuân Khánh', 'Phường Ninh Kiều', 'Phường Hưng Lợi'],
    lat: 10.0452,
    lng: 105.7469,
  },
  {
    code: 'VN-HP',
    name: 'Hải Phòng',
    type: 'thanh-pho',
    region: 'Bắc',
    sampleWardsOrAreas: ['Phường Hồng Bàng', 'Phường Lạch Tray', 'Phường Ngô Quyền'],
    lat: 20.8449,
    lng: 106.6881,
  },
  {
    code: 'VN-BD',
    name: 'Bình Dương',
    type: 'tinh',
    region: 'Nam',
    sampleWardsOrAreas: ['Phường Thủ Dầu Một', 'Phường Dĩ An', 'Phường Lái Thiêu'],
    lat: 10.9804,
    lng: 106.6519,
  },
  {
    code: 'VN-DNA',
    name: 'Đồng Nai',
    type: 'tinh',
    region: 'Nam',
    sampleWardsOrAreas: ['Phường Tân Hiệp', 'Phường Trảng Dài', 'Phường Long Bình'],
    lat: 10.9574,
    lng: 106.8427,
  },
  {
    code: 'VN-KH',
    name: 'Khánh Hòa',
    type: 'tinh',
    region: 'Trung',
    sampleWardsOrAreas: ['Phường Lộc Thọ', 'Phường Vĩnh Hải', 'Phường Phước Long'],
    lat: 12.2388,
    lng: 109.1967,
  },
];
