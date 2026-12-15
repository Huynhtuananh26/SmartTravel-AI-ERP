import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { AgentInfo, AttendanceRecord } from '../../../types/erp';
import { EnvironmentRig } from './EnvironmentBuilder';
import {
  CEO_COIN_ORIGIN,
  COO_BEAM_ORIGIN,
  DISCORD_BEAM_TARGET,
  HQ_ROOMS,
  TimeOfDay4D,
  WeatherMode4D,
} from './sceneConstants';

interface AtmosphereTarget {
  skyHex: number;
  fogHex: number;
  sunPos: [number, number, number];
  moonPos: [number, number, number];
  sunColorHex: number;
  sunIntensity: number;
  hemiIntensity: number;
  ambientIntensity: number;
  starOpacity: number;
  lampEmissive: number;
  windowEmissive: number;
  isNightLike: boolean;
}

const ATMOSPHERE_PRESETS: Record<TimeOfDay4D, AtmosphereTarget> = {
  dawn: {
    skyHex: 0xfca5a5,
    fogHex: 0xfdba74,
    sunPos: [-45, 11, -18],
    moonPos: [40, -18, -30],
    sunColorHex: 0xfb923c,
    sunIntensity: 1.35,
    hemiIntensity: 0.78,
    ambientIntensity: 0.52,
    starOpacity: 0.15,
    lampEmissive: 0.65,
    windowEmissive: 0.45,
    isNightLike: false,
  },
  day: {
    skyHex: 0x7dd3fc,
    fogHex: 0xbae6fd,
    sunPos: [28, 40, 18],
    moonPos: [-40, -25, -30],
    sunColorHex: 0xfffbeb,
    sunIntensity: 1.65,
    hemiIntensity: 0.95,
    ambientIntensity: 0.62,
    starOpacity: 0.0,
    lampEmissive: 0.18,
    windowEmissive: 0.1,
    isNightLike: false,
  },
  sunset: {
    skyHex: 0xc2410c,
    fogHex: 0x9a3412,
    sunPos: [46, 8, 32],
    moonPos: [-36, 14, -34],
    sunColorHex: 0xf97316,
    sunIntensity: 1.4,
    hemiIntensity: 0.7,
    ambientIntensity: 0.48,
    starOpacity: 0.38,
    lampEmissive: 1.45,
    windowEmissive: 1.15,
    isNightLike: true,
  },
  night: {
    skyHex: 0x070e20,
    fogHex: 0x0b152e,
    sunPos: [0, -35, -30],
    moonPos: [-30, 32, -32],
    sunColorHex: 0x60a5fa,
    sunIntensity: 0.42,
    hemiIntensity: 0.42,
    ambientIntensity: 0.36,
    starOpacity: 0.95,
    lampEmissive: 2.5,
    windowEmissive: 1.85,
    isNightLike: true,
  },
};

interface HoloBarItem {
  code: string;
  group: THREE.Group;
  pillarMesh: THREE.Mesh;
  capRing: THREE.Mesh;
  labelEl: HTMLDivElement;
}

interface DeptEnergyStream {
  code: string;
  cooBeamLine: THREE.Line;
  cooCurve: THREE.QuadraticBezierCurve3;
  cooPackets: THREE.Mesh[];
  discordBeamLine: THREE.Line;
  discordCurve: THREE.QuadraticBezierCurve3;
  discordPackets: THREE.Mesh[];
}

interface GoldCoinParticle {
  mesh: THREE.Mesh;
  curve: THREE.QuadraticBezierCurve3;
  progress: number;
  speed: number;
  spinSpeed: number;
}

interface FireworkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface Effects5DRig {
  set5DDataVisible: (visible: boolean) => void;
  triggerPayrollCelebration: () => void;
  update4DAnd5D: (params: {
    t: number;
    dt: number;
    timeMode: TimeOfDay4D;
    autoCycle4D: boolean;
    weatherMode: WeatherMode4D;
    show5DLayer: boolean;
    agents: AgentInfo[];
    attendances: AttendanceRecord[];
  }) => { isNightLike: boolean; activeAutoTimeLabel?: TimeOfDay4D };
}

export function buildEffects5D(
  scene: THREE.Scene,
  envRig: EnvironmentRig,
  lights: {
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    ambientLight: THREE.AmbientLight;
  }
): Effects5DRig {
  // 1. Cột Biểu đồ Hologram KPI & Hiệu suất 5D phía trên 5 Phòng ban AI
  const holoGroup = new THREE.Group();
  const holoBars: Record<string, HoloBarItem> = {};

  Object.values(HQ_ROOMS).forEach((spec) => {
    if (spec.isExecutive) return;
    const col = new THREE.Color(spec.hexColor);
    const g = new THREE.Group();
    g.position.set(spec.x + 1.85, 0.2, spec.z + 1.55);

    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.52, 0.06, 18),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.0,
      })
    );
    g.add(baseDisc);

    const pillarMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 1.0, 6),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.52,
        roughness: 0.15,
      })
    );
    pillarMesh.position.y = 0.5;
    g.add(pillarMesh);

    const capRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.03, 8, 24),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: col,
        emissiveIntensity: 1.5,
      })
    );
    capRing.rotation.x = Math.PI / 2;
    capRing.position.y = 1.05;
    g.add(capRing);

    const labelEl = document.createElement('div');
    labelEl.className =
      'pointer-events-none whitespace-nowrap rounded-md border border-cyan-300/60 bg-slate-950/85 px-1.5 py-0.5 text-[9px] font-extrabold text-cyan-200 shadow';
    labelEl.textContent = 'KPI 96đ';
    const labelObj = new CSS2DObject(labelEl);
    labelObj.position.set(0, 1.45, 0);
    pillarMesh.add(labelObj);

    holoGroup.add(g);
    holoBars[spec.code] = { code: spec.code, group: g, pillarMesh, capRing, labelEl };
  });
  scene.add(holoGroup);

  // 2. Cầu vồng Tia Năng lượng Bezier 5D (COO -> Phòng ban AI -> Trạm Vệ Tinh Discord)
  const streams: Record<string, DeptEnergyStream> = {};
  Object.values(HQ_ROOMS).forEach((spec) => {
    if (spec.isExecutive) return;
    const deptColor = new THREE.Color(spec.hexColor);
    const deskTarget = new THREE.Vector3(spec.x, 1.4, spec.z);

    const midCoo = new THREE.Vector3(
      (COO_BEAM_ORIGIN.x + deskTarget.x) * 0.5,
      4.6,
      (COO_BEAM_ORIGIN.z + deskTarget.z) * 0.5
    );
    const cooCurve = new THREE.QuadraticBezierCurve3(COO_BEAM_ORIGIN, midCoo, deskTarget);
    const cooGeo = new THREE.BufferGeometry().setFromPoints(cooCurve.getPoints(30));
    const cooBeamLine = new THREE.Line(
      cooGeo,
      new THREE.LineBasicMaterial({
        color: deptColor,
        transparent: true,
        opacity: 0.72,
      })
    );
    cooBeamLine.visible = false;
    scene.add(cooBeamLine);

    const cooPktMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: deptColor,
      emissiveIntensity: 2.2,
    });
    const cooPackets: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), cooPktMat);
      p.visible = false;
      scene.add(p);
      cooPackets.push(p);
    }

    const midDiscord = new THREE.Vector3(
      (deskTarget.x + DISCORD_BEAM_TARGET.x) * 0.5,
      6.4,
      (deskTarget.z + DISCORD_BEAM_TARGET.z) * 0.5
    );
    const discordCurve = new THREE.QuadraticBezierCurve3(
      deskTarget,
      midDiscord,
      DISCORD_BEAM_TARGET
    );
    const dcGeo = new THREE.BufferGeometry().setFromPoints(discordCurve.getPoints(30));
    const discordBeamLine = new THREE.Line(
      dcGeo,
      new THREE.LineBasicMaterial({
        color: 0x818cf8,
        transparent: true,
        opacity: 0.65,
      })
    );
    discordBeamLine.visible = false;
    scene.add(discordBeamLine);

    const dcPktMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x6366f1,
      emissiveIntensity: 2.2,
    });
    const discordPackets: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const dp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), dcPktMat);
      dp.visible = false;
      scene.add(dp);
      discordPackets.push(dp);
    }

    streams[spec.code] = {
      code: spec.code,
      cooBeamLine,
      cooCurve,
      cooPackets,
      discordBeamLine,
      discordCurve,
      discordPackets,
    };
  });

  // 3. Hiệu ứng Thời tiết 4D: Mưa Sao Băng Dữ Liệu (Data Meteor Shower)
  const meteors: { mesh: THREE.Mesh; speed: number }[] = [];
  const meteorGeo = new THREE.ConeGeometry(0.08, 2.2, 6);
  meteorGeo.rotateZ(Math.PI * 0.35);
  const meteorMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.8,
  });
  for (let mi = 0; mi < 18; mi++) {
    const m = new THREE.Mesh(meteorGeo, meteorMat);
    m.position.set(
      -40 + Math.random() * 80,
      14 + Math.random() * 24,
      -30 + Math.random() * 55
    );
    m.visible = false;
    scene.add(m);
    meteors.push({ mesh: m, speed: 14 + Math.random() * 10 });
  }

  // 4. Sự kiện 5D "PAYROLL CELEBRATION": Đồng xu Vàng 3D từ Phòng CEO + Pháo hoa Ánh sáng 3D trên nóc HQ!
  const coinGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16);
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.2,
    metalness: 0.9,
    roughness: 0.15,
  });

  const activeCoins: GoldCoinParticle[] = [];
  const activeFireworks: FireworkParticle[] = [];
  let celebrationTimer = 0;

  const deptTargets = Object.values(HQ_ROOMS)
    .filter((r) => !r.isExecutive)
    .map((r) => new THREE.Vector3(r.x, 1.3, r.z));

  // Khởi tạo sẵn pool đồng xu vàng & hạt pháo hoa để không cấp phát bộ nhớ lúc runtime
  for (let ci = 0; ci < 35; ci++) {
    const target = deptTargets[ci % deptTargets.length];
    const mid = new THREE.Vector3(
      (CEO_COIN_ORIGIN.x + target.x) * 0.5 + (Math.random() - 0.5) * 1.6,
      5.2 + Math.random() * 1.8,
      (CEO_COIN_ORIGIN.z + target.z) * 0.5
    );
    const curve = new THREE.QuadraticBezierCurve3(CEO_COIN_ORIGIN.clone(), mid, target.clone());
    const mesh = new THREE.Mesh(coinGeo, coinMat);
    mesh.visible = false;
    scene.add(mesh);
    activeCoins.push({
      mesh,
      curve,
      progress: -(ci * 0.06),
      speed: 0.48 + (ci % 4) * 0.08,
      spinSpeed: 6 + (ci % 5),
    });
  }

  const fwColors = [0xfde047, 0x34d399, 0x38bdf8, 0xf472b6, 0xfb923c];
  const fwGeo = new THREE.SphereGeometry(0.14, 8, 8);
  for (let bi = 0; bi < 3; bi++) {
    const fwMat = new THREE.MeshBasicMaterial({ color: fwColors[bi] });
    for (let pi = 0; pi < 26; pi++) {
      const m = new THREE.Mesh(fwGeo, bi === 0 ? fwMat : new THREE.MeshBasicMaterial({ color: fwColors[(bi + pi) % fwColors.length] }));
      m.visible = false;
      scene.add(m);
      activeFireworks.push({
        mesh: m,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1.8,
      });
    }
  }

  const triggerPayrollCelebration = () => {
    celebrationTimer = 5.5; // Hiệu ứng kéo dài 5.5 giây hoành tráng
    activeCoins.forEach((c, idx) => {
      c.progress = -(idx % 7) * 0.12;
      c.mesh.visible = true;
    });

    const burstCenters = [
      new THREE.Vector3(-6, 9.5, -4),
      new THREE.Vector3(0, 11.2, -2),
      new THREE.Vector3(6, 9.8, -4),
    ];
    activeFireworks.forEach((fw, idx) => {
      const center = burstCenters[idx % burstCenters.length];
      fw.mesh.position.copy(center);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = 3.2 + Math.random() * 4.5;
      fw.vel.set(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd * 0.85 + 2.0,
        Math.sin(phi) * Math.sin(theta) * spd
      );
      fw.life = 0;
      fw.maxLife = 1.6 + Math.random() * 0.9;
      fw.mesh.visible = true;
    });
  };

  const set5DDataVisible = (visible: boolean) => {
    holoGroup.visible = visible;
  };

  const workingSkyColor = new THREE.Color(ATMOSPHERE_PRESETS.day.skyHex);
  const workingFogColor = new THREE.Color(ATMOSPHERE_PRESETS.day.fogHex);
  const workingSunColor = new THREE.Color(ATMOSPHERE_PRESETS.day.sunColorHex);
  const targetColorTmp = new THREE.Color();

  const update4DAnd5D: Effects5DRig['update4DAnd5D'] = ({
    t,
    dt,
    timeMode,
    autoCycle4D,
    weatherMode,
    show5DLayer,
    agents,
    attendances,
  }) => {
    // 1. Chiều thứ 4 (4D): Chu kỳ Ngày / Đêm + Sóng Vịnh Biển + Đèn Giao thông + Mây trôi
    let effectiveMode: TimeOfDay4D = timeMode;
    if (autoCycle4D) {
      const modes: TimeOfDay4D[] = ['dawn', 'day', 'sunset', 'night'];
      effectiveMode = modes[Math.floor((t * 0.08) % modes.length)];
    }
    const preset = ATMOSPHERE_PRESETS[effectiveMode];
    const lerpAlpha = Math.min(1, dt * 2.4);

    targetColorTmp.setHex(preset.skyHex);
    workingSkyColor.lerp(targetColorTmp, lerpAlpha);
    scene.background = workingSkyColor;

    if (scene.fog instanceof THREE.Fog) {
      targetColorTmp.setHex(preset.fogHex);
      workingFogColor.lerp(targetColorTmp, lerpAlpha);
      scene.fog.color.copy(workingFogColor);
    }

    targetColorTmp.setHex(preset.sunColorHex);
    workingSunColor.lerp(targetColorTmp, lerpAlpha);
    lights.sunLight.color.copy(workingSunColor);
    lights.sunLight.intensity = THREE.MathUtils.lerp(
      lights.sunLight.intensity,
      preset.sunIntensity,
      lerpAlpha
    );
    lights.sunLight.position.lerp(new THREE.Vector3(...preset.sunPos), lerpAlpha);

    lights.hemiLight.intensity = THREE.MathUtils.lerp(
      lights.hemiLight.intensity,
      preset.hemiIntensity,
      lerpAlpha
    );
    lights.ambientLight.intensity = THREE.MathUtils.lerp(
      lights.ambientLight.intensity,
      preset.ambientIntensity,
      lerpAlpha
    );

    envRig.sunOrb.position.lerp(new THREE.Vector3(...preset.sunPos), lerpAlpha);
    envRig.moonOrb.position.lerp(new THREE.Vector3(...preset.moonPos), lerpAlpha);
    envRig.starMat.opacity = THREE.MathUtils.lerp(
      envRig.starMat.opacity,
      preset.starOpacity,
      lerpAlpha
    );
    envRig.streetLampBulbMat.emissiveIntensity = THREE.MathUtils.lerp(
      envRig.streetLampBulbMat.emissiveIntensity,
      preset.lampEmissive,
      lerpAlpha
    );
    envRig.buildingWindowMat.emissiveIntensity = THREE.MathUtils.lerp(
      envRig.buildingWindowMat.emissiveIntensity,
      preset.windowEmissive,
      lerpAlpha
    );

    // Sóng nước Vịnh Biển SmartTravel Marina nhấp nhô mượt
    const posAttr = envRig.waterMesh.geometry.attributes.position as THREE.BufferAttribute;
    const baseArr = envRig.waterBasePositions;
    for (let i = 0; i < posAttr.count; i++) {
      const bx = baseArr[i * 3];
      const bz = baseArr[i * 3 + 2];
      posAttr.array[i * 3 + 1] =
        Math.sin(bx * 0.18 + t * 1.9) * 0.12 + Math.cos(bz * 0.22 + t * 1.5) * 0.1;
    }
    posAttr.needsUpdate = true;

    // Mây trôi nhẹ trên bầu trời
    envRig.cloudGroup.children.forEach((cl, idx) => {
      cl.position.x += (0.55 + (idx % 3) * 0.2) * dt;
      if (cl.position.x > 80) cl.position.x = -80;
    });

    // Đèn giao thông đổi màu tự động (Xanh -> Vàng -> Đỏ)
    const tlCycle = t % 12;
    envRig.trafficLights.greenMat.emissiveIntensity = tlCycle < 6 ? 2.0 : 0.15;
    envRig.trafficLights.amberMat.emissiveIntensity = tlCycle >= 6 && tlCycle < 8 ? 2.0 : 0.15;
    envRig.trafficLights.redMat.emissiveIntensity = tlCycle >= 8 ? 2.0 : 0.15;

    // Thời tiết Mưa sao băng dữ liệu 4D
    meteors.forEach((m, idx) => {
      if (weatherMode !== 'meteor_data') {
        m.mesh.visible = false;
        return;
      }
      m.mesh.visible = true;
      m.mesh.position.x -= m.speed * dt * 0.8;
      m.mesh.position.y -= m.speed * dt;
      if (m.mesh.position.y < 1.5) {
        m.mesh.position.set(-25 + ((idx * 11) % 75), 24 + (idx % 5) * 4, -22 + ((idx * 7) % 42));
      }
    });

    // 2. Chiều thứ 5 (5D): Cột Hologram KPI & Cầu vồng Tia Dữ Liệu Bezier
    holoGroup.visible = show5DLayer;
    if (show5DLayer) {
      Object.values(holoBars).forEach((bar, idx) => {
        const att = attendances.find((a) => a.agent_code === bar.code);
        const ag = agents.find((a) => a.code === bar.code);
        const kpi = att?.kpi_score ?? 95;
        const tasksDone = att?.tasks_completed ?? 15;
        const boost = ag?.status === 'PROCESSING' ? 0.35 : 0;
        const targetH = Math.max(0.8, (kpi / 100) * 2.5 + boost);

        bar.pillarMesh.scale.y = THREE.MathUtils.lerp(bar.pillarMesh.scale.y, targetH, 0.08);
        bar.pillarMesh.position.y = bar.pillarMesh.scale.y * 0.5;
        bar.capRing.position.y = bar.pillarMesh.scale.y + 0.08 + Math.sin(t * 3 + idx) * 0.04;
        bar.capRing.rotation.z = t * 1.5;

        const txt = `KPI ${kpi}đ • ${tasksDone} việc`;
        if (bar.labelEl.textContent !== txt) {
          bar.labelEl.textContent = txt;
        }
      });
    }

    // Tia dữ liệu Bezier COO -> Phòng ban AI -> Tháp Vệ Tinh Discord
    Object.values(streams).forEach((st) => {
      const ag = agents.find((a) => a.code === st.code);
      const status = ag?.status || 'READY';

      if (status === 'PROCESSING') {
        st.cooBeamLine.visible = true;
        st.cooPackets.forEach((pkt, pIdx) => {
          pkt.visible = true;
          const u = (t * 0.72 + pIdx * 0.25) % 1;
          st.cooCurve.getPoint(u, pkt.position);
          pkt.scale.setScalar(0.75 + Math.sin(u * Math.PI) * 0.65);
        });
        st.discordBeamLine.visible = false;
        st.discordPackets.forEach((p) => (p.visible = false));
      } else if (status === 'COMPLETED') {
        st.cooBeamLine.visible = false;
        st.cooPackets.forEach((p) => (p.visible = false));
        st.discordBeamLine.visible = true;
        st.discordPackets.forEach((dp, pIdx) => {
          dp.visible = true;
          const u = (t * 0.58 + pIdx * 0.33) % 1;
          st.discordCurve.getPoint(u, dp.position);
          dp.scale.setScalar(0.75 + Math.sin(u * Math.PI) * 0.55);
        });
      } else {
        st.cooBeamLine.visible = false;
        st.cooPackets.forEach((p) => (p.visible = false));
        st.discordBeamLine.visible = false;
        st.discordPackets.forEach((p) => (p.visible = false));
      }
    });

    // 3. Hoạt ảnh Payroll Celebration (Đồng xu Vàng 3D bay từ CEO + Pháo hoa trên bầu trời HQ)
    if (celebrationTimer > 0) {
      celebrationTimer -= dt;
      activeCoins.forEach((c) => {
        c.progress += c.speed * dt;
        if (c.progress >= 0 && c.progress <= 1) {
          c.mesh.visible = true;
          c.curve.getPoint(c.progress, c.mesh.position);
          c.mesh.rotation.y += c.spinSpeed * dt;
          c.mesh.rotation.z += c.spinSpeed * 0.5 * dt;
        } else if (c.progress > 1 && celebrationTimer > 1.2) {
          c.progress = 0; // Lặp thêm đợt xu vàng trong thời gian ăn mừng
        } else {
          c.mesh.visible = false;
        }
      });

      activeFireworks.forEach((fw, idx) => {
        fw.life += dt;
        if (fw.life <= fw.maxLife) {
          fw.mesh.visible = true;
          fw.mesh.position.addScaledVector(fw.vel, dt);
          fw.vel.y -= 4.8 * dt; // Trọng lực pháo hoa rơi nhẹ
          const ratio = 1 - fw.life / fw.maxLife;
          fw.mesh.scale.setScalar(Math.max(0.1, ratio * 1.3));
        } else if (celebrationTimer > 2.0) {
          // Nổ đợt pháo hoa thứ 2
          const centerX = ((idx % 3) - 1) * 6.5;
          fw.mesh.position.set(centerX, 10 + (idx % 2) * 1.8, -3);
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.random() * Math.PI;
          const spd = 3.5 + Math.random() * 4.0;
          fw.vel.set(
            Math.sin(phi) * Math.cos(theta) * spd,
            Math.cos(phi) * spd * 0.8 + 2.2,
            Math.sin(phi) * Math.sin(theta) * spd
          );
          fw.life = 0;
        } else {
          fw.mesh.visible = false;
        }
      });

      if (celebrationTimer <= 0) {
        activeCoins.forEach((c) => (c.mesh.visible = false));
        activeFireworks.forEach((f) => (f.mesh.visible = false));
      }
    }

    return {
      isNightLike: preset.isNightLike,
      activeAutoTimeLabel: autoCycle4D ? effectiveMode : undefined,
    };
  };

  return {
    set5DDataVisible,
    triggerPayrollCelebration,
    update4DAnd5D,
  };
}
