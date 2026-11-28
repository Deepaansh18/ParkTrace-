export type FloorId = 'B1' | 'B2';
export type ZoneId = 'ZA' | 'ZB';
export type SlotType = 'regular' | 'ev' | 'accessible' | 'reserved';
export type VehicleType = 'Car' | 'SUV' | 'EV' | 'Bike';
export type Language = 'en' | 'hi';

export type NavTab =
  | 'overview'
  | 'park'
  | 'find'
  | 'navigate'
  | 'history'
  | 'admin';

export interface ParkingSlot {
  id: string; // e.g., "B2-ZB-15"
  floor: FloorId;
  zone: ZoneId;
  row: string; // e.g., "Row A1", "Row B2"
  number: number; // 1..30
  type: SlotType;
  occupied: boolean;
  vehiclePlate?: string; // Occupied by either a named user session or simulated vehicle
  sessionId?: string; // Present if occupied by a tracked session
  isSimulatedVehicle?: boolean; // True for background mall occupancy
}

export interface ParkingSession {
  id: string;
  ticketId: string;
  vehiclePlate: string;
  vehicleType: VehicleType;
  model?: string;
  color?: string;
  facilityName: string;
  facilityAddress?: string;
  floor: FloorId;
  zone: ZoneId;
  row: string;
  slotNumber: number;
  slotId: string; // "B2-ZB-15"
  startTime: string; // ISO string
  endTime?: string; // ISO string
  status: 'active' | 'completed';
  feePaid?: number;
  photoDataUrl?: string;
  note?: string;
  isDemoSession?: boolean;
}

export interface ActivityLogItem {
  id: string;
  timestamp: string;
  type: 'parked' | 'retrieved' | 'ended' | 'alert' | 'slot_update';
  title: string;
  detail: string;
  vehiclePlate?: string;
  slotId?: string;
}

export interface AppSettings {
  hourlyRate: number; // INR per hour
  overstayThresholdMinutes: number;
  notificationsEnabled: boolean;
  accessibilityMode: boolean;
  voiceGuidance: boolean;
  facilityName: string;
}

export interface UserProfile {
  name: string;
  email: string;
  role: 'driver' | 'operator' | 'guest';
  isAuthenticated: boolean;
}

export interface MapNode {
  id: string;
  label: string;
  labelHi: string;
  floor: FloorId;
  x: number;
  y: number;
  kind:
    | 'entrance'
    | 'exit'
    | 'lift'
    | 'stairs'
    | 'helpdesk'
    | 'junction'
    | 'slot';
  slotId?: string;
}

export interface MapEdge {
  from: string;
  to: string;
  distanceMeters: number;
  isStairs?: boolean;
  isLift?: boolean;
}

export interface TurnInstruction {
  id: string;
  stepIndex: number;
  action: 'start' | 'straight' | 'left' | 'right' | 'lift' | 'stairs' | 'arrive';
  distanceMeters: number;
  nodeId: string;
  floor: FloorId;
  titleEn: string;
  titleHi: string;
  subEn: string;
  subHi: string;
}

export interface ComputedRoute {
  nodes: MapNode[];
  totalDistanceMeters: number;
  estimatedWalkingSeconds: number;
  instructions: TurnInstruction[];
  usesLift: boolean;
  usesStairs: boolean;
  isStepFree: boolean;
}

export interface SmartSlotRecommendation {
  slot: ParkingSlot;
  distanceFromLiftMeters: number;
  savedMeters: number;
  nearestLandmark: string;
  reason: string;
}
