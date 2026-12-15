import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { AgentInfo, AgentStatus, UserRole } from '../../../types/erp';
import { HQ_ROOMS } from './sceneConstants';

export interface MainAgentPodRig {
  code: string;
  isExecutive: boolean;
  baseColor: THREE.Color;
  worldDeskPos: THREE.Vector3;
  characterRoot: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  eyeMat: THREE.MeshStandardMaterial;
  screenMat: THREE.MeshStandardMaterial;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  beaconGroup: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  badgeContainerEl: HTMLDivElement;
  labelStatusEl: HTMLSpanElement;
  labelProgressFillEl: HTMLDivElement;
  labelPctEl: HTMLSpanElement;
  labelNameEl: HTMLDivElement;
  speechBubbleEl: HTMLDivElement;
  lastSpeechKey: string;
}

export interface TourBusRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  laneZ: number;
  dir: number;
  speed: number;
  stopsAtPlaza: boolean;
  phaseOffset: number;
}

export interface CarRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  laneZ: number;
  dir: number;
  speed: number;
}

export interface PedestrianRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  baseX: number;
  baseZ: number;
  rangeX: number;
  speed: number;
  phase: number;
  bubbleEl: HTMLDivElement;
  quote: string;
}

export interface YachtRig {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  rangeX: number;
  speed: number;
  phase: number;
}

export interface AgentsAndVehiclesRig {
  agentPods: Record<string, MainAgentPodRig>;
  assistants: THREE.Group[];
  buses: TourBusRig[];
  cars: CarRig[];
  pedestrians: PedestrianRig[];
  yachts: YachtRig[];
  airplaneGroup: THREE.Group;
  vehicleHeadlightMat: THREE.MeshStandardMaterial;
  clickableAgentMeshes: THREE.Object3D[];
  disposableTextures: THREE.Texture[];
  setLabelsVisible: (visible: boolean) => void;
  updateEntities: (
    t: number,
    dt: number,
    agents: AgentInfo[],
    activeRole: UserRole,
    isNightMode: boolean
  ) => { anyBusy: boolean; anyCompleted: boolean };
}

const TOURIST_QUOTES = [
  '🏖️ Đặt tour Đà Nẵng 4★!',
  '⭐ Dịch vụ SmartTravel 5 sao!',
  '🤝 Chốt đoàn MICE 40 khách!',
  '🛥️ Du thuyền Phú Quốc tuyệt quá!',
  '✈️ Bay thẳng nghỉ dưỡng cuối tuần!',
  '🎒 Lịch trình AI tư vấn siêu nhanh!',
];

function createBusSideTexture(primaryHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 512, 128);

  // Dải cửa kính panorama tối màu
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(24, 14, 464, 52);

  // Dải sọc năng động
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(0, 72, 512, 10);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px "Be Vietnam Pro", Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SMARTTRAVEL VIP 45 SEATS', 256, 112);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildStylizedHuman(
  suitColor: number,
  accentColor: THREE.Color,
  scale = 1
): {
  root: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  eyeMat: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.19, 0.56, 16),
    new THREE.MeshStandardMaterial({ color: suitColor, roughness: 0.38, metalness: 0.12 })
  );
  torso.position.y = 0.28;
  torso.castShadow = true;
  root.add(torso);

  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.25, 0.05),
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.7,
    })
  );
  badge.position.set(0, 0.31, 0.2);
  root.add(badge);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.74, 0);
  root.add(headGroup);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 18, 18),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 })
  );
  head.castShadow = true;
  headGroup.add(head);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.11, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.15, metalness: 0.8 })
  );
  visor.position.set(0, 0.01, 0.15);
  headGroup.add(visor);

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.5,
  });
  [-0.075, 0.075].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
    eye.position.set(ex, 0.01, 0.215);
    headGroup.add(eye);
  });

  const armMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.4 });
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.27, 0.48, 0.02);
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.046, 0.42, 10), armMat);
  lArm.position.set(0, -0.14, 0.15);
  lArm.rotation.x = Math.PI / 3;
  leftArmPivot.add(lArm);
  root.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.27, 0.48, 0.02);
  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.046, 0.42, 10), armMat);
  rArm.position.set(0, -0.14, 0.15);
  rArm.rotation.x = Math.PI / 3;
  rightArmPivot.add(rArm);
  root.add(rightArmPivot);

  return { root, headGroup, leftArmPivot, rightArmPivot, eyeMat };
}

export function buildAgentsAndVehicles(
  scene: THREE.Scene,
  onSelectUnit: (code: string) => void
): AgentsAndVehiclesRig {
  const disposableTextures: THREE.Texture[] = [];
  const clickableAgentMeshes: THREE.Object3D[] = [];
  const agentPods: Record<string, MainAgentPodRig> = {};
  const assistants: THREE.Group[] = [];

  const vehicleHeadlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.35,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.9,
  });

  // 1. Dựng 7 Cụm Bàn & Nhân vật Chính (CEO, COO và 5 AI Department Leads) + Bong bóng thoại
  Object.values(HQ_ROOMS).forEach((spec) => {
    const baseColor = new THREE.Color(spec.hexColor);
    const podGroup = new THREE.Group();
    podGroup.position.set(spec.x, spec.y, spec.z);
    podGroup.rotation.y = spec.rotY;
    scene.add(podGroup);

    // Vòng năng lượng 3D xoay quanh cụm bàn chính
    const ringMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.68,
    });
    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(spec.isExecutive ? 2.1 : 1.7, 0.045, 10, 44),
      ringMat
    );
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.04;
    podGroup.add(ringMesh);

    const deskW = spec.isExecutive ? 2.55 : 1.95;
    const deskD = spec.isExecutive ? 1.05 : 0.88;
    const deskY = 0.76;
    const deskZ = spec.isExecutive ? 0.35 : -0.15;

    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(deskW, 0.08, deskD),
      new THREE.MeshStandardMaterial({
        color: spec.isExecutive ? 0x3b1d0e : 0xffffff,
        roughness: 0.32,
      })
    );
    deskTop.position.set(0, deskY, deskZ);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    podGroup.add(deskTop);

    const frontStrip = new THREE.Mesh(
      new THREE.BoxGeometry(deskW * 0.9, 0.18, 0.05),
      new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: 0.4,
      })
    );
    frontStrip.position.set(
      0,
      deskY - 0.12,
      spec.isExecutive ? deskZ + deskD / 2 : deskZ - deskD / 2
    );
    podGroup.add(frontStrip);

    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55 });
    [-deskW / 2 + 0.14, deskW / 2 - 0.14].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, deskY, deskD * 0.8), legMat);
      leg.position.set(lx, deskY / 2, deskZ);
      podGroup.add(leg);
    });

    // Màn hình đôi / Ultrawide
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: baseColor,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    });
    const bezelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });

    if (spec.isExecutive) {
      [-0.48, 0.48].forEach((mx, idx) => {
        const mg = new THREE.Group();
        mg.position.set(mx, deskY + 0.34, deskZ + 0.12);
        mg.rotation.y = idx === 0 ? 0.18 : -0.18;
        const bz = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.045), bezelMat);
        const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.42), screenMat);
        sc.position.z = -0.025;
        sc.rotation.y = Math.PI;
        mg.add(bz, sc);
        podGroup.add(mg);
      });
    } else {
      const mg = new THREE.Group();
      mg.position.set(0, deskY + 0.34, deskZ - 0.12);
      const bz = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.54, 0.045), bezelMat);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.47), screenMat);
      sc.position.z = 0.026;
      mg.add(bz, sc);
      podGroup.add(mg);
    }

    // Ghế & Nhân vật Chính
    const charZ = spec.isExecutive ? deskZ - 0.68 : deskZ + 0.68;
    const charRotY = spec.isExecutive ? 0 : Math.PI;

    const chair = new THREE.Group();
    chair.position.set(0, 0, charZ);
    chair.rotation.y = charRotY;
    const chairMat = new THREE.MeshStandardMaterial({
      color: spec.isExecutive ? 0x1e1b4b : 0x334155,
      roughness: 0.5,
    });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.54), chairMat);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, spec.isExecutive ? 0.85 : 0.65, 0.09),
      chairMat
    );
    back.position.set(0, spec.isExecutive ? 0.88 : 0.78, -0.24);
    chair.add(seat, back);
    podGroup.add(chair);

    const human = buildStylizedHuman(spec.isExecutive ? 0x0f172a : 0xf8fafc, baseColor, 1.0);
    human.root.position.set(0, 0.52, charZ);
    human.root.rotation.y = charRotY;
    podGroup.add(human.root);

    // Đèn vàng chờ duyệt SLA
    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(0, 2.1, 0);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.7,
    });
    beaconGroup.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), beaconMat));
    beaconGroup.visible = false;
    podGroup.add(beaconGroup);

    // Hitbox click chuột Raycasting
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 2.4, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 1.2;
    hitMesh.userData = { agentCode: spec.code };
    podGroup.add(hitMesh);
    clickableAgentMeshes.push(hitMesh);

    // Nhãn Glass-Badge Tiếng Việt gọn sắc nét + Bong bóng thoại trực tiếp trên đầu nhân vật
    const wrapperEl = document.createElement('div');
    wrapperEl.className = 'flex flex-col items-center pointer-events-none';

    const speechBubbleEl = document.createElement('div');
    speechBubbleEl.style.display = 'none';
    speechBubbleEl.className =
      'mb-1.5 max-w-[205px] rounded-xl border border-sky-300/60 bg-white/95 px-2.5 py-1 text-center text-[10px] font-bold text-slate-900 shadow-lg';
    wrapperEl.appendChild(speechBubbleEl);

    const badgeContainerEl = document.createElement('div');
    badgeContainerEl.style.pointerEvents = 'auto';
    badgeContainerEl.style.cursor = 'pointer';
    badgeContainerEl.className =
      'select-none rounded-xl border border-white/25 bg-slate-950/85 px-2.5 py-1.5 text-white shadow-xl backdrop-blur-md transition-transform hover:scale-105';
    badgeContainerEl.style.minWidth = '148px';
    badgeContainerEl.onclick = (ev) => {
      ev.stopPropagation();
      onSelectUnit(spec.code);
    };

    const row1 = document.createElement('div');
    row1.className = 'flex items-center justify-between gap-1.5';

    const deptPill = document.createElement('span');
    deptPill.className = 'rounded px-1.5 py-0.5 text-[9.5px] font-extrabold text-white';
    deptPill.style.backgroundColor = spec.hexColor;
    deptPill.textContent = spec.shortName;

    const statusPill = document.createElement('span');
    statusPill.className = 'rounded-full px-1.5 py-0.5 text-[9px] font-bold';
    statusPill.textContent = 'Sẵn sàng';

    row1.append(deptPill, statusPill);
    badgeContainerEl.appendChild(row1);

    const nameEl = document.createElement('div');
    nameEl.className = 'mt-0.5 truncate text-[10.5px] font-bold text-slate-100';
    nameEl.textContent = spec.roleTitle;
    badgeContainerEl.appendChild(nameEl);

    const progRow = document.createElement('div');
    progRow.className = 'mt-1 flex items-center gap-1.5';
    if (spec.isExecutive) progRow.style.display = 'none';

    const track = document.createElement('div');
    track.className = 'h-1.5 flex-1 overflow-hidden rounded-full bg-slate-700';
    const fill = document.createElement('div');
    fill.className = 'h-full rounded-full transition-all duration-300';
    fill.style.width = '6%';
    fill.style.backgroundColor = spec.hexColor;
    track.appendChild(fill);

    const pct = document.createElement('span');
    pct.className = 'text-[9px] font-extrabold tabular-nums text-slate-300';
    pct.textContent = '0%';

    progRow.append(track, pct);
    badgeContainerEl.appendChild(progRow);
    wrapperEl.appendChild(badgeContainerEl);

    const cssLabel = new CSS2DObject(wrapperEl);
    cssLabel.position.set(0, spec.isExecutive ? 2.48 : 2.38, 0);
    podGroup.add(cssLabel);

    agentPods[spec.code] = {
      code: spec.code,
      isExecutive: spec.isExecutive,
      baseColor,
      worldDeskPos: new THREE.Vector3(spec.x, spec.y + 1.35, spec.z),
      characterRoot: human.root,
      headGroup: human.headGroup,
      leftArmPivot: human.leftArmPivot,
      rightArmPivot: human.rightArmPivot,
      eyeMat: human.eyeMat,
      screenMat,
      ringMesh,
      ringMat,
      beaconGroup,
      beaconMat,
      badgeContainerEl,
      labelStatusEl: statusPill,
      labelProgressFillEl: fill,
      labelPctEl: pct,
      labelNameEl: nameEl,
      speechBubbleEl,
      lastSpeechKey: '',
    };
  });

  // 2. Nhân sự Phụ trợ trong các Phòng ban & Lễ tân Sảnh (Tạo không khí công ty đông đúc thật)
  const assistantCoords: [number, number, number, string][] = [
    [-10.4, 0.04, 0.4, '#2563EB'], // Sales Assistant 1
    [-7.0, 0.04, 1.0, '#2563EB'], // Sales Assistant 2
    [10.2, 0.04, 0.5, '#DB2777'], // Marketing Cameraman
    [-9.5, 0.04, 6.1, '#EA580C'], // Ops Dispatcher
    [-1.7, 0.04, 5.4, '#059669'], // HR Recruiter
    [0, 0.02, 9.0, '#1e3a8a'], // Front Lobby Receptionist
  ];
  assistantCoords.forEach(([ax, ay, az, hex]) => {
    const helper = buildStylizedHuman(0xe2e8f0, new THREE.Color(hex), 0.88);
    helper.root.position.set(ax, ay + 0.42, az);
    scene.add(helper.root);
    assistants.push(helper.root);
  });

  // 3. Phương tiện Giao thông: 3 Xe Buýt Du lịch SmartTravel 45 chỗ + 8 Xe Con / Taxi
  const buses: TourBusRig[] = [];
  const busConfigs = [
    { x: -35, laneZ: 16.5, dir: 1, speed: 5.4, color: '#2563eb', stops: true, phase: 0 },
    { x: 28, laneZ: 19.9, dir: -1, speed: 6.2, color: '#ea580c', stops: false, phase: 2.2 },
    { x: -68, laneZ: 16.5, dir: 1, speed: 5.8, color: '#0284c7', stops: false, phase: 4.5 },
  ];

  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.24, 14);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });

  busConfigs.forEach((bc) => {
    const bg = new THREE.Group();
    bg.position.set(bc.x, 0.05, bc.laneZ);
    if (bc.dir < 0) bg.rotation.y = Math.PI;

    const sideTex = createBusSideTexture(bc.color);
    disposableTextures.push(sideTex);

    const bodyMats = [
      new THREE.MeshStandardMaterial({ color: bc.color, roughness: 0.3 }), // +x front
      new THREE.MeshStandardMaterial({ color: bc.color, roughness: 0.3 }), // -x rear
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }), // top
      new THREE.MeshStandardMaterial({ color: 0x1e293b }), // bottom
      new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.28 }), // side 1
      new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.28 }), // side 2
    ];

    const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.85, 1.95), bodyMats);
    body.position.y = 1.18;
    body.castShadow = true;
    bg.add(body);

    const windshield = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.85 })
    );
    windshield.position.set(2.82, 1.35, 0);
    windshield.rotation.y = Math.PI / 2;
    bg.add(windshield);

    // Đèn pha bật sáng về đêm
    [-0.68, 0.68].forEach((hz) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.32), vehicleHeadlightMat);
      hl.position.set(2.81, 0.68, hz);
      bg.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.28), taillightMat);
      tl.position.set(-2.81, 0.72, hz);
      bg.add(tl);
    });

    const wheels: THREE.Mesh[] = [];
    [
      [-1.75, 0.96],
      [-1.75, -0.96],
      [1.75, 0.96],
      [1.75, -0.96],
    ].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.38, wz);
      bg.add(w);
      wheels.push(w);
    });

    scene.add(bg);
    buses.push({
      group: bg,
      wheels,
      laneZ: bc.laneZ,
      dir: bc.dir,
      speed: bc.speed,
      stopsAtPlaza: bc.stops,
      phaseOffset: bc.phase,
    });
  });

  // 8 Xe Ô tô con & Taxi hai chiều trên đại lộ
  const cars: CarRig[] = [];
  const carColors = [0xfacc15, 0xffffff, 0xef4444, 0x38bdf8, 0xfacc15, 0x10b981, 0xe2e8f0, 0xf97316];
  const carWheelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.18, 12);
  carWheelGeo.rotateX(Math.PI / 2);

  carColors.forEach((cHex, idx) => {
    const dir = idx % 2 === 0 ? 1 : -1;
    const laneZ = dir > 0 ? 16.6 : 19.8;
    const cg = new THREE.Group();
    cg.position.set(-75 + idx * 21, 0.05, laneZ);
    if (dir < 0) cg.rotation.y = Math.PI;

    const cMat = new THREE.MeshStandardMaterial({
      color: cHex,
      roughness: 0.28,
      metalness: 0.25,
    });
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.58, 1.38), cMat);
    lower.position.y = 0.52;
    lower.castShadow = true;
    cg.add(lower);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.48, 1.22),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.7 })
    );
    cabin.position.set(-0.1, 1.02, 0);
    cg.add(cabin);

    [-0.48, 0.48].forEach((hz) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.22), vehicleHeadlightMat);
      hl.position.set(1.36, 0.52, hz);
      cg.add(hl);
    });

    const wheels: THREE.Mesh[] = [];
    [
      [-0.85, 0.68],
      [-0.85, -0.68],
      [0.85, 0.68],
      [0.85, -0.68],
    ].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(carWheelGeo, wheelMat);
      w.position.set(wx, 0.26, wz);
      cg.add(w);
      wheels.push(w);
    });

    scene.add(cg);
    cars.push({
      group: cg,
      wheels,
      laneZ,
      dir,
      speed: 8.2 + (idx % 3) * 1.4,
    });
  });

  // 4. Hai Du Thuyền Du lịch SmartTravel Marina lướt nhẹ trên Vịnh Biển
  const yachts: YachtRig[] = [];
  [
    { x: -12, z: 42, range: 26, speed: 0.28, phase: 0 },
    { x: 24, z: 50, range: 22, speed: 0.22, phase: 2.1 },
  ].forEach((yc) => {
    const yg = new THREE.Group();
    yg.position.set(yc.x, -0.32, yc.z);

    const hull = new THREE.Mesh(
      new THREE.ConeGeometry(1.6, 7.2, 4),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 })
    );
    hull.rotation.z = -Math.PI / 2;
    hull.rotation.x = Math.PI / 4;
    hull.scale.set(0.55, 1, 0.85);
    hull.castShadow = true;
    yg.add(hull);

    const deck1 = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.85, 1.85),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    deck1.position.set(-0.3, 0.72, 0);
    yg.add(deck1);

    const bridgeGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.55, 1.55),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
        roughness: 0.15,
      })
    );
    bridgeGlass.position.set(0.1, 1.32, 0);
    yg.add(bridgeGlass);

    scene.add(yg);
    yachts.push({
      group: yg,
      baseX: yc.x,
      baseZ: yc.z,
      rangeX: yc.range,
      speed: yc.speed,
      phase: yc.phase,
    });
  });

  // 5. Máy bay Thương mại SmartTravel bay vòng cung trên bầu trời cao + Vệt khói trắng mờ
  const airplaneGroup = new THREE.Group();
  airplaneGroup.position.set(0, 31, -20);

  const fuselage = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.38, 6.2, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 })
  );
  fuselage.rotation.z = Math.PI / 2;
  airplaneGroup.add(fuselage);

  const wings = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.08, 6.4),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 })
  );
  wings.position.set(0.2, 0, 0);
  airplaneGroup.add(wings);

  const tailFin = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.35, 0.1),
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: 0xea580c,
      emissiveIntensity: 0.4,
    })
  );
  tailFin.position.set(-2.6, 0.7, 0);
  airplaneGroup.add(tailFin);

  // Vệt khói trắng mờ phía sau 2 cánh máy bay
  const contrailMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.35,
  });
  [-1.6, 1.6].forEach((cz) => {
    const trail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 9.5, 8), contrailMat);
    trail.rotation.z = -Math.PI / 2;
    trail.position.set(-7.2, -0.05, cz);
    airplaneGroup.add(trail);
  });
  scene.add(airplaneGroup);

  // 6. Khách Du lịch & Nhân sự Dạo quanh Sảnh, Vỉa hè & Bến Du Thuyền (14 nhân vật + Bong bóng thoại mini)
  const pedestrians: PedestrianRig[] = [];
  const shirtPalette = [0x38bdf8, 0xf472b6, 0xfbbf24, 0x34d399, 0xa78bfa, 0xfb7185, 0x60a5fa];
  const pedLocations: [number, number, number][] = [
    [-6, 10.6, 4.5],
    [5, 10.8, 4.5],
    [-16, 13.4, 8.0],
    [18, 13.3, 8.0],
    [-26, 23.1, 9.0],
    [-8, 23.2, 7.5],
    [6, 23.0, 6.0],
    [24, 23.3, 8.5],
    [14, 30.5, 2.2],
    [13.5, 35.5, 3.0],
    [-16, 2.0, 4.0],
    [16, 3.0, 4.0],
    [-3.5, 12.6, 3.2],
    [3.5, 12.5, 3.2],
  ];

  pedLocations.forEach(([px, pz, range], idx) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0.08, pz);

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.13, 0.44, 10),
      new THREE.MeshStandardMaterial({ color: shirtPalette[idx % shirtPalette.length] })
    );
    body.position.y = 0.54;
    body.castShadow = true;
    pg.add(body);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfde68a })
    );
    head.position.y = 0.9;
    pg.add(head);

    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.36, 8), legMat);
    leftLeg.position.set(-0.06, 0.2, 0);
    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.36, 8), legMat);
    rightLeg.position.set(0.06, 0.2, 0);
    pg.add(leftLeg, rightLeg);

    // Bong bóng thoại mini cho 6 du khách tiêu biểu trước sảnh & bến du thuyền
    const bubbleEl = document.createElement('div');
    bubbleEl.style.display = 'none';
    bubbleEl.className =
      'pointer-events-none whitespace-nowrap rounded-full border border-amber-300/80 bg-slate-900/90 px-2 py-0.5 text-[9px] font-bold text-amber-200 shadow-md';
    const quote = TOURIST_QUOTES[idx % TOURIST_QUOTES.length];
    bubbleEl.textContent = quote;

    if (idx < 6) {
      const bObj = new CSS2DObject(bubbleEl);
      bObj.position.set(0, 1.32, 0);
      pg.add(bObj);
    }

    scene.add(pg);
    pedestrians.push({
      group: pg,
      leftLeg,
      rightLeg,
      baseX: px,
      baseZ: pz,
      rangeX: range,
      speed: 0.55 + (idx % 4) * 0.16,
      phase: idx * 1.1,
      bubbleEl,
      quote,
    });
  });

  const setLabelsVisible = (visible: boolean) => {
    Object.values(agentPods).forEach((pod) => {
      pod.badgeContainerEl.style.display = visible ? 'block' : 'none';
    });
  };

  const updateEntities = (
    t: number,
    dt: number,
    agents: AgentInfo[],
    activeRole: UserRole,
    isNightMode: boolean
  ) => {
    vehicleHeadlightMat.emissiveIntensity = isNightMode ? 2.6 : 0.35;

    // Cập nhật Xe Buýt Du lịch 45 chỗ (Xe số 0 dừng đón khách định kỳ trước Sảnh Đón Khách HQ!)
    buses.forEach((bus) => {
      let currentSpeed = bus.speed;
      if (bus.stopsAtPlaza && Math.abs(bus.group.position.x) < 2.2) {
        const cycle = (t + bus.phaseOffset) % 14;
        if (cycle < 4.5) {
          currentSpeed = 0; // Đang dừng đón đoàn khách du lịch tại vịnh đỗ xe trước Cổng chào
          bus.group.position.z = THREE.MathUtils.lerp(bus.group.position.z, 13.3, 0.06);
        } else {
          bus.group.position.z = THREE.MathUtils.lerp(bus.group.position.z, bus.laneZ, 0.05);
        }
      }

      bus.group.position.x += bus.dir * currentSpeed * dt;
      if (bus.dir > 0 && bus.group.position.x > 88) bus.group.position.x = -88;
      if (bus.dir < 0 && bus.group.position.x < -88) bus.group.position.x = 88;

      if (currentSpeed > 0.1) {
        bus.wheels.forEach((w) => {
          w.rotation.z -= currentSpeed * dt * 1.8;
        });
      }
    });

    // Cập nhật Xe Con / Taxi
    cars.forEach((car) => {
      car.group.position.x += car.dir * car.speed * dt;
      if (car.dir > 0 && car.group.position.x > 88) car.group.position.x = -88;
      if (car.dir < 0 && car.group.position.x < -88) car.group.position.x = 88;
      car.wheels.forEach((w) => {
        w.rotation.z -= car.speed * dt * 2.4;
      });
    });

    // Cập nhật Du thuyền lướt trên Vịnh Biển
    yachts.forEach((y) => {
      const prevX = y.group.position.x;
      const nextX = y.baseX + Math.sin(t * y.speed + y.phase) * y.rangeX;
      y.group.position.x = nextX;
      y.group.position.y = -0.32 + Math.sin(t * 1.8 + y.phase) * 0.08;
      y.group.rotation.z = Math.sin(t * 1.4 + y.phase) * 0.03;
      y.group.rotation.y = nextX >= prevX ? 0 : Math.PI;
    });

    // Cập nhật Máy bay Thương mại bay vòng cung trên bầu trời
    const flyAngle = t * 0.16;
    const rx = 54;
    const rz = 34;
    const px = Math.cos(flyAngle) * rx;
    const pz = Math.sin(flyAngle) * rz - 8;
    const nextPx = Math.cos(flyAngle + 0.02) * rx;
    const nextPz = Math.sin(flyAngle + 0.02) * rz - 8;
    airplaneGroup.position.set(px, 31 + Math.sin(t * 0.6) * 1.2, pz);
    airplaneGroup.rotation.y = -Math.atan2(nextPz - pz, nextPx - px);
    airplaneGroup.rotation.x = 0.12; // Hơi nghiêng cánh khi lượn vòng cung

    // Cập nhật Khách du lịch đi bộ & Bong bóng thoại mini
    pedestrians.forEach((ped, idx) => {
      const prevX = ped.group.position.x;
      const nx = ped.baseX + Math.sin(t * ped.speed + ped.phase) * ped.rangeX;
      ped.group.position.x = nx;
      ped.group.rotation.y = nx >= prevX ? Math.PI / 2 : -Math.PI / 2;
      const stride = Math.sin(t * 7.5 + ped.phase) * 0.45;
      ped.leftLeg.rotation.x = stride;
      ped.rightLeg.rotation.x = -stride;

      if (idx < 6) {
        const showQuote = Math.sin(t * 0.65 + idx * 1.7) > 0.58;
        const targetDisplay = showQuote ? 'block' : 'none';
        if (ped.bubbleEl.style.display !== targetDisplay) {
          ped.bubbleEl.style.display = targetDisplay;
        }
      }
    });

    // Nhân viên phụ trợ nhún làm việc
    assistants.forEach((ast, idx) => {
      ast.position.y = 0.44 + Math.sin(t * 2.8 + idx) * 0.02;
    });

    // Cập nhật 7 Nhân vật Chính (CEO, COO & 5 AI Agents) + Bong bóng thoại AI
    let anyBusy = false;
    let anyCompleted = false;

    Object.values(agentPods).forEach((pod, idx) => {
      const info = agents.find((a) => a.code === pod.code);
      const status: AgentStatus = info?.status || 'READY';
      const progress = info?.progress ?? 0;

      if (info?.full_name && pod.labelNameEl.textContent !== info.full_name) {
        pod.labelNameEl.textContent = info.full_name;
      }

      const isExecActive = pod.isExecutive && pod.code === activeRole;
      let stText = 'Sẵn sàng';
      let stBg = '#475569';
      let stFg = '#f1f5f9';

      if (pod.isExecutive) {
        stText = isExecActive ? '● Đang chỉ huy' : 'Ban Giám đốc';
        stBg = isExecActive ? '#0f172a' : '#334155';
        stFg = isExecActive ? '#34d399' : '#f8fafc';
      } else if (status === 'PROCESSING') {
        stText = '⚡ Đang xử lý';
        stBg = '#1d4ed8';
        stFg = '#ffffff';
      } else if (status === 'PENDING_APPROVAL') {
        stText = '⏳ Chờ duyệt';
        stBg = '#d97706';
        stFg = '#ffffff';
      } else if (status === 'COMPLETED') {
        stText = '✓ Hoàn thành';
        stBg = '#059669';
        stFg = '#ffffff';
      }

      if (pod.labelStatusEl.textContent !== stText) {
        pod.labelStatusEl.textContent = stText;
        pod.labelStatusEl.style.backgroundColor = stBg;
        pod.labelStatusEl.style.color = stFg;
      }

      if (!pod.isExecutive) {
        const pctStr = `${progress}%`;
        if (pod.labelPctEl.textContent !== pctStr) {
          pod.labelPctEl.textContent = pctStr;
          pod.labelProgressFillEl.style.width = `${Math.max(6, progress)}%`;
          pod.labelProgressFillEl.style.backgroundColor =
            status === 'COMPLETED'
              ? '#10b981'
              : status === 'PENDING_APPROVAL'
              ? '#f59e0b'
              : `#${pod.baseColor.getHexString()}`;
        }

        // Bong bóng thoại trực tiếp trên đầu Nhân vật AI
        const speechKey = `${status}-${info?.current_task_title || ''}`;
        if (speechKey !== pod.lastSpeechKey) {
          pod.lastSpeechKey = speechKey;
          if (status === 'PROCESSING') {
            const shortTask = (info?.current_task_title || 'Đang xử lý nghiệp vụ...').slice(0, 44);
            pod.speechBubbleEl.textContent = `💬 "${shortTask}..."`;
            pod.speechBubbleEl.style.display = 'block';
          } else if (status === 'PENDING_APPROVAL') {
            pod.speechBubbleEl.textContent = '📋 "Đang kiểm soát SLA & trình duyệt!"';
            pod.speechBubbleEl.style.display = 'block';
          } else if (status === 'COMPLETED') {
            pod.speechBubbleEl.textContent = '✅ "Hoàn tất 100% & đồng bộ Discord!"';
            pod.speechBubbleEl.style.display = 'block';
          } else {
            pod.speechBubbleEl.style.display = 'none';
          }
        }
      }

      if (pod.isExecutive) {
        pod.characterRoot.position.y = 0.52 + Math.sin(t * 2.1 + idx) * 0.025;
        pod.headGroup.rotation.y = Math.sin(t * 1.1 + idx) * 0.15;
        if (isExecActive) {
          const pulse = 1.0 + Math.sin(t * 4.5) * 0.06;
          pod.ringMesh.scale.set(pulse, pulse, 1);
          pod.ringMat.opacity = 0.96;
          pod.ringMat.emissiveIntensity = 1.7 + Math.sin(t * 5) * 0.4;
        } else {
          pod.ringMesh.scale.set(1, 1, 1);
          pod.ringMat.opacity = 0.28;
          pod.ringMat.emissiveIntensity = 0.35;
        }
        return;
      }

      if (status === 'PROCESSING') {
        anyBusy = true;
        pod.characterRoot.position.y = 0.52 + Math.sin(t * 11 + idx) * 0.02;
        pod.leftArmPivot.rotation.x = Math.sin(t * 22 + idx) * 0.3;
        pod.rightArmPivot.rotation.x = -Math.sin(t * 22 + idx) * 0.3;
        pod.headGroup.rotation.y = Math.sin(t * 5 + idx) * 0.12;
        pod.screenMat.emissiveIntensity = 1.3 + Math.sin(t * 16 + idx) * 0.55;
        pod.ringMat.color.copy(pod.baseColor);
        pod.ringMat.emissive.copy(pod.baseColor);
        pod.ringMat.emissiveIntensity = 1.6;
        pod.ringMat.opacity = 0.95;
        pod.ringMesh.rotation.z = t * 2.5;
        pod.beaconGroup.visible = false;
      } else if (status === 'PENDING_APPROVAL') {
        anyBusy = true;
        pod.characterRoot.position.y = 0.52 + Math.sin(t * 3) * 0.025;
        pod.leftArmPivot.rotation.x = 0;
        pod.rightArmPivot.rotation.x = 0;
        pod.beaconGroup.visible = true;
        pod.beaconGroup.rotation.y = t * 3.4;
        pod.beaconMat.emissiveIntensity = 1.2 + Math.abs(Math.sin(t * 7)) * 1.4;
        pod.ringMat.color.setHex(0xf59e0b);
        pod.ringMat.emissive.setHex(0xf59e0b);
      } else if (status === 'COMPLETED') {
        anyCompleted = true;
        const jump = Math.abs(Math.sin(t * 4.8 + idx)) * 0.14;
        pod.characterRoot.position.y = 0.52 + jump;
        pod.leftArmPivot.rotation.x = -0.78 - jump * 1.4;
        pod.rightArmPivot.rotation.x = -0.78 - jump * 1.4;
        pod.beaconGroup.visible = false;
        pod.ringMat.color.setHex(0x10b981);
        pod.ringMat.emissive.setHex(0x10b981);
        pod.ringMat.emissiveIntensity = 1.45;
      } else {
        pod.characterRoot.position.y = 0.52 + Math.sin(t * 2.2 + idx) * 0.024;
        pod.leftArmPivot.rotation.x = Math.sin(t * 1.4 + idx) * 0.04;
        pod.rightArmPivot.rotation.x = -Math.sin(t * 1.4 + idx) * 0.04;
        pod.beaconGroup.visible = false;
        pod.ringMat.color.copy(pod.baseColor);
        pod.ringMat.emissive.copy(pod.baseColor);
        pod.ringMat.emissiveIntensity = 0.48;
        pod.ringMat.opacity = 0.45;
      }
    });

    return { anyBusy, anyCompleted };
  };

  return {
    agentPods,
    assistants,
    buses,
    cars,
    pedestrians,
    yachts,
    airplaneGroup,
    vehicleHeadlightMat,
    clickableAgentMeshes,
    disposableTextures,
    setLabelsVisible,
    updateEntities,
  };
}
