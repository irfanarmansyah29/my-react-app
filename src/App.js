import React, { useState, useEffect } from "react";
import {
  Home,
  Lightbulb,
  Wind,
  Thermometer,
  Lock,
  Camera,
  Wifi,
  Settings,
  Clock,
  Activity,
  Bell,
  Plus,
  Edit2,
  Trash2,
  Download,
  Filter,
  AlertTriangle,
  Power,
  ChevronRight,
  // ── ICONS TAMBAHAN UNTUK CCTV ──
  Video,
  VideoOff,
  Maximize2,
  X,
  RefreshCw,
  Droplets,
  Zap,
  FolderOpen,
  Image,
} from "lucide-react";

// Firebase imports
import { auth, db } from "./firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";

// Realtime Database imports (GANTI YANG INI)
import {
  ref,
  set,
  onValue,
  remove,
  onChildAdded,
  onChildChanged,
} from "firebase/database";

export default function SmartHomeDashboard() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [currentPage, setCurrentPage] = useState("dashboard");
  const [loginEmail, setLoginEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(true);

  // Registration states
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regFullName, setRegFullName] = useState("");
  const [regError, setRegError] = useState("");

  const [currentUser, setCurrentUser] = useState(null);

  // ── TAMBAHAN: Bell dropdown ───────────────────────────────────────────────
  const [showBell, setShowBell] = useState(false);

  // ── TAMBAHAN: State CCTV ─────────────────────────────────────────────────
  const [cameras, setCameras] = useState({});
  const [fullscreenCam, setFullscreenCam] = useState(null);
  const [snapshots, setSnapshots] = useState({});
  const [snapLoading, setSnapLoading] = useState({});
  const [showCamForm, setShowCamForm] = useState(false);
  const [newCam, setNewCam] = useState({ name: "", location: "", ip: "" });
  const [sdLoading, setSdLoading] = useState({});
  const [showGaleri, setShowGaleri] = useState(false);
  const [galeriCam, setGaleriCam] = useState(null);
  const [galeriData, setGaleriData] = useState([]);
  const [galeriLoading, setGaleriLoading] = useState(false);
  // ── State Laporan ─────────────────────────────────────────
  const [showLaporan, setShowLaporan] = useState(false);
  const [laporanType, setLaporanType] = useState("aktivitas");
  const [sensorHistory, setSensorHistory] = useState([]);
  const [cctvHistory, setCctvHistory] = useState([]);

  // ── State filter riwayat sensor ──────────────────────────
  const [filterTanggal, setFilterTanggal] = useState("");
  const [filterJamDari, setFilterJamDari] = useState("");
  const [filterJamSampai, setFilterJamSampai] = useState("");
  const [historyLoading, setHistoryLoading] = useState(false);

  // ── State Pencarian Perangkat ─────────────────────────────
  const [searchDevice, setSearchDevice] = useState("");

  // ── State Jadwal Aktif ────────────────────────────────────
  const [jadwalTimer, setJadwalTimer] = useState(null);

  // ── State Realtime Status ─────────────────────────────────
  const [lastUpdate, setLastUpdate] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState("connecting");

  // ── State rekam video browser ──────────────────────────────
  const [isRecording, setIsRecording] = useState({});
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [recordedChunks, setRecordedChunks] = useState([]);

  // ── State filter galeri ────────────────────────────────────
  const [galeriFilter, setGaleriFilter] = useState("semua");

  // ── State timelapse toggle ─────────────────────────────────
  const [timelapseOn, setTimelapseOn] = useState({});

  // ── State PIN Keamanan ────────────────────────────────────
  const [pinAktif, setPinAktif] = useState(
    () => !!localStorage.getItem("smarthome_pin"),
  );
  const [pinValue, setPinValue] = useState(
    () => localStorage.getItem("smarthome_pin") || "",
  );
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [pinTarget, setPinTarget] = useState(null);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pinSetupStep, setPinSetupStep] = useState(1);
  const [pinSetupTemp, setPinSetupTemp] = useState("");

  // ── State Telegram ────────────────────────────────────────
  const [telegramToken, setTelegramToken] = useState(
    () => localStorage.getItem("tg_token") || "",
  );
  const [telegramChatId, setTelegramChatId] = useState(
    () => localStorage.getItem("tg_chatid") || "",
  );
  const [telegramAktif, setTelegramAktif] = useState(
    () => localStorage.getItem("tg_aktif") === "true",
  );
  const [showTelegramSetup, setShowTelegramSetup] = useState(false);
  const [modeTidurAktif, setModeTidurAktif] = useState(false);

  // ── State Cuaca ───────────────────────────────────────────
  const [cuaca, setCuaca] = useState(null);
  const [cuacaLoading, setCuacaLoading] = useState(false);

  // ── State Statistik & Sistem ──────────────────────────────
  const [deviceStats, setDeviceStats] = useState({});
  const deviceOnTime = React.useRef({});
  const [aktivitasLoaded, setAktivitasLoaded] = useState(false);
  const [systemInfo, setSystemInfo] = useState({
    ntpSynced: false,
    esp32Jam: "--:--",
    jadwalLoaded: 0,
    esp32Ip: "",
    wifiRssi: 0,
    uptime: 0,
  });

  // ── State Tema & Suara ────────────────────────────────────
  const [lightMode, setLightMode] = useState(
    () => localStorage.getItem("smarthome_theme") === "light",
  );
  const [suaraAktif, setSuaraAktif] = useState(
    () => localStorage.getItem("smarthome_suara") !== "off",
  );

  // ── State Filter Laporan Aktivitas ────────────────────────
  const [filterAktivitasTgl, setFilterAktivitasTgl] = useState("");
  const [filterAktivitasBulan, setFilterAktivitasBulan] = useState("");

  const [devices, setDevices] = useState({
    lampu_ruang_tamu: {
      name: "Lampu Ruang Tamu",
      type: "light",
      on: false,
      brightness: 75,
      location: "Ruang Tamu",
      id: "ESP32-001",
    },
    lampu_kamar_tidur: {
      name: "Lampu Kamar Tidur",
      type: "light",
      on: false,
      brightness: 50,
      location: "Kamar Tidur",
      id: "ESP32-002",
    },
    kipas_ruang_tamu: {
      name: "Kipas Ruang Tamu",
      type: "fan",
      on: false,
      speed: 2,
      location: "Ruang Tamu",
      id: "ESP32-003",
    },
    ac_kamar: {
      name: "AC Kamar",
      type: "ac",
      on: false,
      temp: 24,
      location: "Kamar Tidur",
      id: "ESP32-004",
    },
  });

  const [sensors, setSensors] = useState({
    suhu_ruang_tamu: { value: 29.4, unit: "°C", status: "normal" },
    kelembapan: { value: 67, unit: "%", status: "normal" },
    sensor_asap: {
      value: 0,
      raw: 0,
      status: "normal",
      keterangan: "Udara Bersih",
      type: "MQ-135",
    },
    sensor_gerak: { value: "Tidak Ada Aktivitas", status: "normal" },
  });

  const [schedules, setSchedules] = useState([
    {
      id: 1,
      device: "lampu_ruang_tamu",
      time: "18:00",
      action: "ON",
      description: "Nyalakan lampu teras sore",
      active: true,
    },
    {
      id: 2,
      device: "ac_kamar",
      time: "22:00",
      action: "ON",
      description: "AC kamar sebelum tidur",
      active: true,
    },
  ]);

  const [activities, setActivities] = useState([
    {
      id: 1,
      timestamp: "2025-12-16T09:06:10Z",
      type: "control",
      device: "Lampu Ruang Tamu",
      action: "ON",
      user: "Irfan",
    },
    {
      id: 2,
      timestamp: "2025-12-16T09:08:40Z",
      type: "automation",
      device: "Kipas",
      action: "ON",
      user: "System",
    },
    {
      id: 3,
      timestamp: "2025-12-16T09:15:10Z",
      type: "voice",
      device: "Kipas",
      action: "OFF",
      user: "Irfan",
    },
  ]);

  const [notifications, setNotifications] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [showDeviceForm, setShowDeviceForm] = useState(false);
  const [deviceFormMode, setDeviceFormMode] = useState("add");
  const [scheduleFormMode, setScheduleFormMode] = useState("add");
  const [newDevice, setNewDevice] = useState({
    name: "",
    type: "",
    location: "",
    id: "",
    ip: "",
    description: "",
  });
  const [newSchedule, setNewSchedule] = useState({
    device: "",
    time: "",
    action: "ON",
    description: "",
    active: true,
  });

  const pushNotification = (type, title, message) => {
    setNotifications((prev) => {
      const recent = prev.find(
        (n) =>
          n.title === title &&
          Date.now() - new Date(n.timestamp).getTime() < 30000,
      );

      if (recent) return prev;

      return [
        {
          id: Date.now(),
          type,
          title,
          message,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  };
  // ── Preferensi tema & suara ──────────────────────────────
  useEffect(() => {
    localStorage.setItem("smarthome_theme", lightMode ? "light" : "dark");
    const sid = "sh-light-css";
    if (lightMode) {
      if (!document.getElementById(sid)) {
        const s = document.createElement("style");
        s.id = sid;
        s.textContent = `
          .smh-root{background:linear-gradient(135deg,#dcfce7,#f0fdf4,#d1fae5)!important}
          .smh-root .bg-white\/10{background:rgba(0,120,0,0.07)!important}
          .smh-root .bg-white\/5{background:rgba(0,120,0,0.04)!important}
          .smh-root .bg-slate-900{background:#f0fdf4!important}
          .smh-root .text-white{color:#14532d!important}
          .smh-root .text-green-200,.smh-root .text-blue-200{color:#166534!important}
          .smh-root .border-white\/20,.smh-root .border-white\/10{border-color:rgba(0,120,0,0.18)!important}
          .smh-root input,.smh-root select{background:rgba(0,120,0,0.06)!important;color:#14532d!important}
        `;
        document.head.appendChild(s);
      }
    } else {
      const el = document.getElementById(sid);
      if (el) el.remove();
    }
  }, [lightMode]);
  useEffect(() => {
    localStorage.setItem("smarthome_suara", suaraAktif ? "on" : "off");
  }, [suaraAktif]);

  // ── Load cuaca dari Open-Meteo ────────────────────────────
  useEffect(() => {
    if (!isLoggedIn) return;
    setCuacaLoading(true);
    const fetchCuaca = () =>
      fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=-6.2&longitude=106.8&current_weather=true&hourly=relative_humidity_2m&timezone=Asia%2FJakarta",
      )
        .then((r) => r.json())
        .then((data) => {
          const w = data.current_weather,
            kode = w.weathercode;
          const kondisi =
            kode === 0
              ? "Cerah"
              : kode <= 3
                ? "Berawan"
                : kode <= 48
                  ? "Berkabut"
                  : kode <= 67
                    ? "Hujan"
                    : "Badai";
          setCuaca({
            suhu: Math.round(w.temperature),
            angin: Math.round(w.windspeed),
            kondisi,
            humid: data.hourly?.relative_humidity_2m?.[0] || 0,
            jam: new Date().toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            }),
          });
          setCuacaLoading(false);
        })
        .catch(() => setCuacaLoading(false));
    fetchCuaca();
    const t = setInterval(fetchCuaca, 600000);
    return () => clearInterval(t);
  }, [isLoggedIn]);

  // ── Load statistik hari ini ───────────────────────────────
  useEffect(() => {
    if (!isLoggedIn) return;
    const hariIni = new Date().toISOString().split("T")[0];
    const unsub = onValue(ref(db, `statistik/${hariIni}`), (snap) => {
      const d = snap.val();
      if (d) setDeviceStats(d);
    });
    return () => unsub();
  }, [isLoggedIn]);

  // ── Tracking ON/OFF → Firebase ────────────────────────────
  useEffect(() => {
    if (!isLoggedIn || !Object.keys(devices).length) return;
    const now = Date.now();
    const hariIni = new Date().toISOString().split("T")[0];
    Object.entries(devices).forEach(([id, dev]) => {
      if (dev.on && !deviceOnTime.current[id]) {
        deviceOnTime.current[id] = now;
      } else if (!dev.on && deviceOnTime.current[id]) {
        const dur = now - deviceOnTime.current[id];
        const prev = deviceStats[id] || {};
        set(ref(db, `statistik/${hariIni}/${id}`), {
          totalMs: (prev.totalMs || 0) + dur,
          jumlahNyala: (prev.jumlahNyala || 0) + 1,
          terakhirOn: new Date(deviceOnTime.current[id]).toLocaleTimeString(
            "id-ID",
          ),
          terakhirOff: new Date(now).toLocaleTimeString("id-ID"),
          nama: dev.name,
        }).catch(() => {});
        delete deviceOnTime.current[id];
      }
    });
  }, [devices, isLoggedIn]);

  // ── Load sistem info ESP32 ────────────────────────────────
  useEffect(() => {
    if (!isLoggedIn) return;
    const unsub = onValue(ref(db, "system"), (snap) => {
      const d = snap.val();
      if (!d) return;
      setSystemInfo({
        ntpSynced: d.ntp_synced || false,
        esp32Jam: d.esp32_jam || "--:--",
        jadwalLoaded: d.jadwal_loaded || 0,
        esp32Ip: d.esp32_ip || "",
        wifiRssi: d.wifi_rssi || 0,
        uptime: d.uptime_s || 0,
      });
    });
    return () => unsub();
  }, [isLoggedIn]);

  // ── Load aktivitas dari Firebase ──────────────────────────
  useEffect(() => {
    if (!isLoggedIn) return;
    const unsub = onValue(ref(db, "aktivitas"), (snap) => {
      const data = snap.val();
      if (!data) {
        setAktivitasLoaded(true);
        return;
      }
      const semua = [];
      Object.values(data).forEach((hari) => {
        if (typeof hari === "object")
          Object.values(hari).forEach((a) => {
            if (a?.timestamp) semua.push(a);
          });
      });
      semua.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setActivities(semua.slice(0, 500));
      setAktivitasLoaded(true);
    });
    return () => unsub();
  }, [isLoggedIn]);

  // ── Load jadwal dari Firebase saat login ──────────────────
  useEffect(() => {
    if (!isLoggedIn) return;
    const jadwalRef = ref(db, "schedules");
    const unsubscribe = onValue(jadwalRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) return;
      const arr = Object.entries(data)
        .map(([key, val]) => ({
          id: parseInt(key),
          device: val.device || "",
          time: val.time || "",
          action: val.action || "ON",
          description: val.description || "",
          active: val.active !== undefined ? val.active : true,
        }))
        .sort((a, b) => a.id - b.id);
      setSchedules(arr);
      console.log("✓ Loaded schedules:", arr.length);
    });
    return () => unsubscribe();
  }, [isLoggedIn]);

  // Load devices from Firebase Realtime Database
  useEffect(() => {
    if (!isLoggedIn) return;

    const devicesRef = ref(db, "devices");

    const unsubscribe = onValue(
      devicesRef,
      (snapshot) => {
        const data = snapshot.val();
        setLastUpdate(new Date());
        setRealtimeStatus("connected");

        if (data) {
          const firebaseDevices = {};

          Object.keys(data).forEach((key) => {
            firebaseDevices[key] = {
              name: data[key].name || key,
              type: data[key].type || "light",
              location: data[key].location || "Unknown",
              id: data[key].id || key,
              on: data[key].on || false,
              online: data[key].online || false,
              ip: data[key].ip || "",
              brightness: 75,
              speed: 2,
              temp: 24,
            };
          });

          setDevices(firebaseDevices);
          console.log("✓ Loaded devices:", Object.keys(firebaseDevices).length);
        } else {
          console.log("No devices found in Firebase");
          setDevices({});
        }
      },
      (error) => {
        console.error("Firebase error:", error);
        setRealtimeStatus("error");
      },
    );

    return () => unsubscribe();
  }, [isLoggedIn]);

  // ── TAMBAHAN: Load sensor DHT22 dari Firebase ─────────────────────────────
  // ESP32-CAM menulis ke: sensors/suhu/value dan sensors/kelembapan/value
  useEffect(() => {
    if (!isLoggedIn) return;
    const sensRef = ref(db, "sensors");
    const unsubscribe = onValue(sensRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) return;
      setSensors((prev) => {
        const next = { ...prev };
        if (data.suhu?.value !== undefined) {
          const v = parseFloat(data.suhu.value);
          next.suhu_ruang_tamu = {
            ...next.suhu_ruang_tamu,
            value: v,
            status: v >= 40 ? "danger" : v >= 35 ? "warning" : "normal",
          };
        }
        if (data.kelembapan?.value !== undefined) {
          const v = parseFloat(data.kelembapan.value);
          next.kelembapan = {
            ...next.kelembapan,
            value: v,
            status: v >= 90 ? "danger" : v >= 80 ? "warning" : "normal",
          };
        }
        // ── MQ-135 Sensor Asap ──────────────────────────────
        if (data.asap?.value !== undefined) {
          next.sensor_asap = {
            value: data.asap.value,
            raw: data.asap.value,
            status: data.asap.status || "normal",
            keterangan: data.asap.keterangan || "Udara Bersih",
            type: data.asap.type || "MQ-135",
          };
          // Kirim notifikasi jika bahaya
          if (data.asap.status === "danger" || data.asap.status === "bahaya") {
            // akan ditangani oleh alerts listener
          }
        }
        return next;
      });
    });
    return () => unsubscribe();
  }, [isLoggedIn]);

  // ── TAMBAHAN: Load cameras dari Firebase + timeout check ──────────────────
  useEffect(() => {
    if (!isLoggedIn) return;
    const camRef = ref(db, "cameras");
    const unsubscribe = onValue(camRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) return;

      // ── Timeout check: tandai offline jika lastSeen > 2 menit ──
      const now = Date.now();
      const TIMEOUT_MS = 2 * 60 * 1000; // 2 menit
      const updated = {};

      Object.entries(data).forEach(([id, cam]) => {
        const lastSeen = parseInt(cam.lastSeen) || 0;
        // lastSeen dari ESP32 adalah millis() bukan Unix ms
        // ESP32 booting ulang reset millis ke 0, jadi bandingkan selisih update
        // Gunakan Firebase server time — pakai updatedAt jika ada
        // Cara aman: cek apakah heartbeat (uptime) masih naik
        // Jika lastSeen sangat kecil (millis bukan unix), pakai cara berbeda
        let isOnline = cam.online === true;

        if (lastSeen > 1000000000000) {
          // lastSeen adalah Unix ms (13 digit) — bisa langsung bandingkan
          if (now - lastSeen > TIMEOUT_MS) isOnline = false;
        } else if (lastSeen > 0) {
          // lastSeen adalah millis ESP32 — tidak bisa bandingkan langsung
          // Biarkan status dari Firebase, hanya tambah visual saja
          isOnline = cam.online === true;
        } else {
          // Tidak ada lastSeen sama sekali
          isOnline = false;
        }

        updated[id] = { ...cam, online: isOnline };
      });

      setCameras(updated);
    });

    // Cek timeout setiap 30 detik (tanpa reload Firebase)
    const timeoutInterval = setInterval(() => {
      setCameras((prev) => {
        const now2 = Date.now();
        const TIMEOUT_MS2 = 2 * 60 * 1000;
        const updated2 = {};
        Object.entries(prev).forEach(([id, cam]) => {
          const lastSeen = parseInt(cam.lastSeen) || 0;
          let isOnline = cam.online;
          if (lastSeen > 1000000000000 && now2 - lastSeen > TIMEOUT_MS2) {
            isOnline = false;
          }
          updated2[id] = { ...cam, online: isOnline };
        });
        return updated2;
      });
    }, 30000);

    return () => {
      unsubscribe();
      clearInterval(timeoutInterval);
    };
  }, [isLoggedIn]);

  // ── Alert dari ESP32 (motion, asap, jadwal) ─────────────────────────────
  // Pakai set untuk lacak alert yang sudah ditampilkan — cegah notif dobel
  const shownAlertIds = React.useRef(new Set());
  // Waktu login — abaikan alert yang lebih lama dari waktu ini
  const loginTime = React.useRef(Date.now());

  useEffect(() => {
    if (!isLoggedIn) return;
    loginTime.current = Date.now(); // catat waktu login

    const alertRef = ref(db, "alerts");

    // ── Gunakan onChildAdded — hanya trigger saat ada child BARU ──
    // Tidak akan trigger untuk data lama saat pertama load
    const unsubAdd = onChildAdded(alertRef, (snapshot) => {
      const alertKey = snapshot.key;
      const alertData = snapshot.val();
      if (!alertData) return;

      // Skip jika sudah pernah ditampilkan
      if (shownAlertIds.current.has(alertKey)) return;
      shownAlertIds.current.add(alertKey);

      // Skip alert yang terlalu lama (lebih dari 2 menit sebelum login)
      const alertTs = parseInt(alertData.ts) || 0;
      if (alertTs > 0 && alertTs * 1000 < loginTime.current - 120000) return;

      prosesAlert(alertData);
    });

    // onChildChanged — tangkap update alert yang sudah ada (misal motion count naik)
    const unsubChange = onChildChanged(alertRef, (snapshot) => {
      const alertKey = snapshot.key;
      const alertData = snapshot.val();
      if (!alertData) return;

      // Untuk motion: cek apakah ini update baru (ts berubah)
      const alertId = `${alertKey}_${alertData.ts || alertData.count || ""}`;
      if (shownAlertIds.current.has(alertId)) return;
      shownAlertIds.current.add(alertId);

      // Hanya proses jika timestamp baru (setelah login)
      const alertTs = parseInt(alertData.ts) || 0;
      if (alertTs > 0 && alertTs * 1000 < loginTime.current) return;

      prosesAlert(alertData);
    });

    return () => {
      unsubAdd();
      unsubChange();
    };
  }, [isLoggedIn]);

  // ── Fungsi proses alert ───────────────────────────────────
  const prosesAlert = (alertData) => {
    if (!alertData) return;

    // Motion detection
    if (alertData.type === "motion") {
      pushNotification(
        "warning",
        `🎥 Gerakan Terdeteksi!`,
        `${alertData.camName || "Kamera"} — ${alertData.location || ""}`,
      );
    }

    // Sensor asap bahaya
    if (alertData.type === "danger" || alertData.type === "bahaya") {
      if (
        alertData.message?.includes("Asap") ||
        alertData.message?.includes("Gas")
      ) {
        pushNotification(
          "danger",
          `🔥 Peringatan Asap/Gas!`,
          `${alertData.message} — Nilai: ${alertData.value}`,
        );
      }
    }

    // Jadwal dijalankan oleh ESP32
    if (alertData.type === "schedule" && alertData.by === "ESP32") {
      setDevices((prev) => {
        const devName =
          prev[alertData.device]?.name || alertData.device || "Perangkat";
        pushNotification(
          "warning",
          `⏰ Jadwal Otomatis Dijalankan`,
          `ESP32: ${devName} → ${alertData.aksi} pukul ${alertData.jam}`,
        );
        if (alertData.device && alertData.aksi) {
          const newState = alertData.aksi === "ON";
          addActivity(
            "schedule",
            devName,
            alertData.aksi,
            "ESP32 (Jadwal Otomatis)",
          );
          return {
            ...prev,
            [alertData.device]: { ...prev[alertData.device], on: newState },
          };
        }
        return prev;
      });
    }
  };

  // Check authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser({
          uid: user.uid,
          email: user.email,
          fullName: user.displayName || user.email.split("@")[0],
        });
        setIsLoggedIn(true);
      } else {
        setCurrentUser(null);
        setIsLoggedIn(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Login Handler with Firebase
  const handleLogin = async () => {
    setLoginError("");
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, loginEmail, password);
      // onAuthStateChanged will handle the rest
    } catch (error) {
      console.error("Login error:", error);
      if (error.code === "auth/user-not-found") {
        setLoginError("Email tidak terdaftar");
      } else if (error.code === "auth/wrong-password") {
        setLoginError("Password salah");
      } else if (error.code === "auth/invalid-email") {
        setLoginError("Format email tidak valid");
      } else if (error.code === "auth/invalid-credential") {
        setLoginError("Email atau password salah");
      } else {
        setLoginError("Login gagal. Coba lagi.");
      }
      setLoading(false);
    }
  };

  // Registration Handler with Firebase
  const handleRegister = async () => {
    setRegError("");

    if (!regFullName || !regEmail || !regPassword || !regConfirmPassword) {
      setRegError("Semua field harus diisi");
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError("Password dan konfirmasi password tidak cocok");
      return;
    }

    if (regPassword.length < 6) {
      setRegError("Password minimal 6 karakter");
      return;
    }

    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        regEmail,
        regPassword,
      );

      await updateProfile(userCredential.user, {
        displayName: regFullName,
      });

      // Save user data to Realtime Database (bukan Firestore)
      const userRef = ref(db, `users/${userCredential.user.uid}`);
      await set(userRef, {
        fullName: regFullName,
        email: regEmail,
        createdAt: new Date().toISOString(),
      });

      setRegFullName("");
      setRegEmail("");
      setRegPassword("");
      setRegConfirmPassword("");
      setRegError("");

      alert("Registrasi berhasil! Anda sudah login.");
      setShowRegister(false);
    } catch (error) {
      console.error("Registration error:", error);
      if (error.code === "auth/email-already-in-use") {
        setRegError("Email sudah terdaftar");
      } else if (error.code === "auth/invalid-email") {
        setRegError("Format email tidak valid");
      } else if (error.code === "auth/weak-password") {
        setRegError("Password terlalu lemah");
      } else {
        setRegError("Registrasi gagal. Coba lagi.");
      }
      setLoading(false);
    }
  };

  // Add new device
  const handleAddDevice = (e) => {
    e.preventDefault();
    const deviceId = newDevice.id.toLowerCase().replace(/\s+/g, "_");

    const newDeviceData = {
      name: newDevice.name,
      type: newDevice.type,
      location: newDevice.location,
      id: deviceId,
      on: false,
      online: false,
      brightness: 75,
      speed: 2,
      temp: 24,
    };

    setDevices((prev) => ({
      ...prev,
      [deviceId]: newDeviceData,
    }));

    // Save to Firebase Realtime Database
    const deviceRef = ref(db, `devices/${deviceId}`);
    set(deviceRef, newDeviceData)
      .then(() => {
        console.log("Device added successfully");
        addActivity("manage", newDevice.name, "ADD", currentUser?.fullName);
      })
      .catch((error) => {
        console.error("Error adding device:", error);
      });

    setShowDeviceForm(false);
    setNewDevice({
      name: "",
      type: "",
      location: "",
      id: "",
      ip: "",
      description: "",
    });
  };

  // Delete device
  const handleDeleteDevice = (deviceId) => {
    if (
      window.confirm(
        `Apakah Anda yakin ingin menghapus ${devices[deviceId].name}?`,
      )
    ) {
      addActivity(
        "manage",
        devices[deviceId].name,
        "DELETE",
        currentUser?.fullName,
      );

      setDevices((prev) => {
        const newDevices = { ...prev };
        delete newDevices[deviceId];
        return newDevices;
      });

      // Delete from Firebase
      const deviceRef = ref(db, `devices/${deviceId}`);
      remove(deviceRef).catch((error) =>
        console.error("Error deleting device:", error),
      );
    }
  };

  // Add new schedule
  const handleAddSchedule = (e) => {
    e.preventDefault();
    // Gunakan timestamp sebagai ID unik agar tidak tabrakan
    const newId = Date.now();
    const newScheduleItem = {
      id: newId,
      device: newSchedule.device,
      time: newSchedule.time,
      action: newSchedule.action,
      description: newSchedule.description,
      active: true,
    };

    // ── Simpan ke Firebase agar ESP32 bisa baca ──
    // TIDAK panggil setSchedules di sini — listener Firebase yang akan update otomatis
    set(ref(db, `schedules/${newId}`), {
      device: newSchedule.device,
      time: newSchedule.time,
      action: newSchedule.action,
      description: newSchedule.description,
      active: true,
      createdAt: new Date().toISOString(),
      createdBy: currentUser?.fullName || "User",
    })
      .then(() => {
        console.log("✓ Jadwal disimpan ke Firebase:", newId);
      })
      .catch((err) => {
        console.error("Gagal simpan jadwal:", err);
      });

    addActivity(
      "schedule",
      devices[newSchedule.device]?.name || "Perangkat",
      "CREATE",
      currentUser?.fullName,
    );
    setShowScheduleForm(false);
    setNewSchedule({
      device: "",
      time: "",
      action: "ON",
      description: "",
      active: true,
    });
  };

  // Toggle schedule active status — update Firebase juga
  const toggleScheduleActive = (scheduleId) => {
    // Cari state aktif saat ini
    const current = schedules.find((s) => s.id === scheduleId);
    if (!current) return;
    const newActive = !current.active;
    // Update Firebase saja — listener yang update state lokal
    set(ref(db, `schedules/${scheduleId}/active`), newActive)
      .then(() => console.log("✓ Jadwal toggle:", scheduleId, newActive))
      .catch((err) => console.error("Gagal toggle jadwal:", err));
  };

  // Add activity log — simpan ke Firebase agar persist
  const addActivity = (type, device, action, user) => {
    const newActivity = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      type,
      device,
      action,
      user: user || currentUser?.fullName || "System",
    };
    setActivities((prev) => [newActivity, ...prev].slice(0, 300));
    const hariIni = new Date().toISOString().split("T")[0];
    set(ref(db, `aktivitas/${hariIni}/${newActivity.id}`), newActivity).catch(
      () => {},
    );
  };

  // Delete schedule — hapus dari Firebase juga
  const handleDeleteSchedule = (scheduleId) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus jadwal ini?")) {
      const schedule = schedules.find((s) => s.id === scheduleId);
      addActivity(
        "schedule",
        devices[schedule?.device]?.name || "Perangkat",
        "DELETE",
        currentUser?.fullName,
      );
      // Hapus dari Firebase
      remove(ref(db, `schedules/${scheduleId}`))
        .then(() => console.log("✓ Jadwal dihapus dari Firebase:", scheduleId))
        .catch((err) => console.error("Gagal hapus jadwal:", err));

      setSchedules((prev) => prev.filter((s) => s.id !== scheduleId));
    }
  };

  // Export activities to CSV
  const exportToCSV = () => {
    const headers = ["Tanggal", "Waktu", "Jenis", "Perangkat", "Aksi", "User"];
    const rows = activities.map((a) => {
      const date = new Date(a.timestamp);
      return [
        date.toLocaleDateString("id-ID"),
        date.toLocaleTimeString("id-ID"),
        a.type,
        a.device,
        a.action,
        a.user,
      ];
    });

    const csvContent = [headers, ...rows]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `riwayat-aktivitas-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();

    addActivity("export", "Riwayat Aktivitas", "CSV", currentUser?.fullName);
  };

  // Toggle Device - Realtime Database
  const toggleDevice = (deviceId) => {
    const newState = !devices[deviceId].on;

    // Update local state
    setDevices((prev) => ({
      ...prev,
      [deviceId]: { ...prev[deviceId], on: newState },
    }));

    // Update Firebase Realtime Database
    const deviceRef = ref(db, `devices/${deviceId}/on`);
    set(deviceRef, newState)
      .then(() => {
        console.log("Device updated:", deviceId, newState);
        addActivity(
          "control",
          devices[deviceId].name,
          newState ? "ON" : "OFF",
          currentUser?.fullName,
        );
      })
      .catch((error) => {
        console.error("Error updating device:", error);
      });
  };

  // Adjust brightness
  const adjustBrightness = (deviceId, value) => {
    setDevices((prev) => ({
      ...prev,
      [deviceId]: { ...prev[deviceId], brightness: value },
    }));
  };

  // Adjust speed
  const adjustSpeed = (deviceId, speed) => {
    setDevices((prev) => ({
      ...prev,
      [deviceId]: { ...prev[deviceId], speed },
    }));
  };

  // Adjust temperature
  const adjustTemp = (deviceId, delta) => {
    setDevices((prev) => ({
      ...prev,
      [deviceId]: {
        ...prev[deviceId],
        temp: Math.max(16, Math.min(30, prev[deviceId].temp + delta)),
      },
    }));
  };

  // ── Load riwayat sensor dari Firebase (ditulis ESP32) ───────
  useEffect(() => {
    if (!isLoggedIn) return;
    setHistoryLoading(true);
    const histRef = ref(db, "sensors/history");
    const unsubscribe = onValue(histRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) {
        setSensorHistory([]);
        setHistoryLoading(false);
        return;
      }

      // ── Helper: konversi ts ke Date yang selalu valid ─────────
      const tsToSafeDate = (val, key) => {
        try {
          const tsNum = parseInt(val.ts) || 0;

          // 1) Unix timestamp valid (> Jan 2020)
          if (tsNum > 1577836800) {
            const d = new Date(tsNum * 1000);
            if (!isNaN(d.getTime())) return d;
          }

          // 2) val.jam string "HH:MM"
          if (val.jam && val.jam !== "??:??" && /^\d{2}:\d{2}$/.test(val.jam)) {
            const today = new Date();
            const [hh, mm] = val.jam.split(":").map(Number);
            if (!isNaN(hh) && !isNaN(mm)) {
              const d = new Date(
                today.getFullYear(),
                today.getMonth(),
                today.getDate(),
                hh,
                mm,
                0,
              );
              if (!isNaN(d.getTime())) return d;
            }
          }

          // 3) Key Firebase sebagai millis (13 digit angka)
          const keyNum = parseInt(key);
          if (!isNaN(keyNum) && keyNum > 1577836800000) {
            const d = new Date(keyNum);
            if (!isNaN(d.getTime())) return d;
          }
        } catch (e) {
          /* ignore */
        }

        // 4) Fallback aman — selalu valid
        return new Date();
      };

      // Konversi object Firebase ke array, skip data yang benar-benar rusak
      const arr = Object.entries(data)
        .map(([key, val]) => {
          if (!val || typeof val !== "object") return null;

          const safeDate = tsToSafeDate(val, key);
          const tsNum = parseInt(val.ts) || 0;

          // Gunakan string langsung — TIDAK panggil toISOString() agar tidak crash
          let waktu = "—";
          let tanggal = "—";
          let isoStr = new Date().toISOString(); // default aman

          try {
            waktu = safeDate.toLocaleTimeString("id-ID");
          } catch (e) {}
          try {
            tanggal = safeDate.toLocaleDateString("id-ID");
          } catch (e) {}
          try {
            isoStr = safeDate.toISOString();
          } catch (e) {
            // Kalau masih crash, pakai string ISO manual dari tanggal hari ini
            isoStr = new Date().toISOString();
          }

          return {
            key,
            suhu: parseFloat(val.suhu) || 0,
            kelembapan: parseFloat(val.kelembapan) || 0,
            status: val.status || "normal",
            ts: tsNum,
            waktu,
            tanggal,
            timestamp: isoStr,
            jam: val.jam || waktu,
          };
        })
        .filter(Boolean) // buang null
        .sort((a, b) => b.ts - a.ts || b.key.localeCompare(a.key));

      setSensorHistory(arr);
      setHistoryLoading(false);
    });
    return () => unsubscribe();
  }, [isLoggedIn]);

  // ── Jadwal otomatis — cek tiap menit ─────────────────────
  useEffect(() => {
    if (!isLoggedIn) return;
    const checkJadwal = () => {
      const now = new Date();
      const jamNow =
        now.getHours().toString().padStart(2, "0") +
        ":" +
        now.getMinutes().toString().padStart(2, "0");
      schedules.forEach((s) => {
        if (!s.active) return;
        if (s.time !== jamNow) return;
        // Cek apakah sudah dieksekusi menit ini
        const key = `jadwal_${s.id}_${jamNow}_${now.toDateString()}`;
        if (localStorage.getItem(key)) return;
        localStorage.setItem(key, "1");

        // Eksekusi — toggle device di Firebase
        const newState = s.action === "ON";
        const devName = devices[s.device]?.name || s.device;
        set(ref(db, `devices/${s.device}/on`), newState)
          .then(() => {
            addActivity("schedule", devName, s.action, "System (Jadwal)");
            // ── Notifikasi jadwal dijalankan ──────────────────
            pushNotification(
              "warning",
              `⏰ Jadwal Otomatis Dijalankan!`,
              `${devName} telah di${s.action === "ON" ? "nyalakan" : "matikan"} otomatis pukul ${jamNow}`,
            );
            // Update local state
            setDevices((prev) => ({
              ...prev,
              [s.device]: { ...prev[s.device], on: newState },
            }));
          })
          .catch((err) => console.error("Jadwal error:", err));
      });
    };

    // Jalankan langsung & tiap 60 detik
    checkJadwal();
    const timer = setInterval(checkJadwal, 60000);
    setJadwalTimer(timer);
    return () => clearInterval(timer);
  }, [isLoggedIn, schedules, devices]);

  // Check sensor thresholds
  useEffect(() => {
    const checkSensors = setInterval(() => {
      // Simulate sensor reading
      const temp = sensors.suhu_ruang_tamu.value;

      if (temp > 50) {
        const notification = {
          id: Date.now(),
          type: "danger",
          title: "⚠️ BAHAYA: Suhu Tinggi!",
          message: `Suhu terdeteksi ${temp}°C di Ruang Tamu. Segera cek kondisi rumah!`,
          timestamp: new Date().toISOString(),
        };
        setNotifications((prev) => [notification, ...prev]);
        addActivity("alert", "Sensor Suhu", "HIGH_TEMP", "System");
      }
    }, 5000);

    return () => clearInterval(checkSensors);
  }, [sensors]);

  // ── Fungsi Laporan ────────────────────────────────────────
  const cetakLaporan = (type) => {
    const sekarang = new Date();

    const tanggalCetak = sekarang.toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const waktuCetak = sekarang.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const namaPengguna =
      currentUser?.fullName ||
      currentUser?.displayName ||
      currentUser?.email?.split("@")[0] ||
      "Pengguna";

    const emailPengguna = currentUser?.email || "-";

    const escapeHTML = (value) => {
      return String(value ?? "-")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
    };

    const formatTanggalWaktu = (value) => {
      try {
        const d = new Date(value);
        if (isNaN(d.getTime())) return "-";
        return d.toLocaleString("id-ID", {
          day: "2-digit",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      } catch {
        return "-";
      }
    };

    const formatJenisAktivitas = (jenis) => {
      const map = {
        control: "Kontrol Perangkat",
        schedule: "Jadwal Otomatis",
        automation: "Otomatisasi",
        alert: "Peringatan",
        manage: "Pengelolaan",
        cctv: "CCTV",
        export: "Ekspor Data",
      };
      return map[jenis] || jenis || "-";
    };

    const formatAksi = (aksi) => {
      if (aksi === "ON") return "Menyala";
      if (aksi === "OFF") return "Mati";
      if (aksi === "CREATE") return "Membuat";
      if (aksi === "DELETE") return "Menghapus";
      if (aksi === "ADD") return "Menambah";
      if (aksi === "SAVE_SD") return "Menyimpan Foto";
      if (aksi === "SNAPSHOT") return "Mengambil Gambar";
      if (aksi === "MODE_TIDUR") return "Mode Tidur";
      return aksi || "-";
    };

    const getJudulLaporan = () => {
      if (type === "aktivitas") return "Laporan Aktivitas Harian";
      if (type === "perangkat") return "Laporan Status Perangkat";
      if (type === "sensor") return "Laporan Riwayat Sensor DHT22";
      if (type === "energi") return "Laporan Energi dan Durasi Perangkat";
      return "Laporan Smart Home";
    };

    const ringkasanBox = (items) => {
      return `
      <div class="ringkasan">
        ${items
          .map(
            (item) => `
              <div class="ringkasan-item">
                <span>${escapeHTML(item.label)}</span>
                <strong>${escapeHTML(item.value)}</strong>
              </div>
            `,
          )
          .join("")}
      </div>
    `;
    };

    let content = "";

    if (type === "aktivitas") {
      const totalOn = activities.filter((a) => a.action === "ON").length;
      const totalOff = activities.filter((a) => a.action === "OFF").length;

      content = `
      <h2>${getJudulLaporan()}</h2>

      ${ringkasanBox([
        { label: "Total Aktivitas", value: `${activities.length} aktivitas` },
        { label: "Perangkat Menyala", value: `${totalOn} kali` },
        { label: "Perangkat Mati", value: `${totalOff} kali` },
      ])}

      <table>
        <thead>
          <tr>
            <th>No</th>
            <th>Waktu</th>
            <th>Jenis Aktivitas</th>
            <th>Perangkat</th>
            <th>Aksi</th>
            <th>Pengguna</th>
          </tr>
        </thead>
        <tbody>
          ${
            activities.length === 0
              ? `<tr><td colspan="6" class="kosong">Belum ada data aktivitas.</td></tr>`
              : activities
                  .map(
                    (a, index) => `
                    <tr>
                      <td class="center">${index + 1}</td>
                      <td>${formatTanggalWaktu(a.timestamp)}</td>
                      <td>${escapeHTML(formatJenisAktivitas(a.type))}</td>
                      <td>${escapeHTML(a.device)}</td>
                      <td>${escapeHTML(formatAksi(a.action))}</td>
                      <td>${escapeHTML(a.user)}</td>
                    </tr>
                  `,
                  )
                  .join("")
          }
        </tbody>
      </table>
    `;
    }

    if (type === "perangkat") {
      const totalPerangkat = Object.keys(devices).length;
      const perangkatAktif = Object.values(devices).filter((d) => d.on).length;
      const perangkatMati = Object.values(devices).filter((d) => !d.on).length;
      const perangkatOnline = Object.values(devices).filter(
        (d) => d.online,
      ).length;

      content = `
      <h2>${getJudulLaporan()}</h2>

      ${ringkasanBox([
        { label: "Total Perangkat", value: `${totalPerangkat} perangkat` },
        { label: "Perangkat Aktif", value: `${perangkatAktif} perangkat` },
        { label: "Perangkat Mati", value: `${perangkatMati} perangkat` },
        { label: "Perangkat Online", value: `${perangkatOnline} perangkat` },
      ])}

      <table>
        <thead>
          <tr>
            <th>No</th>
            <th>Nama Perangkat</th>
            <th>Jenis</th>
            <th>Lokasi</th>
            <th>Status</th>
            <th>Koneksi</th>
          </tr>
        </thead>
        <tbody>
          ${
            Object.entries(devices).length === 0
              ? `<tr><td colspan="6" class="kosong">Belum ada data perangkat.</td></tr>`
              : Object.entries(devices)
                  .map(
                    ([id, d], index) => `
                    <tr>
                      <td class="center">${index + 1}</td>
                      <td>${escapeHTML(d.name)}</td>
                      <td>${escapeHTML(d.type)}</td>
                      <td>${escapeHTML(d.location)}</td>
                      <td>${d.on ? "Menyala" : "Mati"}</td>
                      <td>${d.online ? "Online" : "Offline"}</td>
                    </tr>
                  `,
                  )
                  .join("")
          }
        </tbody>
      </table>
    `;
    }

    if (type === "sensor") {
      let dataCetak = [...sensorHistory];
      let filterInfo = [];

      if (filterTanggal) {
        const [fy, fm, fd] = filterTanggal.split("-").map(Number);
        const filterTglObj = new Date(fy, fm - 1, fd);

        dataCetak = dataCetak.filter((s) => {
          const d = new Date(s.timestamp);
          return (
            !isNaN(d.getTime()) &&
            d.toDateString() === filterTglObj.toDateString()
          );
        });

        filterInfo.push(
          `Tanggal ${filterTglObj.toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          })}`,
        );
      }

      if (filterJamDari) {
        dataCetak = dataCetak.filter((s) => {
          const d = new Date(s.timestamp);
          if (isNaN(d.getTime())) return false;

          const jam =
            d.getHours().toString().padStart(2, "0") +
            ":" +
            d.getMinutes().toString().padStart(2, "0");

          return jam >= filterJamDari;
        });

        filterInfo.push(`Dari pukul ${filterJamDari}`);
      }

      if (filterJamSampai) {
        dataCetak = dataCetak.filter((s) => {
          const d = new Date(s.timestamp);
          if (isNaN(d.getTime())) return false;

          const jam =
            d.getHours().toString().padStart(2, "0") +
            ":" +
            d.getMinutes().toString().padStart(2, "0");

          return jam <= filterJamSampai;
        });

        filterInfo.push(`Sampai pukul ${filterJamSampai}`);
      }

      content = `
      <h2>${getJudulLaporan()}</h2>

      ${ringkasanBox([
        {
          label: "Suhu Saat Ini",
          value: `${sensors.suhu_ruang_tamu.value}°C`,
        },
        {
          label: "Kelembapan Saat Ini",
          value: `${sensors.kelembapan.value}%`,
        },
        { label: "Total Data Dicetak", value: `${dataCetak.length} data` },
        { label: "Total Riwayat", value: `${sensorHistory.length} data` },
      ])}

      ${
        filterInfo.length > 0
          ? `<div class="filter-info">Filter: ${escapeHTML(filterInfo.join(", "))}</div>`
          : ""
      }

      <table>
        <thead>
          <tr>
            <th>No</th>
            <th>Tanggal</th>
            <th>Waktu</th>
            <th>Suhu</th>
            <th>Kelembapan</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${
            dataCetak.length === 0
              ? `<tr><td colspan="6" class="kosong">Tidak ada data sensor untuk ditampilkan.</td></tr>`
              : dataCetak
                  .map(
                    (s, index) => `
                    <tr>
                      <td class="center">${index + 1}</td>
                      <td>${escapeHTML(s.tanggal)}</td>
                      <td>${escapeHTML(s.waktu)}</td>
                      <td>${Number(s.suhu || 0).toFixed(1)}°C</td>
                      <td>${Number(s.kelembapan || 0).toFixed(1)}%</td>
                      <td>${
                        s.suhu >= 40
                          ? "Bahaya"
                          : s.suhu >= 35
                            ? "Peringatan"
                            : "Normal"
                      }</td>
                    </tr>
                  `,
                  )
                  .join("")
          }
        </tbody>
      </table>
    `;
    }

    if (type === "energi") {
      const totalMs = Object.values(deviceStats).reduce(
        (sum, d) => sum + (d.totalMs || 0),
        0,
      );

      const totalJam = Math.floor(totalMs / 3600000);
      const totalMenit = Math.floor((totalMs % 3600000) / 60000);

      const totalNyala = Object.values(deviceStats).reduce(
        (sum, d) => sum + (d.jumlahNyala || 0),
        0,
      );

      const perangkatAktif = Object.values(devices).filter((d) => d.on).length;

      const aktivitasKontrol = activities.filter(
        (a) => a.type === "control" || a.type === "schedule",
      );

      content = `
      <h2>${getJudulLaporan()}</h2>

      ${ringkasanBox([
        {
          label: "Total Perangkat",
          value: `${Object.keys(devices).length} perangkat`,
        },
        { label: "Sedang Aktif", value: `${perangkatAktif} perangkat` },
        { label: "Total Durasi", value: `${totalJam} jam ${totalMenit} menit` },
        { label: "Total Menyala", value: `${totalNyala} kali` },
      ])}

      <h3>Detail Durasi Perangkat</h3>
      <table>
        <thead>
          <tr>
            <th>No</th>
            <th>Nama Perangkat</th>
            <th>Lokasi</th>
            <th>Jenis</th>
            <th>Status</th>
            <th>Durasi Menyala</th>
            <th>Jumlah Menyala</th>
            <th>Terakhir Menyala</th>
            <th>Terakhir Mati</th>
          </tr>
        </thead>
        <tbody>
          ${
            Object.entries(devices).length === 0
              ? `<tr><td colspan="9" class="kosong">Belum ada data perangkat.</td></tr>`
              : Object.entries(devices)
                  .map(([id, dev], index) => {
                    const stat = deviceStats[id] || {};
                    const ms = stat.totalMs || 0;
                    const jam = Math.floor(ms / 3600000);
                    const menit = Math.floor((ms % 3600000) / 60000);

                    return `
                      <tr>
                        <td class="center">${index + 1}</td>
                        <td>${escapeHTML(dev.name)}</td>
                        <td>${escapeHTML(dev.location)}</td>
                        <td>${escapeHTML(dev.type)}</td>
                        <td>${dev.on ? "Menyala" : "Mati"}</td>
                        <td>${jam} jam ${menit} menit</td>
                        <td>${stat.jumlahNyala || 0} kali</td>
                        <td>${escapeHTML(stat.terakhirOn || "-")}</td>
                        <td>${escapeHTML(stat.terakhirOff || "-")}</td>
                      </tr>
                    `;
                  })
                  .join("")
          }
        </tbody>
      </table>

      <h3>Log Kontrol Perangkat</h3>
      <table>
        <thead>
          <tr>
            <th>No</th>
            <th>Waktu</th>
            <th>Perangkat</th>
            <th>Aksi</th>
            <th>Jenis</th>
            <th>Pengguna</th>
          </tr>
        </thead>
        <tbody>
          ${
            aktivitasKontrol.length === 0
              ? `<tr><td colspan="6" class="kosong">Belum ada aktivitas kontrol perangkat.</td></tr>`
              : aktivitasKontrol
                  .map(
                    (a, index) => `
                    <tr>
                      <td class="center">${index + 1}</td>
                      <td>${formatTanggalWaktu(a.timestamp)}</td>
                      <td>${escapeHTML(a.device)}</td>
                      <td>${escapeHTML(formatAksi(a.action))}</td>
                      <td>${
                        a.type === "schedule"
                          ? "Jadwal Otomatis"
                          : "Kontrol Manual"
                      }</td>
                      <td>${escapeHTML(a.user)}</td>
                    </tr>
                  `,
                  )
                  .join("")
          }
        </tbody>
      </table>
    `;
    }

    const win = window.open("", "_blank");

    win.document.write(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8" />
      <title>${getJudulLaporan()}</title>
      <style>
        * {
          box-sizing: border-box;
        }

        body {
          font-family: "Times New Roman", Times, serif;
          color: #111;
          background: #fff;
          margin: 0;
          padding: 28px 36px;
          font-size: 12px;
          line-height: 1.4;
        }

        .kop {
          text-align: center;
          border-bottom: 3px double #000;
          padding-bottom: 12px;
          margin-bottom: 20px;
        }

        .kop h1 {
          font-size: 18px;
          margin: 0 0 4px 0;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        .kop p {
          margin: 2px 0;
          font-size: 12px;
          color: #111;
        }

        .judul {
          text-align: center;
          margin: 22px 0 18px 0;
        }

        .judul h2 {
          font-size: 16px;
          margin: 0;
          text-transform: uppercase;
          text-decoration: underline;
        }

        .judul p {
          margin: 6px 0 0 0;
          color: #111;
        }

        .identitas {
          width: 100%;
          margin-bottom: 16px;
          border: none;
        }

        .identitas td {
          border: none;
          padding: 2px 0;
          vertical-align: top;
        }

        .identitas td:first-child {
          width: 130px;
        }

        .identitas td:nth-child(2) {
          width: 12px;
          text-align: center;
        }

        h2 {
          font-size: 14px;
          margin: 18px 0 10px 0;
          text-transform: uppercase;
        }

        h3 {
          font-size: 13px;
          margin: 18px 0 8px 0;
        }

        .ringkasan {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
          margin: 10px 0 16px 0;
        }

        .ringkasan-item {
          border: 1px solid #000;
          padding: 8px;
          min-height: 52px;
        }

        .ringkasan-item span {
          display: block;
          font-size: 11px;
          margin-bottom: 5px;
        }

        .ringkasan-item strong {
          display: block;
          font-size: 13px;
        }

        .filter-info {
          border: 1px solid #000;
          padding: 7px 9px;
          margin-bottom: 12px;
          font-size: 11px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 8px;
          page-break-inside: auto;
        }

        tr {
          page-break-inside: avoid;
          page-break-after: auto;
        }

        th,
        td {
          border: 1px solid #000;
          padding: 6px 7px;
          vertical-align: top;
        }

        th {
          text-align: center;
          font-weight: bold;
          background: #f2f2f2;
        }

        .center {
          text-align: center;
        }

        .kosong {
          text-align: center;
          padding: 14px;
        }

        .catatan {
          margin-top: 14px;
          font-size: 11px;
          text-align: justify;
        }

        .ttd-wrapper {
          width: 100%;
          margin-top: 42px;
          display: flex;
          justify-content: flex-end;
        }

        .ttd {
          width: 240px;
          text-align: center;
          font-size: 12px;
        }

        .ttd .spasi {
          height: 70px;
        }

        .ttd .nama {
          font-weight: bold;
          text-decoration: underline;
        }

        .footer {
          margin-top: 28px;
          border-top: 1px solid #000;
          padding-top: 6px;
          font-size: 10px;
          color: #333;
          display: flex;
          justify-content: space-between;
        }

        .print-area {
          margin-top: 24px;
          text-align: center;
        }

        .btn-print {
          font-family: Arial, sans-serif;
          background: #111;
          color: #fff;
          border: none;
          padding: 10px 22px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 13px;
        }

        @media print {
          body {
            padding: 18mm 14mm;
          }

          .print-area {
            display: none;
          }

          .ringkasan {
            grid-template-columns: repeat(4, 1fr);
          }

          @page {
            size: A4;
            margin: 14mm;
          }
        }
      </style>
    </head>

    <body>
      <div class="kop">
        <h1>Laporan Sistem Smart Home Berbasis ESP32</h1>
        <p>Pengendalian Lampu dan Kipas Angin Melalui Aplikasi Berbasis Web</p>
        <p>Firebase Realtime Database - ESP32 - Sensor DHT22</p>
      </div>

      <div class="judul">
        <h2>${getJudulLaporan()}</h2>
        <p>Dicetak pada ${tanggalCetak}, pukul ${waktuCetak} WIB</p>
      </div>

      <table class="identitas">
        <tr>
          <td>Nama Pengguna</td>
          <td>:</td>
          <td>${escapeHTML(namaPengguna)}</td>
        </tr>
        <tr>
          <td>Email Akun</td>
          <td>:</td>
          <td>${escapeHTML(emailPengguna)}</td>
        </tr>
        <tr>
          <td>Jenis Laporan</td>
          <td>:</td>
          <td>${escapeHTML(getJudulLaporan())}</td>
        </tr>
        <tr>
          <td>Tanggal Cetak</td>
          <td>:</td>
          <td>${tanggalCetak}</td>
        </tr>
      </table>

      ${content}

      <p class="catatan">
        Laporan ini dibuat secara otomatis oleh sistem berdasarkan data yang tersimpan
        pada aplikasi Smart Home. Data yang ditampilkan meliputi aktivitas perangkat,
        status perangkat, data sensor, serta informasi penggunaan sistem sesuai jenis
        laporan yang dipilih.
      </p>

      <div class="ttd-wrapper">
        <div class="ttd">
          <p>Jakarta, ${tanggalCetak}</p>
          <p>Pengguna Aplikasi,</p>
          <div class="spasi"></div>
          <p class="nama">${escapeHTML(namaPengguna)}</p>
          <p>${escapeHTML(emailPengguna)}</p>
        </div>
      </div>

      <div class="footer">
        <span>Smart Home ESP32 Dashboard</span>
        <span>Dicetak oleh: ${escapeHTML(namaPengguna)}</span>
      </div>

      <div class="print-area">
        <button class="btn-print" onclick="window.print()">
          Cetak / Simpan PDF
        </button>
      </div>
    </body>
    </html>
  `);

    win.document.close();
    win.focus();
  };

  // ── Fungsi Manual Refresh ────────────────────────────────────
  const manualRefresh = async () => {
    setIsRefreshing(true);
    setRealtimeStatus("connecting");
    // Paksa re-read dari Firebase dengan off/on listener
    try {
      const { get } = await import("firebase/database");
      const snap = await get(ref(db, "devices"));
      const data = snap.val();
      if (data) {
        const firebaseDevices = {};
        Object.keys(data).forEach((key) => {
          firebaseDevices[key] = {
            name: data[key].name || key,
            type: data[key].type || "light",
            location: data[key].location || "Unknown",
            id: data[key].id || key,
            on: data[key].on || false,
            online: data[key].online || false,
            ip: data[key].ip || "",
            brightness: 75,
            speed: 2,
            temp: 24,
          };
        });
        setDevices(firebaseDevices);
      }
      const snapSens = await get(ref(db, "sensors"));
      const dataSens = snapSens.val();
      if (dataSens) {
        setSensors((prev) => {
          const next = { ...prev };
          if (dataSens.suhu?.value !== undefined) {
            const v = parseFloat(dataSens.suhu.value);
            next.suhu_ruang_tamu = {
              ...next.suhu_ruang_tamu,
              value: v,
              status: v >= 40 ? "danger" : v >= 35 ? "warning" : "normal",
            };
          }
          if (dataSens.kelembapan?.value !== undefined) {
            const v = parseFloat(dataSens.kelembapan.value);
            next.kelembapan = {
              ...next.kelembapan,
              value: v,
              status: v >= 90 ? "danger" : v >= 80 ? "warning" : "normal",
            };
          }
          return next;
        });
      }
      setLastUpdate(new Date());
      setRealtimeStatus("connected");
    } catch (err) {
      console.error("Refresh error:", err);
      setRealtimeStatus("error");
    }
    setIsRefreshing(false);
  };

  // ── Notifikasi Suara ──────────────────────────────────────
  const bunyiAlert = (jenis = "info") => {
    if (!suaraAktif) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const pola = {
        motion: [
          { f: 880, d: 0.15 },
          { f: 0, d: 0.05 },
          { f: 880, d: 0.15 },
        ],
        danger: [
          { f: 440, d: 0.3 },
          { f: 330, d: 0.3 },
          { f: 220, d: 0.4 },
        ],
        jadwal: [
          { f: 523, d: 0.15 },
          { f: 659, d: 0.15 },
          { f: 784, d: 0.2 },
        ],
        info: [{ f: 660, d: 0.2 }],
      };
      let t = ctx.currentTime;
      (pola[jenis] || pola.info).forEach(({ f, d }) => {
        if (!f) {
          t += d;
          return;
        }
        const o = ctx.createOscillator(),
          g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.value = f;
        o.type = "sine";
        g.gain.setValueAtTime(0.3, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.start(t);
        o.stop(t + d);
        t += d;
      });
    } catch {}
  };

  // ── PIN Konfirmasi & Setup ─────────────────────────────────
  const toggleDeviceDenganPin = (deviceId) => {
    if (!pinAktif || !pinValue) {
      toggleDevice(deviceId);
      return;
    }
    setPinTarget(deviceId);
    setPinInput("");
    setPinError("");
    setShowPinModal(true);
  };
  const konfirmasiPin = () => {
    if (pinInput === pinValue) {
      setShowPinModal(false);
      setPinInput("");
      setPinError("");
      if (pinTarget) toggleDevice(pinTarget);
      setPinTarget(null);
    } else {
      setPinError("PIN salah!");
      setPinInput("");
      bunyiAlert("danger");
    }
  };
  const simpanPinBaru = () => {
    if (pinSetupStep === 1) {
      if (pinSetupTemp.length < 4) return;
      setPinSetupStep(2);
      setPinInput("");
    } else {
      if (pinInput !== pinSetupTemp) {
        setPinError("PIN tidak cocok!");
        setPinSetupStep(1);
        setPinSetupTemp("");
        setPinInput("");
        return;
      }
      localStorage.setItem("smarthome_pin", pinInput);
      setPinValue(pinInput);
      setPinAktif(true);
      setShowPinSetup(false);
      setPinSetupStep(1);
      setPinSetupTemp("");
      setPinInput("");
      setPinError("");
      alert("PIN berhasil disimpan!");
    }
  };

  // ── Telegram ───────────────────────────────────────────────
  const kirimTelegram = async (pesan) => {
    if (!telegramAktif || !telegramToken || !telegramChatId) return;
    try {
      await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: `Rumah Pintar

${pesan}`,
          parse_mode: "HTML",
        }),
      });
    } catch {}
  };

  // ── Mode Tidur ─────────────────────────────────────────────
  const aktifkanModeTidur = () => {
    if (!window.confirm("Matikan semua perangkat? (Mode Tidur)")) return;
    Object.keys(devices).forEach((id) =>
      set(ref(db, `devices/${id}/on`), false).catch(() => {}),
    );
    setDevices((prev) => {
      const u = {};
      Object.entries(prev).forEach(([id, d]) => {
        u[id] = { ...d, on: false };
      });
      return u;
    });
    addActivity(
      "manage",
      "Semua Perangkat",
      "MODE_TIDUR",
      currentUser?.fullName,
    );
    kirimTelegram("Mode Tidur Aktif — Semua perangkat dimatikan.");
    pushNotification(
      "warning",
      "Mode Tidur Aktif",
      "Semua perangkat berhasil dimatikan",
    );
  };

  // ── Backup Jadwal ──────────────────────────────────────────
  const backupJadwal = () => {
    const data = {
      jadwal: schedules,
      exportedAt: new Date().toISOString(),
      version: "1.0",
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `backup_jadwal_${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushNotification(
      "warning",
      "Backup Berhasil",
      `${schedules.length} jadwal disimpan ke file`,
    );
  };

  // ── Restore Jadwal ─────────────────────────────────────────
  const restoreJadwal = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!data.jadwal || !Array.isArray(data.jadwal)) {
          alert("Format file tidak valid.");
          return;
        }
        if (
          !window.confirm(
            `Restore ${data.jadwal.length} jadwal? Jadwal lama akan diganti.`,
          )
        )
          return;
        remove(ref(db, "schedules")).then(() => {
          data.jadwal.forEach((j) => {
            const id = Date.now() + Math.random();
            set(ref(db, `schedules/${id}`), {
              device: j.device,
              time: j.time,
              action: j.action,
              description: j.description,
              active: j.active !== false,
            });
          });
          pushNotification(
            "warning",
            "Restore Berhasil",
            `${data.jadwal.length} jadwal dipulihkan`,
          );
        });
      } catch {
        alert("File tidak valid atau rusak.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // ── TAMBAHAN: Push notification helper (deduplicate 30 detik) ────────────

  // ── TAMBAHAN: Camera handlers ─────────────────────────────────────────────
  const handleAddCamera = async (e) => {
    e.preventDefault();
    const cid = `cam_${Date.now()}`;
    const nc = {
      id: cid,
      name: newCam.name,
      location: newCam.location,
      ip: newCam.ip,
      streamUrl: newCam.ip ? `http://${newCam.ip}:81/stream` : "",
      snapshotUrl: newCam.ip ? `http://${newCam.ip}/capture` : "",
      online: false,
      motionDetect: true,
      motionAlert: false,
    };
    await set(ref(db, `cameras/${cid}`), nc);
    addActivity("cctv", nc.name, "ADD", currentUser?.fullName);
    setShowCamForm(false);
    setNewCam({ name: "", location: "", ip: "" });
  };

  const handleDeleteCamera = async (id) => {
    if (!window.confirm(`Hapus kamera ${cameras[id]?.name}?`)) return;
    addActivity("cctv", cameras[id].name, "DELETE", currentUser?.fullName);
    setCameras((p) => {
      const n = { ...p };
      delete n[id];
      return n;
    });
    await remove(ref(db, `cameras/${id}`));
  };

  const takeSnapshot = async (cam) => {
    if (!cam.snapshotUrl) return alert("URL snapshot belum dikonfigurasi.");
    setSnapLoading((p) => ({ ...p, [cam.id]: true }));
    try {
      const res = await fetch(cam.snapshotUrl, {
        signal: AbortSignal.timeout(6000),
      });
      const blob = await res.blob();
      setSnapshots((p) => ({ ...p, [cam.id]: URL.createObjectURL(blob) }));
      addActivity("cctv", cam.name, "SNAPSHOT", currentUser?.fullName);
    } catch {
      alert(
        "Gagal snapshot. Pastikan ESP32-CAM menyala dan terhubung WiFi yang sama.",
      );
    }
    setSnapLoading((p) => ({ ...p, [cam.id]: false }));
  };
  // ── TAMBAHAN: Simpan foto ke SD Card ─────────────────────────────────────
  const simpanKeSD = async (cam) => {
    if (!cam.ip) return alert("IP kamera belum diset.");
    setSdLoading((p) => ({ ...p, [cam.id]: true }));
    try {
      const res = await fetch(`http://${cam.ip}/capture-save`, {
        signal: AbortSignal.timeout(8000),
      });
      const json = await res.json();
      if (json.ok) {
        alert(`Foto disimpan!\nFile: ${json.file}\nTotal: ${json.total}`);
        addActivity("cctv", cam.name, "SAVE_SD", currentUser?.fullName);
      } else {
        alert("Gagal: " + (json.error || "Unknown"));
      }
    } catch {
      alert("Tidak bisa terhubung. Pastikan dalam WiFi yang sama.");
    }
    setSdLoading((p) => ({ ...p, [cam.id]: false }));
  };

  // ── TAMBAHAN: Buka galeri foto dari SD Card ───────────────────────────────
  const bukaGaleri = async (cam, id) => {
    if (!cam.ip) return alert("IP kamera belum diset.");
    setGaleriCam({ ...cam, camId: id });
    setShowGaleri(true);
    setGaleriLoading(true);
    setGaleriData([]);
    try {
      const res = await fetch(`http://${cam.ip}/gallery`, {
        signal: AbortSignal.timeout(8000),
      });
      const json = await res.json();
      setGaleriData(json.photos || []);
    } catch {
      alert("Gagal load galeri. Pastikan dalam WiFi yang sama.");
      setShowGaleri(false);
    }
    setGaleriLoading(false);
  };

  // ── TAMBAHAN: Hapus foto dari SD Card ────────────────────────────────────
  const hapusFoto = async (namaFile) => {
    if (!window.confirm("Hapus foto ini dari SD Card?")) return;
    try {
      const res = await fetch(`http://${galeriCam.ip}/hapus?f=${namaFile}`, {
        signal: AbortSignal.timeout(5000),
      });
      const json = await res.json();
      if (json.ok) {
        setGaleriData((p) => p.filter((f) => `/photos/${f.name}` !== namaFile));
        addActivity(
          "cctv",
          galeriCam.name,
          "DELETE_FOTO",
          currentUser?.fullName,
        );
      } else {
        alert("Gagal hapus foto.");
      }
    } catch {
      alert("Koneksi gagal saat hapus foto.");
    }
  };

  // ── Rekam video dari stream browser ──────────────────────
  const mulaiRekam = async (cam) => {
    if (!cam.streamUrl) return alert("URL stream belum ada.");
    try {
      // Ambil stream dari img element via fetch + MediaRecorder
      const stream = await navigator.mediaDevices.getUserMedia({
        video: false,
      });
      // Karena MJPEG tidak bisa direkam langsung, kita gunakan canvas recording
      alert(
        "⚠ Fitur rekam membutuhkan browser di PC/laptop.\n\nCara rekam:\n1. Buka stream di tab baru\n2. Gunakan OBS / screen recorder\n\nAtau klik 'Time-lapse ON' untuk foto otomatis tiap 30 detik.",
      );
    } catch {
      alert(
        "Browser tidak support rekam langsung dari MJPEG stream.\nGunakan fitur Time-lapse untuk foto otomatis.",
      );
    }
  };

  // ── Toggle time-lapse di ESP32-CAM ───────────────────────
  const toggleTimelapse = async (cam, id) => {
    if (!cam.ip) return alert("IP kamera belum diset.");
    const current = timelapseOn[id] ?? true;
    const next = !current;
    try {
      await fetch(`http://${cam.ip}/timelapse?enable=${next ? "1" : "0"}`, {
        signal: AbortSignal.timeout(5000),
      });
      setTimelapseOn((p) => ({ ...p, [id]: next }));
      addActivity(
        "cctv",
        cam.name,
        next ? "TIMELAPSE_ON" : "TIMELAPSE_OFF",
        currentUser?.fullName,
      );
    } catch {
      alert("Gagal mengubah status time-lapse.");
    }
  };

  // ── Buka galeri dengan filter kategori ────────────────────
  const bukaGaleriFilter = async (cam, id, filter = "semua") => {
    if (!cam.ip) return alert("IP kamera belum diset.");
    setGaleriFilter(filter);
    setGaleriCam({ ...cam, camId: id });
    setShowGaleri(true);
    setGaleriLoading(true);
    setGaleriData([]);
    try {
      const url =
        filter === "semua"
          ? `http://${cam.ip}/gallery`
          : `http://${cam.ip}/gallery?kat=${filter}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      const json = await res.json();
      setGaleriData(json.photos || []);
    } catch {
      alert("Gagal load galeri.");
      setShowGaleri(false);
    }
    setGaleriLoading(false);
  };

  // Show loading screen
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  // Login Page
  if (!isLoggedIn) {
    if (showRegister) {
      // Registration Page
      return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center p-6">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 w-full max-w-md">
            <div className="text-center mb-8">
              <Home className="w-16 h-16 text-blue-400 mx-auto mb-4" />
              <h1 className="text-3xl font-bold text-white mb-2">
                Registrasi Akun
              </h1>
              <p className="text-blue-200">Buat akun baru Smart Home</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-blue-200 text-sm mb-2 font-semibold">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200/50 focus:outline-none focus:border-blue-400"
                  placeholder="Masukkan nama lengkap"
                />
              </div>

              <div>
                <label className="block text-blue-200 text-sm mb-2 font-semibold">
                  Email
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200/50 focus:outline-none focus:border-blue-400"
                  placeholder="Masukkan email"
                />
              </div>

              <div>
                <label className="block text-blue-200 text-sm mb-2 font-semibold">
                  Password
                </label>
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200/50 focus:outline-none focus:border-blue-400"
                  placeholder="Minimal 6 karakter"
                />
              </div>

              <div>
                <label className="block text-blue-200 text-sm mb-2 font-semibold">
                  Konfirmasi Password
                </label>
                <input
                  type="password"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleRegister()}
                  className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200/50 focus:outline-none focus:border-blue-400"
                  placeholder="Ulangi password"
                />
              </div>

              {regError && (
                <div className="bg-red-500/20 border border-red-500 rounded-lg p-3 text-red-200 text-sm">
                  {regError}
                </div>
              )}

              <button
                onClick={handleRegister}
                className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 rounded-lg transition-colors"
              >
                Daftar
              </button>

              <div className="text-center">
                <button
                  onClick={() => {
                    setShowRegister(false);
                    setRegError("");
                  }}
                  className="text-blue-300 hover:text-blue-200 text-sm"
                >
                  Sudah punya akun?{" "}
                  <span className="font-semibold">Login di sini</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Login Page
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center p-6">
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 w-full max-w-md">
          <div className="text-center mb-8">
            <Home className="w-16 h-16 text-blue-400 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-white mb-2">
              Smart Home ESP32
            </h1>
            <p className="text-blue-200">Login untuk mengakses sistem</p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-blue-200 text-sm mb-2 font-semibold">
                Email
              </label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200/50 focus:outline-none focus:border-blue-400"
                placeholder="Masukkan email"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-blue-200 text-sm mb-2 font-semibold">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleLogin()}
                className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200/50 focus:outline-none focus:border-blue-400"
                placeholder="Masukkan password"
              />
            </div>

            {loginError && (
              <div className="bg-red-500/20 border border-red-500 rounded-lg p-3 text-red-200 text-sm">
                {loginError}
              </div>
            )}

            <button
              onClick={handleLogin}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              Login
            </button>

            <div className="text-center space-y-2">
              <button
                onClick={() => {
                  setShowRegister(true);
                  setLoginError("");
                }}
                className="text-blue-300 hover:text-blue-200 text-sm block w-full"
              >
                Belum punya akun?{" "}
                <span className="font-semibold">Daftar di sini</span>
              </button>
              <p className="text-blue-200/70 text-xs mt-4">
                Demo: admin / admin123
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Main Dashboard
  return (
    <div className="smh-root min-h-screen bg-gradient-to-br from-slate-900 via-green-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="bg-blue-500 p-3 rounded-xl">
              <Home className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">
                Smart Home ESP32
              </h1>
              <p className="text-blue-200 mt-1">
                Selamat datang,{" "}
                <span className="font-semibold text-white">
                  {currentUser?.fullName}
                </span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Status realtime + tombol refresh */}
            <div
              className={`backdrop-blur-sm px-4 py-2 rounded-lg flex items-center gap-2 border transition-all ${
                realtimeStatus === "connected"
                  ? "bg-white/10 border-white/20"
                  : realtimeStatus === "error"
                    ? "bg-red-500/20 border-red-500/40"
                    : "bg-yellow-500/20 border-yellow-500/40"
              }`}
            >
              <Wifi
                className={`w-5 h-5 ${
                  realtimeStatus === "connected"
                    ? "text-green-400"
                    : realtimeStatus === "error"
                      ? "text-red-400"
                      : "text-yellow-400 animate-pulse"
                }`}
              />
              <span className="text-white text-sm font-medium">
                {realtimeStatus === "connected"
                  ? "Realtime"
                  : realtimeStatus === "error"
                    ? "Error"
                    : "Menghubungkan..."}
              </span>
              {lastUpdate && (
                <span className="text-blue-300 text-xs hidden md:block">
                  · {lastUpdate.toLocaleTimeString("id-ID")}
                </span>
              )}
            </div>
            {/* Tombol Refresh Manual */}
            <button
              onClick={manualRefresh}
              disabled={isRefreshing}
              title="Refresh data manual"
              className="bg-white/10 hover:bg-white/20 border border-white/20 text-white p-2.5 rounded-lg transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-5 h-5 ${isRefreshing ? "animate-spin" : ""}`}
              />
            </button>

            {/* ── TAMBAHAN: Bell bisa diklik + dropdown notifikasi ── */}
            <div className="relative">
              <button
                onClick={() => setShowBell((p) => !p)}
                className={`relative p-3 rounded-lg border transition-colors ${
                  notifications.length > 0
                    ? "bg-red-500/20 border-red-500/50 hover:bg-red-500/30"
                    : "bg-white/10 border-white/20 hover:bg-white/20"
                }`}
              >
                <Bell
                  className={`w-5 h-5 ${
                    notifications.length > 0 ? "text-red-400" : "text-white"
                  }`}
                />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                    {notifications.length > 9 ? "9+" : notifications.length}
                  </span>
                )}
              </button>
              {showBell && (
                <div className="absolute right-0 top-14 w-80 bg-slate-900 border border-white/20 rounded-xl shadow-2xl z-50 max-h-96 overflow-y-auto">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                    <span className="text-white font-semibold">Notifikasi</span>
                    <button
                      onClick={() => {
                        setNotifications([]);
                        setShowBell(false);
                        // Hapus data alerts dari Firebase agar tidak muncul lagi
                        remove(ref(db, "alerts"))
                          .then(() => console.log("✓ Alerts Firebase dihapus"))
                          .catch((e) =>
                            console.error("Gagal hapus alerts:", e),
                          );
                        // Reset set alert yang sudah ditampilkan
                        shownAlertIds.current.clear();
                      }}
                      className="text-blue-300 hover:text-white text-xs"
                    >
                      Hapus Semua
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-blue-200 text-sm text-center py-8">
                      Tidak ada notifikasi
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 border-b border-white/5 ${
                          n.type === "danger"
                            ? "bg-red-500/10"
                            : "bg-yellow-500/10"
                        }`}
                      >
                        <p className="text-white text-sm font-semibold">
                          {n.title}
                        </p>
                        <p className="text-blue-200 text-xs mt-0.5">
                          {n.message}
                        </p>
                        <p className="text-blue-300 text-xs mt-1">
                          {new Date(n.timestamp).toLocaleTimeString("id-ID")}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              onClick={async () => {
                try {
                  await signOut(auth);
                  setCurrentPage("dashboard");
                } catch (error) {
                  console.error("Logout error:", error);
                }
              }}
              className="bg-red-500/20 hover:bg-red-500/30 text-red-300 px-4 py-2 rounded-lg border border-red-500/50 font-semibold transition-colors flex items-center gap-2"
            >
              <Power className="w-5 h-5" />
              Logout
            </button>
          </div>
        </div>

        {/* Modal PIN Konfirmasi */}
        {showPinModal && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-4">
            <div className="bg-slate-800 rounded-2xl p-7 border border-white/20 w-full max-w-xs text-center shadow-2xl">
              <Lock className="w-10 h-10 text-green-400 mx-auto mb-3" />
              <h3 className="text-white font-bold text-lg mb-1">
                Masukkan PIN
              </h3>
              <p className="text-green-200 text-sm mb-5">
                {devices[pinTarget]?.name || "Perangkat"}
              </p>
              <div className="flex justify-center gap-2 mb-5">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center text-2xl font-bold ${pinInput.length > i ? "border-green-400 bg-green-500/20 text-white" : "border-white/20 bg-white/5"}`}
                  >
                    {pinInput.length > i ? "●" : ""}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map((k, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      if (k === "⌫") setPinInput((p) => p.slice(0, -1));
                      else if (k !== "" && pinInput.length < 4)
                        setPinInput((p) => p + k);
                    }}
                    className={`py-3 rounded-xl font-bold text-lg active:scale-95 ${k === "" ? "invisible" : k === "⌫" ? "bg-red-500/20 text-red-400" : "bg-white/10 text-white hover:bg-white/20"}`}
                  >
                    {k}
                  </button>
                ))}
              </div>
              {pinError && (
                <p className="text-red-400 text-sm mb-3">{pinError}</p>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowPinModal(false);
                    setPinInput("");
                    setPinError("");
                    setPinTarget(null);
                  }}
                  className="flex-1 bg-white/10 text-white py-2.5 rounded-xl font-semibold"
                >
                  Batal
                </button>
                <button
                  onClick={konfirmasiPin}
                  disabled={pinInput.length < 4}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2.5 rounded-xl font-semibold disabled:opacity-40"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Setup PIN Baru */}
        {showPinSetup && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-4">
            <div className="bg-slate-800 rounded-2xl p-7 border border-white/20 w-full max-w-xs text-center shadow-2xl">
              <Settings className="w-10 h-10 text-green-400 mx-auto mb-3" />
              <h3 className="text-white font-bold text-lg mb-1">
                {pinSetupStep === 1 ? "Buat PIN Baru" : "Konfirmasi PIN"}
              </h3>
              <p className="text-green-200 text-sm mb-5">
                {pinSetupStep === 1
                  ? "Masukkan 4 digit PIN"
                  : "Ulangi PIN yang sama"}
              </p>
              <div className="flex justify-center gap-2 mb-5">
                {[0, 1, 2, 3].map((i) => {
                  const v = pinSetupStep === 1 ? pinSetupTemp : pinInput;
                  return (
                    <div
                      key={i}
                      className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center text-2xl font-bold ${v.length > i ? "border-green-400 bg-green-500/20 text-white" : "border-white/20 bg-white/5"}`}
                    >
                      {v.length > i ? "●" : ""}
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map((k, i) => {
                  const setter =
                    pinSetupStep === 1 ? setPinSetupTemp : setPinInput;
                  const cur = pinSetupStep === 1 ? pinSetupTemp : pinInput;
                  return (
                    <button
                      key={i}
                      onClick={() => {
                        if (k === "⌫") setter((p) => p.slice(0, -1));
                        else if (k !== "" && cur.length < 4)
                          setter((p) => p + k);
                      }}
                      className={`py-3 rounded-xl font-bold text-lg active:scale-95 ${k === "" ? "invisible" : k === "⌫" ? "bg-red-500/20 text-red-400" : "bg-white/10 text-white hover:bg-white/20"}`}
                    >
                      {k}
                    </button>
                  );
                })}
              </div>
              {pinError && (
                <p className="text-red-400 text-sm mb-3">{pinError}</p>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowPinSetup(false);
                    setPinSetupStep(1);
                    setPinSetupTemp("");
                    setPinInput("");
                    setPinError("");
                  }}
                  className="flex-1 bg-white/10 text-white py-2.5 rounded-xl font-semibold"
                >
                  Batal
                </button>
                <button
                  onClick={simpanPinBaru}
                  disabled={
                    (pinSetupStep === 1 ? pinSetupTemp : pinInput).length < 4
                  }
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2.5 rounded-xl font-semibold disabled:opacity-40"
                >
                  {pinSetupStep === 1 ? "Lanjut" : "Simpan"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Navigasi Sticky */}
        <div className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md -mx-6 px-6 py-3 mb-6 border-b border-white/10 flex gap-2 overflow-x-auto scrollbar-hide">
          {[
            { id: "dashboard", label: "Dashboard", icon: Home },
            { id: "devices", label: "Kontrol Perangkat", icon: Power },
            { id: "sensors", label: "Sensor", icon: Thermometer },
            { id: "cctv", label: "CCTV", icon: Camera },
            { id: "schedules", label: "Jadwal", icon: Clock },
            { id: "laporan", label: "Laporan", icon: Filter },
            { id: "statistik", label: "Statistik", icon: Activity },
            { id: "manage", label: "Info ESP32", icon: Settings },
          ].map((nav) => (
            <button
              key={nav.id}
              onClick={() => setCurrentPage(nav.id)}
              className={`px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 whitespace-nowrap transition-all ${
                currentPage === nav.id
                  ? "bg-green-600 text-white shadow-md"
                  : "bg-white/8 text-green-200 hover:bg-white/15 border border-white/10"
              }`}
            >
              <nav.icon className="w-5 h-5" />
              {nav.label}
            </button>
          ))}
        </div>

        {/* Dashboard Page */}
        {currentPage === "dashboard" && (
          <div>
            {/* Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-gradient-to-br from-orange-500/20 to-red-500/20 backdrop-blur-md rounded-2xl p-6 border border-orange-500/30 hover:shadow-lg hover:shadow-orange-500/20 transition-all">
                <div className="flex items-center justify-between mb-3">
                  <div className="bg-orange-500 p-3 rounded-xl">
                    <Thermometer className="w-7 h-7 text-white" />
                  </div>
                  <span className="text-orange-300 text-sm font-medium">
                    Real-time
                  </span>
                </div>
                <p className="text-orange-200 text-sm mb-1">Suhu Ruangan</p>
                <p className="text-4xl font-bold text-white">
                  {sensors.suhu_ruang_tamu.value}°C
                </p>
              </div>

              <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-md rounded-2xl p-6 border border-blue-500/30 hover:shadow-lg hover:shadow-blue-500/20 transition-all">
                <div className="flex items-center justify-between mb-3">
                  <div className="bg-blue-500 p-3 rounded-xl">
                    <Wind className="w-7 h-7 text-white" />
                  </div>
                  <span className="text-blue-300 text-sm font-medium">
                    DHT22
                  </span>
                </div>
                <p className="text-blue-200 text-sm mb-1">Kelembapan</p>
                <p className="text-4xl font-bold text-white">
                  {sensors.kelembapan.value}%
                </p>
              </div>

              <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-md rounded-2xl p-6 border border-green-500/30 hover:shadow-lg hover:shadow-green-500/20 transition-all">
                <div className="flex items-center justify-between mb-3">
                  <div className="bg-green-500 p-3 rounded-xl">
                    <Power className="w-7 h-7 text-white" />
                  </div>
                  <span className="text-green-300 text-sm font-medium">
                    Active
                  </span>
                </div>
                <p className="text-green-200 text-sm mb-1">Perangkat Aktif</p>
                <p className="text-4xl font-bold text-white">
                  {Object.values(devices).filter((d) => d.on).length}
                </p>
              </div>

              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-md rounded-2xl p-6 border border-purple-500/30 hover:shadow-lg hover:shadow-purple-500/20 transition-all">
                <div className="flex items-center justify-between mb-3">
                  <div className="bg-purple-500 p-3 rounded-xl">
                    <Clock className="w-7 h-7 text-white" />
                  </div>
                  <span className="text-purple-300 text-sm font-medium">
                    Auto
                  </span>
                </div>
                <p className="text-purple-200 text-sm mb-1">Jadwal Aktif</p>
                <p className="text-4xl font-bold text-white">
                  {schedules.filter((s) => s.active).length}
                </p>
              </div>
            </div>

            {/* Quick Controls */}
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <ChevronRight className="w-6 h-6 text-blue-400" />
              Kontrol Cepat
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {Object.entries(devices).map(([id, device]) => (
                <div
                  key={id}
                  className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 hover:bg-white/15 transition-all group"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-3 rounded-xl transition-all ${device.on ? "bg-gradient-to-br from-yellow-400 to-orange-500 shadow-lg shadow-yellow-500/50" : "bg-gray-600"}`}
                      >
                        {device.type === "light" && (
                          <Lightbulb className="w-6 h-6 text-white" />
                        )}
                        {device.type === "fan" && (
                          <Wind className="w-6 h-6 text-white" />
                        )}
                        {device.type === "ac" && (
                          <Wind className="w-6 h-6 text-white" />
                        )}
                      </div>
                      <div>
                        <p className="text-white text-sm font-semibold">
                          {device.name}
                        </p>
                        <p className="text-blue-200 text-xs">
                          {device.location}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-medium ${device.on ? "text-green-400" : "text-gray-400"}`}
                    >
                      {device.on ? "● Aktif" : "○ Mati"}
                    </span>
                    <button
                      onClick={() => toggleDeviceDenganPin(id)}
                      className={`w-14 h-8 rounded-full transition-all relative ${
                        device.on
                          ? "bg-gradient-to-r from-green-400 to-emerald-500 shadow-lg shadow-green-500/50"
                          : "bg-gray-600"
                      }`}
                    >
                      <div
                        className={`w-6 h-6 bg-white rounded-full absolute top-1 transition-transform shadow-lg ${
                          device.on ? "translate-x-7" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Devices Control Page */}
        {currentPage === "devices" && (
          <div>
            {/* Search bar */}
            <div className="mb-6 relative">
              <input
                type="text"
                value={searchDevice}
                onChange={(e) => setSearchDevice(e.target.value)}
                placeholder="🔍 Cari perangkat (nama / lokasi / jenis)..."
                className="w-full px-5 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-blue-200/50 focus:outline-none focus:border-blue-400 text-sm"
              />
              {searchDevice && (
                <button
                  onClick={() => setSearchDevice("")}
                  className="absolute right-3 top-3 text-blue-300 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Object.entries(devices)
                .filter(([id, device]) => {
                  if (!searchDevice) return true;
                  const q = searchDevice.toLowerCase();
                  return (
                    device.name.toLowerCase().includes(q) ||
                    device.location.toLowerCase().includes(q) ||
                    device.type.toLowerCase().includes(q)
                  );
                })
                .map(([id, device]) => (
                  <div
                    key={id}
                    className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-3 rounded-xl ${device.on ? "bg-green-500" : "bg-gray-600"}`}
                        >
                          {device.type === "light" && (
                            <Lightbulb className="w-6 h-6 text-white" />
                          )}
                          {device.type === "fan" && (
                            <Wind className="w-6 h-6 text-white" />
                          )}
                          {device.type === "ac" && (
                            <Thermometer className="w-6 h-6 text-white" />
                          )}
                        </div>
                        <div>
                          <h3 className="text-white font-semibold">
                            {device.name}
                          </h3>
                          <p className="text-blue-200 text-sm">
                            {device.on ? "Aktif" : "Mati"}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => toggleDeviceDenganPin(id)}
                        className={`w-14 h-8 rounded-full transition-colors relative ${
                          device.on ? "bg-green-500" : "bg-gray-600"
                        }`}
                      >
                        <div
                          className={`w-6 h-6 bg-white rounded-full absolute top-1 transition-transform ${
                            device.on ? "translate-x-7" : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>

                    {device.on && (
                      <div className="mt-4">
                        {device.type === "light" && (
                          <div>
                            <label className="text-blue-200 text-sm block mb-2">
                              Kecerahan: {device.brightness}%
                            </label>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={device.brightness}
                              onChange={(e) =>
                                adjustBrightness(id, parseInt(e.target.value))
                              }
                              className="w-full"
                            />
                          </div>
                        )}
                        {device.type === "fan" && (
                          <div className="flex gap-2">
                            {[1, 2, 3].map((speed) => (
                              <button
                                key={speed}
                                onClick={() => adjustSpeed(id, speed)}
                                className={`flex-1 py-2 rounded-lg font-semibold ${
                                  device.speed === speed
                                    ? "bg-blue-500 text-white"
                                    : "bg-gray-600 text-blue-200"
                                }`}
                              >
                                Level {speed}
                              </button>
                            ))}
                          </div>
                        )}
                        {device.type === "ac" && (
                          <div className="flex items-center justify-center gap-4">
                            <button
                              onClick={() => adjustTemp(id, -1)}
                              className="bg-blue-500 hover:bg-blue-600 text-white w-10 h-10 rounded-lg font-bold"
                            >
                              -
                            </button>
                            <div className="text-center">
                              <div className="text-4xl font-bold text-white">
                                {device.temp}°C
                              </div>
                              <div className="text-blue-200 text-sm">
                                Target
                              </div>
                            </div>
                            <button
                              onClick={() => adjustTemp(id, 1)}
                              className="bg-blue-500 hover:bg-blue-600 text-white w-10 h-10 rounded-lg font-bold"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Sensors Page — TAMBAHAN: nilai realtime Firebase + progress bar + status warna */}
        {currentPage === "sensors" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Suhu — realtime dari Firebase */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <div className="flex items-center gap-3 mb-4">
                <Thermometer className="w-8 h-8 text-orange-400" />
                <div>
                  <h3 className="text-white font-semibold">Sensor Suhu</h3>
                  <p className="text-blue-200 text-sm">Ruang Tamu · DHT22</p>
                </div>
              </div>
              <div className="text-5xl font-bold text-white mb-2">
                {sensors.suhu_ruang_tamu.value}°C
              </div>
              <div className="w-full bg-white/10 rounded-full h-2 mb-3">
                <div
                  className={`h-2 rounded-full transition-all ${
                    sensors.suhu_ruang_tamu.status === "danger"
                      ? "bg-red-500"
                      : sensors.suhu_ruang_tamu.status === "warning"
                        ? "bg-yellow-500"
                        : "bg-green-500"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      (sensors.suhu_ruang_tamu.value / 50) * 100,
                    )}%`,
                  }}
                />
              </div>
              <div
                className={`inline-block px-3 py-1 rounded-lg text-sm ${
                  sensors.suhu_ruang_tamu.status === "normal"
                    ? "bg-green-500/20 text-green-400"
                    : sensors.suhu_ruang_tamu.status === "warning"
                      ? "bg-yellow-500/20 text-yellow-400"
                      : "bg-red-500/20 text-red-400"
                }`}
              >
                {sensors.suhu_ruang_tamu.status === "normal"
                  ? "Normal"
                  : sensors.suhu_ruang_tamu.status === "warning"
                    ? "Peringatan"
                    : "Bahaya!"}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-2 py-1 text-yellow-400">
                  Peringatan ≥ 35°C
                </div>
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-2 py-1 text-red-400">
                  Bahaya ≥ 40°C
                </div>
              </div>
            </div>

            {/* Kelembapan — realtime dari Firebase */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <div className="flex items-center gap-3 mb-4">
                <Droplets className="w-8 h-8 text-blue-400" />
                <div>
                  <h3 className="text-white font-semibold">
                    Sensor Kelembapan
                  </h3>
                  <p className="text-blue-200 text-sm">Ruang Tamu · DHT22</p>
                </div>
              </div>
              <div className="text-5xl font-bold text-white mb-2">
                {sensors.kelembapan.value}%
              </div>
              <div className="w-full bg-white/10 rounded-full h-2 mb-3">
                <div
                  className={`h-2 rounded-full transition-all ${
                    sensors.kelembapan.status === "danger"
                      ? "bg-red-500"
                      : sensors.kelembapan.status === "warning"
                        ? "bg-yellow-500"
                        : "bg-blue-500"
                  }`}
                  style={{
                    width: `${Math.min(100, sensors.kelembapan.value)}%`,
                  }}
                />
              </div>
              <div
                className={`inline-block px-3 py-1 rounded-lg text-sm ${
                  sensors.kelembapan.status === "normal"
                    ? "bg-green-500/20 text-green-400"
                    : sensors.kelembapan.status === "warning"
                      ? "bg-yellow-500/20 text-yellow-400"
                      : "bg-red-500/20 text-red-400"
                }`}
              >
                {sensors.kelembapan.status === "normal"
                  ? "Normal"
                  : sensors.kelembapan.status === "warning"
                    ? "Peringatan"
                    : "Bahaya!"}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-2 py-1 text-yellow-400">
                  Peringatan ≥ 80%
                </div>
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-2 py-1 text-red-400">
                  Bahaya ≥ 90%
                </div>
              </div>
            </div>

            {/* Sensor Asap MQ-135 — realtime dari Firebase */}
            <div
              className={`backdrop-blur-md rounded-2xl p-6 border transition-all ${
                sensors.sensor_asap.status === "bahaya"
                  ? "bg-red-500/20 border-red-500/40 shadow-lg shadow-red-500/20"
                  : sensors.sensor_asap.status === "danger"
                    ? "bg-orange-500/20 border-orange-500/40"
                    : sensors.sensor_asap.status === "warning"
                      ? "bg-yellow-500/20 border-yellow-500/40"
                      : "bg-white/10 border-white/20"
              }`}
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className={`p-2 rounded-lg ${
                    sensors.sensor_asap.status === "bahaya" ||
                    sensors.sensor_asap.status === "danger"
                      ? "bg-red-500/30"
                      : sensors.sensor_asap.status === "warning"
                        ? "bg-yellow-500/30"
                        : "bg-green-500/20"
                  }`}
                >
                  <AlertTriangle
                    className={`w-8 h-8 ${
                      sensors.sensor_asap.status === "bahaya" ||
                      sensors.sensor_asap.status === "danger"
                        ? "text-red-400"
                        : sensors.sensor_asap.status === "warning"
                          ? "text-yellow-400"
                          : "text-green-400"
                    }`}
                  />
                </div>
                <div>
                  <h3 className="text-white font-semibold">
                    Sensor Asap & Udara
                  </h3>
                  <p className="text-blue-200 text-sm">
                    Dapur · {sensors.sensor_asap.type || "MQ-135"} · GPIO 34
                  </p>
                </div>
              </div>

              {/* Nilai raw ADC */}
              <div className="text-5xl font-bold text-white mb-1">
                {sensors.sensor_asap.raw || sensors.sensor_asap.value}
              </div>
              <p className="text-blue-300 text-xs mb-3">nilai ADC (0–4095)</p>

              {/* Progress bar */}
              <div className="w-full bg-white/10 rounded-full h-3 mb-3">
                <div
                  className={`h-3 rounded-full transition-all ${
                    sensors.sensor_asap.status === "bahaya" ||
                    sensors.sensor_asap.status === "danger"
                      ? "bg-red-500"
                      : sensors.sensor_asap.status === "warning"
                        ? "bg-yellow-500"
                        : "bg-green-500"
                  }`}
                  style={{
                    width: `${Math.min(100, ((sensors.sensor_asap.raw || sensors.sensor_asap.value) / 4095) * 100)}%`,
                  }}
                />
              </div>

              {/* Badge status */}
              <div
                className={`inline-block px-3 py-1 rounded-lg text-sm font-semibold ${
                  sensors.sensor_asap.status === "bahaya"
                    ? "bg-red-500/30 text-red-300"
                    : sensors.sensor_asap.status === "danger"
                      ? "bg-orange-500/30 text-orange-300"
                      : sensors.sensor_asap.status === "warning"
                        ? "bg-yellow-500/30 text-yellow-300"
                        : sensors.sensor_asap.status === "warmup"
                          ? "bg-blue-500/20 text-blue-300"
                          : "bg-green-500/20 text-green-400"
                }`}
              >
                {sensors.sensor_asap.status === "bahaya"
                  ? "BAHAYA!"
                  : sensors.sensor_asap.status === "danger"
                    ? "Kualitas Buruk"
                    : sensors.sensor_asap.status === "warning"
                      ? "Mulai Tercemar"
                      : sensors.sensor_asap.status === "warmup"
                        ? "Pemanasan..."
                        : "Udara Bersih"}
              </div>
              <p className="text-blue-200 text-xs mt-2">
                {sensors.sensor_asap.keterangan}
              </p>

              {/* Threshold info */}
              <div className="mt-3 grid grid-cols-3 gap-1.5 text-xs">
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg px-2 py-1 text-green-400 text-center">
                  Aman &lt;400
                </div>
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-2 py-1 text-yellow-400 text-center">
                  Waspada &lt;700
                </div>
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-2 py-1 text-red-400 text-center">
                  Bahaya ≥700
                </div>
              </div>
            </div>

            {/* Sensor Gerak — kode asli dipertahankan */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <div className="flex items-center gap-3 mb-4">
                <Camera className="w-8 h-8 text-purple-400" />
                <div>
                  <h3 className="text-white font-semibold">Sensor Gerak</h3>
                  <p className="text-blue-200 text-sm">Ruang Tamu</p>
                </div>
              </div>
              <div className="text-xl font-bold text-white mb-2">
                {sensors.sensor_gerak.value}
              </div>
              <div className="bg-green-500/20 text-green-400 inline-block px-3 py-1 rounded-lg text-sm">
                Normal
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            CCTV PAGE — BARU DITAMBAHKAN
        ══════════════════════════════════════════════════════════════════ */}
        {currentPage === "cctv" && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Camera className="w-7 h-7 text-blue-400" />
                Monitor CCTV
              </h2>
              <button
                onClick={() => setShowCamForm(true)}
                className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-semibold"
              >
                <Plus className="w-5 h-5" />
                Tambah Kamera
              </button>
            </div>

            {/* Form Tambah Kamera */}
            {showCamForm && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-6">
                <div className="bg-slate-900 rounded-2xl p-8 border border-white/20 w-full max-w-lg">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-white">
                      Tambah ESP32-CAM
                    </h3>
                    <button onClick={() => setShowCamForm(false)}>
                      <X className="w-6 h-6 text-blue-200 hover:text-white" />
                    </button>
                  </div>
                  <form className="space-y-4" onSubmit={handleAddCamera}>
                    <div>
                      <label className="block text-blue-200 text-sm font-semibold mb-2">
                        Nama Kamera <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={newCam.name}
                        onChange={(e) =>
                          setNewCam({ ...newCam, name: e.target.value })
                        }
                        placeholder="Contoh: Kamera Ruang Tamu"
                        required
                        className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200/40 focus:outline-none focus:border-blue-400"
                      />
                    </div>
                    <div>
                      <label className="block text-blue-200 text-sm font-semibold mb-2">
                        Lokasi <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={newCam.location}
                        onChange={(e) =>
                          setNewCam({ ...newCam, location: e.target.value })
                        }
                        placeholder="Contoh: Ruang Tamu"
                        required
                        className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200/40 focus:outline-none focus:border-blue-400"
                      />
                    </div>
                    <div>
                      <label className="block text-blue-200 text-sm font-semibold mb-2">
                        IP Address ESP32-CAM
                      </label>
                      <input
                        type="text"
                        value={newCam.ip}
                        onChange={(e) =>
                          setNewCam({ ...newCam, ip: e.target.value })
                        }
                        placeholder="Contoh: 192.168.1.105"
                        className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200/40 focus:outline-none focus:border-blue-400"
                      />
                      <p className="text-blue-300 text-xs mt-1">
                        Lihat IP di Serial Monitor setelah ESP32-CAM booting
                      </p>
                    </div>
                    <div className="bg-blue-500/10 border border-blue-400/30 rounded-lg p-3 text-xs text-blue-200 space-y-1">
                      <p>
                        Stream:{" "}
                        <code className="text-blue-300">
                          http://[IP]:81/stream
                        </code>
                      </p>
                      <p>
                        Snapshot:{" "}
                        <code className="text-blue-300">
                          http://[IP]/capture
                        </code>
                      </p>
                      <p>
                        Sensor DHT22:{" "}
                        <code className="text-blue-300">
                          http://[IP]/sensors
                        </code>
                      </p>
                    </div>
                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowCamForm(false)}
                        className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 rounded-lg transition-colors"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 rounded-lg transition-colors"
                      >
                        Simpan Kamera
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
            {/* ── TAMBAHAN: Modal Galeri Foto SD Card ── */}
            {showGaleri && galeriCam && (
              <div className="fixed inset-0 bg-black/90 z-50 flex flex-col">
                <div className="flex items-center justify-between px-6 py-4 bg-slate-900/90 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <FolderOpen className="w-6 h-6 text-purple-400" />
                    <div>
                      <span className="text-white font-semibold">
                        Galeri — {galeriCam.name}
                      </span>
                      <span className="text-blue-300 text-sm ml-2">
                        ({galeriData.length} foto)
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => bukaGaleri(galeriCam, galeriCam.camId)}
                      className="bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Refresh
                    </button>
                    <button
                      onClick={() => setShowGaleri(false)}
                      className="bg-white/10 hover:bg-white/20 text-white p-2 rounded-lg"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                  {galeriLoading ? (
                    <div className="flex items-center justify-center h-64">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mx-auto mb-3" />
                        <p className="text-blue-200">
                          Memuat galeri dari SD Card...
                        </p>
                      </div>
                    </div>
                  ) : galeriData.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 gap-4">
                      <Image className="w-16 h-16 text-gray-600" />
                      <p className="text-gray-400 text-lg font-semibold">
                        Belum ada foto
                      </p>
                      <p className="text-gray-500 text-sm text-center">
                        Klik tombol{" "}
                        <strong className="text-green-400">Simpan SD</strong> di
                        bawah kamera untuk menyimpan foto
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {galeriData.map((foto, idx) => (
                        <div
                          key={idx}
                          className="bg-white/10 rounded-xl overflow-hidden border border-white/20"
                        >
                          <div className="aspect-video bg-black relative">
                            <img
                              src={`http://${galeriCam.ip}/foto?f=/photos/${foto.name}`}
                              alt={foto.name}
                              className="w-full h-full object-cover"
                              loading="lazy"
                              onError={(e) => {
                                e.target.style.display = "none";
                                e.target.nextSibling.style.display = "flex";
                              }}
                            />
                            <div className="absolute inset-0 hidden items-center justify-center bg-gray-800">
                              <Camera className="w-8 h-8 text-gray-600" />
                            </div>
                          </div>
                          <div className="p-2">
                            <p className="text-white text-xs font-medium truncate">
                              {foto.name}
                            </p>
                            <p className="text-blue-300 text-xs mt-0.5">
                              {(foto.size / 1024).toFixed(1)} KB
                            </p>
                            <div className="flex gap-1.5 mt-2">
                              <a
                                href={`http://${galeriCam.ip}/foto?f=/photos/${foto.name}`}
                                download={foto.name}
                                className="flex-1 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
                              >
                                <Download className="w-3 h-3" />
                                Unduh
                              </a>
                              <button
                                onClick={() =>
                                  hapusFoto(`/photos/${foto.name}`)
                                }
                                className="flex-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                Hapus
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="px-6 py-3 bg-slate-900/80 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <p className="text-blue-200 text-sm">
                      SD Card ESP32-CAM · {galeriCam.location}
                    </p>
                    <div className="flex items-center gap-3 text-xs">
                      {galeriCam.sdCard === true ? (
                        <span className="text-green-400 font-semibold">
                          SD OK
                        </span>
                      ) : (
                        <span className="text-red-400 font-semibold">
                          SD Tidak Ada
                        </span>
                      )}
                      {galeriCam.sdTotal && (
                        <span className="text-blue-300">
                          {galeriCam.sdUsed} / {galeriCam.sdTotal}
                        </span>
                      )}
                      {galeriCam.sdFree && (
                        <span className="text-purple-300">
                          Sisa: {galeriCam.sdFree}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
            {/* Fullscreen Stream Modal */}
            {fullscreenCam && cameras[fullscreenCam] && (
              <div className="fixed inset-0 bg-black/95 z-50 flex flex-col">
                <div className="flex items-center justify-between px-6 py-4 bg-slate-900/80 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <Camera className="w-6 h-6 text-blue-400" />
                    <span className="text-white font-semibold">
                      {cameras[fullscreenCam].name}
                    </span>
                    <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-bold animate-pulse">
                      LIVE
                    </span>
                  </div>
                  <button
                    onClick={() => setFullscreenCam(null)}
                    className="bg-white/10 hover:bg-white/20 text-white p-2 rounded-lg"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
                <div className="flex-1 flex items-center justify-center p-4 bg-black">
                  {cameras[fullscreenCam].streamUrl ? (
                    <img
                      src={cameras[fullscreenCam].streamUrl}
                      alt="Live stream"
                      className="max-w-full max-h-full rounded-xl object-contain"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-3 text-gray-500">
                      <VideoOff className="w-16 h-16" />
                      <p>URL stream belum dikonfigurasi</p>
                      <p className="text-blue-300 text-sm">
                        Pastikan IP Address diisi saat menambah kamera
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Camera Grid */}
            {Object.keys(cameras).length === 0 ? (
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-12 border border-white/20 text-center">
                <Camera className="w-16 h-16 text-blue-400 mx-auto mb-4 opacity-50" />
                <p className="text-white text-lg font-semibold mb-2">
                  Belum Ada Kamera
                </p>
                <p className="text-blue-200 mb-4">
                  ESP32-CAM akan otomatis muncul setelah booting dan terhubung
                  ke Firebase.
                  <br />
                  Atau tambah manual dengan tombol di atas.
                </p>
                <button
                  onClick={() => setShowCamForm(true)}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold inline-flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Tambah Kamera Pertama
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {Object.entries(cameras).map(([id, cam]) => (
                  <div
                    key={id}
                    className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 overflow-hidden"
                  >
                    {/* Preview area */}
                    <div
                      className="relative bg-black aspect-video flex items-center justify-center group cursor-pointer"
                      onClick={() => setFullscreenCam(id)}
                    >
                      {snapshots[id] ? (
                        <img
                          src={snapshots[id]}
                          alt="Snapshot"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-gray-500">
                          <Camera className="w-10 h-10" />
                          <p className="text-xs">
                            {cam.ip
                              ? "Klik untuk Live Stream"
                              : "IP belum diset"}
                          </p>
                          {cam.ip && (
                            <p className="text-blue-400 text-xs font-mono">
                              {cam.streamUrl}
                            </p>
                          )}
                        </div>
                      )}
                      {/* Status badges */}
                      <div className="absolute top-2 left-2 flex gap-1.5">
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                            cam.online
                              ? "bg-green-500 text-white"
                              : "bg-red-700 text-red-200"
                          }`}
                        >
                          {cam.online ? "● Online" : "○ Offline"}
                        </span>
                        {cam.motionAlert && (
                          <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-bold animate-pulse">
                            ⚠ Gerak!
                          </span>
                        )}
                      </div>
                      {/* Hover overlay */}
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="flex items-center gap-2 text-white font-semibold">
                          <Maximize2 className="w-5 h-5" />
                          Fullscreen
                        </div>
                      </div>
                    </div>

                    {/* Camera info & controls */}
                    <div className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-white font-semibold">
                            {cam.name}
                          </h3>
                          <p className="text-blue-200 text-sm">
                            {cam.location} · {cam.ip || "IP belum diset"}
                          </p>
                          {/* Waktu terakhir online */}
                          {cam.lastSeen &&
                            parseInt(cam.lastSeen) > 1000000000000 && (
                              <p
                                className={`text-xs mt-0.5 ${cam.online ? "text-green-400" : "text-red-400"}`}
                              >
                                {cam.online
                                  ? `● Online · terakhir ${Math.floor((Date.now() - parseInt(cam.lastSeen)) / 1000)}d lalu`
                                  : `○ Offline sejak ${new Date(parseInt(cam.lastSeen)).toLocaleTimeString("id-ID")}`}
                              </p>
                            )}
                          {!cam.online &&
                            (!cam.lastSeen ||
                              parseInt(cam.lastSeen) < 1000000000000) && (
                              <p className="text-red-400 text-xs mt-0.5">
                                ○ Offline — tidak ada sinyal
                              </p>
                            )}
                          {/* ── TAMBAHAN: Info SD Card ── */}
                          <div className="flex items-center gap-1.5 mt-1">
                            {cam.sdCard === true ? (
                              <span className="flex items-center gap-1 bg-green-500/20 text-green-400 text-xs px-2 py-0.5 rounded-full font-semibold">
                                SD Card OK
                              </span>
                            ) : cam.sdCard === false ? (
                              <span className="flex items-center gap-1 bg-red-500/20 text-red-400 text-xs px-2 py-0.5 rounded-full font-semibold">
                                SD Card Tidak Ada
                              </span>
                            ) : null}
                            {cam.totalFotos > 0 && (
                              <span className="bg-purple-500/20 text-purple-300 text-xs px-2 py-0.5 rounded-full">
                                {cam.totalFotos} foto
                              </span>
                            )}
                          </div>
                          {/* Info kapasitas SD Card */}
                          {cam.sdCard === true && cam.sdTotal && (
                            <p className="text-blue-300 text-xs mt-1">
                              💽 {cam.sdUsed} / {cam.sdTotal} terpakai ·{" "}
                              {cam.sdFree} kosong
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteCamera(id)}
                          className="bg-red-500/20 hover:bg-red-500/30 text-red-400 p-2 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {/* Live Stream */}
                        <button
                          onClick={() => setFullscreenCam(id)}
                          className="bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5"
                        >
                          <Video className="w-4 h-4" />
                          Live
                        </button>

                        {/* Snapshot */}
                        <button
                          onClick={() => takeSnapshot(cam)}
                          disabled={snapLoading[id]}
                          className="bg-white/10 hover:bg-white/20 text-white py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          {snapLoading[id] ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Camera className="w-4 h-4" />
                          )}
                          Foto
                        </button>

                        {/* ── TAMBAHAN: Simpan ke SD Card ── */}
                        <button
                          onClick={() => simpanKeSD(cam)}
                          disabled={sdLoading[id]}
                          className="bg-green-500/20 hover:bg-green-500/30 text-green-300 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          {sdLoading[id] ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                          Simpan SD
                        </button>

                        {/* ── TAMBAHAN: Buka Galeri SD Card ── */}
                        <button
                          onClick={() => bukaGaleri(cam, id)}
                          className="bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5"
                        >
                          <FolderOpen className="w-4 h-4" />
                          Galeri{" "}
                          {cam.totalFotos > 0 ? `(${cam.totalFotos})` : ""}
                        </button>
                      </div>

                      {/* Download snapshot jika ada */}
                      {snapshots[id] && (
                        <a
                          href={snapshots[id]}
                          download={`snap-${cam.name}-${Date.now()}.jpg`}
                          className="w-full bg-green-500/20 hover:bg-green-500/30 text-green-400 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5"
                        >
                          <Download className="w-4 h-4" />
                          Download Snapshot
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══ STATISTIK PAGE ══ */}
        {currentPage === "statistik" && (
          <div>
            <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
              <Activity className="w-7 h-7 text-green-400" /> Statistik &
              Pengaturan
            </h2>
            <p className="text-green-200 text-sm mb-5">
              {new Date().toLocaleDateString("id-ID", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>

            {/* Fitur cepat */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              <button
                onClick={() => setShowTelegramSetup(true)}
                className={`p-4 rounded-xl border flex flex-col items-start gap-2 transition-all hover:scale-105 ${telegramAktif ? "bg-blue-500/20 border-blue-500/30" : "bg-white/8 border-white/15"}`}
              >
                <Wifi
                  className={`w-5 h-5 ${telegramAktif ? "text-blue-400" : "text-green-300"}`}
                />
                <div>
                  <p className="text-white text-sm font-semibold">Telegram</p>
                  <p className="text-green-200 text-xs">
                    {telegramAktif ? "Notifikasi aktif" : "Belum dikonfigurasi"}
                  </p>
                </div>
              </button>
              <button
                onClick={aktifkanModeTidur}
                className="p-4 rounded-xl border border-purple-500/30 bg-purple-500/15 flex flex-col items-start gap-2 hover:scale-105 transition-all"
              >
                <Power className="w-5 h-5 text-purple-400" />
                <div>
                  <p className="text-white text-sm font-semibold">Mode Tidur</p>
                  <p className="text-green-200 text-xs">
                    Matikan semua perangkat
                  </p>
                </div>
              </button>
              <button
                onClick={backupJadwal}
                className="p-4 rounded-xl border border-green-500/30 bg-green-500/15 flex flex-col items-start gap-2 hover:scale-105 transition-all"
              >
                <Download className="w-5 h-5 text-green-400" />
                <div>
                  <p className="text-white text-sm font-semibold">
                    Backup Jadwal
                  </p>
                  <p className="text-green-200 text-xs">Simpan ke file JSON</p>
                </div>
              </button>
              <label className="p-4 rounded-xl border border-orange-500/30 bg-orange-500/15 flex flex-col items-start gap-2 hover:scale-105 transition-all cursor-pointer">
                <RefreshCw className="w-5 h-5 text-orange-400" />
                <div>
                  <p className="text-white text-sm font-semibold">
                    Restore Jadwal
                  </p>
                  <p className="text-green-200 text-xs">Muat dari file JSON</p>
                </div>
                <input
                  type="file"
                  accept=".json"
                  onChange={restoreJadwal}
                  className="hidden"
                />
              </label>
            </div>

            {/* Modal Telegram */}
            {showTelegramSetup && (
              <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-6">
                <div className="bg-slate-800 rounded-2xl p-6 border border-white/20 w-full max-w-md shadow-2xl">
                  <div className="flex items-center gap-3 mb-5">
                    <Wifi className="w-6 h-6 text-blue-400" />
                    <h3 className="text-white font-bold text-lg">
                      Setup Notifikasi Telegram
                    </h3>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="text-green-200 text-xs mb-1.5 block font-medium">
                        Bot Token
                      </label>
                      <input
                        type="text"
                        value={telegramToken}
                        onChange={(e) => setTelegramToken(e.target.value)}
                        placeholder="123456789:ABCdef..."
                        className="w-full px-3 py-2.5 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none focus:border-blue-400"
                      />
                    </div>
                    <div>
                      <label className="text-green-200 text-xs mb-1.5 block font-medium">
                        Chat ID
                      </label>
                      <input
                        type="text"
                        value={telegramChatId}
                        onChange={(e) => setTelegramChatId(e.target.value)}
                        placeholder="123456789"
                        className="w-full px-3 py-2.5 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none focus:border-blue-400"
                      />
                    </div>
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 text-xs text-blue-200 space-y-1">
                      <p className="font-semibold text-blue-300">Cara setup:</p>
                      <p>1. Cari @BotFather di Telegram → ketik /newbot</p>
                      <p>2. Ikuti instruksi, copy token yang diberikan</p>
                      <p>3. Untuk Chat ID: cari @userinfobot → ketik /start</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-green-200 text-sm">
                        Aktifkan notifikasi:
                      </span>
                      <button
                        onClick={() => setTelegramAktif((p) => !p)}
                        className={`w-12 h-7 rounded-full transition-colors relative ${telegramAktif ? "bg-green-500" : "bg-gray-600"}`}
                      >
                        <div
                          className={`w-5 h-5 bg-white rounded-full absolute top-1 transition-transform ${telegramAktif ? "translate-x-6" : "translate-x-1"}`}
                        />
                      </button>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => {
                          localStorage.setItem("tg_token", telegramToken);
                          localStorage.setItem("tg_chatid", telegramChatId);
                          localStorage.setItem(
                            "tg_aktif",
                            String(telegramAktif),
                          );

                          setShowTelegramSetup(false);

                          pushNotification(
                            "warning",
                            "Telegram Tersimpan",
                            "Pengaturan Telegram berhasil disimpan",
                          );

                          setTimeout(() => {
                            kirimTelegram(
                              "Test berhasil! Sistem Rumah Pintar siap mengirim notifikasi.",
                            );
                          }, 500);
                        }}
                        className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2.5 rounded-lg font-semibold text-sm"
                      >
                        Simpan & Test
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Cuaca */}
            {cuaca ? (
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-white font-semibold flex items-center gap-2">
                    <Thermometer className="w-5 h-5 text-orange-400" /> Cuaca
                    Jakarta
                  </h3>
                  <span className="text-green-200 text-xs">
                    Update {cuaca.jam}
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    {
                      label: "Suhu",
                      value: `${cuaca.suhu}°C`,
                      color: "from-orange-500/20 to-red-500/20",
                    },
                    {
                      label: "Kelembapan",
                      value: `${cuaca.humid}%`,
                      color: "from-blue-500/20 to-cyan-500/20",
                    },
                    {
                      label: "Angin",
                      value: `${cuaca.angin} km/h`,
                      color: "from-white/10 to-white/5",
                    },
                    {
                      label: "Kondisi",
                      value: cuaca.kondisi,
                      color: "from-green-500/20 to-emerald-500/20",
                    },
                  ].map((w, i) => (
                    <div
                      key={i}
                      className={`bg-gradient-to-br ${w.color} rounded-xl p-4 text-center`}
                    >
                      <p className="text-xl font-bold text-white">{w.value}</p>
                      <p className="text-green-200 text-xs mt-1">{w.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : cuacaLoading ? (
              <div className="bg-white/8 rounded-2xl p-4 border border-white/15 mb-6 text-center">
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-green-400 mx-auto mb-2" />
                <p className="text-green-200 text-sm">Memuat data cuaca...</p>
              </div>
            ) : null}

            {/* Statistik durasi perangkat */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 mb-6">
              <h3 className="text-white font-semibold mb-1 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-400" /> Durasi Penggunaan
                Perangkat Hari Ini
              </h3>
              <p className="text-green-200 text-xs mb-4">
                Progress = persentase dari 8 jam · Tersimpan di Firebase walau
                aplikasi ditutup
              </p>
              {Object.keys(devices).length === 0 ? (
                <p className="text-green-200 text-sm text-center py-4">
                  Belum ada perangkat.
                </p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(devices).map(([id, dev]) => {
                    const stat = deviceStats[id] || {};
                    const sedang = !!deviceOnTime.current[id];
                    const extra = sedang
                      ? Date.now() - (deviceOnTime.current[id] || Date.now())
                      : 0;
                    const total = (stat.totalMs || 0) + extra;
                    const mntAll = Math.floor(total / 60000);
                    const jam = Math.floor(mntAll / 60);
                    const mnt = mntAll % 60;
                    const pct = Math.min(100, (total / (8 * 3600000)) * 100);
                    return (
                      <div
                        key={id}
                        className="bg-white/5 rounded-xl p-4 border border-white/8"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <span
                              className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${dev.on ? "bg-green-400 animate-pulse" : "bg-gray-500"}`}
                            />
                            <p className="text-white font-medium text-sm truncate">
                              {dev.name}
                            </p>
                            {dev.on && (
                              <span className="text-xs bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded flex-shrink-0">
                                ON
                              </span>
                            )}
                          </div>
                          <div className="text-right text-xs flex-shrink-0 ml-2">
                            <p className="text-white font-mono font-semibold">
                              {jam > 0 ? `${jam}j ` : ""}
                              {mnt}m
                            </p>
                            <p className="text-green-200">
                              {stat.jumlahNyala || 0}x nyala
                            </p>
                          </div>
                        </div>
                        <div className="w-full bg-white/10 rounded-full h-2 mb-1">
                          <div
                            className={`h-2 rounded-full transition-all duration-500 ${dev.on ? "bg-green-400" : "bg-gray-500"}`}
                            style={{ width: `${pct.toFixed(1)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-green-200">
                          <span>
                            {stat.terakhirOn
                              ? `ON: ${stat.terakhirOn}`
                              : "Belum menyala hari ini"}
                          </span>
                          {stat.terakhirOff && (
                            <span>OFF: {stat.terakhirOff}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* PIN & Suara & Tema */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white/10 rounded-2xl p-5 border border-white/20">
                <div className="flex items-center gap-2 mb-2">
                  <Lock className="w-5 h-5 text-green-400" />
                  <h3 className="text-white font-semibold text-sm">
                    PIN Keamanan
                  </h3>
                </div>
                <p className="text-green-200 text-xs mb-4">
                  {pinAktif
                    ? "Aktif — setiap toggle perangkat minta PIN"
                    : "Nonaktif — kontrol bebas"}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setPinSetupStep(1);
                      setPinSetupTemp("");
                      setPinInput("");
                      setPinError("");
                      setShowPinSetup(true);
                    }}
                    className="flex-1 bg-green-500/20 hover:bg-green-500/30 text-green-300 py-2 rounded-lg text-sm font-semibold"
                  >
                    {pinAktif ? "Ganti PIN" : "Buat PIN"}
                  </button>
                  {pinAktif && (
                    <button
                      onClick={() => {
                        if (window.confirm("Hapus PIN keamanan?")) {
                          localStorage.removeItem("smarthome_pin");
                          setPinAktif(false);
                          setPinValue("");
                        }
                      }}
                      className="bg-red-500/20 hover:bg-red-500/30 text-red-400 px-3 py-2 rounded-lg text-sm"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
              <div className="bg-white/10 rounded-2xl p-5 border border-white/20">
                <div className="flex items-center gap-2 mb-2">
                  <Bell className="w-5 h-5 text-green-400" />
                  <h3 className="text-white font-semibold text-sm">
                    Notifikasi Suara
                  </h3>
                </div>
                <p className="text-green-200 text-xs mb-4">
                  {suaraAktif
                    ? "Aktif — bunyi saat gerakan, asap, jadwal"
                    : "Nonaktif"}
                </p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => bunyiAlert("jadwal")}
                    className="bg-white/10 hover:bg-white/20 text-green-200 px-3 py-2 rounded-lg text-sm"
                  >
                    Test
                  </button>
                  <button
                    onClick={() => setSuaraAktif((p) => !p)}
                    className={`w-14 h-8 rounded-full transition-colors relative ${suaraAktif ? "bg-green-500" : "bg-gray-600"}`}
                  >
                    <div
                      className={`w-6 h-6 bg-white rounded-full absolute top-1 transition-transform ${suaraAktif ? "translate-x-7" : "translate-x-1"}`}
                    />
                  </button>
                </div>
              </div>
              <div className="bg-white/10 rounded-2xl p-5 border border-white/20">
                <div className="flex items-center gap-2 mb-2">
                  <Zap
                    className={`w-5 h-5 ${lightMode ? "text-yellow-400" : "text-gray-400"}`}
                  />
                  <h3 className="text-white font-semibold text-sm">
                    Tema Tampilan
                  </h3>
                </div>
                <p className="text-green-200 text-xs mb-4">
                  {lightMode ? "Mode Terang aktif" : "Mode Gelap aktif"}
                </p>
                <button
                  onClick={() => setLightMode((p) => !p)}
                  className={`w-full py-2 rounded-lg text-sm font-semibold transition-colors ${lightMode ? "bg-slate-700 text-white" : "bg-yellow-400/20 text-yellow-300 hover:bg-yellow-400/30"}`}
                >
                  {lightMode ? "Ganti ke Mode Gelap" : "Ganti ke Mode Terang"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Schedules Page */}
        {currentPage === "schedules" && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">Jadwal Otomatis</h2>
              <button
                onClick={() => {
                  setScheduleFormMode("add");
                  setNewSchedule({
                    device: "",
                    time: "",
                    action: "ON",
                    description: "",
                    active: true,
                  });
                  setShowScheduleForm(true);
                }}
                className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-semibold"
              >
                <Plus className="w-5 h-5" />
                Tambah Jadwal
              </button>
            </div>

            {/* Form Tambah Jadwal */}
            {showScheduleForm && (
              <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-6">
                <div className="bg-slate-900 rounded-2xl p-8 border border-white/20 w-full max-w-2xl">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-2xl font-bold text-white">
                      {scheduleFormMode === "add"
                        ? "Tambah Jadwal Baru"
                        : "Edit Jadwal"}
                    </h3>
                    <button
                      onClick={() => setShowScheduleForm(false)}
                      className="text-blue-200 hover:text-white"
                    >
                      <svg
                        className="w-6 h-6"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>

                  <form className="space-y-5" onSubmit={handleAddSchedule}>
                    {/* Pilih Perangkat */}
                    <div>
                      <label className="block text-blue-200 text-sm font-semibold mb-2">
                        Pilih Perangkat <span className="text-red-400">*</span>
                      </label>
                      <select
                        value={newSchedule.device}
                        onChange={(e) =>
                          setNewSchedule({
                            ...newSchedule,
                            device: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:border-blue-400"
                        required
                      >
                        <option value="">Pilih Perangkat</option>
                        {Object.entries(devices)
                          .filter(([id, device]) => {
                            if (!searchDevice) return true;
                            const q = searchDevice.toLowerCase();
                            return (
                              device.name.toLowerCase().includes(q) ||
                              device.location.toLowerCase().includes(q) ||
                              device.type.toLowerCase().includes(q)
                            );
                          })
                          .map(([id, device]) => (
                            <option key={id} value={id}>
                              {device.name} ({device.location})
                            </option>
                          ))}
                      </select>
                    </div>

                    {/* Waktu Eksekusi */}
                    <div>
                      <label className="block text-blue-200 text-sm font-semibold mb-2">
                        Waktu Eksekusi <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="time"
                        value={newSchedule.time}
                        onChange={(e) =>
                          setNewSchedule({
                            ...newSchedule,
                            time: e.target.value,
                          })
                        }
                        className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:border-blue-400"
                        required
                      />
                      <p className="text-blue-300 text-xs mt-1">
                        Pilih waktu kapan perintah akan dijalankan
                      </p>
                    </div>

                    {/* Aksi */}
                    <div>
                      <label className="block text-blue-200 text-sm font-semibold mb-2">
                        Aksi yang Dilakukan{" "}
                        <span className="text-red-400">*</span>
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setNewSchedule({ ...newSchedule, action: "ON" })
                          }
                          className={`py-3 rounded-lg font-semibold transition-colors ${
                            newSchedule.action === "ON"
                              ? "bg-green-500 text-white"
                              : "bg-white/10 text-blue-200 border border-white/20 hover:bg-white/20"
                          }`}
                        >
                          Nyalakan (ON)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setNewSchedule({ ...newSchedule, action: "OFF" })
                          }
                          className={`py-3 rounded-lg font-semibold transition-colors ${
                            newSchedule.action === "OFF"
                              ? "bg-red-500 text-white"
                              : "bg-white/10 text-blue-200 border border-white/20 hover:bg-white/20"
                          }`}
                        >
                          Matikan (OFF)
                        </button>
                      </div>
                    </div>

                    {/* Deskripsi */}
                    <div>
                      <label className="block text-blue-200 text-sm font-semibold mb-2">
                        Deskripsi Jadwal <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={newSchedule.description}
                        onChange={(e) =>
                          setNewSchedule({
                            ...newSchedule,
                            description: e.target.value,
                          })
                        }
                        placeholder="Contoh: Nyalakan lampu teras saat maghrib"
                        className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-blue-200/50 focus:outline-none focus:border-blue-400"
                        required
                      />
                      <p className="text-blue-300 text-xs mt-1">
                        Berikan deskripsi untuk memudahkan identifikasi jadwal
                      </p>
                    </div>

                    {/* Info Box */}
                    <div className="bg-purple-500/20 border border-purple-400/50 rounded-lg p-4">
                      <div className="flex gap-3">
                        <Clock className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-purple-200 text-sm">
                            <strong className="text-white">
                              Jadwal akan dieksekusi setiap hari
                            </strong>{" "}
                            pada waktu yang ditentukan. Anda dapat menonaktifkan
                            jadwal kapan saja tanpa menghapusnya.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-3 pt-4">
                      <button
                        type="button"
                        onClick={() => setShowScheduleForm(false)}
                        className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 rounded-lg transition-colors"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 rounded-lg transition-colors"
                      >
                        Simpan Jadwal
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Schedule List */}
            <div className="grid grid-cols-1 gap-4">
              {schedules.length === 0 ? (
                <div className="bg-white/10 backdrop-blur-md rounded-xl p-12 border border-white/20 text-center">
                  <Clock className="w-16 h-16 text-blue-400 mx-auto mb-4 opacity-50" />
                  <p className="text-white text-lg font-semibold mb-2">
                    Belum Ada Jadwal
                  </p>
                  <p className="text-blue-200 mb-4">
                    Buat jadwal otomatis untuk mengatur perangkat Anda
                  </p>
                  <button
                    onClick={() => setShowScheduleForm(true)}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold inline-flex items-center gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    Tambah Jadwal Pertama
                  </button>
                </div>
              ) : (
                schedules.map((schedule) => (
                  <div
                    key={schedule.id}
                    className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div
                          className={`p-3 rounded-xl ${schedule.active ? "bg-purple-500" : "bg-gray-600"}`}
                        >
                          <Clock className="w-8 h-8 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-white font-semibold text-lg">
                            {schedule.description}
                          </h3>
                          <div className="flex items-center gap-4 mt-1">
                            <p className="text-blue-200 text-sm">
                              {devices[schedule.device]?.name || "Perangkat"} -{" "}
                              {schedule.action}
                            </p>
                            <span className="text-blue-300 text-sm">•</span>
                            <p className="text-blue-200 text-sm font-mono">
                              {schedule.time}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => toggleScheduleActive(schedule.id)}
                          className={`w-14 h-8 rounded-full transition-colors relative ${
                            schedule.active ? "bg-green-500" : "bg-gray-600"
                          }`}
                        >
                          <div
                            className={`w-6 h-6 bg-white rounded-full absolute top-1 transition-transform ${
                              schedule.active
                                ? "translate-x-7"
                                : "translate-x-1"
                            }`}
                          />
                        </button>
                        <button
                          onClick={() => handleDeleteSchedule(schedule.id)}
                          className="bg-red-500 hover:bg-red-600 text-white p-2 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Activities Page */}
        {currentPage === "activities" && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-white">
                Riwayat Aktivitas
              </h2>
              <button
                onClick={exportToCSV}
                className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-semibold"
              >
                <Download className="w-5 h-5" />
                Export CSV
              </button>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="px-6 py-3 text-left text-blue-200 text-sm font-semibold">
                        Waktu
                      </th>
                      <th className="px-6 py-3 text-left text-blue-200 text-sm font-semibold">
                        Jenis
                      </th>
                      <th className="px-6 py-3 text-left text-blue-200 text-sm font-semibold">
                        Perangkat
                      </th>
                      <th className="px-6 py-3 text-left text-blue-200 text-sm font-semibold">
                        Aksi
                      </th>
                      <th className="px-6 py-3 text-left text-blue-200 text-sm font-semibold">
                        User
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {activities.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-6 py-12 text-center">
                          <Activity className="w-12 h-12 text-blue-400 mx-auto mb-3 opacity-50" />
                          <p className="text-white font-semibold mb-1">
                            Belum Ada Aktivitas
                          </p>
                          <p className="text-blue-200 text-sm">
                            Aktivitas akan muncul di sini setelah Anda
                            menggunakan sistem
                          </p>
                        </td>
                      </tr>
                    ) : (
                      activities.map((activity) => (
                        <tr key={activity.id} className="hover:bg-white/5">
                          <td className="px-6 py-4 text-white text-sm">
                            {new Date(activity.timestamp).toLocaleString(
                              "id-ID",
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                                activity.type === "control"
                                  ? "bg-blue-500/20 text-blue-400"
                                  : activity.type === "automation"
                                    ? "bg-green-500/20 text-green-400"
                                    : activity.type === "voice"
                                      ? "bg-purple-500/20 text-purple-400"
                                      : activity.type === "schedule"
                                        ? "bg-orange-500/20 text-orange-400"
                                        : activity.type === "manage"
                                          ? "bg-cyan-500/20 text-cyan-400"
                                          : activity.type === "cctv"
                                            ? "bg-pink-500/20 text-pink-400"
                                            : "bg-gray-500/20 text-gray-400"
                              }`}
                            >
                              {activity.type}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-white text-sm">
                            {activity.device}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                                activity.action === "ON"
                                  ? "bg-green-500/20 text-green-400"
                                  : activity.action === "OFF"
                                    ? "bg-red-500/20 text-red-400"
                                    : activity.action === "ADD"
                                      ? "bg-blue-500/20 text-blue-400"
                                      : activity.action === "DELETE"
                                        ? "bg-red-500/20 text-red-400"
                                        : activity.action === "CREATE"
                                          ? "bg-purple-500/20 text-purple-400"
                                          : "bg-gray-500/20 text-gray-400"
                              }`}
                            >
                              {activity.action}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-white text-sm">
                            {activity.user}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════
            LAPORAN PAGE
        ══════════════════════════════════════════════════════ */}
        {currentPage === "laporan" && (
          <div>
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <Filter className="w-7 h-7 text-blue-400" />
              Laporan
            </h2>

            {/* Pilih jenis laporan */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                {
                  id: "aktivitas",
                  label: "Aktivitas Harian",
                  icon: Activity,
                  color: "from-blue-500/20 to-blue-600/20 border-blue-500/30",
                  count: activities.length + " aktivitas",
                },
                {
                  id: "perangkat",
                  label: "Status Perangkat",
                  icon: Power,
                  color:
                    "from-green-500/20 to-green-600/20 border-green-500/30",
                  count: Object.keys(devices).length + " perangkat",
                },
                {
                  id: "sensor",
                  label: "Riwayat Sensor",
                  icon: Thermometer,
                  color:
                    "from-orange-500/20 to-orange-600/20 border-orange-500/30",
                  count: sensorHistory.length + " data",
                },
                {
                  id: "energi",
                  label: "Energi & Durasi",
                  icon: Zap,
                  color:
                    "from-purple-500/20 to-purple-600/20 border-purple-500/30",
                  count: Object.keys(devices).length + " perangkat",
                },
              ].map((lap) => (
                <button
                  key={lap.id}
                  onClick={() => setLaporanType(lap.id)}
                  className={`bg-gradient-to-br ${lap.color} backdrop-blur-md rounded-2xl p-5 border text-left transition-all hover:scale-105 ${
                    laporanType === lap.id
                      ? "ring-2 ring-white/50 scale-105"
                      : ""
                  }`}
                >
                  <div className="mb-3 p-2 bg-white/10 rounded-lg w-fit">
                    <lap.icon className="w-5 h-5 text-white" />
                  </div>
                  <p className="text-white font-semibold text-sm">
                    {lap.label}
                  </p>
                  <p className="text-blue-200 text-xs mt-1">{lap.count}</p>
                  {laporanType === lap.id && (
                    <div className="mt-2 text-xs bg-white/20 text-white px-2 py-0.5 rounded-full inline-block">
                      ✓ Dipilih
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Preview laporan */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 overflow-hidden">
              {/* Header preview */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                <div>
                  <h3 className="text-white font-semibold text-lg">
                    {laporanType === "aktivitas" && "Laporan Aktivitas Harian"}
                    {laporanType === "perangkat" && "Laporan Status Perangkat"}
                    {laporanType === "sensor" && "Laporan Riwayat Sensor"}
                    {laporanType === "energi" &&
                      "Laporan Energi & Durasi Perangkat"}
                  </h3>
                  <p className="text-blue-200 text-sm">
                    {new Date().toLocaleDateString("id-ID", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <button
                  onClick={() => cetakLaporan(laporanType)}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-colors"
                >
                  <Download className="w-5 h-5" />
                  Cetak / PDF
                </button>
              </div>

              {/* Preview isi laporan */}
              <div className="p-6 overflow-x-auto">
                {/* Preview Aktivitas */}
                {laporanType === "aktivitas" && (
                  <div>
                    <div className="grid grid-cols-3 gap-4 mb-6">
                      <div className="bg-blue-500/20 rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-white">
                          {activities.length}
                        </p>
                        <p className="text-blue-200 text-sm">Total Aktivitas</p>
                      </div>
                      <div className="bg-green-500/20 rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-white">
                          {activities.filter((a) => a.action === "ON").length}
                        </p>
                        <p className="text-blue-200 text-sm">
                          Perangkat Dinyalakan
                        </p>
                      </div>
                      <div className="bg-red-500/20 rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-white">
                          {activities.filter((a) => a.action === "OFF").length}
                        </p>
                        <p className="text-blue-200 text-sm">
                          Perangkat Dimatikan
                        </p>
                      </div>
                    </div>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="text-left text-blue-200 py-2 pr-4">
                            Waktu
                          </th>
                          <th className="text-left text-blue-200 py-2 pr-4">
                            Perangkat
                          </th>
                          <th className="text-left text-blue-200 py-2 pr-4">
                            Aksi
                          </th>
                          <th className="text-left text-blue-200 py-2">User</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activities.slice(0, 10).map((a, i) => (
                          <tr
                            key={i}
                            className="border-b border-white/5 hover:bg-white/5"
                          >
                            <td className="py-2 pr-4 text-white text-xs">
                              {new Date(a.timestamp).toLocaleString("id-ID")}
                            </td>
                            <td className="py-2 pr-4 text-white">{a.device}</td>
                            <td className="py-2 pr-4">
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-semibold ${
                                  a.action === "ON"
                                    ? "bg-green-500/20 text-green-400"
                                    : a.action === "OFF"
                                      ? "bg-red-500/20 text-red-400"
                                      : "bg-blue-500/20 text-blue-400"
                                }`}
                              >
                                {a.action}
                              </span>
                            </td>
                            <td className="py-2 text-blue-200 text-xs">
                              {a.user}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {activities.length > 10 && (
                      <p className="text-blue-300 text-xs mt-3 text-center">
                        + {activities.length - 10} aktivitas lainnya (tampil
                        semua saat dicetak)
                      </p>
                    )}
                  </div>
                )}

                {/* Preview Perangkat */}
                {laporanType === "perangkat" && (
                  <div>
                    <div className="grid grid-cols-3 gap-4 mb-6">
                      <div className="bg-blue-500/20 rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-white">
                          {Object.keys(devices).length}
                        </p>
                        <p className="text-blue-200 text-sm">Total Perangkat</p>
                      </div>
                      <div className="bg-green-500/20 rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-white">
                          {Object.values(devices).filter((d) => d.on).length}
                        </p>
                        <p className="text-blue-200 text-sm">Sedang Aktif</p>
                      </div>
                      <div className="bg-gray-500/20 rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-white">
                          {Object.values(devices).filter((d) => !d.on).length}
                        </p>
                        <p className="text-blue-200 text-sm">Sedang Mati</p>
                      </div>
                    </div>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="text-left text-blue-200 py-2 pr-4">
                            Nama
                          </th>
                          <th className="text-left text-blue-200 py-2 pr-4">
                            Jenis
                          </th>
                          <th className="text-left text-blue-200 py-2 pr-4">
                            Lokasi
                          </th>
                          <th className="text-left text-blue-200 py-2 pr-4">
                            Status
                          </th>
                          <th className="text-left text-blue-200 py-2">
                            Online
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(devices).map(([id, d], i) => (
                          <tr
                            key={i}
                            className="border-b border-white/5 hover:bg-white/5"
                          >
                            <td className="py-2 pr-4 text-white font-medium">
                              {d.name}
                            </td>
                            <td className="py-2 pr-4 text-blue-200 text-xs uppercase">
                              {d.type}
                            </td>
                            <td className="py-2 pr-4 text-blue-200">
                              {d.location}
                            </td>
                            <td className="py-2 pr-4">
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-bold ${
                                  d.on
                                    ? "bg-green-500/20 text-green-400"
                                    : "bg-gray-500/20 text-gray-400"
                                }`}
                              >
                                {d.on ? "● ON" : "○ OFF"}
                              </span>
                            </td>
                            <td className="py-2">
                              <span
                                className={`text-xs ${d.online ? "text-green-400" : "text-red-400"}`}
                              >
                                {d.online ? "✓ Online" : "✗ Offline"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Preview Sensor */}
                {laporanType === "sensor" && (
                  <div>
                    {/* Nilai realtime sekarang */}
                    <div className="grid grid-cols-2 gap-4 mb-5">
                      <div className="bg-orange-500/20 rounded-xl p-4 text-center">
                        <p className="text-4xl font-bold text-white">
                          {sensors.suhu_ruang_tamu.value}°C
                        </p>
                        <p className="text-orange-200 text-sm">Suhu Saat Ini</p>
                      </div>
                      <div className="bg-blue-500/20 rounded-xl p-4 text-center">
                        <p className="text-4xl font-bold text-white">
                          {sensors.kelembapan.value}%
                        </p>
                        <p className="text-blue-200 text-sm">
                          Kelembapan Saat Ini
                        </p>
                      </div>
                    </div>

                    {/* Filter tanggal & jam */}
                    <div className="bg-white/5 rounded-xl p-4 mb-5 border border-white/10">
                      <p className="text-white font-semibold text-sm mb-3 flex items-center gap-2">
                        <Filter className="w-4 h-4 text-blue-400" />
                        Filter Riwayat
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="text-blue-200 text-xs mb-1 block">
                            Tanggal
                          </label>
                          <input
                            type="date"
                            value={filterTanggal}
                            onChange={(e) => setFilterTanggal(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none focus:border-blue-400"
                          />
                        </div>
                        <div>
                          <label className="text-blue-200 text-xs mb-1 block">
                            Jam Dari
                          </label>
                          <input
                            type="time"
                            value={filterJamDari}
                            onChange={(e) => setFilterJamDari(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none focus:border-blue-400"
                          />
                        </div>
                        <div>
                          <label className="text-blue-200 text-xs mb-1 block">
                            Jam Sampai
                          </label>
                          <input
                            type="time"
                            value={filterJamSampai}
                            onChange={(e) => setFilterJamSampai(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-sm focus:outline-none focus:border-blue-400"
                          />
                        </div>
                      </div>
                      {(filterTanggal || filterJamDari || filterJamSampai) && (
                        <button
                          onClick={() => {
                            setFilterTanggal("");
                            setFilterJamDari("");
                            setFilterJamSampai("");
                          }}
                          className="mt-3 text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> Reset Filter
                        </button>
                      )}
                    </div>

                    {/* Tabel riwayat */}
                    {historyLoading ? (
                      <div className="text-center py-12">
                        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500 mx-auto mb-3" />
                        <p className="text-blue-200 text-sm">
                          Memuat riwayat dari Firebase...
                        </p>
                      </div>
                    ) : (
                      (() => {
                        // Terapkan filter — pakai tanggal & jam string langsung (tidak toISOString)
                        const filtered = sensorHistory.filter((s) => {
                          try {
                            if (filterTanggal) {
                              // Pakai tanggal string dari locale ID
                              // Konversi filterTanggal (YYYY-MM-DD) ke format id-ID untuk dibanding
                              const [fy, fm, fd] = filterTanggal
                                .split("-")
                                .map(Number);
                              const filterTglObj = new Date(fy, fm - 1, fd);
                              const sTglObj = new Date(s.timestamp);
                              if (isNaN(sTglObj.getTime())) return false;
                              if (
                                sTglObj.toDateString() !==
                                filterTglObj.toDateString()
                              )
                                return false;
                            }
                            if (filterJamDari || filterJamSampai) {
                              const sTgl = new Date(s.timestamp);
                              if (isNaN(sTgl.getTime())) return false;
                              const jamStr =
                                sTgl.getHours().toString().padStart(2, "0") +
                                ":" +
                                sTgl.getMinutes().toString().padStart(2, "0");
                              if (filterJamDari && jamStr < filterJamDari)
                                return false;
                              if (filterJamSampai && jamStr > filterJamSampai)
                                return false;
                            }
                          } catch (e) {
                            return false;
                          }
                          return true;
                        });

                        if (filtered.length === 0)
                          return (
                            <div className="text-center py-12">
                              <Thermometer className="w-12 h-12 text-blue-400 mx-auto mb-3 opacity-50" />
                              <p className="text-white font-semibold mb-1">
                                {sensorHistory.length === 0
                                  ? "Belum ada riwayat"
                                  : "Tidak ada data untuk filter ini"}
                              </p>
                              <p className="text-blue-200 text-sm">
                                {sensorHistory.length === 0
                                  ? "ESP32 menyimpan riwayat tiap 5 menit secara otomatis"
                                  : "Coba ubah tanggal atau jam filter"}
                              </p>
                            </div>
                          );

                        return (
                          <div>
                            <p className="text-blue-300 text-xs mb-3">
                              Menampilkan {Math.min(filtered.length, 50)} dari{" "}
                              {filtered.length} data
                              {(filterTanggal ||
                                filterJamDari ||
                                filterJamSampai) &&
                                " (difilter)"}
                            </p>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="border-b border-white/10">
                                    <th className="text-left text-blue-200 py-2 pr-4">
                                      Tanggal
                                    </th>
                                    <th className="text-left text-blue-200 py-2 pr-4">
                                      Jam
                                    </th>
                                    <th className="text-left text-blue-200 py-2 pr-4">
                                      Suhu
                                    </th>
                                    <th className="text-left text-blue-200 py-2 pr-4">
                                      Kelembapan
                                    </th>
                                    <th className="text-left text-blue-200 py-2">
                                      Status
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {filtered.slice(0, 50).map((s, i) => (
                                    <tr
                                      key={i}
                                      className="border-b border-white/5 hover:bg-white/5"
                                    >
                                      <td className="py-2 pr-4 text-blue-200 text-xs">
                                        {s.tanggal}
                                      </td>
                                      <td className="py-2 pr-4 text-white font-mono text-xs">
                                        {s.waktu}
                                      </td>
                                      <td className="py-2 pr-4">
                                        <span
                                          className={`font-semibold ${
                                            s.suhu >= 40
                                              ? "text-red-400"
                                              : s.suhu >= 35
                                                ? "text-yellow-400"
                                                : "text-green-400"
                                          }`}
                                        >
                                          {s.suhu.toFixed(1)}°C
                                        </span>
                                      </td>
                                      <td className="py-2 pr-4">
                                        <span
                                          className={`font-semibold ${
                                            s.kelembapan >= 90
                                              ? "text-red-400"
                                              : s.kelembapan >= 80
                                                ? "text-yellow-400"
                                                : "text-blue-400"
                                          }`}
                                        >
                                          {s.kelembapan.toFixed(1)}%
                                        </span>
                                      </td>
                                      <td className="py-2">
                                        <span
                                          className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                                            s.status === "bahaya"
                                              ? "bg-red-500/20 text-red-400"
                                              : s.status === "peringatan"
                                                ? "bg-yellow-500/20 text-yellow-400"
                                                : "bg-green-500/20 text-green-400"
                                          }`}
                                        >
                                          {s.status === "bahaya"
                                            ? " Bahaya"
                                            : s.status === "peringatan"
                                              ? "⚠ Peringatan"
                                              : "✓ Normal"}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })()
                    )}
                  </div>
                )}

                {/* Preview Energi & Durasi */}
                {laporanType === "energi" && (
                  <div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                      <div className="bg-green-500/20 rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-white">
                          {Object.keys(devices).length}
                        </p>
                        <p className="text-blue-200 text-sm">Total Perangkat</p>
                      </div>
                      <div className="bg-yellow-500/20 rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-white">
                          {Object.values(devices).filter((d) => d.on).length}
                        </p>
                        <p className="text-blue-200 text-sm">Sedang Aktif</p>
                      </div>
                      <div className="bg-blue-500/20 rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-white">
                          {Object.keys(deviceStats).length > 0
                            ? `${Math.floor(Object.values(deviceStats).reduce((s, d) => s + (d.totalMs || 0), 0) / 3600000)}j`
                            : "0j"}
                        </p>
                        <p className="text-blue-200 text-sm">Total Durasi ON</p>
                      </div>
                      <div className="bg-purple-500/20 rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-white">
                          {Object.values(deviceStats).reduce(
                            (s, d) => s + (d.jumlahNyala || 0),
                            0,
                          )}
                        </p>
                        <p className="text-blue-200 text-sm">Total Nyala</p>
                      </div>
                    </div>

                    <h4 className="text-white font-semibold text-sm mb-3">
                      Detail Per Perangkat
                    </h4>
                    <div className="space-y-2">
                      {Object.entries(devices).map(([id, dev]) => {
                        const stat = deviceStats[id] || {};
                        const sedang = !!deviceOnTime.current[id];
                        const extra = sedang
                          ? Date.now() -
                            (deviceOnTime.current[id] || Date.now())
                          : 0;
                        const total = (stat.totalMs || 0) + extra;
                        const mntAll = Math.floor(total / 60000);
                        const jam = Math.floor(mntAll / 60);
                        const mnt = mntAll % 60;
                        const pct = Math.min(
                          100,
                          (total / (8 * 3600000)) * 100,
                        );
                        return (
                          <div
                            key={id}
                            className="bg-white/5 rounded-xl p-3 border border-white/8"
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-2 h-2 rounded-full ${dev.on ? "bg-green-400" : "bg-gray-500"}`}
                                />
                                <span className="text-white text-sm font-medium">
                                  {dev.name}
                                </span>
                                <span className="text-blue-200 text-xs">
                                  ({dev.location})
                                </span>
                              </div>
                              <div className="text-right text-xs">
                                <span className="text-white font-mono">
                                  {jam > 0 ? `${jam}j ` : ""}
                                  {mnt}m
                                </span>
                                <span className="text-blue-300 ml-2">
                                  {stat.jumlahNyala || 0}x
                                </span>
                              </div>
                            </div>
                            <div className="w-full bg-white/10 rounded-full h-1.5">
                              <div
                                className={`h-1.5 rounded-full ${dev.on ? "bg-green-400" : "bg-gray-500"}`}
                                style={{ width: `${pct.toFixed(1)}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-xs text-blue-300 mt-1">
                              <span>
                                {stat.terakhirOn
                                  ? `ON: ${stat.terakhirOn}`
                                  : "Belum menyala hari ini"}
                              </span>
                              {stat.terakhirOff && (
                                <span>OFF: {stat.terakhirOff}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/10">
                      <h4 className="text-white font-semibold text-sm mb-3">
                        Aktivitas Kontrol Terbaru
                      </h4>
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/10">
                            <th className="text-left text-blue-200 py-2 pr-3 text-xs">
                              Waktu
                            </th>
                            <th className="text-left text-blue-200 py-2 pr-3 text-xs">
                              Perangkat
                            </th>
                            <th className="text-left text-blue-200 py-2 pr-3 text-xs">
                              Aksi
                            </th>
                            <th className="text-left text-blue-200 py-2 text-xs">
                              User
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {activities
                            .filter(
                              (a) =>
                                a.type === "control" || a.type === "schedule",
                            )
                            .slice(0, 10)
                            .map((a, i) => (
                              <tr
                                key={i}
                                className="border-b border-white/5 hover:bg-white/5"
                              >
                                <td className="py-1.5 pr-3 text-blue-200 text-xs">
                                  {new Date(a.timestamp).toLocaleString(
                                    "id-ID",
                                  )}
                                </td>
                                <td className="py-1.5 pr-3 text-white text-xs">
                                  {a.device}
                                </td>
                                <td className="py-1.5 pr-3">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-xs font-bold ${a.action === "ON" ? "bg-green-500/20 text-green-400" : "a.action" === "OFF" ? "bg-red-500/20 text-red-400" : "bg-blue-500/20 text-blue-400"}`}
                                  >
                                    {a.action}
                                  </span>
                                </td>
                                <td className="py-1.5 text-blue-200 text-xs">
                                  {a.user}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Manage Devices Page */}
        {currentPage === "manage" && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Settings className="w-7 h-7 text-blue-400" />
                Info &amp; Status ESP32
              </h2>
              <button
                onClick={manualRefresh}
                disabled={isRefreshing}
                className="bg-white/10 hover:bg-white/20 border border-white/20 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-semibold transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-5 h-5 ${isRefreshing ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>

            {/* Status koneksi Firebase */}
            <div
              className={`mb-6 p-4 rounded-xl border flex items-center gap-3 ${
                realtimeStatus === "connected"
                  ? "bg-green-500/10 border-green-500/30"
                  : realtimeStatus === "error"
                    ? "bg-red-500/10 border-red-500/30"
                    : "bg-yellow-500/10 border-yellow-500/30"
              }`}
            >
              <div
                className={`w-3 h-3 rounded-full flex-shrink-0 ${
                  realtimeStatus === "connected"
                    ? "bg-green-400 animate-pulse"
                    : realtimeStatus === "error"
                      ? "bg-red-400"
                      : "bg-yellow-400 animate-pulse"
                }`}
              />
              <div>
                <p className="text-white font-semibold text-sm">
                  Firebase Realtime Database —{" "}
                  {realtimeStatus === "connected"
                    ? "Terhubung & Aktif"
                    : realtimeStatus === "error"
                      ? "Koneksi Bermasalah"
                      : "Menghubungkan..."}
                </p>
                {lastUpdate && (
                  <p className="text-blue-300 text-xs mt-0.5">
                    Data terakhir diterima: {lastUpdate.toLocaleString("id-ID")}
                  </p>
                )}
              </div>
            </div>

            {/* Ringkasan sistem */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20 text-center">
                <p className="text-3xl font-bold text-white">
                  {Object.keys(devices).length}
                </p>
                <p className="text-blue-200 text-sm mt-1">Total Relay</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20 text-center">
                <p className="text-3xl font-bold text-green-400">
                  {Object.values(devices).filter((d) => d.online).length}
                </p>
                <p className="text-blue-200 text-sm mt-1">ESP32 Online</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20 text-center">
                <p className="text-3xl font-bold text-yellow-400">
                  {Object.values(devices).filter((d) => d.on).length}
                </p>
                <p className="text-blue-200 text-sm mt-1">Relay Aktif</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20 text-center">
                <p className="text-3xl font-bold text-purple-400">
                  {Object.keys(cameras).length}
                </p>
                <p className="text-blue-200 text-sm mt-1">Kamera</p>
              </div>
            </div>

            {/* Info per perangkat dari Firebase */}
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-400" />
              Detail Perangkat dari ESP32
            </h3>
            <div className="grid grid-cols-1 gap-3 mb-8">
              {Object.keys(devices).length === 0 ? (
                <div className="bg-white/10 rounded-xl p-10 border border-white/20 text-center">
                  <Settings className="w-12 h-12 text-blue-400 mx-auto mb-3 opacity-50" />
                  <p className="text-white font-semibold mb-1">
                    Belum Ada Data
                  </p>
                  <p className="text-blue-200 text-sm">
                    Nyalakan ESP32 dan tunggu beberapa detik
                  </p>
                </div>
              ) : (
                Object.entries(devices).map(([id, device]) => (
                  <div
                    key={id}
                    className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20"
                  >
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2.5 rounded-lg ${device.online ? "bg-green-500/20" : "bg-gray-600/50"}`}
                        >
                          {device.type === "light" && (
                            <Lightbulb
                              className={`w-5 h-5 ${device.online ? "text-yellow-400" : "text-gray-400"}`}
                            />
                          )}
                          {device.type === "fan" && (
                            <Wind
                              className={`w-5 h-5 ${device.online ? "text-blue-400" : "text-gray-400"}`}
                            />
                          )}
                          {device.type === "ac" && (
                            <Thermometer
                              className={`w-5 h-5 ${device.online ? "text-cyan-400" : "text-gray-400"}`}
                            />
                          )}
                          {device.type === "switch" && (
                            <Zap
                              className={`w-5 h-5 ${device.online ? "text-green-400" : "text-gray-400"}`}
                            />
                          )}
                          {device.type === "sensor" && (
                            <Activity
                              className={`w-5 h-5 ${device.online ? "text-purple-400" : "text-gray-400"}`}
                            />
                          )}
                        </div>
                        <div>
                          <p className="text-white font-semibold">
                            {device.name}
                          </p>
                          <p className="text-blue-200 text-xs">
                            {device.location} · {device.type.toUpperCase()}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Status online */}
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                            device.online
                              ? "bg-green-500/20 text-green-400"
                              : "bg-gray-500/20 text-gray-400"
                          }`}
                        >
                          {device.online ? "● Online" : "○ Offline"}
                        </span>
                        {/* Status relay */}
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                            device.on
                              ? "bg-yellow-500/20 text-yellow-400"
                              : "bg-gray-600/30 text-gray-400"
                          }`}
                        >
                          {device.on ? "● ON" : "○ OFF"}
                        </span>
                        {/* IP Address */}
                        {device.ip && (
                          <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 font-mono">
                            {device.ip}
                          </span>
                        )}
                        {/* GPIO */}
                        {device.gpio && (
                          <span className="text-xs px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 font-mono">
                            GPIO {device.gpio}
                          </span>
                        )}
                        {/* Relay number */}
                        {device.relay && (
                          <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-blue-200">
                            Relay {device.relay}
                          </span>
                        )}
                      </div>
                    </div>
                    {/* Uptime & info tambahan */}
                    {(device.uptime || device.rssi) && (
                      <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap gap-4 text-xs text-blue-300">
                        {device.uptime && (
                          <span>
                            Uptime: {Math.floor(device.uptime / 3600)}j{" "}
                            {Math.floor((device.uptime % 3600) / 60)}m
                          </span>
                        )}
                        {device.rssi && (
                          <span>
                            RSSI: {device.rssi} dBm (
                            {device.rssi > -50
                              ? "Kuat"
                              : device.rssi > -70
                                ? "Sedang"
                                : "Lemah"}
                            )
                          </span>
                        )}
                        {device.firmware && (
                          <span>🔧 Firmware: {device.firmware}</span>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Info ESP32-CAM */}
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Camera className="w-5 h-5 text-blue-400" />
              Detail Kamera ESP32-CAM
            </h3>
            <div className="grid grid-cols-1 gap-3">
              {Object.keys(cameras).length === 0 ? (
                <div className="bg-white/10 rounded-xl p-10 border border-white/20 text-center">
                  <Camera className="w-12 h-12 text-blue-400 mx-auto mb-3 opacity-50" />
                  <p className="text-white font-semibold mb-1">
                    Belum Ada Kamera
                  </p>
                  <p className="text-blue-200 text-sm">
                    Nyalakan ESP32-CAM dan tunggu beberapa detik
                  </p>
                </div>
              ) : (
                Object.entries(cameras).map(([id, cam]) => (
                  <div
                    key={id}
                    className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20"
                  >
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`p-2.5 rounded-lg ${cam.online ? "bg-green-500/20" : "bg-gray-600/50"}`}
                        >
                          <Camera
                            className={`w-5 h-5 ${cam.online ? "text-blue-400" : "text-gray-400"}`}
                          />
                        </div>
                        <div>
                          <p className="text-white font-semibold">{cam.name}</p>
                          <p className="text-blue-200 text-xs">
                            {cam.location}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                            cam.online
                              ? "bg-green-500/20 text-green-400"
                              : "bg-gray-500/20 text-gray-400"
                          }`}
                        >
                          {cam.online ? "● Online" : "○ Offline"}
                        </span>
                        {cam.ip && (
                          <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 font-mono">
                            {cam.ip}
                          </span>
                        )}
                        {cam.sdCard === true && (
                          <span className="text-xs px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300">
                            SD {cam.sdStatus || "OK"}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      <div className="bg-white/5 rounded-lg p-2 text-center">
                        <p className="text-white font-semibold">
                          {cam.totalFotos || 0}
                        </p>
                        <p className="text-blue-300">Total Foto</p>
                      </div>
                      <div className="bg-white/5 rounded-lg p-2 text-center">
                        <p className="text-white font-semibold">
                          {cam.sdTotal || "-"}
                        </p>
                        <p className="text-blue-300">Kapasitas SD</p>
                      </div>
                      <div className="bg-white/5 rounded-lg p-2 text-center">
                        <p className="text-white font-semibold">
                          {cam.sdUsed || "-"}
                        </p>
                        <p className="text-blue-300">Terpakai</p>
                      </div>
                      <div className="bg-white/5 rounded-lg p-2 text-center">
                        <p className="text-white font-semibold">
                          {cam.sdFree || "-"}
                        </p>
                        <p className="text-blue-300">Sisa</p>
                      </div>
                    </div>
                    {cam.streamUrl && (
                      <div className="mt-3 pt-2 border-t border-white/10 text-xs text-blue-300 space-y-1">
                        <p>
                          Stream:{" "}
                          <span className="font-mono text-blue-200">
                            {cam.streamUrl}
                          </span>
                        </p>
                        <p>
                          Snapshot:{" "}
                          <span className="font-mono text-blue-200">
                            {cam.snapshotUrl}
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
