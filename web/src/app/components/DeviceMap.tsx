import React from 'react';
import { Device, Region } from '@/types';
import { getDeviceStatusColor } from '@/utils/status';
import { MapPin, Activity, Battery, Signal, Eye } from 'lucide-react';
import { Card } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';

interface DeviceMapProps {
  devices: Device[];
  regions?: Region[];
  selectedDeviceId?: string;
  onDeviceSelect: (deviceId: string) => void;
  onDeviceView?: (deviceId: string) => void;
  showRegionFilter?: boolean;
}

export function DeviceMap({ 
  devices, 
  regions,
  selectedDeviceId, 
  onDeviceSelect,
  onDeviceView,
  showRegionFilter = false
}: DeviceMapProps) {
  const [regionFilter, setRegionFilter] = React.useState<string>('all');

  const filteredDevices = regionFilter === 'all' 
    ? devices 
    : devices.filter(d => d.regionId === regionFilter);

  return (
    <div className="space-y-4">
      {showRegionFilter && regions && (
        <div className="flex justify-end">
          <Select value={regionFilter} onValueChange={setRegionFilter}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Seleccionar región" />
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
        </div>
      )}

      <div className="relative w-full h-full min-h-[500px] bg-gradient-to-br from-blue-50 to-green-50 rounded-lg overflow-hidden">
        {/* Simplified map background */}
        <div className="absolute inset-0 opacity-20">
          <svg className="w-full h-full" viewBox="0 0 800 600">
            {/* River paths */}
            <path
              d="M 100 400 Q 200 350 300 380 T 500 350 T 700 400"
              stroke="#3b82f6"
              strokeWidth="3"
              fill="none"
              opacity="0.4"
            />
            <path
              d="M 50 250 Q 150 280 250 260 T 450 270 T 750 250"
              stroke="#3b82f6"
              strokeWidth="2.5"
              fill="none"
              opacity="0.4"
            />
            <path
              d="M 80 100 Q 180 120 280 110 T 480 120 T 720 90"
              stroke="#3b82f6"
              strokeWidth="2"
              fill="none"
              opacity="0.4"
            />
          </svg>
        </div>

        {/* Device markers */}
        <div className="absolute inset-0">
          {filteredDevices.map((device, index) => {
            const positions = [
              { top: '60%', left: '25%' }, // Device 1
              { top: '40%', left: '55%' }, // Device 2
              { top: '15%', left: '75%' }, // Device 3
            ];

            const position = positions[index % positions.length] || positions[0];
            const isSelected = selectedDeviceId === device.id;

            return (
              <div
                key={device.id}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer"
                style={{ top: position.top, left: position.left }}
                onClick={() => onDeviceSelect(device.id)}
              >
                {/* Pulsing circle for critical/warning */}
                {(device.status === 'critical' || device.status === 'warning') && (
                  <div className={`absolute inset-0 ${getDeviceStatusColor(device.status)} rounded-full animate-ping opacity-75`} />
                )}

                {/* Device marker */}
                <div
                  className={`relative ${getDeviceStatusColor(device.status)} rounded-full p-3 shadow-lg transition-transform ${
                    isSelected ? 'scale-125 ring-4 ring-white' : 'hover:scale-110'
                  }`}
                >
                  <MapPin className="w-6 h-6 text-white" />
                </div>

                {/* Device info card on hover/select */}
                {isSelected && (
                  <Card className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 p-3 w-64 shadow-xl z-10">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between">
                        <h3 className="font-semibold text-sm">{device.name}</h3>
                        <Badge
                          variant={
                            device.status === 'critical'
                              ? 'destructive'
                              : device.status === 'warning'
                              ? 'secondary'
                              : 'default'
                          }
                        >
                          {device.status === 'normal' && 'Normal'}
                          {device.status === 'warning' && 'Advertencia'}
                          {device.status === 'critical' && 'Crítico'}
                          {device.status === 'offline' && 'Desconectado'}
                        </Badge>
                      </div>

                      <p className="text-xs text-gray-600">{device.location.address}</p>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                        <div className="flex items-center gap-1">
                          <Activity className="w-3 h-3 text-gray-500" />
                          <span className="text-xs">Nivel: {device.currentLevel}%</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Battery className="w-3 h-3 text-gray-500" />
                          <span className="text-xs">{device.batteryLevel}%</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Signal className="w-3 h-3 text-gray-500" />
                          <span className="text-xs">{device.signalStrength}%</span>
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(device.lastUpdate).toLocaleTimeString('es-ES', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>

                      {onDeviceView && (
                        <Button 
                          size="sm" 
                          className="w-full mt-2"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeviceView(device.id);
                          }}
                        >
                          <Eye className="w-3 h-3 mr-1" />
                          Ver Detalles
                        </Button>
                      )}
                    </div>
                  </Card>
                )}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-3 space-y-2">
          <p className="text-xs font-semibold text-gray-700">Estado de dispositivos</p>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-xs">Normal (&lt; 70%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <span className="text-xs">Advertencia (70-89%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <span className="text-xs">Crítico (≥ 90%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gray-400" />
              <span className="text-xs">Desconectado</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}