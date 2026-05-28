import React, { useState } from 'react';
import { User, /*Region,*/ Device } from '@/types';
import { Card, CardContent, CardHeader } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/app/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Badge } from '@/app/components/ui/badge';
import { Plus, Search, Edit, Trash2, KeyRound, Eye, EyeOff, Copy, RefreshCw, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
//import { APP_BASE_URL } from '@/utils/config';

type ResetPasswordResponse = {
  temporaryPassword?: string;
};

interface UsersPanelProps {
  users: User[];
  //regions: Region[];
  devices: Device[];
  onAddUser: (user: Omit<User, 'id' | 'lastLogin'> & { password?: string }) => Promise<void>;
  onEditUser: (id: string, user: Partial<User>) => Promise<void>;
  onDeleteUser: (id: string) => Promise<void>;
  onResetPassword: (id: string) => Promise<ResetPasswordResponse>;
}

export function UsersPanel({ users, /*regions,*/ devices, onAddUser, onEditUser, onDeleteUser, onResetPassword }: UsersPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [resetPasswordInfo, setResetPasswordInfo] = useState<string | null>(null);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'operator' as 'admin' | 'operator',
    password: '',
    //autoGenerate: false,
    //regionId: '',
    assignedDeviceIds: [] as string[],
  });

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);

  // const availableDevices = formData.regionId 
  //   ? devices.filter(d => d.regionId === formData.regionId)
  //   : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const userData = {
      name: formData.name,
      email: formData.email,
      role: formData.role,
      //profile_picture:
        //formData.role === 'admin'
          //? `${APP_BASE_URL}/admin.png`
          //? '/admin.png'
          //: `${APP_BASE_URL}/operator.png`,
          //: '/operator.png',
      ...(formData.password ? { password: formData.password } : {}),
      ...(formData.role === 'operator' && {
        //regionId: formData.regionId && formData.regionId !== 'unassigned' ? formData.regionId : undefined,
        assignedDeviceIds: formData.assignedDeviceIds.length > 0 ? formData.assignedDeviceIds : undefined,
      }),
    };

    try {
      if (editingUser) {
        await onEditUser(editingUser.id, userData);
        toast.success('Usuario actualizado correctamente');
      } else {
        await onAddUser(userData);
        toast.success('Usuario creado correctamente');
      }
      resetForm();
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo guardar el usuario');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      role: 'operator',
      password: '',
      //autoGenerate: true,
      //regionId: '',
      assignedDeviceIds: [],
    });
    setIsAddDialogOpen(false);
    setEditingUser(null);
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      role: user.role,
      password: '',
      //autoGenerate: true,
      //regionId: user.regionId || '',
      assignedDeviceIds: user.assignedDeviceIds || [],
    });
    setIsAddDialogOpen(true);
  };

  // const handleDeviceToggle = (deviceId: string) => {
  //   setFormData(prev => ({
  //     ...prev,
  //     assignedDeviceIds: prev.assignedDeviceIds.includes(deviceId)
  //       ? prev.assignedDeviceIds.filter(id => id !== deviceId)
  //       : [...prev.assignedDeviceIds, deviceId],
  //   }));
  // };

  const copyToClipboard = (text: string, message: string) => {
    navigator.clipboard.writeText(text);
    toast.success(
      //"Copiado al portapapeles"
message
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Administración de Usuarios</h2>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditingUser(null)}>
              <Plus className="w-4 h-4 mr-2" />
              Crear Usuario
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingUser ? 'Editar Usuario' : 'Crear Usuario'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Nombre *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Nombre completo"
                  required
                />
              </div>
              <div>
                <Label htmlFor="email">Correo Electrónico *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="usuario@ejemplo.com"
                  required
                />
              </div>
              <div>
                <Label htmlFor="role">Rol *</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value: 'admin' | 'operator') => 
                    setFormData({ ...formData, role: value, /*regionId: '',*/ assignedDeviceIds: [] })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Administrador</SelectItem>
                    <SelectItem value="operator">Operador</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {!editingUser && (
              <div>
                <Label htmlFor="password">Contraseña *</Label>

                {/* Input */}
                <div className="relative mt-1">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        password: e.target.value,
                        //autoGenerate: false,
                      })
                    }
                    placeholder="Ingrese una contraseña"
                    required
                    className="pr-10"
                  />

                  {/* Eye toggle */}
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                  >
                    {/* {showPassword ? "Ocultar" : "Ver"} */}
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Actions BELOW input */}
                <div className="flex gap-2 mt-2">
                  {/* Generate */}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const generated =
                        Math.random().toString(36).slice(-8) +
                        Math.random().toString(36).slice(-4).toUpperCase();

                      setFormData({
                        ...formData,
                        password: generated,
                        //autoGenerate: true,
                      });
                    }}
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Generar
                  </Button>

                  {/* Copy */}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(formData.password,"Copiado al portapapeles")}
                    disabled={!formData.password}
                  >
                    <Copy className="w-4 h-4 mr-1" />
                    Copiar
                  </Button>
                </div>
              </div>
              )}
              {editingUser && (
                <div className="text-sm text-gray-500">
                  🔒 La contraseña no se muestra por seguridad.
                  <br />
                  <span className="inline-flex items-center gap-1">
                    Usa “Restablecer contraseña”
                    <KeyRound className="w-4 h-4 text-blue-600" />
                    si deseas cambiarla.
                  </span>
                </div>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingUser ? 'Actualizar' : 'Guardar'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar usuarios..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los roles</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
                <SelectItem value="operator">Operador</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Correo</TableHead>
                <TableHead>Rol</TableHead>
                {/* <TableHead>Región</TableHead> */}
                <TableHead>Dispositivos</TableHead>
                <TableHead>Fecha de Registro</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-gray-500">
                    No se encontraron usuarios
                  </TableCell>
                </TableRow>
              ) : (
                paginatedUsers.map((user) => {
                  //const userRegion = regions.find(r => r.id === user.regionId);
                  return (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {/* <UserIcon className="w-4 h-4 text-gray-500" /> */}
                          <img
                          src={user.profile_picture || (user.role === "admin" ? "/admin.png" : "/operator.png")}
                          alt={user.name}
                          className="w-6 h-6 rounded-full object-cover border"
                          />
                          {user.name}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{user.email}</TableCell>
                      <TableCell>
                        <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                          {user.role === 'admin' ? 'Administrador' : 'Operador'}
                        </Badge>
                      </TableCell>
                      {/* <TableCell className="text-sm">
                        {user.role === 'operator' ? (userRegion?.name || 'Sin asignar') : '-'}
                      </TableCell> */}
                      <TableCell> 
                        <Badge variant="outline">
                          {user.role === 'operator'
                            ? (user.assignedDeviceIds?.length || 0)
                            : (devices.length || 0)}
                        </Badge>                                                  
                      </TableCell>
                      <TableCell className="text-sm">
                        {user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-ES') : 'Nunca'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(user)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              try {
                                const result = await onResetPassword(user.id);
                                if (result?.temporaryPassword) {
                                  setResetPasswordInfo(result.temporaryPassword);
                                  setIsResetDialogOpen(true);
                                  return;
                                }
                              } catch (error: any) {
                                toast.error(error?.message || 'No se pudo restablecer la contraseña');
                              }
                            }}
                          >
                            <KeyRound className="w-4 h-4 text-blue-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              try {
                                await onDeleteUser(user.id);
                                toast.success('Usuario eliminado');
                              } catch (error: any) {
                                toast.error(error?.message || 'No se pudo eliminar el usuario');
                              }
                            }}
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          <Dialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Contraseña restablecida</DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <h3 className="font-semibold text-green-900">
                      Nueva contraseña generada
                    </h3>
                  </div>

                  <p className="text-sm text-green-800 mb-3">
                    Guarda esta contraseña de forma segura. No se volverá a
                    mostrar.
                  </p>

                  <div className="bg-white rounded p-3 flex items-center justify-between">
                    <code className="text-sm font-mono break-all">
                      {resetPasswordInfo}
                    </code>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(resetPasswordInfo || "", "Contraseña copiada al portapapeles")}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>

                  <p className="text-xs text-gray-600 mt-3">
                    * Contraseña de recuperación. Por seguridad, cambiarla al iniciar sesión.
                  </p>
                </div>

                <DialogFooter>
                  <Button onClick={() => setIsResetDialogOpen(false)}>
                    Cerrar
                  </Button>
                </DialogFooter>
              </div>
            </DialogContent>
          </Dialog>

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
    </div>
  );
}