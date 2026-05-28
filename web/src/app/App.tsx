import { useState, useEffect, useRef, useMemo } from "react";

import { User, Device, Alert, Region, SystemSettings, Reading, } from "@/types";

import { AlertsPanel } from "@/app/components/AlertsPanel";
import { AnalyticsPanel } from "@/app/components/AnalyticsPanel";
import { Dashboard } from "@/app/components/Dashboard";
import { DeviceDetail } from "@/app/components/DeviceDetail";
import { DevicesPanel } from "@/app/components/DevicesPanel";
import { LoginScreen } from "@/app/components/LoginScreen";
import { RegionsPanel } from "@/app/components/RegionsPanel";
import { SystemSettingsPanel } from "@/app/components/SystemSettingsPanel";
import { UserProfilePage } from "@/app/components/UserProfilePage";
import { UsersPanel } from "@/app/components/UsersPanel";

import { Button } from "@/app/components/ui/button";
import { Badge } from "@/app/components/ui/badge";
import { Separator } from "@/app/components/ui/separator";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
         DropdownMenuSeparator, DropdownMenuTrigger, } from "@/app/components/ui/dropdown-menu";

import { LayoutDashboard, Bell, BarChart3, LogOut, Droplets, ChevronLeft,
         Menu, MapPin, Users, Settings, Smartphone, Radio, UserCircle, } from "lucide-react";

import { Toaster, toast } from "sonner";

import { createSocket } from "@/utils/socket";
import { Socket } from "socket.io-client";

import { unlockAudioSession } from "@/utils/audioSession";
import { playAlertLoop, stopAlertAudio, } from "../utils/alertAudio";

import { api, getAuthToken, setAuthToken } from "@/utils/api";
import { alignedHour24Range, calendarDaysRangeBack } from "@/utils/dateRanges";
import { mapUserFromApi, mapRegionFromApi, mapDeviceFromApi, } from "@/utils/mappers";
import { applyRealtimeSnapshotToDevices, buildLiveAlertsFromDevices, } from "@/utils/realtime";

type View =
  | "dashboard"
  | "device-detail"
  | "alerts"
  | "analytics"
  | "regions"
  | "users"
  | "devices"
  | "settings"
  | "profile";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null,);
  const [currentView, setCurrentView] = useState<View>("dashboard");
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [dbAlerts, setDbAlerts] = useState<Alert[]>([]);
  const [events, setEvents] = useState([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [unregisteredDevices, setUnregisteredDevices] = useState<any[]>([]);
  const [readingsByDevice, setReadingsByDevice] = useState<Record<string, Reading[]>>({});
  const [wsByDevice, setWsByDevice] = useState<Record<string, { level?: number; status?: any; lastUpdate?: Date }>>({});
  const [systemSettings, setSystemSettings] = useState<SystemSettings>({ defaultThresholds: { warning: 70, critical: 90 }, tokenExpiration: 365 });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const [alertSoundByDevice, setAlertSoundByDevice] = useState<Record<string, boolean>>({});
  const [globalSoundEnabled, setGlobalSoundEnabled] = useState(true);

  const activeAlertZoneRef = useRef<"warning" | "critical" | null>(null);
  
  const socketRef = useRef<Socket | null>(null);
  const joinedRef = useRef(new Set());
  const readingsInFlightRef = useRef(new Set<string>());
  const alertLifecycleRef = useRef<Record<string, { active: boolean; warningSent: boolean; criticalSent: boolean }>>({});
  //const lastPlayedAtRef = useRef(0);
  //const lastZoneByDeviceRef = useRef<Record<string, "warning" | "critical" | null>>({});

  const enrichUsersWithAssignments = (rawUsers: User[], devicesList: Device[]) => {
    return rawUsers.map((user) => {
      const assignedDevices = devicesList.filter((d) => d.operatorId === user.id);
      const regionIds = Array.from(new Set(assignedDevices.map((d) => d.regionId).filter((id): id is string => Boolean(id)),),);
      return {
        ...user,
        assignedDeviceIds: assignedDevices.map((d) => d.id),
        regionId: regionIds.length === 1 ? regionIds[0] : undefined,
      };
    });
  };

  const loadData = async () => {
    const [me, devicesApi, regionsApi, usersApi, unregApi, alertsApi] = await Promise.allSettled([
      api.profile(),
      api.registeredDevices(),
      api.regions(),
      api.users(),
      api.unregisteredDevices(),
      api.alerts(),
    ]);
    if (me.status !== "fulfilled") throw new Error("No se pudo cargar el perfil");
    const mappedRegions =
      regionsApi.status === "fulfilled"
        ? (regionsApi.value || []).map(mapRegionFromApi)
        : [];
    const wsSnapshot = wsByDevice;
    const mappedDevices =
      devicesApi.status === "fulfilled"
        ? (devicesApi.value || []).map((d: any) => mapDeviceFromApi(d, wsSnapshot[d.device_uid] || {}))
        : [];
    const mappedUsers =
      usersApi.status === "fulfilled"
        ? enrichUsersWithAssignments(usersApi.value.map(mapUserFromApi), mappedDevices)
        : [];
    const mappedCurrentUser =
  enrichUsersWithAssignments(
    [mapUserFromApi(me.value)],
    mappedDevices
  )[0];

    setRegions(mappedRegions);
    setUsers(mappedUsers);
    setUnregisteredDevices(unregApi.status === "fulfilled" ? unregApi.value || [] : []);
    setDevices(mappedDevices);
    setDbAlerts(
      alertsApi.status === "fulfilled"
        ? (alertsApi.value || []).map((a: any, idx: number) => {
            const matchedDevice = mappedDevices.find((d: any) => Number(d.dbId) === Number(a.device_id));
            return {
              id: String(a.id ?? `db-alert-${idx}`),
              deviceId: matchedDevice?.id || String(a.device_uid || a.device_id || ""),
              deviceName: a.device,
              regionId: matchedDevice?.regionId,
              regionName: a.region || undefined,
              type: a.type,
              level: Number(a.level),
              message: `Nivel ${a.type === "critical" ? "crítico" : "de advertencia"} alcanzado (${Math.round(Number(a.level))}%).`,
              timestamp: a.created_at ? new Date(a.created_at) : new Date(),
              acknowledged: true,
              acknowledgedBy: a.operator || undefined,
              read: true,
            } as Alert;
          })
        : [],
    );
    
    return mappedCurrentUser;
  };

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setIsRestoringSession(false);
      return;
    }

    loadData().then((user) => {
      setCurrentUser(user);
    })
      .catch(() => {
        setAuthToken("");
        setCurrentUser(null);
      })
      .finally(() => setIsRestoringSession(false));
  }, []);

  useEffect(() => {
   
    //const socket = createSocket();
    socketRef.current = createSocket();
    socketRef.current.connect();
    socketRef.current.on("connect", () => {
      console.log("log: socket connected");
      //devices.forEach((d) => socketRef.current.emit("join_device", d.id));
    });
    socketRef.current.on("battery", (payload) => {
      setWsByDevice((prev) => ({
        ...prev,
        [payload.device_id]: {
          ...(prev[payload.device_id] || {}),
          level: Number(payload.battery),
          status: "online",
          lastUpdate: new Date(payload.ts || Date.now()),
        },
      }));
    });
    socketRef.current.on("device_seen", (payload) => {
      setWsByDevice((prev) => ({
        ...prev,
        [payload.device_id]: {
          ...(prev[payload.device_id] || {}),
          status: "online",
          lastUpdate: new Date(payload.ts || Date.now()),
        },
      }));
    });
    socketRef.current.on("device_status", (payload) => {
      setWsByDevice((prev) => ({
        ...prev,
        [payload.device_id]: { ...(prev[payload.device_id] || {}), status: payload.status, lastUpdate: new Date(payload.ts || Date.now()) },
      }));
    });
    return () => {socketRef.current?.disconnect();}
  }, [/*, devices*/]);

  
  useEffect(() => {
    if (!socketRef.current || !socketRef.current.connected) return;
    if (!devices.length) return;
  
    devices.forEach((d) => {
      if (joinedRef.current.has(d.id)) return;
      socketRef.current?.emit("join_device", d.id);
      joinedRef.current.add(d.id);
      console.log("Joining:", d.id);
    });
  }, [devices]);

  useEffect(() => {
    if (!currentUser) return;
  }, [currentUser/*, devices*/]);

  useEffect(() => {
    setDevices((prev) => applyRealtimeSnapshotToDevices(prev, wsByDevice));
  }, [wsByDevice]);

  useEffect(() => {
    setAlerts(buildLiveAlertsFromDevices(devices, regions, alertSoundByDevice));
  }, [devices, alertSoundByDevice, regions]);

  useEffect(() => {
    devices.forEach((device: any) => {
      const deviceId = String(device.id);
      const dbDeviceId = Number(device.dbId);
      const level = Number(device.currentLevel);
      const isOnline = device.status !== "offline";

      const current = alertLifecycleRef.current[deviceId] || {
        active: false,
        warningSent: false,
        criticalSent: false,
      };

      if (!isOnline || !Number.isFinite(level) || level < 70) {
        alertLifecycleRef.current[deviceId] = {
          active: false,
          warningSent: false,
          criticalSent: false,
        };
        return;
      }

      if (!Number.isFinite(dbDeviceId)) return;

      if (!current.active && !current.warningSent) {
        current.active = true;
        current.warningSent = true;
        api.createAlert({
          device_id: dbDeviceId,
          level,
          type: "warning",
        }).catch(() => {
          current.warningSent = false;
          current.active = false;
        });
      }

      if (level >= 90 && !current.criticalSent) {
        current.active = true;
        current.criticalSent = true;
        api.createAlert({
          device_id: dbDeviceId,
          level,
          type: "critical",
        }).catch(() => {
          current.criticalSent = false;
        });
      }

      alertLifecycleRef.current[deviceId] = current;
    });
  }, [devices]);

  useEffect(() => {
    const unlock = () => {
      unlockAudioSession();
    };

    window.addEventListener("pointerdown", unlock, {
      once: true,
    });

    window.addEventListener("keydown", unlock, {
      once: true,
    });

    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);  

  const alertZone = useMemo(() => {
    if (!globalSoundEnabled || !currentUser) {
      return null;
    }

    const isAdminUser = currentUser.role === "admin";

    const scopedAlerts = isAdminUser
      ? alerts
      : alerts.filter((a) =>
          currentUser.assignedDeviceIds?.includes(a.deviceId),
        );

    const audibleAlerts = scopedAlerts.filter(
      (a) =>
        (a.type === "warning" || a.type === "critical") &&
        a.soundEnabled !== false,
    );
    
    if (!audibleAlerts.length) {
      return null;
    }

    return audibleAlerts.some((a) => a.type === "critical")
      ? "critical"
      : "warning";

  }, [alerts, currentUser, globalSoundEnabled]);

  useEffect(() => {
    if (!alertZone) {
      activeAlertZoneRef.current = null;
      void stopAlertAudio();
      return;
    }

    if (activeAlertZoneRef.current === alertZone) {
      return;
    }

    activeAlertZoneRef.current = alertZone;

    void playAlertLoop(alertZone);

  }, [alertZone]);

  const handleUploadProfilePicture = async (file: File) => {
    const result = await api.uploadProfilePicture(file);
    const img = result.profile_picture;
    console.log(img);
    setCurrentUser((prev) => prev ? { ...prev, profile_picture: img, } : prev);

    toast.success("Foto de perfil actualizada");
  };

  const handleLogin = async (name: string, password: string) => {
    const result = await api.login(name, password);
    setAuthToken(result.token);
    const enrichedUser = await loadData();
    setCurrentUser(enrichedUser);
    toast.success(`Bienvenido, ${enrichedUser.name}`, {
      description: `Has iniciado sesión como ${enrichedUser.role === "admin" ? "Administrador" : "Operador"}`,
    });
  };

  const handleLogout = () => {
    setAuthToken("");
    setCurrentUser(null);
    setCurrentView("dashboard");
    setSelectedDeviceId(null);
    toast.info("Sesión cerrada correctamente");
  };

  const handleDeviceSelect = (deviceId: string) => {
    setSelectedDeviceId(deviceId);
    setCurrentView("device-detail");
  };

  // const handleAcknowledgeAlert = (alertId: string) => {
  //   toast.success("Alerta reconocida correctamente");
  // };

  const handleMarkAlertAsRead = (alertId: string) => {
    // Live alerts are derived from device telemetry and should not be persisted as read.
    return;
  };

  const handleToggleAlertSound = (alertId: string) => {
    setAlertSoundByDevice((prev) => ({
      ...prev,
      [alertId]: prev[alertId] === false ? true : false,
    }));
  };

  const handleToggleGlobalAlertSound = () => {
    setGlobalSoundEnabled((prev) => !prev);
  };

  const handleBackToDashboard = () => {
    setCurrentView("dashboard");
    setSelectedDeviceId(null);
  };

  useEffect(() => {
    if (!selectedDeviceId || !currentUser) return;
    const { from, to } = alignedHour24Range();
    api
      .readings(selectedDeviceId, from.toISOString(), to.toISOString())
      .then((rows) => {
        setReadingsByDevice((prev) => ({
          ...prev,
          [selectedDeviceId]: (rows || []).map((r: any, idx: number) => ({
            id: `${selectedDeviceId}-${idx}`,
            deviceId: selectedDeviceId,
            level: Number(r.level),
            timestamp: new Date(r.created_at),
            quality: "good",
          })),
        }));
      })
      .catch(() => null);
  }, [selectedDeviceId, currentUser]);

  // Region handlers
  const handleAddRegion = async (
    region: Omit<
      Region,
      "id" | "createdAt" | "deviceCount" | "operatorCount"
    >,
  ) => {
    await api.createRegion({
      name: region.name,
      description: region.description,
      lat: region.center?.lat,
      lng: region.center?.lng,
      radius: region.radius,
    });
    await loadData();
  };

  const handleEditRegion = async (
    id: string,
    updates: Partial<Region>,
  ) => {
    await api.updateRegion(id, {
      name: updates.name,
      description: updates.description,
      lat: updates.center?.lat,
      lng: updates.center?.lng,
      radius: updates.radius,
    });
    await loadData();
  };

  const handleDeleteRegion = async (id: string) => {
    await api.deleteRegion(id);
    await loadData();
  };

  // User handlers
  const handleAddUser = async (
    user: Omit<User, "id" | "lastLogin"> & { password?: string },
  ) => {
    const generatedPassword = Math.random().toString(36).slice(-10);
    const password = user.password || generatedPassword;
    const created = await api.createUser({
      name: user.name,
      email: user.email,
      role: user.role,
      password,
      profile_picture: user.profile_picture,
    });

    const newUserId = String(created?.user_id || "");
    if (newUserId && user.role === "operator" && user.assignedDeviceIds?.length) {
      const targetDeviceIds = new Set(user.assignedDeviceIds);
      await Promise.all(
        devices
          .filter((d) => targetDeviceIds.has(d.id) && "dbId" in d)
          .map((d: any) =>
            api.updateDevice(d.dbId, {
              operator_id: Number(newUserId),
            }),
          ),
      );
    }

    await loadData();
  };

  const handleEditUser = async (
    id: string,
    updates: Partial<User>,
  ) => {
    await api.updateUser(id, {
      name: updates.name,
      email: updates.email,
      role: updates.role,
    });

    if (updates.assignedDeviceIds) {
      const targetDeviceIds = new Set(updates.assignedDeviceIds);
      const userDevices = devices.filter((d) => d.operatorId === id && "dbId" in d);
      const devicesToAssign = devices.filter(
        (d) => targetDeviceIds.has(d.id) && "dbId" in d,
      );

      await Promise.all([
        ...userDevices
          .filter((d) => !targetDeviceIds.has(d.id))
          .map((d: any) => api.updateDevice(d.dbId, { operator_id: null })),
        ...devicesToAssign.map((d: any) =>
          api.updateDevice(d.dbId, {
            operator_id: Number(id),
          }),
        ),
      ]);
    }

    await loadData();
  };

  const handleDeleteUser = async (id: string) => {
    await api.deleteUser(id);
    await loadData();
  };

  const handleResetPassword = async (id: string) => {
    return await api.resetUserPassword(id);
    //const result = await api.resetUserPassword(id);
    //toast.success(`Nueva contraseña temporal: ${result.temporaryPassword}`, { duration: 5000, });
    //toast.success("Contraseña restablecida");
  };

  // Device handlers
  const handleRegisterDevice = async (deviceUid: string) => {
    await api.registerDevice(deviceUid);
    await loadData();
    return { id: deviceUid };
  };

  const handleEditDevice = (
    id: string,
    updates: Partial<Device>,
  ) => {
    const device = devices.find((d) => d.id === id);
    if (!device || !("dbId" in device)) return;
    api.updateDevice((device as any).dbId, {
      device_name: updates.name,
      warning_level: updates.thresholds?.warning,
      critical_level: updates.thresholds?.critical,
      region_id: updates.regionId,
      operator_id: updates.operatorId,
      lat: updates.location?.lat,
      lng: updates.location?.lng,
    }).then(loadData);
  };

  const handleDeleteDevice = (id: string) => {
    const device = devices.find((d) => d.id === id);
    if (!device || !("dbId" in device)) return;
    api.deleteDevice((device as any).dbId).then(loadData);
  };

  // Profile handlers
  const handleUpdateProfile = async (updates: Partial<User>) => {
    await api.updateProfile({
      name: updates.name,
      email: updates.email,
    });
    await loadData();
  };

  const handleChangePassword = async (
    oldPassword: string,
    newPassword: string,
  ) => {
    await api.changePassword(oldPassword, newPassword);
  };

  if (isRestoringSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-600">Restaurando sesión...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginScreen onLogin={handleLogin} />
        <Toaster position="top-right" richColors closeButton />
      </>
    );
  }

  const selectedDevice = devices.find(
    (d) => d.id === selectedDeviceId,
  );
  const unacknowledgedAlerts = alerts.filter(
    (a) => !a.acknowledged,
  ).length;
  const isAdmin = currentUser.role === "admin";

  // User's devices for operators
  const userDevices = isAdmin
    ? devices
    : devices.filter((d) =>
        currentUser.assignedDeviceIds?.includes(d.id),
      );

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" richColors closeButton />

      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  if (window.innerWidth < 768) {
                    setSidebarOpen(!sidebarOpen);
                  } else {
                    setSidebarCollapsed(!sidebarCollapsed);
                  }
                }}
              >
                <Menu className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Droplets className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold">
                    Sistema de Monitoreo
                  </h1>
                  <p className="text-xs text-gray-600">
                    Detección Temprana de Desbordamientos
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {unacknowledgedAlerts > 0 && (
                <Badge
                  variant="destructive"
                  className="text-sm px-3 py-1"
                >
                  {unacknowledgedAlerts} Alertas
                </Badge>
              )}

              {/* User Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex items-center gap-2"
                  >
                    {/* <UserIcon className="w-5 h-5 text-gray-600" /> */}
                    <img
                      src={currentUser.profile_picture || (currentUser.role === "admin" ? "/admin.png" : "/operator.png")}
                      alt={currentUser.name}
                      className="w-6 h-6 rounded-full object-cover border"
                    />
                    <div className="text-left hidden sm:block">
                      <p className="text-sm font-semibold">
                        {currentUser.name}
                      </p>
                      <p className="text-xs text-gray-600">
                        {currentUser.role === "admin"
                          ? "Administrador"
                          : "Operador"}
                      </p>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56"
                >
                  <DropdownMenuLabel>
                    Mi Cuenta
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setCurrentView("profile")}
                  >
                    <UserCircle className="w-4 h-4 mr-2" />
                    Perfil
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem
                      onClick={() => setCurrentView("settings")}
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      Configuración
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-red-600"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Cerrar Sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } ${
            sidebarCollapsed ? "w-20" : "w-64"
          } fixed md:static inset-y-0 left-0 z-40 bg-white border-r transition-all duration-300 md:translate-x-0 top-[73px] overflow-y-auto`}
        >
          <nav className="p-4 space-y-2">
            {isAdmin ? (
              // Admin Navigation
              <>
                <Button
                  variant={
                    currentView === "dashboard"
                      ? "default"
                      : "ghost"
                  }
                  className={`w-full ${sidebarCollapsed ? "justify-center px-2" : "justify-start"}`}
                  onClick={handleBackToDashboard}
                  title="Dashboard"
                >
                  <LayoutDashboard className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <span className="ml-3">Dashboard</span>
                  )}
                </Button>
                <Button
                  variant={
                    currentView === "regions"
                      ? "default"
                      : "ghost"
                  }
                  className={`w-full ${sidebarCollapsed ? "justify-center px-2" : "justify-start"}`}
                  onClick={() => setCurrentView("regions")}
                  title="Regiones"
                >
                  <MapPin className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <span className="ml-3">Regiones</span>
                  )}
                </Button>
                <Button
                  variant={
                    currentView === "users"
                      ? "default"
                      : "ghost"
                  }
                  className={`w-full ${sidebarCollapsed ? "justify-center px-2" : "justify-start"}`}
                  onClick={() => setCurrentView("users")}
                  title="Usuarios"
                >
                  <Users className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <span className="ml-3">Usuarios</span>
                  )}
                </Button>
                <Button
                  variant={
                    currentView === "alerts"
                      ? "default"
                      : "ghost"
                  }
                  className={`w-full ${sidebarCollapsed ? "justify-center px-2" : "justify-start"}`}
                  onClick={() => setCurrentView("alerts")}
                  title="Alertas"
                >
                  <Bell className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <>
                      <span className="ml-3">Alertas</span>
                      {unacknowledgedAlerts > 0 && (
                        <Badge
                          variant="destructive"
                          className="ml-auto"
                        >
                          {unacknowledgedAlerts}
                        </Badge>
                      )}
                    </>
                  )}
                </Button>
                <Button
                  variant={
                    currentView === "analytics"
                      ? "default"
                      : "ghost"
                  }
                  className={`w-full ${sidebarCollapsed ? "justify-center px-2" : "justify-start"}`}
                  onClick={() => setCurrentView("analytics")}
                  title="Análisis e Informes"
                >
                  <BarChart3 className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <span className="ml-3">
                      Análisis e Informes
                    </span>
                  )}
                </Button>
                <Button
                  variant={
                    currentView === "devices"
                      ? "default"
                      : "ghost"
                  }
                  className={`w-full ${sidebarCollapsed ? "justify-center px-2" : "justify-start"}`}
                  onClick={() => setCurrentView("devices")}
                  title="Dispositivos"
                >
                  <Smartphone className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <span className="ml-3">Dispositivos</span>
                  )}
                </Button>
                {/* <Button
                  variant={
                    currentView === "settings"
                      ? "default"
                      : "ghost"
                  }
                  className={`w-full ${sidebarCollapsed ? "justify-center px-2" : "justify-start"}`}
                  onClick={() => setCurrentView("settings")}
                  title="Configuración"
                >
                  <Settings className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <span className="ml-3">Configuración</span>
                  )}
                </Button> */}
              </>
            ) : (
              // Operator Navigation
              <>
                <Button
                  variant={
                    currentView === "dashboard"
                      ? "default"
                      : "ghost"
                  }
                  className={`w-full ${sidebarCollapsed ? "justify-center px-2" : "justify-start"}`}
                  onClick={handleBackToDashboard}
                  title="Dashboard"
                >
                  <LayoutDashboard className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <span className="ml-3">Dashboard</span>
                  )}
                </Button>
                <Button
                  variant={
                    currentView === "alerts"
                      ? "default"
                      : "ghost"
                  }
                  className={`w-full ${sidebarCollapsed ? "justify-center px-2" : "justify-start"}`}
                  onClick={() => setCurrentView("alerts")}
                  title="Alertas"
                >
                  <Bell className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <>
                      <span className="ml-3">Alertas</span>
                      {unacknowledgedAlerts > 0 && (
                        <Badge
                          variant="destructive"
                          className="ml-auto"
                        >
                          {unacknowledgedAlerts}
                        </Badge>
                      )}
                    </>
                  )}
                </Button>
                <Button
                  variant={
                    currentView === "analytics"
                      ? "default"
                      : "ghost"
                  }
                  className={`w-full ${sidebarCollapsed ? "justify-center px-2" : "justify-start"}`}
                  onClick={() => setCurrentView("analytics")}
                  title="Análisis"
                >
                  <BarChart3 className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <span className="ml-3">Análisis</span>
                  )}
                </Button>
                <Button
                  variant={
                    currentView === "devices"
                      ? "default"
                      : "ghost"
                  }
                  className={`w-full ${sidebarCollapsed ? "justify-center px-2" : "justify-start"}`}
                  onClick={() => setCurrentView("devices")}
                  title="Mis Dispositivos"
                >
                  <Smartphone className="w-5 h-5" />
                  {!sidebarCollapsed && (
                    <span className="ml-3">
                      Mis Dispositivos
                    </span>
                  )}
                </Button>

                <>
                  <Separator className="my-4" />
                  <div className="pt-2">
                    {sidebarCollapsed ? (
                      <div className="flex justify-center mb-2">
                        <Radio className="w-4 h-4 text-gray-600" />
                      </div>
                    ) : (
                      <p className="text-xs font-semibold text-gray-600 px-3 mb-2">
                        MIS DISPOSITIVOS
                      </p>
                    )}

                    <div className="space-y-1">
                      {userDevices.map((device) => (
                        <Button
                          key={device.id}
                          variant={
                            selectedDeviceId === device.id
                              ? "secondary"
                              : "ghost"
                          }
                          className={`w-full ${
                            sidebarCollapsed
                              ? "justify-center px-2"
                              : "justify-start text-sm"
                          }`}
                          onClick={() => handleDeviceSelect(device.id)}
                          title={device.name}
                        >
                          <div
                            className={`w-2 h-2 rounded-full ${
                              device.status === "critical"
                                ? "bg-red-500 animate-pulse"
                                : device.status === "warning"
                                  ? "bg-yellow-500"
                                  : device.status === "offline"
                                    ? "bg-gray-400"
                                    : "bg-green-500"
                            } ${sidebarCollapsed ? "" : "mr-2"}`}
                          />

                          {!sidebarCollapsed && (
                            <span className="truncate">
                              {device.name.split(" - ")[0]}
                            </span>
                          )}
                        </Button>
                      ))}
                    </div>
                  </div>
                </>
              </>
            )}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {currentView === "device-detail" &&
              selectedDevice && (
                <div className="mb-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleBackToDashboard}
                  >
                    <ChevronLeft className="w-4 h-4 mr-2" />
                    Volver al Dashboard
                  </Button>
                </div>
              )}

            {currentView === "dashboard" && (
              <Dashboard
                devices={devices}
                alerts={alerts}
                events={events}
                regions={regions}
                currentUser={currentUser}
                onDeviceSelect={handleDeviceSelect}
                //onAcknowledgeAlert={handleAcknowledgeAlert}
                onToggleAlertSound={handleToggleAlertSound}
              />
            )}

            {currentView === "alerts" && (
              <div>
                <h2 className="text-2xl font-semibold mb-6">
                  Centro de Alertas
                </h2>
                <AlertsPanel
                  alerts={alerts}
                  historicalAlerts={dbAlerts}
                  devices={devices}
                  regions={regions}
                  users={users}
                  currentUser={currentUser}
                  //onAcknowledge={handleAcknowledgeAlert}
                  onMarkAsRead={handleMarkAlertAsRead}
                  onToggleAlertSound={handleToggleAlertSound}
                  globalSoundEnabled={globalSoundEnabled}
                  onToggleGlobalSound={handleToggleGlobalAlertSound}
                />
              </div>
            )}

            {currentView === "analytics" && (
              <div>
                <h2 className="text-2xl font-semibold mb-6">
                  {isAdmin ? "Análisis e Informes" : "Análisis"}
                </h2>
                <AnalyticsPanel
                  devices={devices}
                  events={events}
                  regions={regions}
                  alerts={dbAlerts}
                  currentUser={currentUser}
                  getDeviceReadings={(deviceId, days) => {
                    const { from, to } = calendarDaysRangeBack(days);
                    const toInclusive = new Date(to.getTime() - 1);
                    const key = `${deviceId}-${days}`;
                    if (
                      !readingsByDevice[key] &&
                      !readingsInFlightRef.current.has(key)
                    ) {
                      readingsInFlightRef.current.add(key);
                      api
                        .readings(
                          deviceId,
                          from.toISOString(),
                          toInclusive.toISOString(),
                        )
                        .then((rows) => {
                          setReadingsByDevice((prev) => ({
                            ...prev,
                            [key]: (rows || []).map((r: any, idx: number) => ({
                              id: `${deviceId}-${idx}`,
                              deviceId,
                              level: Number(r.level),
                              timestamp: new Date(r.created_at),
                              quality: "good",
                            })),
                          }));
                        })
                        .catch(() => null)
                        .finally(() => readingsInFlightRef.current.delete(key));
                    }
                    return readingsByDevice[key] || [];
                  }}
                />
              </div>
            )}

            {currentView === "regions" && isAdmin && (
              <RegionsPanel
                regions={regions}
                onAddRegion={handleAddRegion}
                onEditRegion={handleEditRegion}
                onDeleteRegion={handleDeleteRegion}
              />
            )}

            {currentView === "users" && isAdmin && (
              <UsersPanel
                users={users}
                //regions={regions}
                devices={devices}
                onAddUser={handleAddUser}
                onEditUser={handleEditUser}
                onDeleteUser={handleDeleteUser}
                onResetPassword={handleResetPassword}
              />
            )}

            {currentView === "devices" && (
              <DevicesPanel
                devices={devices}
                regions={regions}
                users={users}
                currentUser={currentUser}
                onDeviceSelect={handleDeviceSelect}
                unregisteredDevices={unregisteredDevices}
                onRegisterDevice={isAdmin ? handleRegisterDevice : undefined}
                onEditDevice={isAdmin ? handleEditDevice : undefined}
                onDeleteDevice={isAdmin ? handleDeleteDevice : undefined}
              />
            )}

            {currentView === "device-detail" &&
              selectedDevice && (
                <DeviceDetail
                  device={selectedDevice}
                  currentUser={currentUser}
                  users={users}
                  regions={regions}
                  readings={readingsByDevice[selectedDevice.id] || []}
                  alerts={dbAlerts}
                  onEdit={handleEditDevice}
                  onDelete={handleDeleteDevice}
                />
              )}            

            {currentView === "settings" && isAdmin && (
              <SystemSettingsPanel
                settings={systemSettings}
                onSave={setSystemSettings}
              />
            )}

            {currentView === "profile" && (
              <UserProfilePage
                user={currentUser}
                onUpdateProfile={handleUpdateProfile}
                onChangePassword={handleChangePassword}
                onLogout={handleLogout}
                onUploadProfilePicture={handleUploadProfilePicture}
              />
            )}
          </div>
        </main>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}