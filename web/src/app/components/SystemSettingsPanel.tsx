import React, { useState } from 'react';
import { SystemSettings } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Settings, Save } from 'lucide-react';
import { toast } from 'sonner';

interface SystemSettingsPanelProps {
  settings: SystemSettings;
  onSave: (settings: SystemSettings) => void;
}

export function SystemSettingsPanel({ settings, onSave }: SystemSettingsPanelProps) {
  const [formData, setFormData] = useState(settings);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    toast.success('Configuración guardada correctamente');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-8 h-8 text-blue-600" />
        <h2 className="text-2xl font-semibold">Configuración del Sistema</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Umbrales Globales Predeterminados</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <Label htmlFor="warning">Nivel de Advertencia Predeterminado (%)</Label>
                <Input
                  id="warning"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.defaultThresholds.warning}
                  onChange={(e) => setFormData({
                    ...formData,
                    defaultThresholds: {
                      ...formData.defaultThresholds,
                      warning: parseInt(e.target.value),
                    }
                  })}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Este valor se aplicará a nuevos dispositivos por defecto
                </p>
              </div>
              <div>
                <Label htmlFor="critical">Nivel Crítico Predeterminado (%)</Label>
                <Input
                  id="critical"
                  type="number"
                  min="0"
                  max="100"
                  value={formData.defaultThresholds.critical}
                  onChange={(e) => setFormData({
                    ...formData,
                    defaultThresholds: {
                      ...formData.defaultThresholds,
                      critical: parseInt(e.target.value),
                    }
                  })}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Este valor se aplicará a nuevos dispositivos por defecto
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Configuración de Seguridad</CardTitle>
          </CardHeader>
          <CardContent>
            <div>
              <Label htmlFor="tokenExpiration">Duración de Expiración del Token (días)</Label>
              <Input
                id="tokenExpiration"
                type="number"
                min="1"
                max="3650"
                value={formData.tokenExpiration}
                onChange={(e) => setFormData({
                  ...formData,
                  tokenExpiration: parseInt(e.target.value),
                })}
                className="max-w-xs"
              />
              <p className="text-xs text-gray-500 mt-1">
                Tiempo en días antes de que los tokens de dispositivos expiren
              </p>
            </div>
          </CardContent>
        </Card>

        {/* <div className="flex justify-end">
          <Button type="submit" size="lg">
            <Save className="w-4 h-4 mr-2" />
            Guardar Configuración
          </Button>
        </div> */}
      </form>
    </div>
  );
}
