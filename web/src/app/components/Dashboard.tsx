import React, { useState } from 'react';
import { Device, Alert, Event, User, Region } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { DeviceMapLeaflet } from '@/app/components/DeviceMapLeaflet';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Droplets, AlertTriangle, Activity, Power, PowerOff, Volume2, VolumeX } from 'lucide-react';

interface DashboardProps {
  devices: Device[];
  alerts: Alert[];
  events: Event[];
  regions: Region[];
  currentUser: User;
  onDeviceSelect: (deviceId: string) => void;
  //onAcknowledgeAlert: (alertId: string) => void;
  onToggleAlertSound: (alertId: string) => void;
}

export function Dashboard({ 
  devices, 
  alerts, 
  events, 
  regions,
  currentUser,
  onDeviceSelect,
  //onAcknowledgeAlert,
  onToggleAlertSound
}: DashboardProps) {
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | undefined>();

  const isAdmin = currentUser.role === 'admin';

  // Filter devices based on user role
  const userDevices = isAdmin 
    ? devices 
    : devices.filter(d => currentUser.assignedDeviceIds?.includes(d.id));

  const activeDevices = userDevices.filter(d => d.status !== 'offline').length;
  const normalDevices = userDevices.filter(d => d.status === 'normal').length;
  const warningDevices = userDevices.filter(d => d.status === 'warning').length;
  const criticalDevices = userDevices.filter(d => d.status === 'critical').length;
  const offlineDevices = userDevices.filter(d => d.status === 'offline').length;

  // Filter alerts for user's devices (only >= 70% level)
  const activeAlerts = alerts.filter(a => a.level >= 70);
  
  const userAlerts = isAdmin
    ? activeAlerts
    : activeAlerts.filter(a => currentUser.assignedDeviceIds?.includes(a.deviceId));

  const handleDeviceClick = (deviceId: string) => {
    setSelectedDeviceId(deviceId);
  };

  const handleDeviceView = (deviceId: string) => {
    onDeviceSelect(deviceId);
  };

  return (
    <div className="space-y-6">
      {/* Split view: 70% left, 30% right */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
        {/* Left Column - 70% */}
        <div className="lg:col-span-7 space-y-6">
          {/* Statistics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">{isAdmin ? 'Total' : 'Mis'} Dispositivos</p>
                    <p className="text-3xl font-semibold">{userDevices.length}</p>
                  </div>
                  <Droplets className="w-10 h-10 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Dispositivos Activos</p>
                    <p className="text-3xl font-semibold text-green-600">{activeDevices}</p>
                  </div>
                  <Power className="w-10 h-10 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Desconectado</p>
                    <p className="text-3xl font-semibold text-gray-600">{offlineDevices}</p>
                  </div>
                  <PowerOff className="w-10 h-10 text-gray-400" />
                </div>
              </CardContent>
            </Card>            

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Alertas Activas</p>
                    <p className="text-3xl font-semibold text-red-600">{userAlerts.length}</p>
                  </div>
                  <AlertTriangle className="w-10 h-10 text-red-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Operando Normal</p>
                    <p className="text-3xl font-semibold text-green-600">{normalDevices}</p>
                  </div>
                  <Activity className="w-10 h-10 text-green-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Advertencia</p>
                    <p className="text-3xl font-semibold text-yellow-600">{warningDevices}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-yellow-500 flex items-center justify-center text-white font-semibold">
                    !
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Estado Crítico</p>
                    <p className="text-3xl font-semibold text-red-600">{criticalDevices}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-white font-semibold">
                    !
                  </div>
                </div>
              </CardContent>
            </Card>

          </div>

          {/* Map */}
          <Card>
            <CardHeader>
              <CardTitle>Mapa de Dispositivos</CardTitle>
            </CardHeader>
            <CardContent>
              <DeviceMapLeaflet 
                devices={userDevices}
                regions={regions}
                selectedDeviceId={selectedDeviceId}
                onDeviceSelect={handleDeviceClick}
                onDeviceView={handleDeviceView}
                showRegionFilter={true}
              />
            </CardContent>
          </Card>
        </div>

        {/* Right Column - 30% */}
        <div className="lg:col-span-3 space-y-6">
          {/* Active Alerts */}
          <Card className={userAlerts.length > 0 ? "border-red-200 bg-red-50" : ""}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className={userAlerts.length > 0 ? "text-red-900 flex items-center gap-2" : "flex items-center gap-2"}>
                  <AlertTriangle className="w-5 h-5" />
                  Alertas Activas
                </CardTitle>
                {userAlerts.length > 0 && (
                  <Badge variant="destructive" className="text-lg px-3 py-1">
                    {userAlerts.length}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {userAlerts.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Activity className="w-12 h-12 mx-auto mb-2 text-green-500" />
                    <p>No hay alertas activas</p>
                    <p className="text-sm">Todos los dispositivos operando normalmente</p>
                  </div>
                ) : (
                  userAlerts.map(alert => {
                    const alertSoundEnabled = alert.soundEnabled !== false;
                    
                    return (
                      <div
                        key={alert.id}
                        className={`p-4 rounded-lg border-l-4 ${
                          alert.type === 'critical'
                            ? 'bg-red-100 border-red-500'
                            : 'bg-yellow-100 border-yellow-500'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <Badge
                            variant={alert.type === 'critical' ? 'destructive' : 'secondary'}
                            className="text-xs"
                          >
                            {alert.type === 'critical' ? 'CRÍTICO' : 'ADVERTENCIA'}
                          </Badge>
                          <span className="text-xs text-gray-600">
                            {new Date(alert.timestamp).toLocaleTimeString('es-ES', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <h4 className="font-semibold text-sm mb-1">{alert.deviceName}</h4>
                        {isAdmin && alert.regionName && (
                          <p className="text-xs text-gray-600 mb-1">{alert.regionName}</p>
                        )}
                        <p className="text-sm text-gray-700 mb-3">{alert.message}</p>
                        <div className="flex items-center justify-between">
                          <div className="text-xs text-gray-600">
                            Nivel: <span className="font-semibold">{alert.level}%</span>
                          </div>
                          <Button
                            size="sm"
                            variant={alertSoundEnabled ? "default" : "outline"}
                            onClick={() => onToggleAlertSound(alert.id)}
                          >
                            {alertSoundEnabled ? (
                              <>
                                <Volume2 className="w-3 h-3 mr-1" />
                                Sonido
                              </>
                            ) : (
                              <>
                                <VolumeX className="w-3 h-3 mr-1" />
                                Silencio
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
