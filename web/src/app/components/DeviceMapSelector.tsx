import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from 'react-leaflet';
import { LatLng } from 'leaflet';
import L from 'leaflet';
import { Button } from '@/app/components/ui/button';
import { Label } from '@/app/components/ui/label';
import { MapPin } from 'lucide-react';
import { Region } from '@/types';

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

interface DeviceMapSelectorProps {
  initialPosition?: { lat: number; lng: number };
  selectedRegion?: Region;
  onSave: (data: { position: { lat: number; lng: number } }) => void;
  onCancel: () => void;
}

export function DeviceMapSelector({
  initialPosition,
  selectedRegion,
  onSave,
  onCancel,
}: DeviceMapSelectorProps) {
  const [position, setPosition] = useState<LatLng | null>(
    initialPosition ? new LatLng(initialPosition.lat, initialPosition.lng) : null
  );

  const handleSave = () => {
    if (!position) {
      alert('Por favor seleccione un punto en el mapa');
      return;
    }
    onSave({
      position: { lat: position.lat, lng: position.lng },
    });
  };

  // Determine map center: use selected region center, initial position, or default
  const defaultCenter: [number, number] = selectedRegion?.center
    ? [selectedRegion.center.lat, selectedRegion.center.lng]
    : initialPosition
    ? [initialPosition.lat, initialPosition.lng]
    : [-3.4653, -62.2159]; // Default: Amazon region

  // Determine zoom level based on whether we have a region
  const defaultZoom = selectedRegion ? 10 : 6;

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 p-3 rounded-lg">
        <p className="text-sm text-blue-900">
          <MapPin className="w-4 h-4 inline mr-1" />
          Haz clic en el mapa para seleccionar la ubicación del dispositivo. Arrastra el marcador para ajustar la posición.
        </p>
        {selectedRegion && (
          <p className="text-xs text-blue-800 mt-2">
            Mostrando región: <strong>{selectedRegion.name}</strong>
          </p>
        )}
      </div>

      <div className="rounded-lg overflow-hidden border-2 border-gray-200">
        <MapContainer
          center={defaultCenter}
          zoom={defaultZoom}
          style={{ height: '400px', width: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <LocationMarker position={position} setPosition={setPosition} />

          {/* Show region coverage circle if region is selected */}
          {selectedRegion?.center && selectedRegion.radius && (
            <Circle
              center={[selectedRegion.center.lat, selectedRegion.center.lng]}
              radius={selectedRegion.radius}
              pathOptions={{
                fillColor: '#3b82f6',
                fillOpacity: 0.05,
                color: '#3b82f6',
                weight: 1,
                dashArray: '5, 5',
              }}
            />
          )}
        </MapContainer>
      </div>

      {position && (
        <div className="bg-gray-50 p-3 rounded-lg space-y-1">
          <p className="text-sm font-medium">Ubicación seleccionada:</p>
          <div className="text-xs text-gray-600 space-y-0.5">
            <p>Latitud: {position.lat.toFixed(6)}</p>
            <p>Longitud: {position.lng.toFixed(6)}</p>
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
