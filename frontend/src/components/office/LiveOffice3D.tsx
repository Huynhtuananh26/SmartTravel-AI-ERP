import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {
  Anchor,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  Clapperboard,
  Clock,
  Coins,
  Crown,
  ExternalLink,
  Eye,
  Globe2,
  Home,
  Maximize2,
  Minimize2,
  Moon,
  MousePointerClick,
  Play,
  RefreshCw,
  Rocket,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Tag,
  UserCheck,
  Users,
  Video,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { erpApi, formatDateTimeVN, formatVND } from '../../services/api';
import { sound5D } from '../../services/sound5D';
import {
  AgentInfo,
  AttendanceRecord,
  DashboardOverview,
  TaskRecord,
  UserRole,
} from '../../types/erp';
import { RichMarkdownView } from '../tasks/TaskOutputBoard';
import { buildAgentsAndVehicles } from './scene/AgentsAndVehicles';
import { buildEffects5D, Effects5DRig } from './scene/Effects5D';
import { buildMetropolisEnvironment } from './scene/EnvironmentBuilder';
import { buildHeadquartersComplex, HeadquartersRig } from './scene/HeadquartersBuilder';
import {
  CAMERA_PRESETS_5D,
  CameraPreset5D,
  CINEMA_TOUR_WAYPOINTS,
  HQ_ROOMS,
  TimeOfDay4D,
  WeatherMode4D,
} from './scene/sceneConstants';

interface LiveOffice3DProps {
  overview: DashboardOverview | null;
  agents: AgentInfo[];
  attendances: AttendanceRecord[];
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  onQuickAssignAgent: (agentCode: string) => Promise<void>;
  onCustomAssignAgent: (agentCode: string, title: string) => Promise<void>;
  onExecuteCommand: (cmd: string, source: 'VOICE' | 'QUICK_ACTION' | 'MANUAL') => Promise<void>;
  onOpenFullTasksTab: (agentCode: string) => void;
  onNavigatePayroll: () => void;
  onResetOffice: () => void;
  autopilotRunning: boolean;
  onStartAutopilot: () => void;
  isRecording: boolean;
  recordingSeconds: number;
  onStartRecording: () => void;
  onStopRecording: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  payrollCelebrationSignal: number;
}

export const LiveOffice3D: React.FC<LiveOffice3DProps> = ({
  overview,
  agents,
  attendances,
  currentRole,
  onChangeRole,
  onQuickAssignAgent,
  onCustomAssignAgent,
  onExecuteCommand,
  onOpenFullTasksTab,
  onNavigatePayroll,
  onResetOffice,
  autopilotRunning,
  onStartAutopilot,
  isRecording,
  recordingSeconds,
  onStartRecording,
  onStopRecording,
  soundEnabled,
  onToggleSound,
  payrollCelebrationSignal,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);

  // Điều khiển 4D, 5D, Kiến trúc & Điện ảnh
  const [timeMode, setTimeMode] = useState<TimeOfDay4D>('day');
  const [autoTime4D, setAutoTime4D] = useState(false);
  const [weatherMode, setWeatherMode] = useState<WeatherMode4D>('clear');
  const [show5DLayer, setShow5DLayer] = useState(true);
  const [showRoofShell, setShowRoofShell] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [activePreset, setActivePreset] = useState<CameraPreset5D>('hq_closeup');
  const [autoRotate, setAutoRotate] = useState(false);
  const [isCinemaFullscreen, setIsCinemaFullscreen] = useState(false);

  // Panel thông tin nổi bên cạnh khi click vào phòng ban / nhân vật 3D (không che khuất mô hình 3D!)
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [drawerTask, setDrawerTask] = useState<TaskRecord | null>(null);
  const [loadingDrawerTask, setLoadingDrawerTask] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [submittingCustom, setSubmittingCustom] = useState(false);

  // Refs đồng bộ vào vòng lặp 60fps
  const agentsRef = useRef(agents);
  agentsRef.current = agents;
  const attendancesRef = useRef(attendances);
  attendancesRef.current = attendances;
  const roleRef = useRef(currentRole);
  roleRef.current = currentRole;
  const overviewRef = useRef(overview);
  overviewRef.current = overview;

  const timeModeRef = useRef(timeMode);
  timeModeRef.current = timeMode;
  const autoTimeRef = useRef(autoTime4D);
  autoTimeRef.current = autoTime4D;
  const weatherRef = useRef(weatherMode);
  weatherRef.current = weatherMode;
  const show5DRef = useRef(show5DLayer);
  show5DRef.current = show5DLayer;
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const cinemaTourRef = useRef(false);

  const hqRigRef = useRef<HeadquartersRig | null>(null);
  const effectsRigRef = useRef<Effects5DRig | null>(null);
  const setLabelsFnRef = useRef<((vis: boolean) => void) | null>(null);

  const cameraFlyRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(...CAMERA_PRESETS_5D.hq_closeup.pos),
    targetLook: new THREE.Vector3(...CAMERA_PRESETS_5D.hq_closeup.target),
  });

  // Bay Camera mượt tới một Preset hoặc Tour Điện ảnh
  const handleSelectCameraPreset = (preset: CameraPreset5D) => {
    setActivePreset(preset);
    if (preset === 'cinema_tour') {
      cinemaTourRef.current = true;
      cameraFlyRef.current.active = false;
      return;
    }
    cinemaTourRef.current = false;
    const cfg = CAMERA_PRESETS_5D[preset];
    cameraFlyRef.current = {
      active: true,
      targetPos: new THREE.Vector3(...cfg.pos),
      targetLook: new THREE.Vector3(...cfg.target),
    };
  };

  // Click trực tiếp vào phòng ban / nhân vật 3D -> Camera lượn mượt zoom sát vào phòng đó + Mở bảng bên cạnh
  const handleFocusUnit3D = (code: string) => {
    sound5D.playCommandBeep();
    setSelectedCode(code);
    cinemaTourRef.current = false;
    const spec = HQ_ROOMS[code];
    if (spec) {
      cameraFlyRef.current = {
        active: true,
        targetPos: new THREE.Vector3(...spec.cameraOffset),
        targetLook: new THREE.Vector3(spec.x, spec.y + 1.15, spec.z),
      };
    }
  };
  const focusUnitRef = useRef(handleFocusUnit3D);
  focusUnitRef.current = handleFocusUnit3D;

  // Khi có tín hiệu CEO duyệt trả lương -> Bắn Đồng xu Vàng 3D + Pháo hoa + Âm thanh 5D!
  const lastCelebrationRef = useRef(payrollCelebrationSignal);
  useEffect(() => {
    if (payrollCelebrationSignal > lastCelebrationRef.current) {
      lastCelebrationRef.current = payrollCelebrationSignal;
      effectsRigRef.current?.triggerPayrollCelebration();
      sound5D.playPayrollCelebration();
    }
  }, [payrollCelebrationSignal]);

  const handleManualPayrollFireworks = () => {
    effectsRigRef.current?.triggerPayrollCelebration();
    sound5D.playPayrollCelebration();
  };

  // Tải kết quả mới nhất khi mở bảng thông tin phòng ban bên cạnh
  useEffect(() => {
    if (!selectedCode) {
      setDrawerTask(null);
      return;
    }
    const spec = HQ_ROOMS[selectedCode];
    if (!spec || spec.isExecutive) {
      setDrawerTask(null);
      return;
    }
    let mounted = true;
    setLoadingDrawerTask(true);
    erpApi
      .getTasks(selectedCode)
      .then((list) => {
        if (mounted) {
          setDrawerTask(list[0] || null);
          setLoadingDrawerTask(false);
        }
      })
      .catch(() => {
        if (mounted) setLoadingDrawerTask(false);
      });
    return () => {
      mounted = false;
    };
  }, [selectedCode, overview?.task_counts?.completed]);

  // Bật/tắt Mái kính & Nhãn phòng
  useEffect(() => {
    if (hqRigRef.current) {
      hqRigRef.current.cutawayGroup.visible = showRoofShell;
    }
  }, [showRoofShell]);

  useEffect(() => {
    if (setLabelsFnRef.current) {
      setLabelsFnRef.current(showLabels);
    }
  }, [showLabels]);

  // Khởi tạo Thế giới 5D SmartTravel Metropolis & HQ
  useEffect(() => {
    const container = viewportRef.current;
    if (!container) return;

    const width = container.clientWidth || 1024;
    const height = container.clientHeight || 620;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7dd3fc);
    scene.fog = new THREE.Fog(0xbae6fd, 46, 118);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 220);
    camera.position.set(...CAMERA_PRESETS_5D.hq_closeup.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(width, height);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0';
    labelRenderer.domElement.style.left = '0';
    labelRenderer.domElement.style.pointerEvents = 'none';
    container.appendChild(labelRenderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS_5D.hq_closeup.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minPolarAngle = 0.16;
    controls.minDistance = 5.5;
    controls.maxDistance = 68;

    const stopAutoCameraOnDrag = () => {
      cameraFlyRef.current.active = false;
      cinemaTourRef.current = false;
    };
    controls.addEventListener('start', stopAutoCameraOnDrag);

    // Ánh sáng chính 4D
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.95);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xfffbeb, 0.6);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.65);
    sunLight.position.set(28, 40, 18);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.camera.left = -36;
    sunLight.shadow.camera.right = 36;
    sunLight.shadow.camera.top = 36;
    sunLight.shadow.camera.bottom = -36;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Dựng 4 tầng kiến trúc 5D tách module sạch sẽ
    const envRig = buildMetropolisEnvironment(scene);
    const hqRig = buildHeadquartersComplex(scene);
    hqRigRef.current = hqRig;

    const entitiesRig = buildAgentsAndVehicles(scene, (code) => focusUnitRef.current(code));
    setLabelsFnRef.current = entitiesRig.setLabelsVisible;

    const effectsRig = buildEffects5D(scene, envRig, {
      sunLight,
      hemiLight,
      ambientLight,
    });
    effectsRigRef.current = effectsRig;

    const allClickables: THREE.Object3D[] = [
      ...entitiesRig.clickableAgentMeshes,
      ...hqRig.clickableRoomFloors,
    ];

    // Raycasting click chọn phòng ban / nhân vật 3D
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(allClickables, false);
      if (hits.length > 0 && hits[0].object.userData?.agentCode) {
        focusUnitRef.current(hits[0].object.userData.agentCode);
      }
    };
    const onPointerMove = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(allClickables, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, Math.floor(entry.contentRect.width));
        const h = Math.max(380, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        labelRenderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Vòng lặp 60 FPS
    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;

      // Chế độ Tour Bay Điện ảnh (Cinema Fly-Through) qua 6 góc quay
      if (cinemaTourRef.current) {
        const segFloat = (t * 0.14) % CINEMA_TOUR_WAYPOINTS.length;
        const idxA = Math.floor(segFloat);
        const idxB = (idxA + 1) % CINEMA_TOUR_WAYPOINTS.length;
        const alpha = segFloat - idxA;
        const smoothAlpha = alpha * alpha * (3 - 2 * alpha);

        const wpA = CINEMA_TOUR_WAYPOINTS[idxA];
        const wpB = CINEMA_TOUR_WAYPOINTS[idxB];

        const desiredPos = new THREE.Vector3(...wpA.pos).lerp(
          new THREE.Vector3(...wpB.pos),
          smoothAlpha
        );
        const desiredLook = new THREE.Vector3(...wpA.target).lerp(
          new THREE.Vector3(...wpB.target),
          smoothAlpha
        );

        camera.position.lerp(desiredPos, 0.045);
        controls.target.lerp(desiredLook, 0.055);
      } else if (cameraFlyRef.current.active) {
        camera.position.lerp(cameraFlyRef.current.targetPos, 0.075);
        controls.target.lerp(cameraFlyRef.current.targetLook, 0.085);
        if (camera.position.distanceTo(cameraFlyRef.current.targetPos) < 0.12) {
          cameraFlyRef.current.active = false;
        }
      }

      controls.autoRotate = autoRotateRef.current && !cinemaTourRef.current;
      controls.autoRotateSpeed = 0.85;
      controls.update();

      // Cập nhật chiều 4D & 5D
      const { isNightLike } = effectsRig.update4DAnd5D({
        t,
        dt,
        timeMode: timeModeRef.current,
        autoCycle4D: autoTimeRef.current,
        weatherMode: weatherRef.current,
        show5DLayer: show5DRef.current,
        agents: agentsRef.current,
        attendances: attendancesRef.current,
      });

      // Cập nhật Nhân vật, Giao thông, Du thuyền & Máy bay
      const { anyBusy, anyCompleted } = entitiesRig.updateEntities(
        t,
        dt,
        agentsRef.current,
        roleRef.current,
        isNightLike
      );

      // Cập nhật Đạo cụ Động trong Trụ sở HQ & Màn hình LED Tường Chính ("CNTT 18-03")
      hqRig.holoWarTableMesh.rotation.y = t * 0.8;
      hqRig.holoWarTableMesh.rotation.x = Math.sin(t * 1.2) * 0.25;
      hqRig.salesGlobeMesh.rotation.y = t * 0.9;
      hqRig.opsRadarMesh.rotation.z = t * 2.2;
      hqRig.discordDishGroup.rotation.y = Math.sin(t * 0.7) * 0.65;
      hqRig.discordRing1.rotation.z = t * 1.5;
      hqRig.discordRing2.rotation.y = -t * 1.7;
      hqRig.discordBeaconMat.emissiveIntensity = anyCompleted
        ? 2.2 + Math.sin(t * 9) * 0.6
        : 1.3;

      const ov = overviewRef.current;
      const cashStr = formatVND(ov?.finance?.cash_balance ?? 625_000_000);
      const modeStr =
        ov?.active_ai_mode === 'GEMINI_LIVE' ? 'Gemini 2.5 Flash Live' : 'Smart Simulation Ready';
      const busyCnt = agentsRef.current.filter(
        (a) => a.role_type === 'AI_AGENT' && (a.status === 'PROCESSING' || a.status === 'PENDING_APPROVAL')
      ).length;
      hqRig.updateMainLedWall(cashStr, modeStr, busyCnt);
      hqRig.ledScreenMat.emissiveIntensity = anyBusy ? 1.18 + Math.sin(t * 6) * 0.18 : 0.92;

      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', stopAutoCameraOnDrag);
      controls.dispose();

      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);

      [...envRig.disposableTextures, ...hqRig.disposableTextures, ...entitiesRig.disposableTextures].forEach(
        (tx) => tx.dispose()
      );

      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material.dispose();
        }
      });
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      if (labelRenderer.domElement.parentNode === container) {
        container.removeChild(labelRenderer.domElement);
      }
    };
  }, []);

  const selectedAgent = selectedCode
    ? agents.find((a) => a.code === selectedCode) || null
    : null;
  const aiAgents = agents.filter((a) => a.role_type === 'AI_AGENT');

  const handleDrawerCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent || !customInput.trim() || submittingCustom) return;
    setSubmittingCustom(true);
    try {
      await onCustomAssignAgent(selectedAgent.code, customInput.trim());
      setCustomInput('');
    } finally {
      setSubmittingCustom(false);
    }
  };

  return (
    <div
      className={
        isCinemaFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-slate-950'
          : 'space-y-3'
      }
    >
      {/* SÂN KHẤU BẢN SAO SỐ DOANH NGHIỆP 5D */}
      <div
        className={`relative overflow-hidden border border-slate-800 bg-slate-950 shadow-xl ${
          isCinemaFullscreen ? 'flex-1' : 'rounded-2xl'
        }`}
      >
        {/* CINEMA FULLSCREEN TOP HUD (Chỉ hiện khi bật Toàn màn hình Điện ảnh) */}
        {isCinemaFullscreen && (
          <div className="pointer-events-auto absolute top-3 right-3 left-3 z-30 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-slate-950/75 px-4 py-2.5 text-white shadow-2xl backdrop-blur-xl">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600">
                  <Building2 className="h-4 w-4 text-white" />
                </div>
                <div>
                  <div className="text-xs font-extrabold tracking-wide">
                    SMARTTRAVEL 5D DIGITAL TWIN
                  </div>
                  <div className="text-[10px] text-sky-300">CNTT 18-03 • Live Enterprise Command</div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3 py-1">
                <Wallet className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-xs font-extrabold tabular-nums text-amber-300">
                  {formatVND(overview?.finance?.cash_balance ?? 625_000_000)}
                </span>
              </div>

              <div className="flex items-center rounded-xl border border-white/15 bg-white/5 p-0.5">
                <button
                  type="button"
                  onClick={() => onChangeRole('COO')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                    currentRole === 'COO' ? 'bg-indigo-600 text-white' : 'text-slate-300'
                  }`}
                >
                  <UserCheck className="h-3 w-3" />
                  <span>COO Huỳnh Tuấn Anh</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeRole('CEO')}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                    currentRole === 'CEO' ? 'bg-red-600 text-white' : 'text-slate-300'
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  <span>CEO Phạm Minh Dương</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onExecuteCommand('Tất cả làm việc triển khai chiến dịch cao điểm', 'QUICK_ACTION')
                }
                className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500"
              >
                <Rocket className="h-3.5 w-3.5" />
                <span>5 Phòng AI Làm việc</span>
              </button>

              <button
                type="button"
                disabled={autopilotRunning}
                onClick={onStartAutopilot}
                className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
              >
                <Sparkles className={`h-3.5 w-3.5 ${autopilotRunning ? 'animate-spin' : ''}`} />
                <span>{autopilotRunning ? 'Auto-Pilot...' : 'Auto-Pilot Demo'}</span>
              </button>

              {!isRecording ? (
                <button
                  type="button"
                  onClick={onStartRecording}
                  className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Quay Video</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStopRecording}
                  className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white ring-2 ring-red-300"
                >
                  <span className="h-2 w-2 animate-ping rounded-full bg-white" />
                  <span>Dừng ({recordingSeconds}s)</span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleSound}
                className="rounded-xl border border-white/15 bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
                title="Bật/Tắt Âm thanh & Giọng nói AI 5D"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-400" /> : <VolumeX className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setIsCinemaFullscreen(false)}
                className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/20"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Thu nhỏ</span>
              </button>
            </div>
          </div>
        )}

        {/* THANH ĐIỀU KHIỂN CAMERA ĐIỆN ẢNH & CHIỀU 4D / 5D */}
        <div
          className={`pointer-events-auto absolute left-3 z-20 flex flex-wrap items-center gap-1.5 ${
            isCinemaFullscreen ? 'top-[68px]' : 'top-3'
          } right-3 justify-between`}
        >
          {/* Cụm Góc quay Camera Điện ảnh */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-slate-950/75 p-1 backdrop-blur-md">
            {(
              [
                { key: 'city_overview', label: 'Toàn cảnh Đô thị', Icon: Globe2 },
                { key: 'hq_closeup', label: 'Trụ sở HQ', Icon: Building2 },
                { key: 'executives', label: 'Ban Giám đốc', Icon: Crown },
                { key: 'departments', label: '5 Phòng AI', Icon: Users },
                { key: 'marina', label: 'Vịnh Du thuyền', Icon: Anchor },
                { key: 'cinema_tour', label: 'Tour Điện ảnh', Icon: Clapperboard },
              ] as { key: CameraPreset5D; label: string; Icon: any }[]
            ).map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectCameraPreset(key)}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                  activePreset === key
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                cinemaTourRef.current = false;
                setAutoRotate((p) => !p);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                autoRotate ? 'bg-amber-500 text-slate-950' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <RefreshCw className={`h-3 w-3 ${autoRotate ? 'animate-spin' : ''}`} />
              <span>Tự xoay</span>
            </button>
          </div>

          {/* Cụm Chiều thứ 4 (Thời gian Ngày/Đêm) & Chiều thứ 5 (Hologram / Mở mái / Pháo hoa / Cinema) */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-slate-950/75 p-1 backdrop-blur-md">
            {(
              [
                { mode: 'dawn', label: 'Bình minh', Icon: Sunrise },
                { mode: 'day', label: 'Ban ngày', Icon: Sun },
                { mode: 'sunset', label: 'Hoàng hôn', Icon: Sunset },
                { mode: 'night', label: 'Đêm Neon', Icon: Moon },
              ] as { mode: TimeOfDay4D; label: string; Icon: any }[]
            ).map(({ mode, label, Icon }) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setAutoTime4D(false);
                  setTimeMode(mode);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                  !autoTime4D && timeMode === mode
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span className="hidden xl:inline">{label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => setAutoTime4D((p) => !p)}
              className={`rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                autoTime4D ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
              }`}
              title="Tự động trôi chu kỳ Ngày - Đêm 4D"
            >
              4D Auto
            </button>

            <button
              type="button"
              onClick={() =>
                setWeatherMode((w) => (w === 'clear' ? 'meteor_data' : 'clear'))
              }
              className={`rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                weatherMode === 'meteor_data'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
              title="Hiệu ứng Mưa sao băng dữ liệu 4D"
            >
              ☄️
            </button>

            <span className="mx-0.5 h-4 w-px bg-white/15" />

            <button
              type="button"
              onClick={() => setShow5DLayer((p) => !p)}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                show5DLayer
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
              title="Bật/Tắt Cột Biểu đồ Hologram KPI 5D"
            >
              <BarChart3 className="h-3 w-3" />
              <span>5D KPI</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRoofShell((p) => !p)}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                !showRoofShell
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
              title="Chế độ Mở mái / Xuyên tường nhìn rõ nội thất 6 phòng"
            >
              <Home className="h-3 w-3" />
              <span>{showRoofShell ? 'Đóng mái' : 'Mở mái'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLabels((p) => !p)}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                showLabels ? 'bg-white/20 text-white' : 'text-slate-400 hover:bg-white/10'
              }`}
              title="Ẩn/Hiện nhãn tên nổi trên phòng ban"
            >
              <Tag className="h-3 w-3" />
            </button>

            <button
              type="button"
              onClick={handleManualPayrollFireworks}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2 py-1 text-[10.5px] font-bold text-amber-300 ring-1 ring-amber-400/40 hover:bg-amber-500/30"
              title="Trình diễn hiệu ứng Mưa Đồng Xu Vàng & Pháo hoa Giải ngân Lương 5D"
            >
              <Coins className="h-3 w-3" />
              <span>Lương 5D</span>
            </button>

            <button
              type="button"
              onClick={onResetOffice}
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10"
              title="Đặt lại trạng thái bàn AI"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            {!isCinemaFullscreen && (
              <button
                type="button"
                onClick={() => setIsCinemaFullscreen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-indigo-500 to-blue-600 px-2.5 py-1 text-[10.5px] font-extrabold text-white shadow hover:opacity-95"
                title="Bung Toàn màn hình Điện ảnh (Cinema Fullscreen HUD)"
              >
                <Maximize2 className="h-3 w-3" />
                <span>Cinema</span>
              </button>
            )}
          </div>
        </div>

        {/* CANVAS WEBGL 5D CHÍNH */}
        <div
          ref={viewportRef}
          className={`relative w-full ${
            isCinemaFullscreen ? 'h-full min-h-screen' : 'h-[590px]'
          }`}
        />

        {/* PANEL THÔNG TIN PHÒNG BAN BÊN CẠNH (KHÔNG CHE MẤT MÔ HÌNH 3D KHI ZOOM VÀO PHÒNG!) */}
        {selectedAgent && (
          <div
            className={`pointer-events-auto absolute right-3 bottom-12 z-30 flex w-full max-w-sm flex-col overflow-hidden rounded-2xl border border-white/20 bg-slate-950/88 text-white shadow-2xl backdrop-blur-xl ${
              isCinemaFullscreen ? 'top-[122px]' : 'top-[86px]'
            }`}
          >
            <div className="h-1.5 w-full" style={{ backgroundColor: selectedAgent.avatar_color }} />
            <div className="flex items-start justify-between gap-2 border-b border-white/10 p-3.5">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow"
                  style={{ backgroundColor: selectedAgent.avatar_color }}
                >
                  {selectedAgent.role_type === 'EXECUTIVE' ? (
                    <Crown className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-extrabold text-white">{selectedAgent.full_name}</div>
                  <div className="text-[10.5px] text-sky-300">{selectedAgent.department_name}</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCode(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
              {selectedAgent.role_type === 'EXECUTIVE' ? (
                <>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3 leading-relaxed text-slate-200">
                    <div className="font-bold text-amber-300">{selectedAgent.title_label}</div>
                    <p className="mt-1 text-[11px]">{selectedAgent.current_task_title}</p>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-[10.5px]">
                      <div className="rounded-lg bg-white/5 p-2">
                        <div className="text-slate-400">Lương cơ bản</div>
                        <div className="font-bold text-white">
                          {formatVND(selectedAgent.base_salary)}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white/5 p-2">
                        <div className="text-slate-400">Phụ cấp lãnh đạo</div>
                        <div className="font-bold text-white">
                          {formatVND(selectedAgent.allowance)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {currentRole !== (selectedAgent.code as UserRole) && (
                      <button
                        type="button"
                        onClick={() => onChangeRole(selectedAgent.code as UserRole)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>Chuyển quyền sang {selectedAgent.full_name}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsCinemaFullscreen(false);
                        onNavigatePayroll();
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-500"
                    >
                      <span>Mở Bảng lương Phê duyệt 3 Cấp</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Tiến độ trực tiếp */}
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="truncate font-semibold text-slate-200">
                        {selectedAgent.current_task_title || 'Sẵn sàng nhận lệnh'}
                      </span>
                      <span className="ml-2 font-extrabold text-amber-300">
                        {selectedAgent.progress}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(6, selectedAgent.progress)}%`,
                          backgroundColor:
                            selectedAgent.status === 'COMPLETED'
                              ? '#10b981'
                              : selectedAgent.avatar_color,
                        }}
                      />
                    </div>
                  </div>

                  {/* Giao nhiệm vụ trực tiếp ngay tại phòng 3D */}
                  <form onSubmit={handleDrawerCustomSubmit} className="space-y-1.5">
                    <input
                      type="text"
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder={`Giao việc mới cho ${selectedAgent.department_name}...`}
                      className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="submit"
                        disabled={submittingCustom || !customInput.trim()}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-500 disabled:opacity-40"
                      >
                        <Send className="h-3 w-3" />
                        <span>Giao việc</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickAssignAgent(selectedAgent.code)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/25"
                      >
                        <Play className="h-3 w-3" />
                        <span>Chạy mẫu</span>
                      </button>
                    </div>
                  </form>

                  {/* Kết quả mới nhất */}
                  <div className="rounded-xl border border-white/10 bg-white/95 p-3 text-slate-900">
                    <div className="mb-1.5 flex items-center justify-between border-b border-slate-200 pb-1.5">
                      <span className="flex items-center gap-1 text-[11px] font-extrabold text-slate-800">
                        {drawerTask?.status === 'COMPLETED' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-amber-500" />
                        )}
                        Sản phẩm AI Mới nhất
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setIsCinemaFullscreen(false);
                          onOpenFullTasksTab(selectedAgent.code);
                        }}
                        className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-blue-600 hover:underline"
                      >
                        <span>Mở rộng</span>
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    </div>

                    {loadingDrawerTask ? (
                      <div className="py-6 text-center text-[11px] text-slate-500">
                        Đang đồng bộ hồ sơ...
                      </div>
                    ) : drawerTask ? (
                      <div className="max-h-60 overflow-y-auto pr-1">
                        <div className="text-[11px] font-bold text-slate-900">
                          {drawerTask.title}
                        </div>
                        <div className="mb-2 text-[10px] text-slate-400">
                          {formatDateTimeVN(drawerTask.created_at)}
                        </div>
                        {drawerTask.result_detail ? (
                          <RichMarkdownView content={drawerTask.result_detail} />
                        ) : (
                          <p className="text-[11px] text-blue-600">Đang xử lý nghiệp vụ AI...</p>
                        )}
                      </div>
                    ) : (
                      <p className="py-4 text-center text-[11px] text-slate-500">
                        Hãy bấm &quot;Chạy mẫu&quot; để AI thực thi ngay!
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Thanh hướng dẫn chân trang 5D */}
        <div className="pointer-events-none absolute right-3 bottom-2.5 left-3 z-20 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/80 px-2.5 py-1 font-medium text-slate-200 ring-1 ring-white/10 backdrop-blur-sm">
            <MousePointerClick className="h-3.5 w-3.5 text-amber-400" />
            <span>
              Click bất kỳ phòng / nhân vật 3D để <strong>Camera bay sát vào phòng</strong> &amp; mở hồ sơ bên cạnh
            </span>
          </div>
          <div className="hidden items-center gap-2 rounded-lg bg-slate-950/80 px-2.5 py-1 font-semibold text-sky-200 ring-1 ring-white/10 backdrop-blur-sm md:inline-flex">
            <span>🚌 Xe buýt 45c</span> • <span>🛥️ Vịnh Du thuyền</span> • <span>✈️ Máy bay</span> •{' '}
            <span>📊 5D Hologram</span>
          </div>
        </div>
      </div>

      {/* Dải Thẻ Điều khiển Nhanh 5 Phòng ban bên dưới (ẩn khi ở Cinema Fullscreen) */}
      {!isCinemaFullscreen && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {aiAgents.map((ag) => {
            const isBusy = ag.status === 'PROCESSING' || ag.status === 'PENDING_APPROVAL';
            const isFocused = selectedCode === ag.code;
            return (
              <div
                key={ag.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-2.5 shadow-sm transition ${
                  isFocused ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleFocusUnit3D(ag.code)}
                  className="flex items-center gap-1.5 text-left"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: ag.avatar_color }}
                  />
                  <span className="truncate text-[11px] font-bold text-slate-800 hover:text-blue-600">
                    {ag.department_name.replace('Phòng ', '')}
                  </span>
                </button>
                <div className="mt-2 flex items-center gap-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onQuickAssignAgent(ag.code)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-[10px] font-bold text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Play className="h-2.5 w-2.5" />
                    <span>Giao việc</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFocusUnit3D(ag.code)}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
                    title="Bay Camera vào phòng ban này"
                  >
                    <Eye className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
