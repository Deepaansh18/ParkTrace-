import type {
  ActivityLogItem,
  AppSettings,
  FloorId,
  ParkingSession,
  ParkingSlot,
  SlotType,
  ZoneId,
} from '../types/parking';
import { formatSlotToken } from '../utils/parkingLogic';
import { getSlotRowLabel } from '../utils/dijkstra';

export const ASSETS = {
  heroGarage: '/src/assets/images/hero_underground_garage_1795872067349.jpg',
  sedan: '/src/assets/images/vehicle_sedan_studio_1795872067110.jpg',
  suv: '/src/assets/images/vehicle_suv_studio_1795872067463.jpg',
  baySample: '/src/assets/images/parking_bay_sample_1795872070405.jpg',
} as const;

export const FACILITIES = [
  'DB City Mall · Smart Parking Complex',
  'Raja Bhoj Airport · Multi-Level Terminal',
  'Bhopal MedCity · Hospital Basement',
  'Central Business Tower · Corporate Plaza',
] as const;

export const DEFAULT_SETTINGS: AppSettings = {
  hourlyRate: 40,
  overstayThresholdMinutes: 180,
  notificationsEnabled: false,
  accessibilityMode: false,
  voiceGuidance: true,
  facilityName: FACILITIES[0],
};

// Deterministic background occupied slot numbers per zone so total occupied = 78, available = 42
// Breakdown across 120 slots (30 per zone):
// B1-ZA: 16 occupied (incl. MP04CD5678 @ 05) -> 53%
// B1-ZB: 17 occupied -> 57%
// B2-ZA: 19 occupied (incl. MP04EF9012 @ 18) -> 63%
// B2-ZB: 26 occupied (incl. MP04AB1234 @ 12; slot 15 intentionally OPEN for QA!) -> 87%
// Total occupied = 16 + 17 + 19 + 26 = 78 occupied, 42 available!
const SIMULATED_OCCUPIED_BY_ZONE: Record<`${FloorId}-${ZoneId}`, number[]> = {
  'B1-ZA': [1, 2, 3, 4, 6, 8, 10, 12, 13, 16, 17, 19, 22, 24, 27], // + slot 05 = 16
  'B1-ZB': [1, 2, 4, 5, 7, 9, 10, 11, 13, 14, 17, 19, 21, 22, 25, 26, 29], // 17
  'B2-ZA': [1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 14, 15, 16, 17, 20, 22, 24, 26], // + slot 18 = 19
  'B2-ZB': [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23,
    24, 25, 27, 29,
  ], // + slot 12 = 26 (slots 15, 26, 28, 30 are AVAILABLE -> 26/30 = 87%!)
};

function determineSlotType(
  floor: FloorId,
  zone: ZoneId,
  slotNumber: number
): SlotType {
  // Accessible bays closest to the Central Mall Lift (high column indices in ZA, low column indices in ZB on Row 3)
  if (zone === 'ZA' && (slotNumber === 29 || slotNumber === 30)) return 'accessible';
  if (zone === 'ZB' && (slotNumber === 21 || slotNumber === 22)) return 'accessible';

  // EV Charging bays along Row 2 near central power columns
  if (zone === 'ZA' && (slotNumber === 19 || slotNumber === 20)) return 'ev';
  if (zone === 'ZB' && (slotNumber === 11 || slotNumber === 12)) return 'ev';

  // Reserved VIP / staff bays on Row 1 corners
  if (floor === 'B1' && zone === 'ZA' && (slotNumber === 1 || slotNumber === 2)) {
    return 'reserved';
  }
  if (floor === 'B2' && zone === 'ZB' && (slotNumber === 1 || slotNumber === 2)) {
    return 'reserved';
  }

  return 'regular';
}

export function createInitialSeedData(referenceNow = new Date()): {
  slots: ParkingSlot[];
  sessions: ParkingSession[];
  activities: ActivityLogItem[];
} {
  const nowMs = referenceNow.getTime();
  const minutesAgo = (mins: number) => new Date(nowMs - mins * 60000).toISOString();

  // Seeded active and completed sessions per project specification
  const sessions: ParkingSession[] = [
    {
      id: 'sess-mp04ab1234',
      ticketId: 'WMC-20261128-1042',
      vehiclePlate: 'MP04AB1234',
      vehicleType: 'EV',
      model: 'Hyundai Ioniq 5',
      color: 'Pearl White',
      facilityName: FACILITIES[0],
      floor: 'B2',
      zone: 'ZB',
      row: getSlotRowLabel('ZB', 12),
      slotNumber: 12,
      slotId: 'B2-ZB-12',
      startTime: minutesAgo(82),
      status: 'active',
      photoDataUrl: ASSETS.baySample,
      note: 'EV bay near Pillar B2-6A facing Central Lift',
    },
    {
      id: 'sess-mp04cd5678',
      ticketId: 'WMC-20261128-1089',
      vehiclePlate: 'MP04CD5678',
      vehicleType: 'SUV',
      model: 'Volvo XC40 Recharge',
      color: 'Silver Mist',
      facilityName: FACILITIES[0],
      floor: 'B1',
      zone: 'ZA',
      row: getSlotRowLabel('ZA', 5),
      slotNumber: 5,
      slotId: 'B1-ZA-05',
      startTime: minutesAgo(47),
      status: 'active',
      note: 'Near North Entry Ramp, Row A1',
    },
    {
      id: 'sess-mp04ef9012',
      ticketId: 'WMC-20261128-1124',
      vehiclePlate: 'MP04EF9012',
      vehicleType: 'Car',
      model: 'Honda City e:HEV',
      color: 'Obsidian Blue',
      facilityName: FACILITIES[0],
      floor: 'B2',
      zone: 'ZA',
      row: getSlotRowLabel('ZA', 18),
      slotNumber: 18,
      slotId: 'B2-ZA-18',
      startTime: minutesAgo(135),
      status: 'active',
      note: 'Two bays left of the central crosswalk',
    },
    // Completed historical sessions
    {
      id: 'sess-mp04gh3456-hist1',
      ticketId: 'WMC-20261127-8841',
      vehiclePlate: 'MP04GH3456',
      vehicleType: 'Car',
      model: 'Volkswagen Virtus',
      color: 'Carbon Steel',
      facilityName: FACILITIES[0],
      floor: 'B1',
      zone: 'ZB',
      row: getSlotRowLabel('ZB', 8),
      slotNumber: 8,
      slotId: 'B1-ZB-08',
      startTime: minutesAgo(620),
      endTime: minutesAgo(475),
      status: 'completed',
      feePaid: 100,
      note: 'Weekend shopping visit',
    },
    {
      id: 'sess-mp04ab1234-hist2',
      ticketId: 'WMC-20261126-7312',
      vehiclePlate: 'MP04AB1234',
      vehicleType: 'EV',
      model: 'Hyundai Ioniq 5',
      color: 'Pearl White',
      facilityName: FACILITIES[1],
      floor: 'B1',
      zone: 'ZA',
      row: getSlotRowLabel('ZA', 20),
      slotNumber: 20,
      slotId: 'B1-ZA-20',
      startTime: minutesAgo(1950),
      endTime: minutesAgo(1760),
      status: 'completed',
      feePaid: 140,
      note: 'Airport drop-off & lounge',
    },
    {
      id: 'sess-mp04cd5678-hist3',
      ticketId: 'WMC-20261125-6520',
      vehiclePlate: 'MP04CD5678',
      vehicleType: 'SUV',
      model: 'Volvo XC40 Recharge',
      color: 'Silver Mist',
      facilityName: FACILITIES[0],
      floor: 'B2',
      zone: 'ZB',
      row: getSlotRowLabel('ZB', 15),
      slotNumber: 15,
      slotId: 'B2-ZB-15',
      startTime: minutesAgo(3400),
      endTime: minutesAgo(3280),
      status: 'completed',
      feePaid: 80,
      note: 'Evening cinema parking',
    },
  ];

  const activeBySlot = new Map<string, ParkingSession>();
  for (const s of sessions) {
    if (s.status === 'active') activeBySlot.set(s.slotId, s);
  }

  const slots: ParkingSlot[] = [];
  let simCounter = 2101;

  for (const floor of ['B1', 'B2'] as FloorId[]) {
    for (const zone of ['ZA', 'ZB'] as ZoneId[]) {
      const simSet = new Set(SIMULATED_OCCUPIED_BY_ZONE[`${floor}-${zone}`]);
      for (let num = 1; num <= 30; num++) {
        const slotId = formatSlotToken(floor, zone, num);
        const activeSess = activeBySlot.get(slotId);
        const isSimOcc = !activeSess && simSet.has(num);

        slots.push({
          id: slotId,
          floor,
          zone,
          row: getSlotRowLabel(zone, num),
          number: num,
          type: determineSlotType(floor, zone, num),
          occupied: Boolean(activeSess || isSimOcc),
          vehiclePlate: activeSess
            ? activeSess.vehiclePlate
            : isSimOcc
              ? `MP04${zone}${simCounter++}`
              : undefined,
          sessionId: activeSess?.id,
          isSimulatedVehicle: isSimOcc,
        });
      }
    }
  }

  const activities: ActivityLogItem[] = [
    {
      id: 'act-1',
      timestamp: minutesAgo(14),
      type: 'alert',
      title: 'High Occupancy in Basement 2 · Zone B',
      detail: 'Zone B reached 87% capacity (26/30 bays). Smart routing prioritizes Basement 1.',
      slotId: 'B2-ZB',
    },
    {
      id: 'act-2',
      timestamp: minutesAgo(47),
      type: 'parked',
      title: 'Vehicle MP04CD5678 parked',
      detail: 'QR confirmed at Basement 1, Zone A, Slot 05.',
      vehiclePlate: 'MP04CD5678',
      slotId: 'B1-ZA-05',
    },
    {
      id: 'act-3',
      timestamp: minutesAgo(82),
      type: 'parked',
      title: 'Vehicle MP04AB1234 parked',
      detail: 'EV charging bay B2-ZB-12 verified with pillar photo.',
      vehiclePlate: 'MP04AB1234',
      slotId: 'B2-ZB-12',
    },
    {
      id: 'act-4',
      timestamp: minutesAgo(135),
      type: 'parked',
      title: 'Vehicle MP04EF9012 parked',
      detail: 'Saved at Basement 2, Zone A, Slot 18.',
      vehiclePlate: 'MP04EF9012',
      slotId: 'B2-ZA-18',
    },
    {
      id: 'act-5',
      timestamp: minutesAgo(475),
      type: 'ended',
      title: 'Session completed for MP04GH3456',
      detail: 'Exited Basement 1, Zone B, Slot 08 · ₹100 settled.',
      vehiclePlate: 'MP04GH3456',
      slotId: 'B1-ZB-08',
    },
  ];

  return { slots, sessions, activities };
}

/**
 * Clearly labeled simulated 24-hour occupancy trend for Admin Analytics.
 */
export const SIMULATED_24H_TREND = [
  { hour: '06:00', occupancy: 14, vehicles: 17 },
  { hour: '08:00', occupancy: 31, vehicles: 37 },
  { hour: '10:00', occupancy: 54, vehicles: 65 },
  { hour: '12:00', occupancy: 74, vehicles: 89 },
  { hour: '14:00', occupancy: 82, vehicles: 98 },
  { hour: '16:00', occupancy: 78, vehicles: 94 },
  { hour: '18:00', occupancy: 91, vehicles: 109 },
  { hour: '20:00', occupancy: 86, vehicles: 103 },
  { hour: '22:00', occupancy: 48, vehicles: 58 },
  { hour: '00:00', occupancy: 18, vehicles: 22 },
];

/**
 * Clearly labeled simulated peak-hour arrival volume for Admin Analytics.
 */
export const SIMULATED_PEAK_HOURS = [
  { window: '09–11', arrivals: 34, departures: 12 },
  { window: '11–13', arrivals: 52, departures: 28 },
  { window: '13–15', arrivals: 46, departures: 41 },
  { window: '15–17', arrivals: 58, departures: 39 },
  { window: '17–19', arrivals: 74, departures: 45 },
  { window: '19–21', arrivals: 62, departures: 68 },
  { window: '21–23', arrivals: 21, departures: 54 },
];
