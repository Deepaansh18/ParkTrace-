import type {
  FloorId,
  ParkingSession,
  ParkingSlot,
  ZoneId,
} from '../types/parking';

export interface ParsedQrToken {
  slotId: string;
  floor: FloorId;
  zone: ZoneId;
  slotNumber: number;
  facilityName: string;
  address: string;
  source: 'token' | 'json';
}

export const PREDEFINED_QR_LOCATIONS: Record<
  string,
  { facilityName: string; address: string }
> = {
  'B2-ZB-15': {
    facilityName: 'VIT Bhopal Demo Parking',
    address: 'Kotri Kalan, Sehore Road, Bhopal, Madhya Pradesh',
  },
  'B2-ZB-12': {
    facilityName: 'VIT Bhopal Demo Parking',
    address: 'Kotri Kalan, Sehore Road, Bhopal, Madhya Pradesh',
  },
  'B1-ZA-05': {
    facilityName: 'DB City Mall Smart Parking',
    address: 'Arera Hills, Maharana Pratap Nagar, Bhopal, Madhya Pradesh',
  },
  'B2-ZA-18': {
    facilityName: 'DB City Mall Smart Parking',
    address: 'Arera Hills, Maharana Pratap Nagar, Bhopal, Madhya Pradesh',
  },
};

const DEFAULT_QR_LOCATION = {
  facilityName: 'VIT Bhopal Demo Parking',
  address: 'Kotri Kalan, Sehore Road, Bhopal, Madhya Pradesh',
};

export function normalizePlate(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatSlotToken(
  floor: FloorId,
  zone: ZoneId,
  slotNumber: number
): string {
  return `${floor}-${zone}-${String(slotNumber).padStart(2, '0')}`;
}

function normalizeFloorInput(val: unknown): FloorId | null {
  if (typeof val !== 'string') return null;
  const s = val.trim().toUpperCase();
  if (s === 'B1' || s === 'BASEMENT 1' || s === 'BASEMENT1' || s === '1') return 'B1';
  if (s === 'B2' || s === 'BASEMENT 2' || s === 'BASEMENT2' || s === '2') return 'B2';
  return null;
}

function normalizeZoneInput(val: unknown): ZoneId | null {
  if (typeof val !== 'string') return null;
  const s = val.trim().toUpperCase();
  if (s === 'ZA' || s === 'ZONE A' || s === 'ZONEA' || s === 'A') return 'ZA';
  if (s === 'ZB' || s === 'ZONE B' || s === 'ZONEB' || s === 'B') return 'ZB';
  return null;
}

/**
 * Parses QR slot tokens such as "B2-ZB-12", "B1-ZA-05", "B2-ZA-18", "B2-ZB-15",
 * OR structured JSON QR payloads containing facility, address, floor, zone, and slot.
 */
export function parseQrToken(rawInput: string): ParsedQrToken | null {
  if (!rawInput) return null;
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // 1. Try structured JSON QR payload first
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      let floor = normalizeFloorInput(obj.floor ?? obj.basement);
      let zone = normalizeZoneInput(obj.zone);
      let slotNumber = Number(obj.slot ?? obj.slotNumber ?? obj.bay);

      // Allow slotId / token inside JSON as fallback
      const embeddedToken =
        typeof obj.slotId === 'string'
          ? obj.slotId
          : typeof obj.token === 'string'
            ? obj.token
            : null;
      if ((!floor || !zone || Number.isNaN(slotNumber)) && embeddedToken) {
        const match = embeddedToken.toUpperCase().match(/\b(B[12])[-_\s]?(Z[AB])[-_\s]?(\d{1,2})\b/);
        if (match) {
          floor = floor ?? (match[1] as FloorId);
          zone = zone ?? (match[2] as ZoneId);
          if (Number.isNaN(slotNumber)) slotNumber = parseInt(match[3], 10);
        }
      }

      if (
        !floor ||
        !zone ||
        !Number.isInteger(slotNumber) ||
        slotNumber < 1 ||
        slotNumber > 30
      ) {
        return null;
      }

      const slotId = formatSlotToken(floor, zone, slotNumber);
      const fallback = PREDEFINED_QR_LOCATIONS[slotId] ?? DEFAULT_QR_LOCATION;
      const facilityName = String(
        obj.facilityName ?? obj.facility ?? fallback.facilityName
      ).trim();
      const address = String(
        obj.address ?? obj.parkingAddress ?? fallback.address
      ).trim();

      return {
        slotId,
        floor,
        zone,
        slotNumber,
        facilityName: facilityName || fallback.facilityName,
        address: address || fallback.address,
        source: 'json',
      };
    } catch {
      return null;
    }
  }

  // 2. Parse standard QR token string (or pipe/URL payload containing a token)
  const cleaned = trimmed.toUpperCase();
  const match = cleaned.match(/\b(B[12])[-_\s]?(Z[AB])[-_\s]?(\d{1,2})\b/);
  if (!match) return null;

  const floor = match[1] as FloorId;
  const zone = match[2] as ZoneId;
  const slotNumber = parseInt(match[3], 10);
  if (Number.isNaN(slotNumber) || slotNumber < 1 || slotNumber > 30) {
    return null;
  }

  const slotId = formatSlotToken(floor, zone, slotNumber);
  const preset = PREDEFINED_QR_LOCATIONS[slotId] ?? DEFAULT_QR_LOCATION;

  return {
    slotId,
    floor,
    zone,
    slotNumber,
    facilityName: preset.facilityName,
    address: preset.address,
    source: 'token',
  };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateParkingSubmission(
  params: {
    vehiclePlate: string;
    slotId: string;
  },
  slots: ParkingSlot[],
  sessions: ParkingSession[]
): ValidationResult {
  const plate = normalizePlate(params.vehiclePlate);
  if (!plate || plate.length < 5) {
    return {
      valid: false,
      error: 'Please enter a valid vehicle registration number (at least 5 characters, e.g. MP04XY1234).',
    };
  }

  const existingActive = sessions.find(
    (s) => s.status === 'active' && normalizePlate(s.vehiclePlate) === plate
  );
  if (existingActive) {
    return {
      valid: false,
      error: `Vehicle ${plate} already has an active parking session at ${existingActive.slotId}. End that session first or find your car.`,
    };
  }

  const slot = slots.find((s) => s.id === params.slotId);
  if (!slot) {
    return {
      valid: false,
      error: 'Please select a valid parking slot or scan a pillar QR code.',
    };
  }

  if (slot.occupied) {
    return {
      valid: false,
      error: `Slot ${slot.id} is already occupied${slot.vehiclePlate ? ` by ${slot.vehiclePlate}` : ''}. Please choose an available green slot.`,
    };
  }

  return { valid: true };
}

export function generateTicketId(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `WMC-${y}${m}${d}-${rand}`;
}

export function calculateDurationMinutes(
  startTimeIso: string,
  endTimeIso?: string
): number {
  const start = new Date(startTimeIso).getTime();
  const end = endTimeIso ? new Date(endTimeIso).getTime() : Date.now();
  return Math.max(1, Math.floor((end - start) / 60000));
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function calculateParkingFee(
  startTimeIso: string,
  hourlyRate = 40,
  endTimeIso?: string
): number {
  const minutes = calculateDurationMinutes(startTimeIso, endTimeIso);
  // First hour base charge, then prorated per 30-min block
  const halfHours = Math.max(2, Math.ceil(minutes / 30));
  return Math.round((halfHours / 2) * hourlyRate);
}

export interface ZoneOccupancyStat {
  floor: FloorId;
  zone: ZoneId;
  label: string;
  total: number;
  occupied: number;
  available: number;
  rate: number; // 0..100 integer percentage
}

export interface FacilityOccupancyStats {
  totalSlots: number;
  occupiedSlots: number;
  availableSlots: number;
  occupancyRate: number;
  activeTrackedSessions: number;
  completedSessions: number;
  averageDurationMinutes: number;
  estimatedRevenue: number;
  floors: Record<
    FloorId,
    { total: number; occupied: number; available: number; rate: number }
  >;
  zones: ZoneOccupancyStat[];
  insights: Array<{ id: string; severity: 'warning' | 'info' | 'optimal'; message: string }>;
}

export function computeOccupancyStats(
  slots: ParkingSlot[],
  sessions: ParkingSession[],
  hourlyRate = 40
): FacilityOccupancyStats {
  const totalSlots = slots.length;
  const occupiedSlots = slots.filter((s) => s.occupied).length;
  const availableSlots = totalSlots - occupiedSlots;
  const occupancyRate =
    totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0;

  const floors: FacilityOccupancyStats['floors'] = {
    B1: { total: 0, occupied: 0, available: 0, rate: 0 },
    B2: { total: 0, occupied: 0, available: 0, rate: 0 },
  };

  const zoneKeys: Array<{ floor: FloorId; zone: ZoneId; label: string }> = [
    { floor: 'B1', zone: 'ZA', label: 'Basement 1 · Zone A' },
    { floor: 'B1', zone: 'ZB', label: 'Basement 1 · Zone B' },
    { floor: 'B2', zone: 'ZA', label: 'Basement 2 · Zone A' },
    { floor: 'B2', zone: 'ZB', label: 'Basement 2 · Zone B' },
  ];

  for (const floorId of ['B1', 'B2'] as FloorId[]) {
    const fSlots = slots.filter((s) => s.floor === floorId);
    const fOcc = fSlots.filter((s) => s.occupied).length;
    floors[floorId] = {
      total: fSlots.length,
      occupied: fOcc,
      available: fSlots.length - fOcc,
      rate: fSlots.length > 0 ? Math.round((fOcc / fSlots.length) * 100) : 0,
    };
  }

  const zones: ZoneOccupancyStat[] = zoneKeys.map(({ floor, zone, label }) => {
    const zSlots = slots.filter((s) => s.floor === floor && s.zone === zone);
    const zOcc = zSlots.filter((s) => s.occupied).length;
    return {
      floor,
      zone,
      label,
      total: zSlots.length,
      occupied: zOcc,
      available: zSlots.length - zOcc,
      rate: zSlots.length > 0 ? Math.round((zOcc / zSlots.length) * 100) : 0,
    };
  });

  const activeSessions = sessions.filter((s) => s.status === 'active');
  const completedSessions = sessions.filter((s) => s.status === 'completed');

  const durations = sessions.map((s) =>
    calculateDurationMinutes(s.startTime, s.endTime)
  );
  const averageDurationMinutes =
    durations.length > 0
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : 0;

  const estimatedRevenue = sessions.reduce((sum, s) => {
    if (s.status === 'completed' && typeof s.feePaid === 'number') {
      return sum + s.feePaid;
    }
    return sum + calculateParkingFee(s.startTime, hourlyRate, s.endTime);
  }, 0);

  // Generate dynamic operational insights from real zone occupancy
  const insights: FacilityOccupancyStats['insights'] = [];
  const sortedZones = [...zones].sort((a, b) => b.rate - a.rate);
  const busiest = sortedZones[0];
  const quietest = sortedZones[sortedZones.length - 1];

  if (busiest && busiest.rate >= 75) {
    const otherFloor = busiest.floor === 'B2' ? 'Basement 1' : 'Basement 2';
    const floorLabel = busiest.floor === 'B2' ? 'Basement 2' : 'Basement 1';
    const zoneLabel = busiest.zone === 'ZB' ? 'Zone B' : 'Zone A';
    insights.push({
      id: 'insight-congestion',
      severity: 'warning',
      message: `${floorLabel}, ${zoneLabel} is ${busiest.rate}% occupied. Consider redirecting incoming vehicles to ${otherFloor}.`,
    });
  }

  if (quietest) {
    const floorLabel = quietest.floor === 'B2' ? 'Basement 2' : 'Basement 1';
    const zoneLabel = quietest.zone === 'ZB' ? 'Zone B' : 'Zone A';
    insights.push({
      id: 'insight-capacity',
      severity: 'optimal',
      message: `${floorLabel}, ${zoneLabel} currently has ${quietest.available} available bays (${quietest.rate}% occupied) — ideal for fast entry intake.`,
    });
  }

  const evAvailable = slots.filter((s) => s.type === 'ev' && !s.occupied).length;
  const accessibleAvailable = slots.filter(
    (s) => s.type === 'accessible' && !s.occupied
  ).length;
  insights.push({
    id: 'insight-special',
    severity: 'info',
    message: `${evAvailable} EV charging bays and ${accessibleAvailable} step-free accessible bays are open near the Central Mall Lift.`,
  });

  return {
    totalSlots,
    occupiedSlots,
    availableSlots,
    occupancyRate,
    activeTrackedSessions: activeSessions.length,
    completedSessions: completedSessions.length,
    averageDurationMinutes,
    estimatedRevenue,
    floors,
    zones,
    insights,
  };
}

export function sessionsToCsv(sessions: ParkingSession[], hourlyRate = 40): string {
  const headers = [
    'Ticket ID',
    'Vehicle Number',
    'Vehicle Type',
    'Model',
    'Facility',
    'Floor',
    'Zone',
    'Row',
    'Slot ID',
    'Status',
    'Start Time',
    'End Time',
    'Duration (mins)',
    'Estimated/Paid Fee (INR)',
  ];

  const escapeCell = (val: unknown) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = sessions.map((s) => {
    const duration = calculateDurationMinutes(s.startTime, s.endTime);
    const fee =
      s.status === 'completed' && typeof s.feePaid === 'number'
        ? s.feePaid
        : calculateParkingFee(s.startTime, hourlyRate, s.endTime);

    return [
      s.ticketId,
      s.vehiclePlate,
      s.vehicleType,
      s.model || '',
      s.facilityName,
      s.floor,
      s.zone,
      s.row,
      s.slotId,
      s.status,
      s.startTime,
      s.endTime || '',
      duration,
      fee,
    ]
      .map(escapeCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}
