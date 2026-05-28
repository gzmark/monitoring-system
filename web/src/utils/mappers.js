//import { getImageUrl } from "./imageHelper";

export function mapUserFromApi(u) {
  return {
    id: String(u.id),
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.created_at ? new Date(u.created_at) : undefined,
    lastLogin: u.last_login ? new Date(u.last_login) : undefined,
    //profile_picture: u.profile_picture,
    //profile_picture: getImageUrl(u.profile_picture),
    profile_picture: u.profile_picture ? u.profile_picture : u.role === 'admin'
          ? '/admin.png'
          : '/operator.png',
  };
}

export function mapRegionFromApi(r) {
  return {
    id: String(r.id),
    name: r.name,
    description: r.description || "",
    center:
      r.lat !== undefined && r.lng !== undefined
        ? { lat: Number(r.lat), lng: Number(r.lng) }
        : undefined,
    radius: r.radius || 0,
    deviceCount: Number(r.devices || 0),
    createdAt: r.created_at ? new Date(r.created_at) : new Date(),
  };
}

export function inferStatus(level, lastSeenMs) {
  if (!lastSeenMs) return "offline";
  if (Date.now() - lastSeenMs > 10000) return "offline";
  if (level >= 90) return "critical";
  if (level >= 70) return "warning";
  return "normal";
}

export function mapDeviceFromApi(d, wsSnapshot = {}) {
  const level = wsSnapshot.level ?? 0;
  const lastUpdate = wsSnapshot.lastUpdate || d.last_seen || d.created_at;
  const lastSeenMs = lastUpdate ? new Date(lastUpdate).getTime() : 0;
  const isExplicitOffline = wsSnapshot.status === "offline";
  const computedStatus = isExplicitOffline ? "offline" : inferStatus(level, lastSeenMs);
  return {
    id: d.device_uid,
    dbId: d.id,
    name: d.name || d.device_uid,
    regionId: d.region_id ? String(d.region_id) : undefined,
    operatorId: d.operator_id ? String(d.operator_id) : undefined,
    location: {
      //lat: Number(d.lat || 0),
      lat: d.lat !== null && d.lat !== undefined ? Number(d.lat) : null,
      //lng: Number(d.lng || 0),
      lng: d.lng !== null && d.lng !== undefined ? Number(d.lng) : null,
      address: d.region || "Sin dirección",
    },
    currentLevel: Math.round(level),
    status: computedStatus,
    lastUpdate: lastUpdate ? new Date(lastUpdate) : new Date(0),
    batteryLevel: 100,
    signalStrength: 100,
    calibrationDate: d.created_at ? new Date(d.created_at) : new Date(),
    thresholds: {
      warning: Number(d.warning_level || 70),
      critical: Number(d.critical_level || 90),
    },
    token: d.token,
    isActive: true,
  };
}

export function mapAlertFromApi(a, idx = 0) {
  return {
    id: `alert-${idx}-${a.device}-${a.created_at}`,
    deviceId: a.device_uid || a.device || "",
    deviceName: a.device,
    regionId: a.region_id ? String(a.region_id) : undefined,
    regionName: a.region || undefined,
    type: a.type,
    level: Number(a.level),
    message: `Nivel ${a.type === "critical" ? "crítico" : "de advertencia"} alcanzado (${Math.round(Number(a.level))}%).`,
    timestamp: a.created_at ? new Date(a.created_at) : new Date(),
    acknowledged: true,
    acknowledgedBy: a.operator || undefined,
    read: true,
  };
}
