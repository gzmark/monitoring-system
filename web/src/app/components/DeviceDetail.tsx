import React, { useState } from "react";
import { Device, Reading, User, Alert, Region } from "@/types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
import { Badge } from "@/app/components/ui/badge";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/app/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/app/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/app/components/ui/dialog";
import { LiquidLevelIndicator } from "@/app/components/LiquidLevelIndicator";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import {
  Activity,
  Battery,
  Signal,
  MapPin,
  Calendar,
  TrendingUp,
  TrendingDown,
  Minus,
  Phone,
  Unlink,
  Edit,
  Trash2,
  User as UserIcon,
  AlertTriangle,
  Map,
} from "lucide-react";
import { toast } from "sonner";
import { DeviceMapSelector } from "@/app/components/DeviceMapSelector";
import "leaflet/dist/leaflet.css";

interface DeviceDetailProps {
  device: Device;
  currentUser: User;
  users: User[];
  regions: Region[];
  readings?: Reading[];
  alerts?: Alert[];
  onEdit?: (id: string, updates: Partial<Device>) => void;
  onDelete?: (id: string) => void;
}

export function DeviceDetail({
  device,
  currentUser,
  users,
  regions,
  readings = [],
  alerts = [],
  onEdit,
  onDelete,
}: DeviceDetailProps) {
  //const [phoneNumber, setPhoneNumber] = useState("");
  //const [isPhoneDialogOpen, setIsPhoneDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  // View state: "form" or "map"
  const [view, setView] = useState<"form" | "map">("form");

  const isAdmin = currentUser.role === "admin";
  const canEdit = isAdmin;

  const [editData, setEditData] = useState({
    name: device.name,
    regionId: device.regionId || "",
    operatorId: device.operatorId || "",
    //lat: device.location.lat.toString(),
    lat: device.location?.lat != null ? device.location.lat.toString() : "",
    //lng: device.location.lng.toString(),
    lng: device.location?.lng != null ? device.location.lng.toString() : "",
    address: device.location.address,
    warningThreshold: device.thresholds.warning.toString(),
    criticalThreshold: device.thresholds.critical.toString(),
  });

  // Calculate trend
  const recentReadings = readings.slice(-10);
  const trend =
    recentReadings.length >= 2
      ? recentReadings[recentReadings.length - 1].level -
        recentReadings[0].level
      : 0;

  const chartData = readings.map((r, index) => ({
    id: `reading-${index}`,
    time: new Date(r.timestamp).toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    nivel: r.level,
    timestamp: r.timestamp,
  }));

  // Calculate stats
  const avgLevel = readings.length
    ? Math.round(readings.reduce((sum, r) => sum + r.level, 0) / readings.length)
    : 0;
  const maxLevel = readings.length ? Math.max(...readings.map((r) => r.level)) : 0;
  const minLevel = readings.length ? Math.min(...readings.map((r) => r.level)) : 0;

  const getTrendIcon = () => {
    if (trend > 2) return <TrendingUp className="w-4 h-4 text-red-500" />;
    if (trend < -2) return <TrendingDown className="w-4 h-4 text-green-500" />;
    return <Minus className="w-4 h-4 text-gray-500" />;
  };

  const getTrendText = () => {
    if (trend > 2) return `+${trend.toFixed(1)}% (Subiendo)`;
    if (trend < -2) return `${trend.toFixed(1)}% (Bajando)`;
    return "Estable";
  };

  // const handleLinkPhone = () => {
  //   if (phoneNumber && onEdit) {
  //     onEdit(device.id, { linkedPhone: phoneNumber });
  //     toast.success("Teléfono vinculado correctamente");
  //     setIsPhoneDialogOpen(false);
  //     setPhoneNumber("");
  //   }
  // };

  // const handleUnlinkPhone = () => {
  //   if (onEdit) {
  //     onEdit(device.id, { linkedPhone: undefined });
  //     toast.success("Teléfono desvinculado correctamente");
  //   }
  // };

  const handleEditDevice = () => {
    if (onEdit) {
      onEdit(device.id, {
        name: editData.name,
        regionId: editData.regionId,
        operatorId: editData.operatorId,
        location: {
          lat: editData.lat === "" ? null : parseFloat(editData.lat),
          lng: editData.lng === "" ? null : parseFloat(editData.lng),
          address: editData.address,
        },
        thresholds: {
          warning: parseInt(editData.warningThreshold),
          critical: parseInt(editData.criticalThreshold),
        },
      });
      toast.success("Dispositivo actualizado correctamente");
      setIsEditDialogOpen(false);
      setView("form");
    }
  };

  const handleOpenMap = () => {
    setView("map");
  };

  const handleMapSave = (data: { position: { lat: number; lng: number } }) => {
    setEditData({
      ...editData,
      lat: data.position.lat.toString(),
      lng: data.position.lng.toString(),
    });
    setView("form");
    toast.success("Ubicación guardada en el formulario");
  };

  const handleMapCancel = () => {
    setView("form");
  };

  const handleDeleteDevice = () => {
    if (
      onDelete &&
      window.confirm("¿Está seguro de eliminar este dispositivo?")
    ) {
      onDelete(device.id);
      toast.success("Dispositivo eliminado correctamente");
    }
  };

  const operator = users.find((u) => u.id === device.operatorId);
  const region = regions.find((r) => r.id === device.regionId);

  // Get alerts for this device in the last 24 hours
  const alerts24hThreshold = Date.now() - 24 * 60 * 60 * 1000;
  const deviceAlerts = alerts.filter(
    (a) => a.deviceId === device.id && new Date(a.timestamp).getTime() >= alerts24hThreshold,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl">{device.name}</CardTitle>
              <p className="text-sm text-gray-600 mt-1 flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {device.location.address}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={
                  device.status === "critical"
                    ? "destructive"
                    : device.status === "warning"
                      ? "secondary"
                      : "default"
                }
                className="text-sm"
              >
                {device.status === "normal" && "Normal"}
                {device.status === "warning" && "Advertencia"}
                {device.status === "critical" && "Crítico"}
                {device.status === "offline" && "Desconectado"}
              </Badge>
              {canEdit && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditDialogOpen(true)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDeleteDevice}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Current Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Liquid Level Indicator */}
        <Card className="col-span-1">
          <CardContent className="flex flex-col items-center justify-center py-8">
            <LiquidLevelIndicator
              level={device.currentLevel}
              size="lg"
              showPercentage
            />

            <div className="mt-4 text-center">
              <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
                {getTrendIcon()}
                <span>{getTrendText()}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Device Information */}
        <Card className="col-span-1 md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">
              Información del Dispositivo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-gray-600">ID del Dispositivo</p>
                <p className="font-semibold">{device.id}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-gray-600">Región</p>
                <p className="font-semibold">{region?.name || "Sin asignar"}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-gray-600 flex items-center gap-1">
                  <Activity className="w-3 h-3" />
                  Última Actualización
                </p>
                <p className="font-semibold">
                  {new Date(device.lastUpdate).toLocaleTimeString("es-ES")
                  //new Date(device.lastUpdate).toLocaleString('es-ES', {dateStyle: 'short',timeStyle: 'short',})
                  }
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-gray-600 flex items-center gap-1">
                  <Activity className="w-4 h-4" />
                  Estado
                </p>
                <p className="font-semibold">
                  {device.status === "normal" && "Operando Normalmente"}
                  {device.status === "warning" && "En Advertencia"}
                  {device.status === "critical" && "Estado Crítico"}
                  {device.status === "offline" && "Desconectado"}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t">
              <p className="text-sm text-gray-600 mb-2">
                Umbrales Configurados
              </p>
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    ⚠️ Advertencia: {device.thresholds.warning}%
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="destructive">
                    🚨 Crítico: {device.thresholds.critical}%
                  </Badge>
                </div>
              </div>
            </div>

            {isAdmin && (
              <div className="pt-4 border-t">
                <p className="text-sm text-gray-600 mb-2">Operador Asignado</p>
                <div className="flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-gray-500" />
                  <span className="font-semibold">
                    {operator?.name || "Sin asignar"}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Phone Linking Section */}
      {/* <Card>
        <CardHeader>
          <CardTitle className="text-lg">Notificaciones por Teléfono</CardTitle>
        </CardHeader>
        <CardContent>
          {device.linkedPhone ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Phone className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-semibold">{device.linkedPhone}</p>
                  <p className="text-sm text-gray-600">Teléfono vinculado</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={handleUnlinkPhone}>
                <Unlink className="w-4 h-4 mr-2" />
                Desvincular
              </Button>
            </div>
          ) : (
            <div className="text-center py-4">
              <Phone className="w-12 h-12 mx-auto mb-2 text-gray-400" />
              <p className="text-gray-600 mb-4">No hay teléfono vinculado</p>
              <Dialog
                open={isPhoneDialogOpen}
                onOpenChange={setIsPhoneDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button>
                    <Phone className="w-4 h-4 mr-2" />
                    Vincular Teléfono
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Vincular Teléfono</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="phone">Número de Teléfono</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+57-123-4567890"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        El teléfono recibirá actualizaciones del nivel de agua
                      </p>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setIsPhoneDialogOpen(false)}
                    >
                      Cancelar
                    </Button>
                    <Button onClick={handleLinkPhone}>Vincular</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </CardContent>
      </Card> */}

      {/* Historical Data with Tabs */}
      <Card>
        <CardHeader>
          <CardTitle>Datos Históricos</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="level" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="level">Historial de Nivel</TabsTrigger>
              <TabsTrigger value="alerts">Historial de Alertas</TabsTrigger>
            </TabsList>

            <TabsContent value="level" className="space-y-6">
              <p className="text-sm text-gray-600">Últimas 24 horas</p>

              {/* Chart */}
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} key={`chart-${device.id}`}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 12 }}
                      interval={Math.floor(chartData.length / 8)}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 12 }}
                      label={{
                        value: "Nivel (%)",
                        angle: -90,
                        position: "insideLeft",
                      }}
                    />
                    <Tooltip />
                    <ReferenceLine
                      y={device.thresholds.warning}
                      stroke="#f59e0b"
                      strokeDasharray="3 3"
                      label="Advertencia"
                      key={`warning-${device.id}`}
                    />
                    <ReferenceLine
                      y={device.thresholds.critical}
                      stroke="#ef4444"
                      strokeDasharray="3 3"
                      label="Crítico"
                      key={`critical-${device.id}`}
                    />
                    <Line
                      type="monotone"
                      dataKey="nivel"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={false}
                      key={`line-${device.id}`}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Statistics Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-gray-600">Nivel Promedio</p>
                    <p className="text-2xl font-semibold">{avgLevel}%</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-gray-600">Nivel Máximo</p>
                    <p className="text-2xl font-semibold text-red-600">
                      {maxLevel}%
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-gray-600">Nivel Mínimo</p>
                    <p className="text-2xl font-semibold text-green-600">
                      {minLevel}%
                    </p>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="alerts" className="space-y-4">
              {deviceAlerts.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No hay alertas registradas</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {deviceAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-4 rounded-lg border-l-4 ${
                        alert.type === "critical"
                          ? "bg-red-50 border-red-500"
                          : "bg-yellow-50 border-yellow-500"
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <Badge
                          variant={
                            alert.type === "critical"
                              ? "destructive"
                              : "secondary"
                          }
                          className="text-xs"
                        >
                          {alert.type === "critical"
                            ? "CRÍTICO"
                            : "ADVERTENCIA"}
                        </Badge>
                        <span className="text-xs text-gray-600">
                          {new Date(alert.timestamp).toLocaleString("es-ES")}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 mb-2">
                        {alert.message}
                      </p>
                      <div className="flex items-center justify-between text-xs">
                        <div className="text-gray-600">
                          Nivel:{" "}
                          <span className="font-semibold">{alert.level}%</span>
                        </div>
                        {alert.acknowledged && (
                          <div className="text-green-600">
                            Reconocido por {alert.acknowledgedBy}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setView("form");
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Dispositivo</DialogTitle>
          </DialogHeader>

          {view === "form" ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="deviceName">Nombre del Dispositivo</Label>
                <Input
                  id="deviceName"
                  value={editData.name}
                  onChange={(e) =>
                    setEditData({ ...editData, name: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="warning">Umbral de Advertencia (%)</Label>
                  <Input
                    id="warning"
                    type="number"
                    min="0"
                    max="100"
                    value={editData.warningThreshold}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        warningThreshold: e.target.value,
                      })
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="critical">Umbral Crítico (%)</Label>
                  <Input
                    id="critical"
                    type="number"
                    min="0"
                    max="100"
                    value={editData.criticalThreshold}
                    onChange={(e) =>
                      setEditData({
                        ...editData,
                        criticalThreshold: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="region">Región</Label>
                <Select
                  value={editData.regionId}
                  onValueChange={(value) =>
                    setEditData({ ...editData, regionId: value })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecciona una región" />
                  </SelectTrigger>
                  <SelectContent>
                    {regions.map((region) => (
                      <SelectItem key={region.id} value={region.id}>
                        {region.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="operator">Operador</Label>
                <Select
                  value={editData.operatorId}
                  onValueChange={(value) =>
                    setEditData({ ...editData, operatorId: value })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecciona un operador" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.filter((user) => user.role === "operator").map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="address">Dirección</Label>
                <Input
                  id="address"
                  value={editData.address}
                  onChange={(e) =>
                    setEditData({ ...editData, address: e.target.value })
                  }
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Ubicación GPS</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleOpenMap}
                  >
                    <Map className="w-4 h-4 mr-2" />
                    Abrir Mapa
                  </Button>
                </div>

                {editData.lat && editData.lng && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-sm text-green-800 font-medium mb-1">
                      <MapPin className="w-4 h-4 inline mr-1" />
                      Ubicación configurada
                    </p>
                    <div className="text-xs text-green-700 space-y-0.5">
                      <p>
                        Lat: {parseFloat(editData.lat).toFixed(6)}, Lng:{" "}
                        {parseFloat(editData.lng).toFixed(6)}
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="lat">Latitud</Label>
                    <Input
                      id="lat"
                      type="number"
                      step="0.000001"
                      placeholder="No latitud"
                      value={editData.lat}
                      onChange={(e) =>
                        setEditData({ ...editData, lat: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="lng">Longitud</Label>
                    <Input
                      id="lng"
                      type="number"
                      step="0.000001"
                      placeholder="No longitud"
                      value={editData.lng}
                      onChange={(e) =>
                        setEditData({ ...editData, lng: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditDialogOpen(false);
                    setView("form");
                  }}
                >
                  Cancelar
                </Button>
                <Button type="button" onClick={handleEditDevice}>
                  Guardar Cambios
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <DeviceMapSelector
              initialPosition={
                editData.lat && editData.lng
                  ? {
                      lat: parseFloat(editData.lat),
                      lng: parseFloat(editData.lng),
                    }
                  : undefined
              }
              selectedRegion={regions.find((r) => r.id === editData.regionId)}
              onSave={handleMapSave}
              onCancel={handleMapCancel}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
