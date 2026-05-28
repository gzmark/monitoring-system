import React, { useState } from 'react';
import { Device, Event, Region, User, Alert, Reading } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Label } from '@/app/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/app/components/ui/dropdown-menu';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, TrendingDown, Activity, FileText, Download, Calendar, AlertTriangle, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';

interface AnalyticsPanelProps {
  devices: Device[];
  events: Event[];
  regions: Region[];
  currentUser: User;
  alerts: Alert[];
  getDeviceReadings: (deviceId: string, days: number) => Reading[];
}

export function AnalyticsPanel({ devices, events, regions, currentUser, alerts, getDeviceReadings }: AnalyticsPanelProps) {
  const isAdmin = currentUser.role === 'admin';
  
  // Filter devices based on user role
  const userDevices = isAdmin 
    ? devices 
    : devices.filter(d => currentUser.assignedDeviceIds?.includes(d.id));

  // Part 1: Comparison section
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedDevices, setSelectedDevices] = useState<string[]>([]);
  const [timeRange, setTimeRange] = useState<string>('7');

  // Part 2: Individual device analysis
  const [analysisDeviceId, setAnalysisDeviceId] = useState<string>(userDevices[0]?.id || '');
  const [analysisTimeRange, setAnalysisTimeRange] = useState<string>('7');

  // Filter devices for comparison
  let regionFilteredDevices = userDevices;
  if (isAdmin && selectedRegions.length > 0) {
    regionFilteredDevices = regionFilteredDevices.filter(d => 
      d.regionId && selectedRegions.includes(d.regionId)
    );
  }

  let comparisonDevices = regionFilteredDevices;
  if (selectedDevices.length > 0) {
    comparisonDevices = comparisonDevices.filter(d => selectedDevices.includes(d.id));
  }

  const handleRegionToggle = (regionId: string) => {
    setSelectedRegions((prev) =>
      prev.includes(regionId) ? prev.filter((r) => r !== regionId) : [...prev, regionId],
    );
    setSelectedDevices([]);
  };

  const handleDeviceToggle = (deviceId: string) => {
    setSelectedDevices((prev) =>
      prev.includes(deviceId) ? prev.filter((d) => d !== deviceId) : [...prev, deviceId],
    );
  };

  // Prepare comparison chart data
  const comparisonData = comparisonDevices.map(device => {
    const deviceReadings = getDeviceReadings(device.id, parseInt(timeRange));
    if (deviceReadings.length === 0) {
      return {
        id: device.id,
        name: device.name.split(' - ')[0],
        actual: 0,
        promedio: 0,
        maximo: 0,
      };
    }
    const avgLevel = deviceReadings.reduce((sum, r) => sum + r.level, 0) / deviceReadings.length;
    const maxLevel = Math.max(...deviceReadings.map(r => r.level));
    const latestLevel = deviceReadings[deviceReadings.length - 1].level;

    return {
      id: device.id,
      name: device.name.split(' - ')[0],
      actual: Math.round(latestLevel),
      promedio: Math.round(avgLevel),
      maximo: Math.round(maxLevel),
    };
  });

  // Analysis for individual device
  const analysisCandidates = comparisonDevices.length ? comparisonDevices : userDevices;
  const analysisDevice = analysisCandidates.find(d => d.id === analysisDeviceId) || analysisCandidates[0];
  const safeAnalysisDeviceId = analysisDevice?.id || '';
  const analysisReadings = analysisDevice 
    ? getDeviceReadings(analysisDevice.id, parseInt(analysisTimeRange))
    : [];

  const avgLevel = analysisReadings.length > 0
    ? Math.round(analysisReadings.reduce((sum, r) => sum + r.level, 0) / analysisReadings.length)
    : 0;
  const maxLevel = analysisReadings.length > 0
    ? Math.max(...analysisReadings.map(r => r.level))
    : 0;
  const minLevel = analysisReadings.length > 0
    ? Math.min(...analysisReadings.map(r => r.level))
    : 0;
  const variation = maxLevel - minLevel;

  // Calculate trend
  const recentReadings = analysisReadings.slice(-10);
  const trend = recentReadings.length >= 2
    ? recentReadings[recentReadings.length - 1].level - recentReadings[0].level
    : 0;

  const getTrendText = () => {
    if (trend > 2) return 'Subiendo';
    if (trend < -2) return 'Bajando';
    return 'Estable';
  };

  // Temporal trend chart data
  const trendChartData = analysisReadings.map((r, i) => ({
    id: `reading-${i}`,
    time: new Date(r.timestamp).toLocaleDateString('es-ES', {
      month: 'short',
      day: 'numeric',
    }),
    nivel: r.level,
  }));

  // Alert history for device
  const deviceAlerts = alerts.filter(a => a.deviceId === safeAnalysisDeviceId);
  
  const handleGenerateReport = (format: 'pdf' | 'excel') => {
    toast.success(`Generando reporte en formato ${format.toUpperCase()}...`);
    // Mock report generation
    setTimeout(() => {
      toast.success(`Reporte ${format.toUpperCase()} descargado correctamente`);
    }, 1500);
  };  

  return (
    <div className="space-y-6">
      {/* Part 1: Comparison Section */}
      <Card>
        <CardHeader>
          <CardTitle>Comparación de Dispositivos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Filters */}
          <div className="flex flex-wrap items-end gap-4">
            {isAdmin && (
              <div className="flex-1 min-w-[220px]">
                <Label>Región</Label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="w-full justify-between mt-2">
                      {selectedRegions.length === 0
                        ? 'Todas'
                        : `${selectedRegions.length} seleccionada(s)`}
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-72">
                    <DropdownMenuLabel>Regiones</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {regions.map((region) => (
                      <DropdownMenuCheckboxItem
                        key={region.id}
                        checked={selectedRegions.includes(region.id)}
                        onCheckedChange={() => handleRegionToggle(region.id)}
                      >
                        {region.name}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}

            <div className="flex-1 min-w-[220px]">
              <Label>Dispositivo</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full justify-between mt-2">
                    {selectedDevices.length === 0
                      ? 'Todos'
                      : `${selectedDevices.length} seleccionado(s)`}
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-72">
                  <DropdownMenuLabel>Dispositivos</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {regionFilteredDevices.map((device) => (
                    <DropdownMenuCheckboxItem
                      key={device.id}
                      checked={selectedDevices.includes(device.id)}
                      onCheckedChange={() => handleDeviceToggle(device.id)}
                    >
                      {device.name}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="w-48">
              <Label>Período</Label>
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger>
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


            {/* {isAdmin && (
              <div className="flex gap-2">
                <Button 
                  variant="outline"
                  onClick={() => handleGenerateReport('pdf')}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  PDF
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => handleGenerateReport('excel')}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Excel
                </Button>
              </div>
            )} */}

          </div>

          {/* Comparison Chart */}
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} key={`comparison-chart-${timeRange}`}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} label={{ value: 'Nivel (%)', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="actual" fill="#3b82f6" name="Último nivel" key="bar-actual" />
                <Bar dataKey="promedio" fill="#10b981" name="Promedio" key="bar-promedio" />
                <Bar dataKey="maximo" fill="#ef4444" name="Máximo" key="bar-maximo" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Part 2: Individual Device Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Análisis Individual de Dispositivo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Device and Period Selection */}
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <Label>Dispositivo</Label>
              <Select value={safeAnalysisDeviceId} onValueChange={setAnalysisDeviceId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {analysisCandidates.map(device => (
                    <SelectItem key={device.id} value={device.id}>
                      {device.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <Label>Período</Label>
              <Select value={analysisTimeRange} onValueChange={setAnalysisTimeRange}>
                <SelectTrigger>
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
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* <Card>
              <CardContent className="pt-6">
                    <p className="text-sm text-gray-600">Último nivel</p>
                    <p className="text-2xl font-semibold">{analysisReadings.length ? Math.round(analysisReadings[analysisReadings.length - 1].level) : 0}%</p>
              </CardContent>
            </Card> */}
            <Card>
              <CardContent className="pt-6">
                    <p className="text-sm text-gray-600">Promedio</p>
                    <p className="text-2xl font-semibold text-gray-600">{avgLevel}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                    <p className="text-sm text-gray-600">Máximo</p>
                    <p className="text-2xl font-semibold text-red-600">{maxLevel}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-gray-600">Mínimo</p>
                <p className="text-2xl font-semibold text-green-600">{minLevel}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-gray-600">Tendencia</p>
                <div className="flex items-center gap-2">
                  {trend > 2 ? (
                    <TrendingUp className="w-5 h-5 text-red-500" />
                  ) : trend < -2 ? (
                    <TrendingDown className="w-5 h-5 text-green-500" />
                  ) : (
                    <Activity className="w-5 h-5 text-gray-500" />
                  )}
                  <p className="text-lg font-semibold">{getTrendText()}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabs for Trend and Alerts */}
          <Tabs defaultValue="trend" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="trend">Tendencia Temporal</TabsTrigger>
              <TabsTrigger value="alerts">Historial de Alertas</TabsTrigger>
            </TabsList>

            <TabsContent value="trend" className="mt-6">
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendChartData} key={`trend-chart-${analysisDeviceId}`}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 12 }}
                      interval={Math.floor(trendChartData.length / 10)}
                    />
                    <YAxis
                      domain={[0, 100]}
                      label={{ value: 'Nivel (%)', angle: -90, position: 'insideLeft' }}
                    />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="nivel"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={false}
                      key={`trend-line-${analysisDeviceId}`}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>

            <TabsContent value="alerts" className="mt-6">
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {deviceAlerts.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <AlertTriangle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No hay alertas registradas</p>
                  </div>
                ) : (
                  deviceAlerts.map(alert => (
                    <Card key={alert.id} className="border">
                      <CardContent className="py-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge
                                variant={alert.type === 'critical' ? 'destructive' : 'secondary'}
                                className="text-xs"
                              >
                                {alert.type === 'critical' ? 'CRÍTICO' : 'ADVERTENCIA'}
                              </Badge>
                              <span className="text-xs text-gray-600">
                                {new Date(alert.timestamp).toLocaleString('es-ES')}
                              </span>
                            </div>
                            <p className="text-sm text-gray-700">{alert.message}</p>
                            {alert.acknowledgedBy && (
                              <p className="text-xs text-gray-500 mt-1">
                                Reconocido por {alert.acknowledgedBy}
                              </p>
                            )}
                          </div>
                          <Badge variant="outline">{alert.level}%</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}