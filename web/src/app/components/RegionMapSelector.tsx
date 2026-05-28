import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from 'react-leaflet';
import { LatLng } from 'leaflet';
import L from 'leaflet';
import { Button } from '@/app/components/ui/button';
import { Label } from '@/app/components/ui/label';
import { Slider } from '@/app/components/ui/slider';
import { MapPin } from 'lucide-react';

// Fix for default marker icon in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface LocationMarkerProps {
  position: LatLng | null;
  setPosition: (position: LatLng) => void;
}

function LocationMarker({ position, setPosition }: LocationMarkerProps) {
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
  });

  return position ? (
    <Marker
      position={position}
      draggable
      eventHandlers={{
        dragend: (e) => {
          const marker = e.target;
          const newPos = marker.getLatLng();
          setPosition(newPos);
        },
      }}
    />
  ) : null;
}

interface RegionMapSelectorProps {
  initialPosition?: { lat: number; lng: number };
  initialRadius?: number;
  onSave: (data: { position: { lat: number; lng: number }; radius: number }) => void;
  onCancel: () => void;
}

export function RegionMapSelector({
  initialPosition,
  initialRadius = 5000,
  onSave,
  onCancel,
}: RegionMapSelectorProps) {
  const [position, setPosition] = useState<LatLng | null>(
    initialPosition ? new LatLng(initialPosition.lat, initialPosition.lng) : null
  );
  const [radius, setRadius] = useState(initialRadius);

  const handleSave = () => {
    if (!position) {
      alert('Por favor seleccione un punto en el mapa');
      return;
    }
    onSave({
      position: { lat: position.lat, lng: position.lng },
      radius,
    });
  };

  const defaultCenter: [number, number] = initialPosition
    ? [initialPosition.lat, initialPosition.lng]
    : [-3.4653, -62.2159]; // Default: Amazon region

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 p-3 rounded-lg">
        <p className="text-sm text-blue-900">
          <MapPin className="w-4 h-4 inline mr-1" />
          Haz clic en el mapa para seleccionar el centro de la región. Arrastra el marcador para ajustar la posición.
        </p>
      </div>

      <div className="rounded-lg overflow-hidden border-2 border-gray-200">
        <MapContainer
          center={defaultCenter}
          zoom={6}
          style={{ height: '400px', width: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <LocationMarker position={position} setPosition={setPosition} />

          {position && (
            <Circle
              center={position}
              radius={radius}
              pathOptions={{
                fillColor: '#3b82f6',
                fillOpacity: 0.15,
                color: '#3b82f6',
                weight: 2,
              }}
            />
          )}
        </MapContainer>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="radius">Radio de cobertura: {(radius / 1000).toFixed(1)} km</Label>
          <span className="text-sm text-gray-500">{radius} metros</span>
        </div>
        <Slider
          id="radius"
          min={1000}
          max={50000}
          step={1000}
          value={[radius]}
          onValueChange={(value) => setRadius(value[0])}
          className="w-full"
        />
        <p className="text-xs text-gray-500">
          Ajusta el radio de cobertura de la región (1 km - 50 km)
        </p>
      </div>

      {position && (
        <div className="bg-gray-50 p-3 rounded-lg space-y-1">
          <p className="text-sm font-medium">Ubicación seleccionada:</p>
          <div className="text-xs text-gray-600 space-y-0.5">
            <p>Latitud: {position.lat.toFixed(6)}</p>
            <p>Longitud: {position.lng.toFixed(6)}</p>
            <p>Radio: {(radius / 1000).toFixed(1)} km</p>
          </div>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
          Cancelar
        </Button>
        <Button type="button" onClick={handleSave} className="flex-1">
          Guardar Ubicación
        </Button>
      </div>
    </div>
  );
}
