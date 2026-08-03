export type VehicleStatus = 'active' | 'inactive' | 'in_repair' | 'stopped';

export interface GeoPosition {
  lat: number;
  lng: number;
}

export interface Vehicle {
  id: number;
  vehicleCode: string;
  plateNumber: string;
  organization: string;
  vehicleType: string;
  vehicleUsage: string;
  status: VehicleStatus;
  gpsSimNumber: string;
  position: GeoPosition;
  lastUpdate: string;
}

export interface CreateVehicleRequest {
  vehicleCode: string;
  plateNumber: string;
  organization: string;
  vehicleType: string;
  vehicleUsage: string;
  status: VehicleStatus;
  gpsSimNumber?: string;
  position: GeoPosition;
}

export interface UpdateVehicleRequest {
  vehicleCode?: string;
  plateNumber?: string;
  organization?: string;
  vehicleType?: string;
  vehicleUsage?: string;
  status?: VehicleStatus;
  gpsSimNumber?: string;
  position?: GeoPosition;
}

export interface VehiclesQueryParams {
  search?: string;
  vehicleCode?: string;
  organization?: string;
  status?: VehicleStatus | VehicleStatus[];
  sort?: 'vehicleCode' | 'organization' | 'status' | 'lastUpdate';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface Organization {
  id: number;
  name: string;
}

export interface VehiclesListResult {
  vehicles: Vehicle[];
  total: number;
}
