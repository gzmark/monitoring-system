import React, { useState } from 'react';
import { Alert, Device, Region, User } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Separator } from '@/app/components/ui/separator';
import { AlertTriangle, AlertCircle, CheckCircle, Volume2, VolumeX, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AlertsPanelProps {
  alerts: Alert[];
  historicalAlerts: Alert[];
  devices: Device[];
  regions: Region[];
  users: User[];
  currentUser: User;
  //onAcknowledge: (alertId: string) => void;
  onMarkAsRead: (alertId: string) => void;
  onToggleAlertSound: (alertId: string) => void;
  globalSoundEnabled: boolean;
  onToggleGlobalSound: () => void;
}

export function AlertsPanel({ 
  alerts, 
  historicalAlerts,
  devices, 
  regions, 
  users,
  currentUser,
  //onAcknowledge,
  onMarkAsRead,
  onToggleAlertSound,
  globalSoundEnabled,
  onToggleGlobalSound
}: AlertsPanelProps) {
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [adminRegionFilter, setAdminRegionFilter] = useState<string>('all');
  const [operatorFilter, setOperatorFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<string>('7');

  const isAdmin = currentUser.role === 'admin';

  // Filter alerts based on user role (only show alerts for devices >= 70% level)
  let activeAlerts = alerts.filter(a => a.level >= 70);
  
  let filteredAlerts = isAdmin 
    ? activeAlerts 
    : activeAlerts.filter(a => currentUser.assignedDeviceIds?.includes(a.deviceId));

  // Apply filters
  filteredAlerts = filteredAlerts.filter(alert => {
    // Admin: filter by operator and region
    if (isAdmin) {
      const matchesOperator = operatorFilter === 'all' ||
        users.some(u => u.id === operatorFilter && u.assignedDeviceIds?.includes(alert.deviceId));
      const matchesRegion = adminRegionFilter === 'all' || alert.regionId === adminRegionFilter;
      const matchesSeverity = severityFilter === 'all' || alert.type === severityFilter;
      return matchesOperator && matchesRegion && matchesSeverity;
    } else {
      // Operator: filter by region
      const matchesRegion = regionFilter === 'all' || alert.regionId === regionFilter;
      const matchesSeverity = severityFilter === 'all' || alert.type === severityFilter;
      return matchesRegion && matchesSeverity;
    }
  });

  const criticalAlerts = filteredAlerts.filter(a => a.type === 'critical');
  const warningAlerts = filteredAlerts.filter(a => a.type === 'warning');

  // Historical alerts (from database only)
  const dateThreshold = new Date();
  dateThreshold.setDate(dateThreshold.getDate() - parseInt(dateRange));
  
  const filteredHistoricalAlerts = historicalAlerts.filter(a => {
    const alertDate = new Date(a.timestamp);
    return alertDate >= dateThreshold;
  });

  const handleGlobalSoundToggle = () => {
    const newState = !globalSoundEnabled;
    onToggleGlobalSound();
    
    // Reset all individual alert sound settings
    filteredAlerts.forEach(alert => {
      if (newState && alert.soundEnabled === false) {
        onToggleAlertSound(alert.id);
      } else if (!newState && alert.soundEnabled !== false) {
        onToggleAlertSound(alert.id);
      }
    });
  };

  const getAlertIcon = (type: Alert['type']) => {
    switch (type) {
      case 'critical':
        return <AlertCircle className="w-5 h-5" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5" />;
      default:
        return <AlertTriangle className="w-5 h-5" />;
    }
  };

  const getAlertColor = (type: Alert['type']) => {
    switch (type) {
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  // Get operators that have assigned devices
  const operators = users.filter(u => u.role === 'operator' && u.assignedDeviceIds && u.assignedDeviceIds.length > 0);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            {isAdmin ? (
              <>
                <Select value={adminRegionFilter} onValueChange={setAdminRegionFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Región" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las regiones</SelectItem>
                    {regions.map((region) => (
                      <SelectItem key={region.id} value={region.id}>
                        {region.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={operatorFilter} onValueChange={setOperatorFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Operador" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los operadores</SelectItem>
                    {operators.map((operator) => (
                      <SelectItem key={operator.id} value={operator.id}>
                        {operator.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            ) : (
              <Select value={regionFilter} onValueChange={setRegionFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Región" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las regiones</SelectItem>
                  {regions.map((region) => (
                    <SelectItem key={region.id} value={region.id}>
                      {region.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Severidad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las alertas</SelectItem>
                <SelectItem value="warning">Advertencia</SelectItem>
                <SelectItem value="critical">Crítico</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Active Alerts */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Alertas Activas</CardTitle>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-sm font-semibold">
                    {criticalAlerts.length} Críticas
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <span className="text-sm font-semibold">
                    {warningAlerts.length} Advertencias
                  </span>
                </div>
              </div>
              <Button
                variant={globalSoundEnabled ? "default" : "outline"}
                size="sm"
                onClick={handleGlobalSoundToggle}
              >
                {globalSoundEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4 mr-2" />
                    Sonido Activado
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 mr-2" />
                    Silenciado
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <AnimatePresence>
              {filteredAlerts.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <CheckCircle className="w-12 h-12 mx-auto mb-3 text-green-500" />
                  <p>No hay alertas activas</p>
                  <p className="text-sm">Todos los dispositivos operan normalmente</p>
                </div>
              ) : (
                filteredAlerts.map((alert) => {
                  const alertSoundEnabled = alert.soundEnabled !== false;
                  const canToggleSound = globalSoundEnabled;
                  
                  return (
                    <motion.div
                      key={alert.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <Card className={`border-2 ${getAlertColor(alert.type)}`}>
                        <CardContent className="py-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3 flex-1">
                              <div className={alert.type === 'critical' ? 'animate-pulse' : ''}>
                                {getAlertIcon(alert.type)}
                              </div>
                              <div className="flex-1 space-y-2">
                                <div className="flex items-start justify-between">
                                  <div>
                                    <h4 className="font-semibold">{alert.deviceName}</h4>
                                    {isAdmin && alert.regionName && (
                                      <p className="text-xs text-gray-600">{alert.regionName}</p>
                                    )}
                                    <p className="text-sm mt-1">{alert.message}</p>
                                  </div>
                                  <Badge
                                    variant={alert.type === 'critical' ? 'destructive' : 'secondary'}
                                  >
                                    {alert.level}%
                                  </Badge>
                                </div>
                                
                                <div className="flex items-center gap-2 text-xs text-gray-600">
                                  <span>
                                    {new Date(alert.timestamp).toLocaleString('es-ES', {
                                      dateStyle: 'short',
                                      timeStyle: 'short',
                                    })}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col gap-2">
                              <Button
                                size="sm"
                                variant={alertSoundEnabled && canToggleSound ? "default" : "outline"}
                                onClick={() => onToggleAlertSound(alert.id)}
                                disabled={!canToggleSound}
                                className={!canToggleSound ? 'opacity-50 cursor-not-allowed' : ''}
                              >
                                {alertSoundEnabled ? (
                                  <>
                                    <Volume2 className="w-4 h-4 mr-1" />
                                    Sonido
                                  </>
                                ) : (
                                  <>
                                    <VolumeX className="w-4 h-4 mr-1" />
                                    Silencio
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Alert History */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Historial de Alertas</CardTitle>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Últimos 7 días</SelectItem>
                <SelectItem value="14">Últimos 14 días</SelectItem>
                <SelectItem value="30">Últimos 30 días</SelectItem>
                <SelectItem value="90">Últimos 90 días</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredHistoricalAlerts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No hay alertas en el historial</p>
              </div>
            ) : (
              filteredHistoricalAlerts.map((alert) => (
                <Card
                  key={alert.id}
                  className={`border-l-4 ${
                    alert.type === 'critical'
                      ? 'bg-red-50 border-l-red-500'
                      : 'bg-yellow-50 border-l-yellow-500'
                  }`}
                >
                  <CardContent className="py-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1">
                        {getAlertIcon(alert.type)}
                        <div className="flex-1">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-semibold text-sm">{alert.deviceName}</h4>
                              {isAdmin && alert.regionName && (
                                <p className="text-xs text-gray-600">{alert.regionName}</p>
                              )}
                              <p className="text-sm text-gray-700 mt-1">{alert.message}</p>
                            </div>
                            <Badge
                              variant={alert.type === 'critical' ? 'destructive' : 'secondary'}
                              className="text-xs"
                            >
                              {alert.level}%
                            </Badge>
                          </div>
                          
                          <div className="flex items-center gap-2 text-xs text-gray-600 mt-2">
                            <span>
                              {new Date(alert.timestamp).toLocaleString('es-ES', {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })}
                            </span>
                            {alert.acknowledgedBy && (
                              <>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <CheckCircle className="w-3 h-3 text-green-600" />
                                  {alert.acknowledgedBy}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
