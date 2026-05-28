import React, { useState } from 'react';
import { User } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Badge } from '@/app/components/ui/badge';
import { Switch } from '@/app/components/ui/switch';
import { Separator } from '@/app/components/ui/separator';
import { UserCircle, User as UserIcon, Mail, Shield, Lock, Save, Moon, Sun, LogOut, Camera } from 'lucide-react';
import { toast } from 'sonner';

interface UserProfilePageProps {
  user: User;
  onUpdateProfile: (updates: Partial<User>) => Promise<void>;
  onChangePassword: (oldPassword: string, newPassword: string) => Promise<void>;
  onLogout: () => void;
  onUploadProfilePicture: (file: File) => Promise<void>;
}

export function UserProfilePage({ user, onUpdateProfile, onChangePassword, onLogout, onUploadProfilePicture }: UserProfilePageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  
  const [profileData, setProfileData] = useState({
    name: user.name,
    email: user.email,
  });

  const [passwordData, setPasswordData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleSaveProfile = async () => {
    try {
      await onUpdateProfile(profileData);
      setIsEditing(false);
      toast.success('Perfil actualizado correctamente');
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo actualizar el perfil');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('Las contraseñas no coinciden');
      return;
    }

    if (passwordData.newPassword.length < 8) {
      toast.error('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    try {
      await onChangePassword(passwordData.oldPassword, passwordData.newPassword);
      setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setShowPasswordChange(false);
      toast.success('Contraseña cambiada correctamente');
    } catch (error: any) {
      toast.error(error?.message || 'No se pudo cambiar la contraseña');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <UserCircle className="w-8 h-8 text-blue-600" />
        <h2 className="text-2xl font-semibold">Mi Perfil</h2>
      </div>

      {/* Profile Information */}
      <Card>
        <CardHeader>
          <CardTitle>Información del Perfil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 mb-6">
            {/* <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center">
              <UserCircle className="w-12 h-12 text-blue-600" />
            </div> */}
            <div className="relative">
              <img
                src={
                  user.profile_picture ||
                  (user.role === "admin" ? "/admin.png" : "/operator.png")
                }
                alt={user.name}
                className="w-20 h-20 rounded-full object-cover border"
              />

              <label className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 cursor-pointer">
                <Camera className="w-4 h-4" />

                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];

                    if (!file) return;

                    try {
                      await onUploadProfilePicture(file);
                    } catch (error: any) {
                      toast.error(
                        error?.message || "No se pudo subir la imagen",
                      );
                    }
                  }}
                />
              </label>
            </div>
            <div>
              <h3 className="text-xl font-semibold">{user.name}</h3>
              <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className="mt-1">
                <Shield className="w-3 h-3 mr-1" />
                {user.role === 'admin' ? 'Administrador' : 'Operador'}
              </Badge>
            </div>
          </div>

          <Separator />

          <div className="space-y-4 mt-6">
            <div>
              <Label htmlFor="name">Nombre</Label>
              <div className="flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-gray-400" />
                <Input
                  id="name"
                  value={profileData.name}
                  onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                  disabled={!isEditing}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="email">Correo Electrónico</Label>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  value={profileData.email}
                  onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                  disabled={!isEditing}
                  className="flex-1"
                />
              </div>
            </div>

            {user.lastLogin && (
              <div>
                <Label>Último Inicio de Sesión</Label>
                <p className="text-sm text-gray-600 mt-1">
                  {new Date(user.lastLogin).toLocaleString('es-ES', {
                    dateStyle: 'long',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 mt-6">
            {isEditing ? (
              <>
                <Button variant="outline" onClick={() => {
                  setIsEditing(false);
                  setProfileData({ name: user.name, email: user.email });
                }}>
                  Cancelar
                </Button>
                <Button onClick={handleSaveProfile}>
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Cambios
                </Button>
              </>
            ) : (
              <Button onClick={() => setIsEditing(true)}>
                Editar Perfil
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Security Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Seguridad</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!showPasswordChange ? (
            <Button variant="outline" onClick={() => setShowPasswordChange(true)}>
              <Lock className="w-4 h-4 mr-2" />
              Cambiar Contraseña
            </Button>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <Label htmlFor="oldPassword">Contraseña Actual</Label>
                <Input
                  id="oldPassword"
                  type="password"
                  value={passwordData.oldPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, oldPassword: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="newPassword">Nueva Contraseña</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  required
                  minLength={8}
                />
                <p className="text-xs text-gray-500 mt-1">Mínimo 8 caracteres</p>
              </div>
              <div>
                <Label htmlFor="confirmPassword">Confirmar Nueva Contraseña</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => {
                  setShowPasswordChange(false);
                  setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
                }}>
                  Cancelar
                </Button>
                <Button type="submit">
                  Cambiar Contraseña
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Preferences */}
      {/* <Card>
        <CardHeader>
          <CardTitle>Preferencias</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              <div>
                <p className="font-medium">Modo Oscuro</p>
                <p className="text-sm text-gray-600">Activar tema oscuro</p>
              </div>
            </div>
            <Switch
              checked={darkMode}
              onCheckedChange={setDarkMode}
            />
          </div>
        </CardContent>
      </Card> */}

      {/* Logout */}
      <Card className="border-red-200">
        <CardContent className="pt-6">
          <Button variant="destructive" onClick={onLogout} className="w-full">
            <LogOut className="w-4 h-4 mr-2" />
            Cerrar Sesión
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
