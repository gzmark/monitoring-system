import React, { useState } from 'react';
import { Device, Region, User } from '@/types';
import { Card, CardContent, CardHeader } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/app/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Badge } from '@/app/components/ui/badge';
import { DeviceCard } from '@/app/components/DeviceCard';
import { Plus, Search, Copy, CheckCircle, Check } from 'lucide-react';
import { toast } from 'sonner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/app/components/ui/table';

interface DevicesPanelProps {
  devices: Device[];
  regions: Region[];
  users: User[];
  currentUser: User;
  onDeviceSelect: (deviceId: string) => void;
  unregisteredDevices?: Array<{ device_uid: string; label: string; warning_level: number; critical_level: number }>;
  onRegisterDevice?: (deviceUid: string) => Promise<{ id: string; token?: string } | void>;
  onEditDevice?: (id: string, device: Partial<Device>) => void;
  onDeleteDevice?: (id: string) => void;
}

export function DevicesPanel({ 
  devices, 
  regions, 
  users,
  currentUser,
  onDeviceSelect,
  unregisteredDevices = [],
  onRegisterDevice,
  onEditDevice,
  onDeleteDevice
}: DevicesPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [operatorFilter, setOperatorFilter] = useState<string>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedDeviceToRegister, setSelectedDeviceToRegister] = useState<string | null>(null);
  const [newDeviceInfo, setNewDeviceInfo] = useState<{ id: string; token?: string } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  const isAdmin = currentUser.role === 'admin';

  // Filter devices based on user role
  let filteredDevices = devices;
  
  if (!isAdmin) {
    // Operators only see their assigned devices with region filter
    filteredDevices = devices.filter(d => 
      currentUser.assignedDeviceIds?.includes(d.id)
    );
  }

  filteredDevices = filteredDevices.filter(device => {
    const matchesSearch = device.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         device.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRegion = regionFilter === 'all' || device.regionId === regionFilter;
    const matchesStatus = statusFilter === 'all' || device.status === statusFilter;
    const matchesOperator = operatorFilter === 'all' || 
                           (operatorFilter === 'none' && !device.operatorId) ||
                           device.operatorId === operatorFilter;
    return matchesSearch && matchesRegion && matchesStatus && matchesOperator;
  });

  const paginatedDevices = filteredDevices.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredDevices.length / itemsPerPage);

  const handleRegisterDevice = async (deviceId: string) => {
    setSelectedDeviceToRegister(deviceId);
    if (!onRegisterDevice) return;
    try {
      const result = await onRegisterDevice(deviceId);
      if (result) setNewDeviceInfo(result);
      toast.success('Dispositivo registrado exitosamente');
    } catch (error: any) {
      setSelectedDeviceToRegister(null);
      toast.error(error?.message || 'No se pudo registrar el dispositivo');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado al portapapeles');
  };

  const handleCloseAddDialog = () => {
    setIsAddDialogOpen(false);
    setSelectedDeviceToRegister(null);
    setNewDeviceInfo(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">
          {isAdmin ? 'Gestión de Dispositivos' : 'Mis Dispositivos'}
        </h2>
        {isAdmin && onRegisterDevice && (
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Añadir Dispositivo
              </Button>
            </DialogTrigger>
            <DialogContent className="min-w-2xl">
              <DialogHeader>
                <DialogTitle>Registrar Nuevo Dispositivo</DialogTitle>
                <DialogDescription>
                  Seleccione un dispositivo de la lista para registrarlo en el sistema
                </DialogDescription>
              </DialogHeader>
              
              {!newDeviceInfo ? (
                <div className="space-y-4">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ESP32 ID</TableHead>
                        <TableHead>Nombre</TableHead>
                        <TableHead>Umbral Advertencia</TableHead>
                        <TableHead>Umbral Crítico</TableHead>
                        <TableHead className="text-center">Acción</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {unregisteredDevices.map((device) => (
                        <TableRow key={device.device_uid}>
                          <TableCell className="font-mono text-sm">{device.device_uid}</TableCell>
                          <TableCell>{device.label}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{device.warning_level}%</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{device.critical_level}%</Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              onClick={() => handleRegisterDevice(device.device_uid)}
                              disabled={selectedDeviceToRegister === device.device_uid}
                            >
                              {selectedDeviceToRegister === device.device_uid ? (
                                <>
                                  <Check className="w-4 h-4 mr-2" />
                                  Registrado
                                </>
                              ) : (
                                'Registrar'
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <h3 className="font-semibold text-green-900">Dispositivo Registrado Exitosamente</h3>
                    </div>
                    <p className="text-sm text-green-800 mb-4">
                      El dispositivo ha sido registrado en el sistema. Guarde la siguiente información de forma segura:
                    </p>
                    <div className="space-y-3">
                      <div className="bg-white rounded p-3">
                        <Label className="text-xs text-gray-600">ID del Dispositivo</Label>
                        <div className="flex items-center justify-between mt-1">
                          <code className="text-sm font-mono">{newDeviceInfo.id}</code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(newDeviceInfo.id)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="bg-white rounded p-3">
                        <Label className="text-xs text-gray-600">Token de Autenticación</Label>
                        <div className="flex items-center justify-between mt-1">
                          <code className="text-sm font-mono break-all">{newDeviceInfo.token || '-'}</code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(newDeviceInfo.token || "")}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 mt-3">
                      * Este token solo se muestra una vez. Asegúrese de guardarlo antes de cerrar esta ventana.
                    </p>
                  </div>
                  <DialogFooter>
                    <Button onClick={handleCloseAddDialog}>
                      Cerrar
                    </Button>
                  </DialogFooter>
                </div>
              )}
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar dispositivos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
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
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="warning">Advertencia</SelectItem>
                <SelectItem value="critical">Crítico</SelectItem>
                <SelectItem value="offline">Desconectado</SelectItem>
              </SelectContent>
            </Select>
            {isAdmin && (
              <Select value={operatorFilter} onValueChange={setOperatorFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Operador" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los dispositivos</SelectItem>
                  <SelectItem value="none">Sin asignar</SelectItem>
                  {users.filter(u => u.role === 'operator').map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedDevices.map(device => {
              const operator = users.find(u => u.id === device.operatorId);
              return (
                <div key={device.id} className="relative">
                  <DeviceCard 
                    device={device} 
                    regions={regions}
                    onClick={() => onDeviceSelect(device.id)}
                    showOperator={isAdmin}
                    operatorName={operator?.name}
                  />
                </div>
              );
            })}
          </div>

          {filteredDevices.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No se encontraron dispositivos
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Anterior
              </Button>
              <span className="text-sm text-gray-600">
                Página {currentPage} de {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Siguiente
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
