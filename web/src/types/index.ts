export type DeviceStatus = 'normal' | 'warning' | 'critical' | 'offline';

export type UserRole = 'admin' | 'operator';

export interface Region {
  id: string;
  name: string;
  description?: string;
  center?: {
    lat: number;
    lng: number;
  };
  radius?: number; // Coverage radius in meters
  deviceCount?: number;
  //operatorCount?: number;
  createdAt: Date;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  //regionId?: string;
  assignedDeviceIds?: string[];
  lastLogin?: Date;
  createdAt?: Date;
  profile_picture?: string;
}

export interface Device {
  id: string;
  /** MySQL `devices.id` for API params */
  dbId?: number;
  name: string;
  regionId?: string;
  operatorId?: string;
  location: {
    lat: number | null;
    lng: number | null;
    address: string;
  };
  currentLevel: number; // Percentage 0-100
  status: DeviceStatus;
  lastUpdate: Date;
  batteryLevel: number;
  signalStrength: number;
  calibrationDate: Date;
  thresholds: {
    warning: number;
    critical: number;
  };
  token?: string;
  linkedPhone?: string;
  isActive: boolean;
}

export interface Reading {
  id: string;
  deviceId: string;
  level: number;
  timestamp: Date;
  temperature?: number;
  quality: 'good' | 'fair' | 'poor';
}

export interface Alert {
  id: string;
  deviceId: string;
  deviceName: string;
  regionId?: string;
  regionName?: string;
  type: 'warning' | 'critical' | 'offline';
  level: number;
  message: string;
  timestamp: Date;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  read?: boolean;
  soundEnabled?: boolean; // Individual sound control for each alert
}

export interface Event {
  id: string;
  deviceId: string;
  deviceName: string;
  type: 'level_change' | 'threshold_exceeded' | 'calibration' | 'device_offline' | 'device_online';
  description: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface SystemSettings {
  defaultThresholds: {
    warning: number;
    critical: number;
  };
  tokenExpiration: number; // in days
}