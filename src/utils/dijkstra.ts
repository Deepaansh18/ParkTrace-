import type {
  ComputedRoute,
  FloorId,
  Language,
  MapEdge,
  MapNode,
  ParkingSlot,
  SmartSlotRecommendation,
  TurnInstruction,
  ZoneId,
} from '../types/parking';

export const MAP_WIDTH = 1040;
export const MAP_HEIGHT = 650;
export const PIXELS_PER_METER = 10; // 10 SVG units ≈ 1 metre
export const WALK_SPEED_MPS = 1.25; // Average indoor walking pace (m/s)

export interface SlotGeometry {
  slotId: string;
  floor: FloorId;
  zone: ZoneId;
  number: number;
  row: string;
  x: number; // Top-left X
  y: number; // Top-left Y
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  aisleY: number;
  aisleNodeId: string;
}

export function getSlotRowLabel(zone: ZoneId, slotNumber: number): string {
  const prefix = zone === 'ZA' ? 'A' : 'B';
  if (slotNumber <= 10) return `Row ${prefix}1`;
  if (slotNumber <= 20) return `Row ${prefix}2`;
  return `Row ${prefix}3`;
}

export function getSlotGeometry(
  floor: FloorId,
  zone: ZoneId,
  slotNumber: number
): SlotGeometry {
  const col = (slotNumber - 1) % 10;
  const rowIndex = Math.floor((slotNumber - 1) / 10); // 0, 1, 2
  const width = 30;
  const height = 46;
  const startX = zone === 'ZA' ? 136 : 568;
  const x = startX + col * 34;

  // Row 0 (1..10): y=144 (center 167), accessed from Aisle 1 (y=218)
  // Row 1 (11..20): y=246 (center 269), accessed from Aisle 1 (y=218)
  // Row 2 (21..30): y=366 (center 389), accessed from Aisle 2 (y=444)
  const y = rowIndex === 0 ? 144 : rowIndex === 1 ? 246 : 366;
  const aisleY = rowIndex <= 1 ? 218 : 444;
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  const padded = String(slotNumber).padStart(2, '0');
  const slotId = `${floor}-${zone}-${padded}`;
  const aisleNodeId = `${floor}-AISLE-${zone}-R${rowIndex <= 1 ? '1' : '2'}-C${col}`;

  return {
    slotId,
    floor,
    zone,
    number: slotNumber,
    row: getSlotRowLabel(zone, slotNumber),
    x,
    y,
    width,
    height,
    centerX,
    centerY,
    aisleY,
    aisleNodeId,
  };
}

export interface FloorGraph {
  nodes: Record<string, MapNode>;
  edges: MapEdge[];
  adjacency: Record<string, Array<{ to: string; weight: number; isStairs?: boolean; isLift?: boolean }>>;
}

function buildFacilityGraph(): FloorGraph {
  const nodes: Record<string, MapNode> = {};
  const edges: MapEdge[] = [];

  const addNode = (node: MapNode) => {
    nodes[node.id] = node;
  };

  const addEdge = (
    from: string,
    to: string,
    overrideMeters?: number,
    meta?: { isStairs?: boolean; isLift?: boolean }
  ) => {
    const a = nodes[from];
    const b = nodes[to];
    if (!a || !b) return;
    const dist =
      overrideMeters ??
      Math.max(
        1,
        Math.round(Math.hypot(a.x - b.x, a.y - b.y) / PIXELS_PER_METER)
      );
    edges.push({ from, to, distanceMeters: dist, ...meta });
    edges.push({ from: to, to: from, distanceMeters: dist, ...meta });
  };

  const floors: FloorId[] = ['B1', 'B2'];

  for (const floor of floors) {
    const floorTitle = floor === 'B1' ? 'Basement 1' : 'Basement 2';
    const floorTitleHi = floor === 'B1' ? 'बेसमेंट 1' : 'बेसमेंट 2';

    // Landmarks & checkpoints
    addNode({
      id: `${floor}-ENTRANCE`,
      label: `${floorTitle} Entry Ramp`,
      labelHi: `${floorTitleHi} प्रवेश रैंप`,
      floor,
      x: 112,
      y: 66,
      kind: 'entrance',
    });
    addNode({
      id: `${floor}-EXIT`,
      label: `${floorTitle} Exit Ramp`,
      labelHi: `${floorTitleHi} निकास रैंप`,
      floor,
      x: 928,
      y: 66,
      kind: 'exit',
    });
    addNode({
      id: `${floor}-LIFT-NORTH`,
      label: `North Lift (${floor})`,
      labelHi: `नॉर्थ लिफ्ट (${floor})`,
      floor,
      x: 520,
      y: 64,
      kind: 'lift',
    });
    addNode({
      id: `${floor}-LIFT-MAIN`,
      label: `Central Mall Lift (${floor})`,
      labelHi: `सेंट्रल मॉल लिफ्ट (${floor})`,
      floor,
      x: 520,
      y: 572,
      kind: 'lift',
    });
    addNode({
      id: `${floor}-HELPDESK`,
      label: `Help Desk (${floor})`,
      labelHi: `हेल्प डेस्क (${floor})`,
      floor,
      x: 392,
      y: 572,
      kind: 'helpdesk',
    });
    addNode({
      id: `${floor}-STAIRS-W`,
      label: `West Stairs (${floor})`,
      labelHi: `वेस्ट सीढ़ियाँ (${floor})`,
      floor,
      x: 62,
      y: 332,
      kind: 'stairs',
    });
    addNode({
      id: `${floor}-STAIRS-E`,
      label: `East Stairs (${floor})`,
      labelHi: `ईस्ट सीढ़ियाँ (${floor})`,
      floor,
      x: 978,
      y: 332,
      kind: 'stairs',
    });

    // Main drive & pedestrian spine junctions
    addNode({
      id: `${floor}-J-WN`,
      label: 'Northwest Corner',
      labelHi: 'उत्तर-पश्चिम मोड़',
      floor,
      x: 112,
      y: 112,
      kind: 'junction',
    });
    addNode({
      id: `${floor}-J-CN`,
      label: 'North Central Junction',
      labelHi: 'उत्तर केंद्रीय जंक्शन',
      floor,
      x: 520,
      y: 112,
      kind: 'junction',
    });
    addNode({
      id: `${floor}-J-EN`,
      label: 'Northeast Corner',
      labelHi: 'उत्तर-पूर्व मोड़',
      floor,
      x: 928,
      y: 112,
      kind: 'junction',
    });

    // Aisle 1 (y=218) junctions
    addNode({
      id: `${floor}-J-W1`,
      label: 'Zone A West Turn',
      labelHi: 'ज़ोन A पश्चिम मोड़',
      floor,
      x: 112,
      y: 218,
      kind: 'junction',
    });
    addNode({
      id: `${floor}-J-C1`,
      label: 'Central Walkway (Rows 1-2)',
      labelHi: 'सेंट्रल वॉकवे (पंक्ति 1-2)',
      floor,
      x: 520,
      y: 218,
      kind: 'junction',
    });
    addNode({
      id: `${floor}-J-E1`,
      label: 'Zone B East Turn',
      labelHi: 'ज़ोन B पूर्व मोड़',
      floor,
      x: 928,
      y: 218,
      kind: 'junction',
    });

    // Mid-level junctions (y=332) for stairs access
    addNode({
      id: `${floor}-J-WM`,
      label: 'West Corridor',
      labelHi: 'पश्चिम कॉरिडोर',
      floor,
      x: 112,
      y: 332,
      kind: 'junction',
    });
    addNode({
      id: `${floor}-J-CM`,
      label: 'Central Spine Midpoint',
      labelHi: 'सेंट्रल स्पाइन मध्य',
      floor,
      x: 520,
      y: 332,
      kind: 'junction',
    });
    addNode({
      id: `${floor}-J-EM`,
      label: 'East Corridor',
      labelHi: 'पूर्व कॉरिडोर',
      floor,
      x: 928,
      y: 332,
      kind: 'junction',
    });

    // Aisle 2 (y=444) junctions
    addNode({
      id: `${floor}-J-W2`,
      label: 'Zone A South Turn',
      labelHi: 'ज़ोन A दक्षिण मोड़',
      floor,
      x: 112,
      y: 444,
      kind: 'junction',
    });
    addNode({
      id: `${floor}-J-C2`,
      label: 'Central Walkway (Row 3)',
      labelHi: 'सेंट्रल वॉकवे (पंक्ति 3)',
      floor,
      x: 520,
      y: 444,
      kind: 'junction',
    });
    addNode({
      id: `${floor}-J-E2`,
      label: 'Zone B South Turn',
      labelHi: 'ज़ोन B दक्षिण मोड़',
      floor,
      x: 928,
      y: 444,
      kind: 'junction',
    });

    // South Lobby Concourse (y=516)
    addNode({
      id: `${floor}-J-CS`,
      label: 'South Mall Lobby',
      labelHi: 'दक्षिण मॉल लॉबी',
      floor,
      x: 520,
      y: 516,
      kind: 'junction',
    });
    addNode({
      id: `${floor}-J-HD`,
      label: 'Help Desk Corridor',
      labelHi: 'हेल्प डेस्क कॉरिडोर',
      floor,
      x: 392,
      y: 516,
      kind: 'junction',
    });

    // Connect vertical spines & landmarks
    addEdge(`${floor}-ENTRANCE`, `${floor}-J-WN`);
    addEdge(`${floor}-EXIT`, `${floor}-J-EN`);
    addEdge(`${floor}-LIFT-NORTH`, `${floor}-J-CN`);
    addEdge(`${floor}-J-WN`, `${floor}-J-CN`);
    addEdge(`${floor}-J-CN`, `${floor}-J-EN`);

    // West vertical aisle
    addEdge(`${floor}-J-WN`, `${floor}-J-W1`);
    addEdge(`${floor}-J-W1`, `${floor}-J-WM`);
    addEdge(`${floor}-J-WM`, `${floor}-STAIRS-W`);
    addEdge(`${floor}-J-WM`, `${floor}-J-W2`);

    // Central pedestrian spine
    addEdge(`${floor}-J-CN`, `${floor}-J-C1`);
    addEdge(`${floor}-J-C1`, `${floor}-J-CM`);
    addEdge(`${floor}-J-CM`, `${floor}-J-C2`);
    addEdge(`${floor}-J-C2`, `${floor}-J-CS`);
    addEdge(`${floor}-J-CS`, `${floor}-LIFT-MAIN`);
    addEdge(`${floor}-J-CS`, `${floor}-J-HD`);
    addEdge(`${floor}-J-HD`, `${floor}-HELPDESK`);

    // East vertical aisle
    addEdge(`${floor}-J-EN`, `${floor}-J-E1`);
    addEdge(`${floor}-J-E1`, `${floor}-J-EM`);
    addEdge(`${floor}-J-EM`, `${floor}-STAIRS-E`);
    addEdge(`${floor}-J-EM`, `${floor}-J-E2`);

    // Build aisle waypoints and slot nodes for Zone A and Zone B
    const zones: ZoneId[] = ['ZA', 'ZB'];
    for (const zone of zones) {
      for (const aisleKey of ['R1', 'R2'] as const) {
        const aisleY = aisleKey === 'R1' ? 218 : 444;
        const startX = zone === 'ZA' ? 136 : 568;
        const aisleNodeIds: string[] = [];

        for (let col = 0; col < 10; col++) {
          const cx = startX + col * 34 + 15;
          const id = `${floor}-AISLE-${zone}-${aisleKey}-C${col}`;
          addNode({
            id,
            label: `${zone === 'ZA' ? 'Zone A' : 'Zone B'} Walkway`,
            labelHi: `${zone === 'ZA' ? 'ज़ोन A' : 'ज़ोन B'} मार्ग`,
            floor,
            x: cx,
            y: aisleY,
            kind: 'junction',
          });
          aisleNodeIds.push(id);
          if (col > 0) {
            addEdge(aisleNodeIds[col - 1], id);
          }
        }

        // Attach aisle endpoints to West/Central/East junctions
        if (zone === 'ZA') {
          addEdge(`${floor}-J-W${aisleKey === 'R1' ? '1' : '2'}`, aisleNodeIds[0]);
          addEdge(aisleNodeIds[9], `${floor}-J-C${aisleKey === 'R1' ? '1' : '2'}`);
        } else {
          addEdge(`${floor}-J-C${aisleKey === 'R1' ? '1' : '2'}`, aisleNodeIds[0]);
          addEdge(aisleNodeIds[9], `${floor}-J-E${aisleKey === 'R1' ? '1' : '2'}`);
        }
      }

      // Add all 30 parking slot nodes in this zone
      for (let num = 1; num <= 30; num++) {
        const geom = getSlotGeometry(floor, zone, num);
        addNode({
          id: geom.slotId,
          label: `Slot ${geom.slotId}`,
          labelHi: `स्लॉट ${geom.slotId}`,
          floor,
          x: geom.centerX,
          y: geom.centerY,
          kind: 'slot',
          slotId: geom.slotId,
        });
        addEdge(geom.aisleNodeId, geom.slotId, 4);
      }
    }
  }

  // Inter-floor vertical connectors (Lifts are step-free; Stairs are NOT step-free)
  addEdge('B1-LIFT-MAIN', 'B2-LIFT-MAIN', 12, { isLift: true });
  addEdge('B1-LIFT-NORTH', 'B2-LIFT-NORTH', 12, { isLift: true });
  addEdge('B1-STAIRS-W', 'B2-STAIRS-W', 10, { isStairs: true });
  addEdge('B1-STAIRS-E', 'B2-STAIRS-E', 10, { isStairs: true });

  const adjacency: FloorGraph['adjacency'] = {};
  for (const id of Object.keys(nodes)) {
    adjacency[id] = [];
  }
  for (const edge of edges) {
    adjacency[edge.from].push({
      to: edge.to,
      weight: edge.distanceMeters,
      isStairs: edge.isStairs,
      isLift: edge.isLift,
    });
  }

  return { nodes, edges, adjacency };
}

export const FACILITY_GRAPH = buildFacilityGraph();

export interface RouteOptions {
  accessibilityMode?: boolean;
  preferLift?: boolean;
}

/**
 * Computes shortest indoor walking route using Dijkstra's algorithm.
 * Respects accessibilityMode (strictly step-free, avoids all stairs) and preferLift.
 */
export function findShortestPath(
  startNodeId: string,
  endNodeId: string,
  options: RouteOptions = {}
): ComputedRoute | null {
  const { nodes, adjacency } = FACILITY_GRAPH;
  if (!nodes[startNodeId] || !nodes[endNodeId]) return null;

  const avoidStairs = Boolean(options.accessibilityMode || options.preferLift);
  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const visited = new Set<string>();

  for (const id of Object.keys(nodes)) {
    dist[id] = Infinity;
    prev[id] = null;
  }
  dist[startNodeId] = 0;

  while (true) {
    let current: string | null = null;
    let smallest = Infinity;
    for (const id of Object.keys(dist)) {
      if (!visited.has(id) && dist[id] < smallest) {
        smallest = dist[id];
        current = id;
      }
    }
    if (current === null || current === endNodeId) break;
    visited.add(current);

    for (const neighbor of adjacency[current] || []) {
      if (visited.has(neighbor.to)) continue;
      if (avoidStairs && neighbor.isStairs) continue;
      // Avoid walking through other parking bays unless it is the destination
      if (
        nodes[neighbor.to].kind === 'slot' &&
        neighbor.to !== endNodeId
      ) {
        continue;
      }
      const alt = dist[current] + neighbor.weight;
      if (alt < dist[neighbor.to]) {
        dist[neighbor.to] = alt;
        prev[neighbor.to] = current;
      }
    }
  }

  if (!Number.isFinite(dist[endNodeId])) return null;

  const pathIds: string[] = [];
  let cursor: string | null = endNodeId;
  while (cursor) {
    pathIds.unshift(cursor);
    cursor = prev[cursor];
  }

  const pathNodes = pathIds.map((id) => nodes[id]);
  let usesLift = false;
  let usesStairs = false;

  for (let i = 0; i < pathNodes.length - 1; i++) {
    const a = pathNodes[i];
    const b = pathNodes[i + 1];
    if (a.floor !== b.floor) {
      if (a.kind === 'lift' && b.kind === 'lift') usesLift = true;
      if (a.kind === 'stairs' && b.kind === 'stairs') usesStairs = true;
    }
  }

  const totalDistanceMeters = Math.round(dist[endNodeId]);
  const estimatedWalkingSeconds = Math.max(
    10,
    Math.round(totalDistanceMeters / WALK_SPEED_MPS)
  );
  const instructions = generateTurnInstructions(pathNodes);

  return {
    nodes: pathNodes,
    totalDistanceMeters,
    estimatedWalkingSeconds,
    instructions,
    usesLift,
    usesStairs,
    isStepFree: !usesStairs,
  };
}

function generateTurnInstructions(pathNodes: MapNode[]): TurnInstruction[] {
  if (pathNodes.length === 0) return [];
  if (pathNodes.length === 1) {
    const only = pathNodes[0];
    return [
      {
        id: 'step-0',
        stepIndex: 0,
        action: 'arrive',
        distanceMeters: 0,
        nodeId: only.id,
        floor: only.floor,
        titleEn: `You are at ${only.label}`,
        titleHi: `आप ${only.labelHi} पर हैं`,
        subEn: 'Your parked vehicle is right here.',
        subHi: 'आपका वाहन यहीं पार्क है।',
      },
    ];
  }

  const instructions: TurnInstruction[] = [];
  let accumulatedDist = 0;
  let stepCounter = 0;

  const first = pathNodes[0];
  const second = pathNodes[1];
  const initialDist =
    first.floor === second.floor
      ? Math.max(2, Math.round(Math.hypot(second.x - first.x, second.y - first.y) / PIXELS_PER_METER))
      : 10;

  instructions.push({
    id: `step-${stepCounter}`,
    stepIndex: stepCounter++,
    action: 'start',
    distanceMeters: initialDist,
    nodeId: first.id,
    floor: first.floor,
    titleEn: `Start from ${first.label}`,
    titleHi: `${first.labelHi} से शुरू करें`,
    subEn: `Follow the illuminated blue walkway for ${initialDist} metres.`,
    subHi: `नीले मार्ग पर ${initialDist} मीटर आगे बढ़ें।`,
  });

  for (let i = 1; i < pathNodes.length - 1; i++) {
    const prev = pathNodes[i - 1];
    const curr = pathNodes[i];
    const next = pathNodes[i + 1];

    // Floor transition (lift or stairs)
    if (curr.floor !== next.floor) {
      const targetFloorEn = next.floor === 'B1' ? 'Basement 1' : 'Basement 2';
      const targetFloorHi = next.floor === 'B1' ? 'बेसमेंट 1' : 'बेसमेंट 2';
      const isLift = curr.kind === 'lift';
      instructions.push({
        id: `step-${stepCounter}`,
        stepIndex: stepCounter++,
        action: isLift ? 'lift' : 'stairs',
        distanceMeters: Math.max(5, Math.round(accumulatedDist)),
        nodeId: curr.id,
        floor: curr.floor,
        titleEn: isLift
          ? `Take ${curr.label} to ${targetFloorEn}`
          : `Use ${curr.label} to ${targetFloorEn}`,
        titleHi: isLift
          ? `${targetFloorHi} जाने के लिए ${curr.labelHi} लें`
          : `${targetFloorHi} जाने के लिए ${curr.labelHi} का उपयोग करें`,
        subEn: isLift
          ? 'Step-free elevator access to your vehicle floor.'
          : 'Exit staircase onto the parking corridor.',
        subHi: isLift
          ? 'आपकी मंज़िल के लिए सीढ़ी-मुक्त लिफ्ट।'
          : 'सीढ़ियों से बाहर निकलकर पार्किंग कॉरिडोर में जाएं।',
      });
      accumulatedDist = 0;
      continue;
    }

    if (prev.floor !== curr.floor) {
      accumulatedDist = 0;
      continue;
    }

    const segDist = Math.hypot(curr.x - prev.x, curr.y - prev.y) / PIXELS_PER_METER;
    accumulatedDist += segDist;

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;

    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    if (len1 < 1 || len2 < 1) continue;

    // Cross product in SVG screen coordinates (y points down):
    // cross > 0 means turning RIGHT relative to heading; cross < 0 means turning LEFT
    const cross = (v1x * v2y - v1y * v2x) / (len1 * len2);
    const dot = (v1x * v2x + v1y * v2y) / (len1 * len2);

    if (dot < 0.72) {
      const turnDir = cross > 0 ? 'right' : 'left';
      const distRounded = Math.max(4, Math.round(accumulatedDist));
      const zoneHintEn =
        next.x < 480
          ? 'towards Zone A'
          : next.x > 560
            ? 'towards Zone B'
            : 'along Central Walkway';
      const zoneHintHi =
        next.x < 480
          ? 'ज़ोन A की ओर'
          : next.x > 560
            ? 'ज़ोन B की ओर'
            : 'सेंट्रल वॉकवे के साथ';

      const isFinalBayTurn = next.kind === 'slot';
      instructions.push({
        id: `step-${stepCounter}`,
        stepIndex: stepCounter++,
        action: turnDir,
        distanceMeters: distRounded,
        nodeId: curr.id,
        floor: curr.floor,
        titleEn: isFinalBayTurn
          ? `Turn ${turnDir.toUpperCase()} into ${next.label}`
          : `Turn ${turnDir.toUpperCase()} after ${distRounded} metres`,
        titleHi: isFinalBayTurn
          ? `${next.labelHi} के लिए ${turnDir === 'right' ? 'दाएँ' : 'बाएँ'} मुड़ें`
          : `${distRounded} मीटर बाद ${turnDir === 'right' ? 'दाएँ' : 'बाएँ'} मुड़ें`,
        subEn: isFinalBayTurn
          ? `Your vehicle bay is immediately on your ${turnDir}.`
          : `Then continue straight ${zoneHintEn}.`,
        subHi: isFinalBayTurn
          ? `आपका वाहन स्लॉट ठीक आपके ${turnDir === 'right' ? 'दाईं' : 'बाईं'} ओर है।`
          : `फिर ${zoneHintHi} सीधे आगे बढ़ें।`,
      });
      accumulatedDist = 0;
    }
  }

  const last = pathNodes[pathNodes.length - 1];
  instructions.push({
    id: `step-${stepCounter}`,
    stepIndex: stepCounter++,
    action: 'arrive',
    distanceMeters: Math.max(2, Math.round(accumulatedDist)),
    nodeId: last.id,
    floor: last.floor,
    titleEn: `Arrive at ${last.label}`,
    titleHi: `${last.labelHi} पर पहुँच गए`,
    subEn: 'Your parked vehicle is right in front of you.',
    subHi: 'आपका पार्क किया गया वाहन ठीक सामने है।',
  });

  return instructions;
}

export function getInstructionText(
  instruction: TurnInstruction,
  lang: Language
): { title: string; sub: string } {
  return lang === 'hi'
    ? { title: instruction.titleHi, sub: instruction.subHi }
    : { title: instruction.titleEn, sub: instruction.subEn };
}

/**
 * Recommends optimal available parking slots nearest to the Central Mall Lift
 * using true Dijkstra route-distance calculations.
 */
export function recommendSmartSlots(
  slots: ParkingSlot[],
  floor: FloorId,
  options: { accessibilityMode?: boolean; preferEv?: boolean } = {}
): SmartSlotRecommendation[] {
  const floorSlots = slots.filter((s) => s.floor === floor && !s.occupied);
  if (floorSlots.length === 0) return [];

  const liftNode = `${floor}-LIFT-MAIN`;
  const distances = floorSlots.map((slot) => {
    const route = findShortestPath(liftNode, slot.id, {
      accessibilityMode: options.accessibilityMode,
    });
    const dist = route ? route.totalDistanceMeters : 999;
    return { slot, dist };
  });

  const maxDist = Math.max(...distances.map((d) => d.dist), 60);

  // Sort: if accessibilityMode, prioritize accessible slots first, then shortest distance;
  // if preferEv, prioritize EV slots first, then shortest distance
  distances.sort((a, b) => {
    if (options.accessibilityMode) {
      const aAcc = a.slot.type === 'accessible' ? 0 : 1;
      const bAcc = b.slot.type === 'accessible' ? 0 : 1;
      if (aAcc !== bAcc) return aAcc - bAcc;
    }
    if (options.preferEv) {
      const aEv = a.slot.type === 'ev' ? 0 : 1;
      const bEv = b.slot.type === 'ev' ? 0 : 1;
      if (aEv !== bEv) return aEv - bEv;
    }
    return a.dist - b.dist;
  });

  return distances.slice(0, 3).map(({ slot, dist }) => {
    const saved = Math.max(12, Math.round(maxDist - dist));
    const reason =
      slot.type === 'accessible' && options.accessibilityMode
        ? 'Priority accessible bay near step-free Central Lift'
        : slot.type === 'ev' && options.preferEv
          ? 'EV charging bay with minimal walk to Mall Lift'
          : 'Shortest walking path to Central Mall Lift';

    return {
      slot,
      distanceFromLiftMeters: dist,
      savedMeters: saved,
      nearestLandmark: `Central Mall Lift (${floor})`,
      reason,
    };
  });
}

export const STARTING_CHECKPOINTS: Array<{
  id: string;
  floor: FloorId;
  label: string;
  labelHi: string;
  kind: 'lift' | 'entrance' | 'stairs' | 'helpdesk';
}> = [
  { id: 'B2-LIFT-MAIN', floor: 'B2', label: 'Central Mall Lift (B2)', labelHi: 'सेंट्रल मॉल लिफ्ट (B2)', kind: 'lift' },
  { id: 'B2-HELPDESK', floor: 'B2', label: 'Help Desk (B2)', labelHi: 'हेल्प डेस्क (B2)', kind: 'helpdesk' },
  { id: 'B2-ENTRANCE', floor: 'B2', label: 'Entry Ramp (B2)', labelHi: 'प्रवेश रैंप (B2)', kind: 'entrance' },
  { id: 'B2-STAIRS-W', floor: 'B2', label: 'West Stairs (B2)', labelHi: 'वेस्ट सीढ़ियाँ (B2)', kind: 'stairs' },
  { id: 'B1-LIFT-MAIN', floor: 'B1', label: 'Central Mall Lift (B1)', labelHi: 'सेंट्रल मॉल लिफ्ट (B1)', kind: 'lift' },
  { id: 'B1-HELPDESK', floor: 'B1', label: 'Help Desk (B1)', labelHi: 'हेल्प डेस्क (B1)', kind: 'helpdesk' },
  { id: 'B1-ENTRANCE', floor: 'B1', label: 'Entry Ramp (B1)', labelHi: 'प्रवेश रैंप (B1)', kind: 'entrance' },
  { id: 'B1-STAIRS-E', floor: 'B1', label: 'East Stairs (B1)', labelHi: 'ईस्ट सीढ़ियाँ (B1)', kind: 'stairs' },
];
