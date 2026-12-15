import * as THREE from 'three';

export type TimeOfDay4D = 'dawn' | 'day' | 'sunset' | 'night';
export type WeatherMode4D = 'clear' | 'meteor_data';

export type CameraPreset5D =
  | 'city_overview'
  | 'hq_closeup'
  | 'executives'
  | 'departments'
  | 'marina'
  | 'cinema_tour';

export interface RoomZoneSpec {
  code: string;
  shortName: string;
  roleTitle: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  roomW: number;
  roomD: number;
  hexColor: string;
  isExecutive: boolean;
  cameraOffset: [number, number, number];
}

/**
 * Tọa độ chuẩn cho 7 Khu vực Nghiệp vụ bên trong Tổ hợp Trụ sở Kính SmartTravel HQ
 */
export const HQ_ROOMS: Record<string, RoomZoneSpec> = {
  CEO: {
    code: 'CEO',
    shortName: 'Phòng Giám đốc (CEO)',
    roleTitle: 'Phạm Minh Dương',
    x: -5.6,
    y: 0.48,
    z: -8.2,
    rotY: 0,
    roomW: 8.6,
    roomD: 5.2,
    hexColor: '#DC2626',
    isExecutive: true,
    cameraOffset: [-5.6, 5.2, -1.2],
  },
  COO: {
    code: 'COO',
    shortName: 'Phòng Phó GĐ (COO)',
    roleTitle: 'Huỳnh Tuấn Anh',
    x: 5.6,
    y: 0.48,
    z: -8.2,
    rotY: 0,
    roomW: 8.6,
    roomD: 5.2,
    hexColor: '#4F46E5',
    isExecutive: true,
    cameraOffset: [5.6, 5.2, -1.2],
  },
  SALES: {
    code: 'SALES',
    shortName: 'Phòng Kinh doanh & Tour',
    roleTitle: 'AI Nguyễn Hải Đăng',
    x: -8.6,
    y: 0.04,
    z: -0.8,
    rotY: 0.35,
    roomW: 6.8,
    roomD: 5.4,
    hexColor: '#2563EB',
    isExecutive: false,
    cameraOffset: [-4.2, 5.4, 6.2],
  },
  MARKETING: {
    code: 'MARKETING',
    shortName: 'Studio Marketing',
    roleTitle: 'AI Trần Minh Thư',
    x: 8.6,
    y: 0.04,
    z: -0.8,
    rotY: -0.35,
    roomW: 6.8,
    roomD: 5.4,
    hexColor: '#DB2777',
    isExecutive: false,
    cameraOffset: [4.2, 5.4, 6.2],
  },
  OPS: {
    code: 'OPS',
    shortName: 'Trung tâm Điều hành',
    roleTitle: 'AI Lê Hoàng Nam',
    x: -7.8,
    y: 0.04,
    z: 5.2,
    rotY: 0.22,
    roomW: 6.4,
    roomD: 5.0,
    hexColor: '#EA580C',
    isExecutive: false,
    cameraOffset: [-4.5, 5.2, 12.2],
  },
  HR: {
    code: 'HR',
    shortName: 'Phòng Nhân sự & Nội quy',
    roleTitle: 'AI Vũ Thanh Hà',
    x: 0.0,
    y: 0.04,
    z: 4.5,
    rotY: 0,
    roomW: 6.6,
    roomD: 4.8,
    hexColor: '#059669',
    isExecutive: false,
    cameraOffset: [0, 5.2, 11.8],
  },
  FINANCE: {
    code: 'FINANCE',
    shortName: 'Phòng Tài chính & Két quỹ',
    roleTitle: 'AI Đặng Quốc Bảo',
    x: 7.8,
    y: 0.04,
    z: 5.2,
    rotY: -0.22,
    roomW: 6.4,
    roomD: 5.0,
    hexColor: '#D97706',
    isExecutive: false,
    cameraOffset: [4.5, 5.2, 12.2],
  },
};

export const DISCORD_TOWER_POS = new THREE.Vector3(12.8, 0, -8.5);
export const DISCORD_BEAM_TARGET = new THREE.Vector3(12.8, 5.4, -8.5);
export const COO_BEAM_ORIGIN = new THREE.Vector3(5.6, 2.0, -8.2);
export const CEO_COIN_ORIGIN = new THREE.Vector3(-5.6, 2.2, -8.2);

export const CAMERA_PRESETS_5D: Record<
  Exclude<CameraPreset5D, 'cinema_tour'>,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  city_overview: { pos: [-18, 25, 38], target: [2, 1.5, 4] },
  hq_closeup: { pos: [0, 17.5, 22.5], target: [0, 1.4, -0.8] },
  executives: { pos: [0, 6.8, -0.2], target: [0, 1.9, -8.0] },
  departments: { pos: [0, 12.5, 16.8], target: [0, 1.0, 2.8] },
  marina: { pos: [26, 12, 42], target: [6, 1.2, 24] },
};

/** Lộ trình các điểm neo cho chế độ Tour Bay Điện ảnh (Cinema Fly-Through) */
export const CINEMA_TOUR_WAYPOINTS: {
  pos: [number, number, number];
  target: [number, number, number];
}[] = [
  { pos: [-24, 20, 36], target: [0, 2.0, 4] },
  { pos: [22, 11, 35], target: [2, 1.8, 16] },
  { pos: [0, 7.5, 19], target: [0, 2.4, -2] },
  { pos: [-4, 6.2, -0.8], target: [-2, 2.0, -8.2] },
  { pos: [10, 9.5, 13.5], target: [0, 1.2, 2.5] },
  { pos: [16, 22, 32], target: [0, 1.8, 0] },
];
