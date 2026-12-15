import * as THREE from 'three';

export interface EnvironmentRig {
  waterMesh: THREE.Mesh;
  waterBasePositions: Float32Array;
  cloudGroup: THREE.Group;
  starField: THREE.Points;
  starMat: THREE.PointsMaterial;
  sunOrb: THREE.Mesh;
  moonOrb: THREE.Mesh;
  streetLampBulbMat: THREE.MeshStandardMaterial;
  buildingWindowMat: THREE.MeshStandardMaterial;
  archSignMat: THREE.MeshStandardMaterial;
  trafficLights: {
    redMat: THREE.MeshStandardMaterial;
    amberMat: THREE.MeshStandardMaterial;
    greenMat: THREE.MeshStandardMaterial;
  };
  disposableTextures: THREE.Texture[];
}

function createSidewalkBrickTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);

  const brickW = 64;
  const brickH = 32;
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * (brickW / 2);
    for (let col = -1; col < 5; col++) {
      const bx = col * brickW + offset;
      const by = row * brickH;
      ctx.fillStyle = (row + col) % 2 === 0 ? '#e2e8f0' : '#dbe3ec';
      ctx.fillRect(bx + 2, by + 2, brickW - 4, brickH - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createArchwayBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1e3a8a');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 192);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 1008, 176);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 50px "Be Vietnam Pro", Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 16;
  ctx.fillText('★ SMARTTRAVEL AI-ERP METROPOLIS ★', 512, 92);

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 26px "Be Vietnam Pro", Segoe UI, sans-serif';
  ctx.fillText('TRỤ SỞ ĐIỀU HÀNH LỮ HÀNH THÔNG MINH • WELCOME PLAZA', 512, 148);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dựng Thế giới Thành phố Du lịch Ven Biển sống động (SmartTravel Metropolis & Marina)
 * Sử dụng tối đa THREE.InstancedMesh cho đô thị, cửa sổ, cây xanh, cột đèn & vạch kẻ đường để đạt 60 FPS.
 */
export function buildMetropolisEnvironment(scene: THREE.Scene): EnvironmentRig {
  const disposableTextures: THREE.Texture[] = [];

  // 1. Nền đất Đô thị, Quảng trường Đá trước Trụ sở & Bãi cát Ven Vịnh
  const cityGround = new THREE.Mesh(
    new THREE.BoxGeometry(190, 0.8, 92),
    new THREE.MeshStandardMaterial({ color: 0xdbe7d5, roughness: 0.88 })
  );
  cityGround.position.set(0, -0.45, -22);
  cityGround.receiveShadow = true;
  scene.add(cityGround);

  // Quảng trường trung tâm bao quanh Trụ sở SmartTravel HQ
  const hqPlaza = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.14, 25),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.05 })
  );
  hqPlaza.position.set(0, -0.05, -0.5);
  hqPlaza.receiveShadow = true;
  scene.add(hqPlaza);

  // Vỉa hè lát gạch dọc hai bên Đại lộ Ven biển
  const brickTex = createSidewalkBrickTexture();
  disposableTextures.push(brickTex);
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.72 });

  const northSidewalk = new THREE.Mesh(new THREE.BoxGeometry(186, 0.16, 3.2), sidewalkMat);
  northSidewalk.position.set(0, 0.02, 13.4);
  northSidewalk.receiveShadow = true;
  scene.add(northSidewalk);

  const southPromenade = new THREE.Mesh(new THREE.BoxGeometry(186, 0.2, 3.4), sidewalkMat);
  southPromenade.position.set(0, 0.04, 23.2);
  southPromenade.receiveShadow = true;
  scene.add(southPromenade);

  // 2. Đại lộ Ven Biển 2 Làn + Vịnh Đón Khách & Bãi Đỗ Xe Du Lịch trước Sảnh HQ
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.82,
    metalness: 0.08,
  });
  const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(186, 0.1, 6.8), asphaltMat);
  mainRoad.position.set(0, -0.01, 18.2);
  mainRoad.receiveShadow = true;
  scene.add(mainRoad);

  // Vịnh dừng đỗ Xe buýt Du lịch SmartTravel trước cổng chào (z = 11.4 .. 15.0)
  const dropoffBay = new THREE.Mesh(new THREE.BoxGeometry(22, 0.11, 3.6), asphaltMat);
  dropoffBay.position.set(0, -0.005, 13.2);
  dropoffBay.receiveShadow = true;
  scene.add(dropoffBay);

  // Vạch kẻ làn đường & Vạch sang đường (InstancedMesh - 1 draw call!)
  const stripeGeo = new THREE.BoxGeometry(2.1, 0.03, 0.22);
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const dashCount = 34;
  const crosswalkCount = 16;
  const stripesInstanced = new THREE.InstancedMesh(
    stripeGeo,
    stripeMat,
    dashCount + crosswalkCount
  );
  const dummy = new THREE.Object3D();
  let sIdx = 0;

  for (let i = 0; i < dashCount; i++) {
    const rx = -82 + i * 5.0;
    dummy.position.set(rx, 0.045, 18.2);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    stripesInstanced.setMatrixAt(sIdx++, dummy.matrix);
  }
  // 2 Vạch sang đường trước sảnh (x = -11.5 và x = +11.5)
  [-11.5, 11.5].forEach((cx) => {
    for (let k = 0; k < 8; k++) {
      dummy.position.set(cx, 0.048, 15.4 + k * 0.78);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.1, 1, 1.8);
      dummy.updateMatrix();
      stripesInstanced.setMatrixAt(sIdx++, dummy.matrix);
    }
  });
  stripesInstanced.instanceMatrix.needsUpdate = true;
  scene.add(stripesInstanced);

  // 3. Cổng chào Biểu tượng SmartTravel trước Sảnh Đón Khách
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, 11.4);

  const archPillarMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.65,
    roughness: 0.25,
  });
  const archAccentMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.1,
  });

  [-6.8, 6.8].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 5.2, 16), archPillarMat);
    pillar.position.set(px, 2.6, 0);
    pillar.castShadow = true;
    archGroup.add(pillar);

    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 24), archAccentMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(px, 4.4, 0);
    archGroup.add(glowRing);
  });

  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.35, 0.45), archPillarMat);
  archBeam.position.set(0, 5.2, 0);
  archBeam.castShadow = true;
  archGroup.add(archBeam);

  const archTex = createArchwayBannerTexture();
  disposableTextures.push(archTex);
  const archSignMat = new THREE.MeshStandardMaterial({
    map: archTex,
    emissive: 0xffffff,
    emissiveMap: archTex,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const archFrontSign = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 1.18), archSignMat);
  archFrontSign.position.set(0, 5.2, 0.24);
  archGroup.add(archFrontSign);

  const archBackSign = archFrontSign.clone();
  archBackSign.position.z = -0.24;
  archBackSign.rotation.y = Math.PI;
  archGroup.add(archBackSign);
  scene.add(archGroup);

  // 4. Trụ Đèn Giao thông Đổi màu tự động tại Ngã tư Sảnh
  const tlGroup = new THREE.Group();
  tlGroup.position.set(12.6, 0, 14.5);
  const tlPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 4.0, 12),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 })
  );
  tlPole.position.y = 2.0;
  tlGroup.add(tlPole);

  const tlBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.96, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  tlBox.position.set(0, 3.65, 0);
  tlGroup.add(tlBox);

  const redMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.2,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.2,
  });
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.8,
  });

  [
    { y: 3.92, mat: redMat },
    { y: 3.65, mat: amberMat },
    { y: 3.38, mat: greenMat },
  ].forEach(({ y, mat }) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), mat);
    bulb.position.set(0, y, 0.16);
    tlGroup.add(bulb);
  });
  scene.add(tlGroup);

  // 5. Hàng Đèn Đường Đại lộ Ven biển (InstancedMesh)
  const lampXs: number[] = [];
  for (let lx = -72; lx <= 72; lx += 12) {
    if (Math.abs(lx) > 8) lampXs.push(lx);
  }
  const totalLamps = lampXs.length * 2;
  const lampPoleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.07, 0.1, 4.5, 10),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 }),
    totalLamps
  );
  const streetLampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.3,
  });
  const lampBulbInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.55, 0.12, 0.26),
    streetLampBulbMat,
    totalLamps
  );

  let lIdx = 0;
  lampXs.forEach((lx) => {
    [14.4, 22.0].forEach((lz, side) => {
      dummy.position.set(lx, 2.25, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lampPoleInst.setMatrixAt(lIdx, dummy.matrix);

      dummy.position.set(lx, 4.48, lz + (side === 0 ? 0.35 : -0.35));
      dummy.updateMatrix();
      lampBulbInst.setMatrixAt(lIdx, dummy.matrix);
      lIdx++;
    });
  });
  lampPoleInst.instanceMatrix.needsUpdate = true;
  lampBulbInst.instanceMatrix.needsUpdate = true;
  scene.add(lampPoleInst, lampBulbInst);

  // 6. Khu Vịnh Biển & Bến Du Thuyền (SmartTravel Marina)
  const seawall = new THREE.Mesh(
    new THREE.BoxGeometry(190, 1.2, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 })
  );
  seawall.position.set(0, -0.45, 24.9);
  scene.add(seawall);

  const waterGeo = new THREE.PlaneGeometry(190, 56, 56, 22);
  waterGeo.rotateX(-Math.PI / 2);
  const waterBasePositions = new Float32Array(waterGeo.attributes.position.array);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0369a1,
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.55,
    transparent: true,
    opacity: 0.92,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, -0.55, 52.8);
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // Cầu cảng gỗ Bến Du Thuyền SmartTravel Marina (x = 14)
  const pierGroup = new THREE.Group();
  pierGroup.position.set(14, 0, 24.8);
  const pierWoodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.65 });
  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 13.5), pierWoodMat);
  mainDeck.position.set(0, 0.05, 6.6);
  mainDeck.receiveShadow = true;
  pierGroup.add(mainDeck);

  const crossDock = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.18, 2.6), pierWoodMat);
  crossDock.position.set(0, 0.05, 13.0);
  pierGroup.add(crossDock);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
  for (let pz = 2; pz <= 13; pz += 3.5) {
    [-1.9, 1.9].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.5, 10), postMat);
      post.position.set(px, -0.45, pz);
      pierGroup.add(post);
    });
  }
  scene.add(pierGroup);

  // 7. Khu Đô thị & Khách sạn Cao tầng Bao quanh (InstancedMesh + Cửa sổ phát sáng ban đêm)
  const buildingSpecs: { x: number; z: number; w: number; h: number; d: number; color: number }[] =
    [];
  const palette = [0xe2e8f0, 0xcbd5e1, 0xbae6fd, 0xfde68a, 0xfecdd3, 0xc7d2fe, 0x99f6e4];

  // Dãy cao ốc phía Bắc (phía sau Trụ sở HQ)
  for (let bx = -72; bx <= 72; bx += 9.5) {
    const h1 = 8 + ((Math.abs(bx * 7) % 17) + 3);
    buildingSpecs.push({
      x: bx,
      z: -25 - (Math.abs(bx) % 6),
      w: 6.8,
      h: h1,
      d: 6.5,
      color: palette[Math.abs(Math.round(bx)) % palette.length],
    });
    const h2 = 12 + ((Math.abs(bx * 13) % 18) + 2);
    buildingSpecs.push({
      x: bx + 3.5,
      z: -40 - (Math.abs(bx * 3) % 8),
      w: 7.5,
      h: h2,
      d: 7.5,
      color: palette[(Math.abs(Math.round(bx)) + 3) % palette.length],
    });
  }
  // Khối phố thương mại hai bên Đông & Tây Trụ sở HQ
  [-58, -46, -34, -24, 24, 34, 46, 58].forEach((bx, idx) => {
    [-8, 3].forEach((bz, jdx) => {
      const h = 6.5 + ((idx * 3 + jdx * 5) % 13);
      buildingSpecs.push({
        x: bx,
        z: bz,
        w: 6.4,
        h,
        d: 6.2,
        color: palette[(idx + jdx) % palette.length],
      });
    });
  });

  const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
  const bldgMat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.18 });
  const bldgInst = new THREE.InstancedMesh(bldgGeo, bldgMat, buildingSpecs.length);
  bldgInst.castShadow = true;
  bldgInst.receiveShadow = true;

  // Thu thập tọa độ cửa sổ cho InstancedMesh cửa sổ phát sáng về đêm
  const winTransforms: { x: number; y: number; z: number }[] = [];
  const cObj = new THREE.Color();

  buildingSpecs.forEach((b, idx) => {
    dummy.position.set(b.x, b.h / 2 - 0.1, b.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    bldgInst.setMatrixAt(idx, dummy.matrix);
    cObj.setHex(b.color);
    bldgInst.setColorAt(idx, cObj);

    const floors = Math.floor(b.h / 2.1);
    for (let fl = 1; fl < floors; fl++) {
      for (let wc = -1; wc <= 1; wc++) {
        if ((idx + fl + wc) % 2 === 0) {
          winTransforms.push({
            x: b.x + wc * (b.w * 0.26),
            y: fl * 2.0,
            z: b.z + b.d / 2 + 0.04,
          });
        }
      }
    }
  });
  bldgInst.instanceMatrix.needsUpdate = true;
  if (bldgInst.instanceColor) bldgInst.instanceColor.needsUpdate = true;
  scene.add(bldgInst);

  const buildingWindowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0xfef08a,
    emissiveIntensity: 0.12,
    roughness: 0.2,
  });
  const winInst = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.85, 0.95),
    buildingWindowMat,
    winTransforms.length
  );
  winTransforms.forEach((wt, idx) => {
    dummy.position.set(wt.x, wt.y, wt.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    winInst.setMatrixAt(idx, dummy.matrix);
  });
  winInst.instanceMatrix.needsUpdate = true;
  scene.add(winInst);

  // 8. Công viên Cây xanh & Hàng Cây Ven Biển (InstancedMesh)
  const treeCoords: [number, number, number][] = [];
  for (let tx = -76; tx <= 76; tx += 8.5) {
    if (Math.abs(tx) > 13) {
      treeCoords.push([tx, 12.2, 1.0]);
    }
    if (Math.abs(tx - 14) > 4) {
      treeCoords.push([tx + 2, 23.8, 1.15]);
    }
  }
  [-18.5, 18.5].forEach((tx) => {
    for (let tz = -12; tz <= 9; tz += 5.2) {
      treeCoords.push([tx, tz, 1.05]);
    }
  });

  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.24, 1.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 }),
    treeCoords.length
  );
  const crownInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.05, 1),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 }),
    treeCoords.length
  );
  crownInst.castShadow = true;

  treeCoords.forEach(([tx, tz, sc], idx) => {
    dummy.position.set(tx, 0.75 * sc, tz);
    dummy.rotation.set(0, idx * 0.6, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 2.05 * sc, tz);
    dummy.scale.set(sc, sc * 1.15, sc);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx, dummy.matrix);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  scene.add(trunkInst, crownInst);

  // 9. Bầu trời 4D: Mặt trời, Mặt trăng, Bầu trời Sao & Đám mây trôi
  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  sunOrb.position.set(35, 38, -42);
  scene.add(sunOrb);

  const moonOrb = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
  );
  moonOrb.position.set(-36, -15, -40);
  scene.add(moonOrb);

  const starPositions = new Float32Array(550 * 3);
  for (let i = 0; i < 550; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * (Math.PI * 0.44);
    const r = 78 + Math.random() * 14;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = Math.max(8, r * Math.cos(phi));
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 10;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.45,
    transparent: true,
    opacity: 0.0,
  });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    transparent: true,
    opacity: 0.85,
  });
  for (let ci = 0; ci < 9; ci++) {
    const cl = new THREE.Group();
    cl.position.set(-60 + ci * 16, 26 + (ci % 3) * 3, -32 + (ci % 2) * 18);
    [
      [0, 0, 0, 2.2],
      [-1.8, -0.3, 0.4, 1.6],
      [1.9, -0.2, -0.3, 1.7],
    ].forEach(([cx, cy, cz, cr]) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), cloudMat);
      puff.position.set(cx, cy, cz);
      puff.scale.set(1.5, 0.72, 1.1);
      cl.add(puff);
    });
    cloudGroup.add(cl);
  }
  scene.add(cloudGroup);

  return {
    waterMesh,
    waterBasePositions,
    cloudGroup,
    starField,
    starMat,
    sunOrb,
    moonOrb,
    streetLampBulbMat,
    buildingWindowMat,
    archSignMat,
    trafficLights: { redMat, amberMat, greenMat },
    disposableTextures,
  };
}
