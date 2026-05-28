import React, { useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Circle, Popup } from 'react-leaflet';
import L, { LatLngExpression } from 'leaflet';
import { Device, Region } from '@/types';
import { MapPin, Activity, Battery, Signal, Eye } from 'lucide-react';
import { Card } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';

// Fix for default marker icon in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Create custom colored markers
const createCustomIcon = (status: string) => {
  const colorMap: Record<string, string> = {
    normal: '#10b981',
    warning: '#f59e0b',
    critical: '#ef4444',
    offline: '#9ca3af',
  };

  const color = colorMap[status] || '#9ca3af';

  const svgIcon = `
    <svg width="25" height="41" viewBox="0 0 25 41" xmlns="http://www.w3.org/2000/svg">
      <path d="M12.5 0C5.6 0 0 5.6 0 12.5c0 8.9 12.5 28.5 12.5 28.5S25 21.4 25 12.5C25 5.6 19.4 0 12.5 0z" 
            fill="${color}" stroke="white" stroke-width="2"/>
      <circle cx="12.5" cy="12.5" r="6" fill="white" opacity="0.9"/>
    </svg>
  `;

  return L.divIcon({
    html: svgIcon,
    className: 'custom-marker',
    iconSize: [25, 41],
    iconAnchor: [12.5, 41],
    popupAnchor: [0, -41],
  });
};

interface DeviceMapLeafletProps {
  devices: Device[];
  regions?: Region[];
  selectedDeviceId?: string;
  onDeviceSelect: (deviceId: string) => void;
  onDeviceView?: (deviceId: string) => void;
  showRegionFilter?: boolean;
}

export function DeviceMapLeaflet({ 
  devices, 
  regions,
  selectedDeviceId, 
  onDeviceSelect,
  onDeviceView,
  showRegionFilter = false
}: DeviceMapLeafletProps) {
  const [regionFilter, setRegionFilter] = React.useState<string>('all');

  const filteredDevices = regionFilter === 'all' 
    ? devices 
    : devices.filter(d => d.regionId === regionFilter);

  const validDevices = filteredDevices.filter((d) => typeof d.location.lat === "number" && typeof d.location.lng === "number");

  // Calculate map center based on devices or regions
  const mapCenter: LatLngExpression = useMemo(() => {
    if (validDevices.length > 0) {
      const avgLat = validDevices.reduce((sum, d) => sum + d.location.lat, 0) / validDevices.length;
      const avgLng = validDevices.reduce((sum, d) => sum + d.location.lng, 0) / validDevices.length;
      return [avgLat, avgLng];
    }
    // Default to Amazon region
    return [-3.4653, -62.2159];
  }, [validDevices]);

  // Get region for each device
  const getRegionForDevice = (deviceId: string) => {
    const device = devices.find(d => d.id === deviceId);
    if (!device?.regionId || !regions) return null;
    return regions.find(r => r.id === device.regionId);
  };

  // Get devices within a region
  const getDevicesInRegion = (regionId: string) => {
    return validDevices.filter(d => d.regionId === regionId);
  };

  // Filter regions that have devices
  const regionsWithDevices = useMemo(() => {
    if (!regions) return [];
    return regions.filter(region => {
      const devicesInRegion = getDevicesInRegion(region.id);
      return devicesInRegion.length > 0 && region.center;
    });
  }, [regions, validDevices]);

  return (
    <div className="space-y-4">
      {showRegionFilter && regions && (
        <div className="flex justify-end">
          <Select value={regionFilter} onValueChange={setRegionFilter}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Seleccionar región" />
            </SelectTrigger>
            <SelectContent className="z-[400]">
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

      <div className="relative w-full h-full min-h-[500px] rounded-lg overflow-hidden border-2 border-gray-200">
        <MapContainer
          center={mapCenter}
          zoom={6}
          style={{ height: '100%', width: '100%', minHeight: '500px' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Draw region circles */}
          {regionsWithDevices.map((region) => {
            if (!region.center) return null;
            return (
              <Circle
                key={`region-${region.id}`}
                center={[region.center.lat, region.center.lng]}
                radius={region.radius || 5000}
                pathOptions={{
                  fillColor: '#3b82f6',
                  fillOpacity: 0.1,
                  color: '#3b82f6',
                  weight: 2,
                  dashArray: '5, 5',
                }}
              >
                <Popup>
                  <div className="p-2">
                    <h3 className="font-semibold text-sm">{region.name}</h3>
                    {region.description && (
                      <p className="text-xs text-gray-600 mt-1">{region.description}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-2">
                      Radio: {((region.radius || 5000) / 1000).toFixed(1)} km
                    </p>
                  </div>
                </Popup>
              </Circle>
            );
          })}

          {/* Device markers */}
          {validDevices.map((device) => {
            const isSelected = selectedDeviceId === device.id;
            
            return (
              <Marker
                key={device.id}
                position={[device.location.lat, device.location.lng]}
                icon={createCustomIcon(device.status)}
                eventHandlers={{
                  click: () => onDeviceSelect(device.id),
                }}
              >
                <Popup>
                  <div className="p-1 min-w-[240px]">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-sm">{device.name}</h3>
                      <Badge
                        variant={
                          device.status === 'critical'
                            ? 'destructive'
                            : device.status === 'warning'
                            ? 'secondary'
                            : 'default'
                        }
                        className="ml-2"
                      >
                        {device.status === 'normal' && 'Normal'}
                        {device.status === 'warning' && 'Advertencia'}
                        {device.status === 'critical' && 'Crítico'}
                        {device.status === 'offline' && 'Desconectado'}
                      </Badge>
                    </div>

                    <p className="text-xs text-gray-600 mb-3">{device.location.address}</p>

                    <div className="grid grid-cols-2 gap-2 pb-2 border-t pt-2">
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
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-3 space-y-2 z-[1000]">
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
