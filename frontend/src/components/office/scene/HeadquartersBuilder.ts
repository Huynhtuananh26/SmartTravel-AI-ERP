import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { DISCORD_TOWER_POS, HQ_ROOMS } from './sceneConstants';

export interface HeadquartersRig {
  cutawayGroup: THREE.Group;
  holoWarTableMesh: THREE.Mesh;
  salesGlobeMesh: THREE.Mesh;
  opsRadarMesh: THREE.Mesh;
  discordDishGroup: THREE.Group;
  discordRing1: THREE.Mesh;
  discordRing2: THREE.Mesh;
  discordBeaconMat: THREE.MeshStandardMaterial;
  ledScreenMat: THREE.MeshStandardMaterial;
  updateMainLedWall: (cashFormatted: string, aiModeLabel: string, activeCount: number) => void;
  clickableRoomFloors: THREE.Object3D[];
  disposableTextures: THREE.Texture[];
}

function createWalnutWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#6d4124';
  ctx.fillRect(0, 0, 512, 512);

  const tones = ['#7c4a29', '#6b3e21', '#875330', '#63391e'];
  for (let r = 0; r < 8; r++) {
    const y = r * 64;
    ctx.fillStyle = tones[r % tones.length];
    ctx.fillRect(0, y, 512, 62);
    ctx.fillStyle = 'rgba(25,12,4,0.35)';
    ctx.fillRect(0, y + 62, 512, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Bản đồ Du lịch Việt Nam phát sáng treo trong Phòng Kinh doanh & Thiết kế Tour */
function createVietnamMapTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 420;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0a192f';
  ctx.fillRect(0, 0, 320, 420);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 304, 404);

  ctx.fillStyle = '#60a5fa';
  ctx.font = 'bold 18px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BẢN ĐỒ TUYẾN TOUR VN', 160, 36);

  // Đường cong chữ S Việt Nam cách điệu phát sáng
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.shadowColor = '#10b981';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(145, 78); // Miền Bắc (Hà Nội / Hạ Long / Sapa)
  ctx.bezierCurveTo(118, 130, 195, 195, 188, 255); // Miền Trung (Đà Nẵng / Hội An / Nha Trang)
  ctx.bezierCurveTo(182, 310, 135, 345, 128, 372); // Miền Nam & Phú Quốc
  ctx.stroke();

  ctx.shadowBlur = 0;
  const pins: [number, number, string][] = [
    [145, 82, 'Hà Nội • Sapa'],
    [186, 205, 'Đà Nẵng • Hội An'],
    [186, 275, 'Nha Trang'],
    [104, 368, 'Phú Quốc 5★'],
  ];
  pins.forEach(([px, py, label]) => {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, px + 11, py + 4);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Bảng Moodboard / Nội quy / Biểu đồ Tài chính treo tường từng phòng ban */
function createBoardTexture(
  bgHex: string,
  borderHex: string,
  title: string,
  lines: string[]
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 300;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 300);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 284);

  ctx.fillStyle = borderHex;
  ctx.font = '800 24px "Be Vietnam Pro", sans-serif';
  ctx.fillText(title, 26, 48);

  ctx.fillStyle = '#f1f5f9';
  ctx.font = '600 19px "Be Vietnam Pro", sans-serif';
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 28, 96 + idx * 44);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dựng Tổ hợp Trụ sở Kính SmartTravel HQ Siêu Chi Tiết (6 Khu vực + Đạo cụ Nghề nghiệp + Mở mái X-Ray)
 */
export function buildHeadquartersComplex(scene: THREE.Scene): HeadquartersRig {
  const disposableTextures: THREE.Texture[] = [];
  const clickableRoomFloors: THREE.Object3D[] = [];

  // 1. Nền Sàn Chính Tổ hợp Trụ sở SmartTravel HQ (28.8m x 22.4m)
  const hqSlab = new THREE.Mesh(
    new THREE.BoxGeometry(28.8, 0.32, 22.4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.06 })
  );
  hqSlab.position.set(0, -0.14, -0.6);
  hqSlab.receiveShadow = true;
  scene.add(hqSlab);

  const grid = new THREE.GridHelper(28, 28, 0x94a3b8, 0xe2e8f0);
  grid.position.set(0, 0.025, -0.6);
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.35;
  scene.add(grid);

  // Tường Hậu Kiến trúc & Màn hình LED Tường Chính ("SMARTTRAVEL AI-ERP • CNTT 18-03")
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(28.8, 5.6, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.25 })
  );
  backWall.position.set(0, 2.8, -11.6);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Lam gỗ trang trí hai bên cánh tường hậu
  const woodSlatMat = new THREE.MeshStandardMaterial({ color: 0x92542b, roughness: 0.5 });
  for (let sx = -13.4; sx <= -6.4; sx += 0.55) {
    const slL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5.2, 0.14), woodSlatMat);
    slL.position.set(sx, 2.6, -11.35);
    scene.add(slL);

    const slR = slL.clone();
    slR.position.x = -sx;
    scene.add(slR);
  }

  // Màn hình LED Tường Chính cập nhật động Quỹ tiền mặt & Trạng thái
  const ledCanvas = document.createElement('canvas');
  ledCanvas.width = 1280;
  ledCanvas.height = 320;
  const ledCtx = ledCanvas.getContext('2d')!;
  const ledTex = new THREE.CanvasTexture(ledCanvas);
  ledTex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(ledTex);

  let lastLedSignature = '';
  const updateMainLedWall = (cashFormatted: string, aiModeLabel: string, activeCount: number) => {
    const sig = `${cashFormatted}|${aiModeLabel}|${activeCount}`;
    if (sig === lastLedSignature) return;
    lastLedSignature = sig;

    const grad = ledCtx.createLinearGradient(0, 0, 1280, 320);
    grad.addColorStop(0, '#071327');
    grad.addColorStop(0.5, '#102a56');
    grad.addColorStop(1, '#071327');
    ledCtx.fillStyle = grad;
    ledCtx.fillRect(0, 0, 1280, 320);

    ledCtx.strokeStyle = '#38bdf8';
    ledCtx.lineWidth = 6;
    ledCtx.strokeRect(10, 10, 1260, 300);

    ledCtx.fillStyle = '#38bdf8';
    ledCtx.font = 'bold 26px "Be Vietnam Pro", Segoe UI, sans-serif';
    ledCtx.textAlign = 'center';
    ledCtx.fillText(
      `● ${aiModeLabel.toUpperCase()}  |  PHÒNG BAN ĐANG TÁC NGHIỆP: ${activeCount}/5 ●`,
      640,
      64
    );

    ledCtx.fillStyle = '#ffffff';
    ledCtx.shadowColor = '#38bdf8';
    ledCtx.shadowBlur = 20;
    ledCtx.font = '800 68px "Be Vietnam Pro", Segoe UI, sans-serif';
    ledCtx.fillText('SMARTTRAVEL AI-ERP • CNTT 18-03', 640, 158);

    ledCtx.shadowBlur = 0;
    ledCtx.fillStyle = '#fbbf24';
    ledCtx.font = '800 34px "Be Vietnam Pro", Segoe UI, sans-serif';
    ledCtx.fillText(`QUỸ TIỀN MẶT REALTIME: ${cashFormatted}`, 640, 224);

    ledCtx.fillStyle = '#cbd5e1';
    ledCtx.font = 'bold 23px "Be Vietnam Pro", Segoe UI, sans-serif';
    ledCtx.fillText('CEO: PHẠM MINH DƯƠNG   •   COO: HUỲNH TUẤN ANH', 640, 276);

    ledTex.needsUpdate = true;
  };
  updateMainLedWall('625.000.000 ₫', 'Smart Simulation Ready', 0);

  const ledBezel = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 2.75, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.7, roughness: 0.25 })
  );
  ledBezel.position.set(0, 3.85, -11.34);
  scene.add(ledBezel);

  const ledScreenMat = new THREE.MeshStandardMaterial({
    map: ledTex,
    emissive: 0xffffff,
    emissiveMap: ledTex,
    emissiveIntensity: 0.92,
    roughness: 0.2,
  });
  const ledScreen = new THREE.Mesh(new THREE.PlaneGeometry(11.25, 2.52), ledScreenMat);
  ledScreen.position.set(0, 3.85, -11.23);
  scene.add(ledScreen);

  // 2. Sảnh Lễ tân (Front Reception Lobby) ở phía cổng chính z = 8.4
  const receptionGroup = new THREE.Group();
  receptionGroup.position.set(0, 0, 8.5);
  const recDesk = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.2, 0.95, 28, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.3, metalness: 0.3 })
  );
  recDesk.position.y = 0.48;
  recDesk.castShadow = true;
  receptionGroup.add(recDesk);

  const recTop = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.08, 0.75),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 })
  );
  recTop.position.set(0, 0.96, 1.35);
  receptionGroup.add(recTop);

  // Ghế Sofa chờ khách tại sảnh
  [-4.6, 4.6].forEach((sx) => {
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.55, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
    );
    sofa.position.set(sx, 0.28, 0.6);
    sofa.castShadow = true;
    receptionGroup.add(sofa);
  });
  scene.add(receptionGroup);

  // 3. Khu VIP Ban Giám đốc (Tầng lửng sàn gỗ sang trọng + Lan can kính + Cầu thang đôi)
  const walnutTex = createWalnutWoodTexture();
  disposableTextures.push(walnutTex);
  const mezzanine = new THREE.Mesh(
    new THREE.BoxGeometry(22.4, 0.48, 5.8),
    new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.46, metalness: 0.08 })
  );
  mezzanine.position.set(0, 0.24, -8.3);
  mezzanine.receiveShadow = true;
  mezzanine.castShadow = true;
  scene.add(mezzanine);

  // Đèn LED viền vàng dưới bậc tầng lửng VIP
  const vipLedStrip = new THREE.Mesh(
    new THREE.BoxGeometry(22.45, 0.06, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
    })
  );
  vipLedStrip.position.set(0, 0.12, -5.38);
  scene.add(vipLedStrip);

  // Lan can kính tầng lửng Ban Giám đốc
  const glassWallMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.26,
    roughness: 0.18,
    metalness: 0.05,
  });
  const metalFrameMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.75,
    roughness: 0.25,
  });

  [-6.4, 6.4].forEach((rx) => {
    const railGlass = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.95, 0.06), glassWallMat);
    railGlass.position.set(rx, 0.96, -5.42);
    scene.add(railGlass);

    const railBar = new THREE.Mesh(new THREE.BoxGeometry(7.65, 0.06, 0.1), metalFrameMat);
    railBar.position.set(rx, 1.45, -5.42);
    scene.add(railBar);
  });

  // Vách kính ngăn đôi phòng CEO và COO + Bàn Tác chiến Hologram Trung tâm
  const holoTableGroup = new THREE.Group();
  holoTableGroup.position.set(0, 0.48, -7.8);
  const holoPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.25, 0.72, 24),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.3 })
  );
  holoPedestal.position.y = 0.36;
  holoTableGroup.add(holoPedestal);

  const holoWarTableMesh = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.42, 0.11, 64, 12),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.4,
      wireframe: true,
    })
  );
  holoWarTableMesh.position.y = 1.25;
  holoTableGroup.add(holoWarTableMesh);
  scene.add(holoTableGroup);

  // --- NỘI THẤT CHI TIẾT PHÒNG CEO PHẠM MINH DƯƠNG (x = -5.6, y = 0.48, z = -8.2) ---
  const ceoProps = new THREE.Group();
  ceoProps.position.set(HQ_ROOMS.CEO.x, HQ_ROOMS.CEO.y, HQ_ROOMS.CEO.z);
  // Bàn phụ chữ L của Giám đốc
  const ceoSideReturn = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.74, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x3b1d0e, roughness: 0.35 })
  );
  ceoSideReturn.position.set(-1.35, 0.37, 0.1);
  ceoSideReturn.castShadow = true;
  ceoProps.add(ceoSideReturn);

  // Bộ Sofa da tiếp khách VIP + Bàn trà kính trong phòng CEO
  const vipSofaMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.45 });
  const ceoSofa = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.58, 0.78), vipSofaMat);
  ceoSofa.position.set(-2.6, 0.29, 1.45);
  ceoSofa.castShadow = true;
  ceoProps.add(ceoSofa);

  const coffeeTable = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.36, 0.6),
    new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.55 })
  );
  coffeeTable.position.set(-2.6, 0.18, 0.55);
  ceoProps.add(coffeeTable);

  // Tủ Cúp Vàng & Giá sách Giám đốc sát tường sau
  const cabinet = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 2.2, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x291509, roughness: 0.4 })
  );
  cabinet.position.set(-1.8, 1.1, -2.2);
  cabinet.castShadow = true;
  ceoProps.add(cabinet);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.4,
    metalness: 0.85,
    roughness: 0.18,
  });
  [-2.35, -1.8, -1.25].forEach((tx, idx) => {
    const trophy = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.32, 12), goldMat);
    trophy.position.set(tx, 1.55 + (idx % 2) * 0.35, -1.96);
    ceoProps.add(trophy);
  });
  scene.add(ceoProps);

  // --- NỘI THẤT CHI TIẾT PHÒNG COO HUỲNH TUẤN ANH (x = 5.6, y = 0.48, z = -8.2) ---
  const cooProps = new THREE.Group();
  cooProps.position.set(HQ_ROOMS.COO.x, HQ_ROOMS.COO.y, HQ_ROOMS.COO.z);
  const cooWallTex = createBoardTexture('#091930', '#6366f1', 'COO COMMAND MATRIX (5 AGENTS)', [
    '● SALES   : Báo giá & Lịch trình Tour 4-5★',
    '● MKT     : Chiến dịch Ads & Social Viral',
    '● OPS     : Điều vận Xe Universe & Resort',
    '● HR/FIN  : Chấm công KPI & Sổ cái Quỹ',
  ]);
  disposableTextures.push(cooWallTex);
  const cooMonitorWall = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 1.65),
    new THREE.MeshStandardMaterial({
      map: cooWallTex,
      emissive: 0xffffff,
      emissiveMap: cooWallTex,
      emissiveIntensity: 0.75,
    })
  );
  cooMonitorWall.position.set(1.6, 1.65, -2.25);
  cooProps.add(cooMonitorWall);
  scene.add(cooProps);

  // 4. NĂM PHÒNG BAN AI CHUYÊN BIỆT (Vách kính mờ + Thảm màu riêng + Đạo cụ Nghề nghiệp Đặc trưng!)
  let salesGlobeMesh = new THREE.Mesh();
  let opsRadarMesh = new THREE.Mesh();

  Object.values(HQ_ROOMS).forEach((spec) => {
    // Hitbox mặt sàn từng phòng để Raycasting click chọn bất kỳ vị trí nào trong phòng
    const hitFloor = new THREE.Mesh(
      new THREE.BoxGeometry(spec.roomW * 0.9, 2.5, spec.roomD * 0.9),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitFloor.position.set(spec.x, spec.y + 1.25, spec.z);
    hitFloor.userData = { agentCode: spec.code };
    scene.add(hitFloor);
    clickableRoomFloors.push(hitFloor);

    if (spec.isExecutive) return;

    const roomGroup = new THREE.Group();
    roomGroup.position.set(spec.x, 0, spec.z);
    const deptColor = new THREE.Color(spec.hexColor);

    // Thảm sàn nhận diện riêng cho từng Phòng ban
    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(spec.roomW, 0.04, spec.roomD),
      new THREE.MeshStandardMaterial({
        color: deptColor,
        transparent: true,
        opacity: 0.16,
        roughness: 0.8,
      })
    );
    carpet.position.y = 0.025;
    carpet.receiveShadow = true;
    roomGroup.add(carpet);

    // Viền sàn LED mỏng định hình ranh giới phòng ban
    const borderFrame = new THREE.Mesh(
      new THREE.BoxGeometry(spec.roomW, 0.05, 0.07),
      new THREE.MeshStandardMaterial({
        color: deptColor,
        emissive: deptColor,
        emissiveIntensity: 0.7,
      })
    );
    borderFrame.position.set(0, 0.03, -spec.roomD / 2);
    roomGroup.add(borderFrame);

    // Vách ngăn kính mờ chữ U bao quanh từng phòng ban
    const backGlass = new THREE.Mesh(
      new THREE.BoxGeometry(spec.roomW, 2.25, 0.07),
      glassWallMat
    );
    backGlass.position.set(0, 1.15, -spec.roomD / 2);
    roomGroup.add(backGlass);

    [-spec.roomW / 2, spec.roomW / 2].forEach((wx) => {
      const sideGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 2.25, spec.roomD * 0.72),
        glassWallMat
      );
      sideGlass.position.set(wx, 1.15, -spec.roomD * 0.14);
      roomGroup.add(sideGlass);
    });

    // --- ĐẠO CỤ ĐẶC TRƯNG NGHỀ NGHIỆP CỦA TỪNG PHÒNG BAN ---
    if (spec.code === 'SALES') {
      // Bản đồ Du lịch Việt Nam phát sáng trên vách phòng Sales + Quả địa cầu xoay 3D + Bàn tư vấn tour
      const vnMapTex = createVietnamMapTexture();
      disposableTextures.push(vnMapTex);
      const vnMapBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, 2.1),
        new THREE.MeshStandardMaterial({
          map: vnMapTex,
          emissive: 0xffffff,
          emissiveMap: vnMapTex,
          emissiveIntensity: 0.85,
        })
      );
      vnMapBoard.position.set(-1.6, 1.32, -spec.roomD / 2 + 0.08);
      roomGroup.add(vnMapBoard);

      // Quả địa cầu du lịch xoay 3D
      const globeStand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.3, 0.85, 16),
        metalFrameMat
      );
      globeStand.position.set(2.1, 0.42, -1.3);
      roomGroup.add(globeStand);

      salesGlobeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 20, 20),
        new THREE.MeshStandardMaterial({
          color: 0x2563eb,
          emissive: 0x1d4ed8,
          emissiveIntensity: 0.45,
          wireframe: false,
          roughness: 0.3,
        })
      );
      salesGlobeMesh.position.set(2.1, 1.15, -1.3);
      const meridian = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.025, 8, 28),
        goldMat
      );
      salesGlobeMesh.add(meridian);
      roomGroup.add(salesGlobeMesh);

      // Bàn tròn tư vấn khách đặt tour
      const consultTable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.62, 0.06, 20),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
      );
      consultTable.position.set(-2.0, 0.68, 1.1);
      roomGroup.add(consultTable);
    } else if (spec.code === 'MARKETING') {
      // Studio Sáng tạo: Phông nền xanh Chroma Key + 2 Đèn Softbox Studio + Bảng Moodboard
      const greenScreen = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 2.05, 0.06),
        new THREE.MeshStandardMaterial({
          color: 0x22c55e,
          emissive: 0x16a34a,
          emissiveIntensity: 0.25,
          roughness: 0.7,
        })
      );
      greenScreen.position.set(1.75, 1.05, -spec.roomD / 2 + 0.2);
      roomGroup.add(greenScreen);

      // 2 Đèn Softbox Studio chụp hình/quay TikTok
      [0.75, 2.75].forEach((lx) => {
        const tripod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.18, 1.45, 8),
          new THREE.MeshStandardMaterial({ color: 0x1e293b })
        );
        tripod.position.set(lx, 0.72, -0.5);
        const softbox = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.38, 0.22),
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0xfef9c3,
            emissiveIntensity: 1.4,
          })
        );
        softbox.position.set(lx, 1.52, -0.5);
        softbox.lookAt(spec.x + 1.75, 1.1, spec.z - 2.2);
        roomGroup.add(tripod, softbox);
      });

      // Bảng Moodboard Chiến dịch
      const moodTex = createBoardTexture('#2e1025', '#f472b6', 'CAMPAIGN MOODBOARD 4★', [
        '★ Flash Sale Đà Nẵng - Hội An (-15%)',
        '★ TikTok Reels: Vi Vu Đảo Ngọc 45s',
        '★ ROAS Cam kết: 4.8x | Leads: 320+',
      ]);
      disposableTextures.push(moodTex);
      const moodBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 1.25),
        new THREE.MeshStandardMaterial({
          map: moodTex,
          emissive: 0xffffff,
          emissiveMap: moodTex,
          emissiveIntensity: 0.75,
        })
      );
      moodBoard.position.set(-1.7, 1.35, -spec.roomD / 2 + 0.08);
      roomGroup.add(moodBoard);
    } else if (spec.code === 'OPS') {
      // Trung tâm Điều phối: Màn hình Lộ trình GPS Đội xe/Khách sạn + Radar Điều vận xoay 3D
      const opsTex = createBoardTexture('#2b1406', '#fb923c', 'GPS FLEET & HOTEL ALLOTMENT', [
        '🚌 51B-882.68 (Universe 45c) -> Đà Nẵng',
        '🚌 43B-129.88 (Limousine 29c) -> Hội An',
        '🏨 Resort 4-5★ Allotment: ĐÃ KHÓA 100%',
      ]);
      disposableTextures.push(opsTex);
      const opsWallScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 1.45),
        new THREE.MeshStandardMaterial({
          map: opsTex,
          emissive: 0xffffff,
          emissiveMap: opsTex,
          emissiveIntensity: 0.82,
        })
      );
      opsWallScreen.position.set(-0.8, 1.4, -spec.roomD / 2 + 0.08);
      roomGroup.add(opsWallScreen);

      // Đài Radar Điều vận xoay 3D
      const radarBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.4, 0.9, 16),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 })
      );
      radarBase.position.set(2.0, 0.45, -1.1);
      roomGroup.add(radarBase);

      opsRadarMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 0.28, 18, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: 0.7,
          side: THREE.DoubleSide,
          wireframe: false,
        })
      );
      opsRadarMesh.rotation.x = Math.PI * 0.35;
      opsRadarMesh.position.set(2.0, 1.1, -1.1);
      roomGroup.add(opsRadarMesh);
    } else if (spec.code === 'HR') {
      // Phòng Nhân sự: Tủ hồ sơ nhân sự + Bảng Nội quy Lao động & Văn hóa DN + Máy chấm công sinh trắc
      const hrTex = createBoardTexture('#052e16', '#34d399', 'NỘI QUY & VĂN HÓA SMARTTRAVEL', [
        '✔ NQ-01: Chuyên cần chuẩn 26 công/tháng',
        '✔ NQ-02: Tuân thủ SLA Chu trình 4 Bước',
        '✔ TP-01: Thưởng KPI Xuất sắc +3.500.000đ',
      ]);
      disposableTextures.push(hrTex);
      const hrBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 1.4),
        new THREE.MeshStandardMaterial({
          map: hrTex,
          emissive: 0xffffff,
          emissiveMap: hrTex,
          emissiveIntensity: 0.8,
        })
      );
      hrBoard.position.set(0.5, 1.4, -spec.roomD / 2 + 0.08);
      roomGroup.add(hrBoard);

      // 2 Tủ Hồ sơ Nhân sự cao
      [-2.3, -1.55].forEach((fx) => {
        const filingCab = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 1.85, 0.52),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.45, roughness: 0.4 })
        );
        filingCab.position.set(fx, 0.92, -spec.roomD / 2 + 0.35);
        filingCab.castShadow = true;
        roomGroup.add(filingCab);
      });

      // Máy chấm công FaceID đặt ngay cửa vào phòng HR
      const timeClockStand = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 1.35, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 })
      );
      timeClockStand.position.set(2.55, 0.68, 1.65);
      const timeClockScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.22, 0.3),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x10b981,
          emissiveIntensity: 1.5,
        })
      );
      timeClockScreen.position.set(2.55, 1.15, 1.78);
      roomGroup.add(timeClockStand, timeClockScreen);
    } else if (spec.code === 'FINANCE') {
      // Phòng Tài chính - Kế toán: Két sắt Doanh nghiệp + Màn hình Biểu đồ Thu-Chi + Quầy đối soát chứng từ
      const safeBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.45, 0.95),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.28 })
      );
      safeBox.position.set(2.05, 0.72, -1.45);
      safeBox.castShadow = true;
      roomGroup.add(safeBox);

      // Tay quay Két sắt mạ Vàng Gold
      const safeWheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 20), goldMat);
      safeWheel.position.set(2.05, 0.78, -0.95);
      roomGroup.add(safeWheel);

      // Màn hình Biểu đồ Tài chính Thu - Chi - Lợi nhuận ròng
      const finTex = createBoardTexture('#291802', '#fbbf24', 'SỔ CÁI QUỸ & LỢI NHUẬN RÒNG', [
        '▲ Tổng Doanh Thu Tour : +420.000.000 ₫',
        '▼ Chi Vận hành & Lương: Kiểm soát 3 cấp',
        '★ Thanh khoản Quỹ     : AN TOÀN 100%',
      ]);
      disposableTextures.push(finTex);
      const finScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(2.45, 1.4),
        new THREE.MeshStandardMaterial({
          map: finTex,
          emissive: 0xffffff,
          emissiveMap: finTex,
          emissiveIntensity: 0.82,
        })
      );
      finScreen.position.set(-1.1, 1.4, -spec.roomD / 2 + 0.08);
      roomGroup.add(finScreen);
    }

    scene.add(roomGroup);
  });

  // 5. Trạm Viễn thông Vệ tinh Discord Hub 3D Công nghệ cao
  const towerGroup = new THREE.Group();
  towerGroup.position.copy(DISCORD_TOWER_POS);

  const towerBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.35, 1.2, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e1f22, metalness: 0.65, roughness: 0.35 })
  );
  towerBase.position.y = 0.6;
  towerBase.castShadow = true;
  towerGroup.add(towerBase);

  const towerMast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.55, 4.6, 12),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.3 })
  );
  towerMast.position.y = 3.2;
  towerMast.castShadow = true;
  towerGroup.add(towerMast);

  const discordDishGroup = new THREE.Group();
  discordDishGroup.position.set(0, 4.85, 0);
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.6,
      roughness: 0.25,
      side: THREE.DoubleSide,
    })
  );
  dish.rotation.x = -Math.PI * 0.32;
  discordDishGroup.add(dish);
  towerGroup.add(discordDishGroup);

  const discordBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x5865f2,
    emissive: 0x5865f2,
    emissiveIntensity: 1.6,
  });
  const towerBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), discordBeaconMat);
  towerBeacon.position.y = 5.75;
  towerGroup.add(towerBeacon);

  const radarRingMat = new THREE.MeshStandardMaterial({
    color: 0x818cf8,
    emissive: 0x6366f1,
    emissiveIntensity: 1.2,
  });
  const discordRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 12, 36), radarRingMat);
  discordRing1.position.y = 5.4;
  towerGroup.add(discordRing1);

  const discordRing2 = discordRing1.clone();
  discordRing2.rotation.x = Math.PI / 2;
  towerGroup.add(discordRing2);

  const towerBadgeEl = document.createElement('div');
  towerBadgeEl.className =
    'rounded-lg border border-indigo-400/60 bg-slate-950/90 px-2.5 py-1 text-[10px] font-extrabold text-indigo-200 shadow-lg backdrop-blur-sm';
  towerBadgeEl.textContent = '📡 Trạm Vệ Tinh Discord Hub';
  const towerLabel = new CSS2DObject(towerBadgeEl);
  towerLabel.position.set(0, 6.55, 0);
  towerGroup.add(towerLabel);
  scene.add(towerGroup);

  // 6. Vỏ Kính Mặt dựng & Mái Vòm Kiến trúc (Hỗ trợ Bật/Tắt Chế độ Mở mái / Xuyên tường Cutaway)
  const cutawayGroup = new THREE.Group();
  const exteriorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.18,
    roughness: 0.12,
    metalness: 0.1,
  });

  // Tường kính bao che hai bên Đông - Tây và mặt tiền Sảnh
  [-14.35, 14.35].forEach((wx) => {
    const sideFacade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5.4, 22.2), exteriorGlassMat);
    sideFacade.position.set(wx, 2.7, -0.6);
    cutawayGroup.add(sideFacade);
  });

  [-8.6, 8.6].forEach((fx) => {
    const frontFacade = new THREE.Mesh(new THREE.BoxGeometry(11.4, 5.4, 0.1), exteriorGlassMat);
    frontFacade.position.set(fx, 2.7, 10.5);
    cutawayGroup.add(frontFacade);
  });

  // Giàn mái kính Skylight hiện đại
  const roofFrameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.7,
    roughness: 0.3,
  });
  for (let rz = -10.5; rz <= 9.5; rz += 4.0) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(28.8, 0.18, 0.22), roofFrameMat);
    beam.position.set(0, 5.5, rz);
    cutawayGroup.add(beam);
  }
  const skylightRoof = new THREE.Mesh(new THREE.BoxGeometry(28.6, 0.08, 22.0), exteriorGlassMat);
  skylightRoof.position.set(0, 5.55, -0.6);
  cutawayGroup.add(skylightRoof);

  // Mặc định mở mái (cutawayGroup.visible = false) để nhìn rõ 100% nội thất 6 phòng ngay khi vào
  cutawayGroup.visible = false;
  scene.add(cutawayGroup);

  return {
    cutawayGroup,
    holoWarTableMesh,
    salesGlobeMesh,
    opsRadarMesh,
    discordDishGroup,
    discordRing1,
    discordRing2,
    discordBeaconMat,
    ledScreenMat,
    updateMainLedWall,
    clickableRoomFloors,
    disposableTextures,
  };
}
