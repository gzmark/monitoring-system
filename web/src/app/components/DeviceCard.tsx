import React, { useState } from 'react';
import { Device } from '@/types';
import { Card, CardContent } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { getDeviceStatusColor, getLevelColor } from '@/utils/status';
import { LiquidLevelIndicator } from '@/app/components/LiquidLevelIndicator';
import { MapPin, Activity, Clock, TrendingUp, TrendingDown, Minus, User } from 'lucide-react';

interface DeviceCardProps {
  device: Device;
  regions?: any[];
  onClick: () => void;
  showOperator?: boolean;
  operatorName?: string;
}

export function DeviceCard({ device, regions = [], onClick, showOperator, operatorName }: DeviceCardProps) {
  // Simple trend calculation (mock)
  const trend = device.currentLevel > 70 ? 'up' : device.currentLevel < 40 ? 'down' : 'stable';

  const getTrendIcon = () => {
    if (trend === 'up') return <TrendingUp className="w-3 h-3" />;
    if (trend === 'down') return <TrendingDown className="w-3 h-3" />;
    return <Minus className="w-3 h-3" />;
  };

  const getStatusLabel = () => {
    switch (device.status) {
      case 'normal': return 'Normal';
      case 'warning': return 'Advertencia';
      case 'critical': return 'Crítico';
      case 'offline': return 'Desconectado';
      default: return 'Desconocido';
    }
  };

  const getTimeSinceUpdate = () => {
    const now = Date.now();
    const lastUpdate = new Date(device.lastUpdate).getTime();
    const diffMinutes = Math.floor((now - lastUpdate) / (1000 * 60));

    if (diffMinutes < 1) return 'Hace unos segundos';
    if (diffMinutes === 1) return 'Hace 1 minuto';
    if (diffMinutes < 60) return `Hace ${diffMinutes} minutos`;
    
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours === 1) return 'Hace 1 hora';
    return `Hace ${diffHours} horas`;
  };

  const region = regions.find((r) => r.id === device.regionId);

  return (
    <Card 
      className="cursor-pointer hover:shadow-lg transition-shadow border-2 relative overflow-hidden"
      onClick={onClick}
    >
      {/* Status indicator bar */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${getDeviceStatusColor(device.status)}`} />

      <CardContent className="pt-6">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-semibold text-lg">{device.name}</h3>
              <p className="text-xs text-gray-600 flex items-center gap-1 mt-1">
                <MapPin className="w-3 h-3" />
                {region?.name || device.location.address}
              </p>
            </div>
            <Badge
              variant={
                device.status === 'critical'
                  ? 'destructive'
                  : device.status === 'warning'
                  ? 'secondary'
                  : 'default'
              }
            >
              {getStatusLabel()}
            </Badge>
          </div>

          {/* Level Indicator */}
          <div className="flex items-center justify-center py-2">
            <LiquidLevelIndicator level={device.currentLevel} size="sm" showPercentage={false} />
          </div>

          {/* Level Percentage */}
          <div className="text-center">
            <p className="text-3xl font-semibold" style={{ color: getLevelColor(device.currentLevel) }}>
              {device.currentLevel}%
            </p>
            <div className="flex items-center justify-center gap-1 text-xs text-gray-600 mt-1">
              {getTrendIcon()}
              <span>
                {trend === 'up' && 'Nivel en aumento'}
                {trend === 'down' && 'Nivel en descenso'}
                {trend === 'stable' && 'Nivel estable'}
              </span>
            </div>
          </div>

          {/* Footer Info */}
          <div className="pt-3 border-t space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-600">ID:</span>
              <span className="font-mono">{device.id}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-600 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Actualización:
              </span>
              <span>{getTimeSinceUpdate()}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-600 flex items-center gap-1">
                <Activity className="w-3 h-3" />
                Umbrales:
              </span>
              <span>
                ⚠️ {device.thresholds.warning}% • 🚨 {device.thresholds.critical}%
              </span>
            </div>
            {showOperator && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600 flex items-center gap-1">
                  <User className="w-3 h-3" />
                  Operador:
                </span>
                <span>{operatorName || 'Sin asignar'}</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}