export function getDeviceStatusColor(status) {
  switch (status) {
    case "normal":
      return "bg-green-500";
    case "warning":
      return "bg-yellow-500";
    case "critical":
      return "bg-red-500";
    case "offline":
    default:
      return "bg-gray-400";
  }
}

export function getLevelColor(level) {
  if (level >= 90) return "#ef4444";
  if (level >= 70) return "#f59e0b";
  return "#10b981";
}

