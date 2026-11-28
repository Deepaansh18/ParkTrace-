import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSeedData } from '../data/seedData';
import {
  calculateParkingFee,
  computeOccupancyStats,
  parseQrToken,
  sessionsToCsv,
  validateParkingSubmission,
} from './parkingLogic';
import { findShortestPath, recommendSmartSlots } from './dijkstra';

test('seed data initializes exact demo statistics: 120 total, 78 occupied, 42 available', () => {
  const { slots, sessions } = createInitialSeedData();
  const stats = computeOccupancyStats(slots, sessions, 40);

  assert.equal(stats.totalSlots, 120);
  assert.equal(stats.occupiedSlots, 78);
  assert.equal(stats.availableSlots, 42);
  assert.equal(stats.activeTrackedSessions, 3);

  // Required seeded active slots are occupied
  assert.equal(slots.find((s) => s.id === 'B2-ZB-12')?.vehiclePlate, 'MP04AB1234');
  assert.equal(slots.find((s) => s.id === 'B1-ZA-05')?.vehiclePlate, 'MP04CD5678');
  assert.equal(slots.find((s) => s.id === 'B2-ZA-18')?.vehiclePlate, 'MP04EF9012');

  // QA test target slot B2-ZB-15 must be available
  assert.equal(slots.find((s) => s.id === 'B2-ZB-15')?.occupied, false);
});

test('QR token parser supports all required tokens, predefined locations, and JSON payloads', () => {
  assert.deepEqual(parseQrToken('B2-ZB-12'), {
    slotId: 'B2-ZB-12',
    floor: 'B2',
    zone: 'ZB',
    slotNumber: 12,
    facilityName: 'VIT Bhopal Demo Parking',
    address: 'Kotri Kalan, Sehore Road, Bhopal, Madhya Pradesh',
    source: 'token',
  });
  assert.deepEqual(parseQrToken('b1-za-05'), {
    slotId: 'B1-ZA-05',
    floor: 'B1',
    zone: 'ZA',
    slotNumber: 5,
    facilityName: 'DB City Mall Smart Parking',
    address: 'Arera Hills, Maharana Pratap Nagar, Bhopal, Madhya Pradesh',
    source: 'token',
  });
  assert.deepEqual(parseQrToken('WMC|B2-ZA-18'), {
    slotId: 'B2-ZA-18',
    floor: 'B2',
    zone: 'ZA',
    slotNumber: 18,
    facilityName: 'DB City Mall Smart Parking',
    address: 'Arera Hills, Maharana Pratap Nagar, Bhopal, Madhya Pradesh',
    source: 'token',
  });
  assert.deepEqual(parseQrToken('B2-ZB-15'), {
    slotId: 'B2-ZB-15',
    floor: 'B2',
    zone: 'ZB',
    slotNumber: 15,
    facilityName: 'VIT Bhopal Demo Parking',
    address: 'Kotri Kalan, Sehore Road, Bhopal, Madhya Pradesh',
    source: 'token',
  });

  // Structured JSON QR payload parsing
  const jsonPayload = JSON.stringify({
    facilityName: 'Raja Bhoj Airport Multi-Level Parking',
    address: 'Gandhi Nagar, Airport Road, Bhopal, Madhya Pradesh',
    floor: 'Basement 2',
    zone: 'Zone B',
    slot: 15,
  });
  assert.deepEqual(parseQrToken(jsonPayload), {
    slotId: 'B2-ZB-15',
    floor: 'B2',
    zone: 'ZB',
    slotNumber: 15,
    facilityName: 'Raja Bhoj Airport Multi-Level Parking',
    address: 'Gandhi Nagar, Airport Road, Bhopal, Madhya Pradesh',
    source: 'json',
  });

  assert.equal(parseQrToken('B3-ZC-99'), null);
  assert.equal(parseQrToken('{"floor":"B9","zone":"ZZ","slot":99}'), null);
  assert.equal(parseQrToken(''), null);
});

test('validation prevents duplicate active vehicles and occupied slots', () => {
  const { slots, sessions } = createInitialSeedData();

  const validCase = validateParkingSubmission(
    { vehiclePlate: 'MP04XY1234', slotId: 'B2-ZB-15' },
    slots,
    sessions
  );
  assert.equal(validCase.valid, true);

  const dupVehicle = validateParkingSubmission(
    { vehiclePlate: 'mp04ab1234', slotId: 'B2-ZB-15' },
    slots,
    sessions
  );
  assert.equal(dupVehicle.valid, false);
  assert.match(dupVehicle.error || '', /already has an active/i);

  const dupSlot = validateParkingSubmission(
    { vehiclePlate: 'MP04ZZ9999', slotId: 'B2-ZB-12' },
    slots,
    sessions
  );
  assert.equal(dupSlot.valid, false);
  assert.match(dupSlot.error || '', /already occupied/i);
});

test('Dijkstra routing finds shortest indoor path and enforces step-free accessibility', () => {
  // Same-floor route from B2 Central Lift to B2-ZB-15
  const sameFloor = findShortestPath('B2-LIFT-MAIN', 'B2-ZB-15');
  assert.ok(sameFloor);
  assert.ok(sameFloor.totalDistanceMeters > 10);
  assert.ok(sameFloor.instructions.length >= 3);
  assert.equal(sameFloor.nodes[0].id, 'B2-LIFT-MAIN');
  assert.equal(sameFloor.nodes[sameFloor.nodes.length - 1].id, 'B2-ZB-15');

  // Cross-floor route from B1 West Stairs to B2-ZA-01:
  // In Accessibility Mode, must NOT use stairs, must route via step-free Lift
  const accessibleRoute = findShortestPath('B1-STAIRS-W', 'B2-ZA-01', {
    accessibilityMode: true,
  });
  assert.ok(accessibleRoute);
  assert.equal(accessibleRoute.usesStairs, false);
  assert.equal(accessibleRoute.usesLift, true);
  assert.equal(accessibleRoute.isStepFree, true);
});

test('Smart Slot Suggestion recommends nearest available slots with walking savings', () => {
  const { slots } = createInitialSeedData();
  const recs = recommendSmartSlots(slots, 'B1');
  assert.equal(recs.length, 3);
  assert.ok(recs[0].distanceFromLiftMeters <= recs[1].distanceFromLiftMeters);
  assert.ok(recs[0].savedMeters > 0);
  assert.equal(recs[0].slot.occupied, false);
});

test('Fee calculation and CSV export produce accurate outputs', () => {
  const start = '2026-11-28T10:00:00.000Z';
  const end90m = '2026-11-28T11:30:00.000Z';
  assert.equal(calculateParkingFee(start, 40, end90m), 60);

  const { sessions } = createInitialSeedData();
  const csv = sessionsToCsv(sessions, 40);
  assert.ok(csv.includes('Ticket ID,Vehicle Number'));
  assert.ok(csv.includes('MP04AB1234'));
  assert.ok(csv.includes('B2-ZB-12'));
});
