import { Alert, Device, Region } from "@/types";

const OFFLINE_TIMEOUT_MS = 10_000;

export function deriveDeviceStatus(
  level: number,
  lastUpdate: Date,
  wsStatus?: string,
  nowMs = Date.now(),
): Device["status"] {
  const lastMs = new Date(lastUpdate).getTime();
  const stale = !lastMs || nowMs - lastMs > OFFLINE_TIMEOUT_MS;
  const explicitOffline = wsStatus === "offline";

  if (explicitOffline || stale) return "offline";
  if (level >= 90) return "critical";
  if (level >= 70) return "warning";
  return "normal";
}

export function applyRealtimeSnapshotToDevices(
  devices: Device[],
  wsByDevice: Record<string, { level?: number; status?: string; lastUpdate?: Date }>,
  nowMs = Date.now(),
): Device[] {
  return devices.map((device) => {
    const snap = wsByDevice[device.id];
    if (!snap) return device;

    const nextLevel = Number(snap.level ?? device.currentLevel);
    const nextLastUpdate = new Date(snap.lastUpdate || device.lastUpdate);
    const nextStatus = deriveDeviceStatus(nextLevel, nextLastUpdate, snap.status, nowMs);

    return {
      ...device,
      currentLevel: nextLevel,
      status: nextStatus,
      lastUpdate: nextLastUpdate,
    };
  });
}

export function buildLiveAlertsFromDevices(
  devices: Device[],
  regions: Region[],
  soundByDevice: Record<string, boolean>,
): Alert[] {
  return devices
    .filter((d) => d.status === "warning" || d.status === "critical")
    .map((device) => {
      const region = regions.find((r) => r.id === device.regionId);
      const type = device.status === "critical" ? "critical" : "warning";
      return {
        id: device.id,
        deviceId: device.id,
        deviceName: device.name,
        regionId: device.regionId,
        regionName: region?.name,
        type,
        level: device.currentLevel,
        message: `Nivel ${type === "critical" ? "crítico" : "de advertencia"} alcanzado (${Math.round(device.currentLevel)}%).`,
        timestamp: device.lastUpdate,
        acknowledged: false,
        read: false,
        soundEnabled: soundByDevice[device.id] !== false,
      };
    });
}

