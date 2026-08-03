import { MapMarker } from '../models/map-marker.model';

type VehicleIcon = Pick<MapMarker, 'iconUrl' | 'iconSize'>;

export const VEHICLE_ICONS: Record<string, VehicleIcon> = {
  ambulance: {
    iconUrl: '/assets/icons/map/ambulance.png',
    iconSize: [24, 24]
  },
  truck: {
    iconUrl: '/assets/icons/map/truck.png',
    iconSize: [24, 24]
  },
  van: {
    iconUrl: '/assets/icons/map/van.png',
    iconSize: [24, 24]
  },
  bus: {
    iconUrl: '/assets/icons/map/bus.png',
    iconSize: [24, 24]
  },
  car: {
    iconUrl: '/assets/icons/map/car.png',
    iconSize: [24, 24]
  }
};

export const VEHICLE_TYPE_ICON_KEYS: Record<string, keyof typeof VEHICLE_ICONS> = {
  'آمبولانس': 'ambulance',
  'کامیون': 'truck',
  'ون': 'van',
  'اتوبوس': 'bus',
  'سواری': 'car'
};

export function getVehicleIcon(vehicleType: string): VehicleIcon {
  return VEHICLE_ICONS[VEHICLE_TYPE_ICON_KEYS[vehicleType]] ?? VEHICLE_ICONS['car'];
}

