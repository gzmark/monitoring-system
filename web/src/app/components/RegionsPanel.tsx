import React, { useState } from 'react';
import { Region } from '@/types';
import { Card, CardContent, CardHeader } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/app/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/app/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Badge } from '@/app/components/ui/badge';
import { Plus, Search, Edit, Trash2, MapPin, Map as MapIcon } from 'lucide-react';
import { toast } from 'sonner';
import { RegionMapSelector } from '@/app/components/RegionMapSelector';

interface RegionsPanelProps {
  regions: Region[];
  onAddRegion: (region: Omit<Region, 'id' | 'createdAt' | 'deviceCount' | 'operatorCount'>) => Promise<void>;
  onEditRegion: (id: string, region: Partial<Region>) => Promise<void>;
  onDeleteRegion: (id: string) => Promise<void>;
}

export function RegionsPanel({ regions, onAddRegion, onEditRegion, onDeleteRegion }: RegionsPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingRegion, setEditingRegion] = useState<Region | null>(null);
  const [deletingRegion, setDeletingRegion] = useState<Region | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // View state: "form" or "map"
  const [view, setView] = useState<'form' | 'map'>('form');

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    lat: '',
    lng: '',
    radius: '5000',
  });

  const filteredRegions = regions.filter(region =>
    region.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const paginatedRegions = filteredRegions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredRegions.length / itemsPerPage);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const regionData = {
      name: formData.name,
      description: formData.description || undefined,
      center: formData.lat && formData.lng ? {
        lat: parseFloat(formData.lat),
        lng: parseFloat(formData.lng),
      } : undefined,
      radius: formData.radius ? parseFloat(formData.radius) : undefined,
    };

    try {
      if (editingRegion) {
        await onEditRegion(editingRegion.id, regionData);
        toast.success('Región actualizada correctamente');
      } else {
        await onAddRegion(regionData);
        toast.success('Región creada correctamente');
      }
      resetForm();
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo guardar la región');
    }
  };

  const resetForm = () => {
    setFormData({ name: '', description: '', lat: '', lng: '', radius: '5000' });
    setIsAddDialogOpen(false);
    setEditingRegion(null);
    setView('form');
  };

  const handleEdit = (region: Region) => {
    setEditingRegion(region);
    setFormData({
      name: region.name,
      description: region.description || '',
      lat: region.center?.lat.toString() || '',
      lng: region.center?.lng.toString() || '',
      radius: region.radius?.toString() || '5000',
    });
    setIsAddDialogOpen(true);
  };

  const handleDelete = async () => {
    if (deletingRegion) {
      try {
        await onDeleteRegion(deletingRegion.id);
        toast.success('Región eliminada correctamente');
        setDeletingRegion(null);
      } catch (error: any) {
        toast.error(error?.message || 'No se pudo eliminar la región');
      }
    }
  };

  const handleOpenMap = () => {
    setView('map');
  };

  const handleMapSave = (data: { position: { lat: number; lng: number }; radius: number }) => {
    setFormData({
      ...formData,
      lat: data.position.lat.toString(),
      lng: data.position.lng.toString(),
      radius: data.radius.toString(),
    });
    setView('form');
    toast.success('Ubicación guardada en el formulario');
  };

  const handleMapCancel = () => {
    setView('form');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Gestión de Regiones</h2>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              setEditingRegion(null);
              setView('form');
            }}>
              <Plus className="w-4 h-4 mr-2" />
              Añadir Región
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingRegion ? 'Editar Región' : 'Crear Nueva Región'}</DialogTitle>
            </DialogHeader>

            {view === 'form' ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Nombre de la Región *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ej: Región Amazónica"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="description">Descripción (Opcional)</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Breve descripción de la región"
                    rows={3}
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Ubicación y Área de Cobertura</Label>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={handleOpenMap}
                    >
                      <MapIcon className="w-4 h-4 mr-2" />
                      Abrir Mapa
                    </Button>
                  </div>

                  {formData.lat && formData.lng && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                      <p className="text-sm text-green-800 font-medium mb-1">
                        <MapPin className="w-4 h-4 inline mr-1" />
                        Ubicación configurada
                      </p>
                      <div className="text-xs text-green-700 space-y-0.5">
                        <p>Lat: {parseFloat(formData.lat).toFixed(6)}, Lng: {parseFloat(formData.lng).toFixed(6)}</p>
                        <p>Radio: {(parseFloat(formData.radius) / 1000).toFixed(1)} km</p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="lat">Latitud (Opcional)</Label>
                      <Input
                        id="lat"
                        type="number"
                        step="any"
                        value={formData.lat}
                        onChange={(e) => setFormData({ ...formData, lat: e.target.value })}
                        placeholder="Ej: -3.4653"
                      />
                    </div>
                    <div>
                      <Label htmlFor="lng">Longitud (Opcional)</Label>
                      <Input
                        id="lng"
                        type="number"
                        step="any"
                        value={formData.lng}
                        onChange={(e) => setFormData({ ...formData, lng: e.target.value })}
                        placeholder="Ej: -62.2159"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="radius">Radio de Cobertura (metros)</Label>
                    <Input
                      id="radius"
                      type="number"
                      step="1000"
                      value={formData.radius}
                      onChange={(e) => setFormData({ ...formData, radius: e.target.value })}
                      placeholder="Ej: 5000"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Radio actual: {(parseFloat(formData.radius || '0') / 1000).toFixed(1)} km
                    </p>
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancelar
                  </Button>
                  <Button type="submit">
                    {editingRegion ? 'Actualizar' : 'Guardar'}
                  </Button>
                </DialogFooter>
              </form>
            ) : (
              <RegionMapSelector
                initialPosition={
                  formData.lat && formData.lng
                    ? { lat: parseFloat(formData.lat), lng: parseFloat(formData.lng) }
                    : undefined
                }
                initialRadius={parseFloat(formData.radius)}
                onSave={handleMapSave}
                onCancel={handleMapCancel}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar regiones..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Dispositivos</TableHead>
                {/* <TableHead>Operadores</TableHead> */}
                <TableHead>Fecha de Creación</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedRegions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-gray-500">
                    No se encontraron regiones
                  </TableCell>
                </TableRow>
              ) : (
                paginatedRegions.map((region) => (
                  <TableRow key={region.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-blue-600" />
                        {region.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {region.description || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{region.deviceCount || 0}</Badge>
                    </TableCell>
                    {/* <TableCell>
                      <Badge variant="secondary">{region.operatorCount || 0}</Badge>
                    </TableCell> */}
                    <TableCell className="text-sm">
                      {new Date(region.createdAt).toLocaleDateString('es-ES')}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(region)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingRegion(region)}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-4">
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

      <AlertDialog open={!!deletingRegion} onOpenChange={() => setDeletingRegion(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar región?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará la región "{deletingRegion?.name}". 
              Los dispositivos y operadores asociados aparecerán como sin asignar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
