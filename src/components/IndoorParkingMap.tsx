import React, { useMemo } from 'react';
import type { ComputedRoute, FloorId, ParkingSlot } from '../types/parking';
import { getSlotGeometry, MAP_HEIGHT, MAP_WIDTH } from '../utils/dijkstra';
import { palette, slotColors } from '../theme/palette';

interface IndoorParkingMapProps {
  floor: FloorId;
  slots: ParkingSlot[];
  route: ComputedRoute | null;
  destinationSlotId: string;
  userPosition: { x: number; y: number; floor: FloorId; headingDeg: number };
  zoom: number;
  highContrast?: boolean;
  isometric?: boolean;
  onSelectSlot?: (slotId: string) => void;
  onSelectCheckpoint?: (nodeId: string) => void;
}

export function IndoorParkingMap({
  floor,
  slots,
  route,
  destinationSlotId,
  userPosition,
  zoom,
  highContrast = false,
  isometric = false,
  onSelectSlot,
  onSelectCheckpoint,
}: IndoorParkingMapProps) {
  const floorSlots = useMemo(
    () => slots.filter((s) => s.floor === floor),
    [slots, floor]
  );

  // Build SVG path segments for the current floor only
  const floorRoutePoints = useMemo(() => {
    if (!route) return [];
    return route.nodes.filter((n) => n.floor === floor);
  }, [route, floor]);

  const routePathD = useMemo(() => {
    if (floorRoutePoints.length < 2) return '';
    return floorRoutePoints
      .map((n, idx) => `${idx === 0 ? 'M' : 'L'} ${n.x} ${n.y}`)
      .join(' ');
  }, [floorRoutePoints]);

  const destNode = useMemo(() => {
    if (!route) return null;
    const last = route.nodes[route.nodes.length - 1];
    return last && last.floor === floor ? last : null;
  }, [route, floor]);

  // Support pillars along medians
  const pillars = [
    [136, 314],
    [252, 314],
    [368, 314],
    [470, 314],
    [570, 314],
    [684, 314],
    [798, 314],
    [904, 314],
    [486, 152],
    [554, 152],
    [486, 400],
    [554, 400],
  ];

  return (
    <div
      className={`relative w-full h-full min-h-[340px] lg:min-h-0 overflow-hidden select-none rounded-2xl border border-gold-400/30 ${isometric ? 'bg-[radial-gradient(ellipse_at_50%_35%,#34404a_0%,#18232d_58%,#0c141b_100%)]' : 'bg-wine-950'}`}
      data-testid="indoor-svg-map-container"
      style={{ perspective: isometric ? '1500px' : undefined }}
    >
      <div
        className="lg:absolute lg:inset-0 transition-transform duration-200 ease-out origin-center p-2 sm:p-3 w-full h-full flex items-center justify-center"
        style={{
          transform: `scale(${zoom})${isometric ? ' rotateX(25deg) rotateZ(-2deg) translateY(-10px)' : ''}`,
          transformStyle: 'preserve-3d',
          filter: isometric ? 'drop-shadow(0 28px 24px rgba(0,0,0,.48))' : undefined,
          transition: 'transform 500ms cubic-bezier(.2,.8,.2,1), filter 500ms ease',
        }}
      >
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full max-w-[1040px] max-h-full block drop-shadow-2xl"
          role="img"
          aria-label={`Interactive underground parking map for ${
            floor === 'B1' ? 'Basement 1' : 'Basement 2'
          }`}
        >
          <defs>
            <linearGradient id="slabBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={highContrast ? '#0A0203' : '#342B2D'} />
              <stop offset="100%" stopColor={highContrast ? '#050102' : '#171719'} />
            </linearGradient>
            <linearGradient id="roadSurface" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3B3033" />
              <stop offset="50%" stopColor="#5A4147" />
              <stop offset="100%" stopColor="#3B3033" />
            </linearGradient>
            <filter id="goldRouteGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer Garage Foundation */}
          <rect
            x="16"
            y="18"
            width={MAP_WIDTH - 32}
            height={MAP_HEIGHT - 36}
            rx="22"
            fill="url(#slabBg)"
            stroke={highContrast ? '#E8A0A8' : 'rgba(205,170,116,0.35)'}
            strokeWidth="3"
          />

          {/* Floor grid texture */}
          <g stroke="rgba(205,170,116,0.12)" strokeWidth="1">
            {[160, 280, 400, 520, 640, 760, 880].map((gx) => (
              <line key={`vx-${gx}`} x1={gx} y1="24" x2={gx} y2="626" />
            ))}
            {[120, 240, 360, 480].map((gy) => (
              <line key={`hy-${gy}`} x1="22" y1={gy} x2="1018" y2={gy} />
            ))}
          </g>

          {/* Driving Roadways */}
          <g>
            <rect x="86" y="88" width="868" height="48" rx="14" fill="url(#roadSurface)" />
            <rect x="86" y="88" width="48" height="390" rx="14" fill="url(#roadSurface)" />
            <rect x="906" y="88" width="48" height="390" rx="14" fill="url(#roadSurface)" />
            <rect x="86" y="196" width="868" height="44" rx="10" fill="url(#roadSurface)" />
            <rect x="86" y="422" width="868" height="46" rx="12" fill="url(#roadSurface)" />

            {/* Dash markings */}
            <g stroke="#E8A0A8" strokeWidth="1.8" strokeDasharray="8 8" opacity="0.45">
              <line x1="145" y1="112" x2="895" y2="112" />
              <line x1="140" y1="218" x2="475" y2="218" />
              <line x1="565" y1="218" x2="900" y2="218" />
              <line x1="140" y1="444" x2="475" y2="444" />
              <line x1="565" y1="444" x2="900" y2="444" />
            </g>

            {/* Painted arrows */}
            <g fill="#F0BFC4" opacity="0.6">
              <polygon points="240,106 254,112 240,118" />
              <polygon points="780,106 794,112 780,118" />
              <polygon points="104,280 112,294 120,280" />
              <polygon points="922,294 930,280 938,294" />
            </g>
          </g>

          {/* Central Pedestrian Walkway Spine */}
          <rect
            x="492"
            y="84"
            width="56"
            height="466"
            rx="10"
            fill="#5A4147"
            stroke="rgba(205,170,116,0.3)"
            strokeWidth="1.5"
          />
          <g fill="#E8A0A8" opacity="0.4">
            {[102, 112, 122, 208, 218, 228, 434, 444, 454].map((cy) => (
              <rect key={`cw-${cy}`} x="500" y={cy} width="40" height="3" rx="1.5" />
            ))}
          </g>

          {/* Zone Stencils */}
          <text
            x="304"
            y="340"
            textAnchor="middle"
            fill="#F0BFC4"
            opacity="0.35"
            fontSize="14"
            fontWeight="700"
            letterSpacing="3"
            fontFamily="Cormorant Garamond, serif"
          >
            {floor === 'B1' ? 'BASEMENT 1 · ZONE A' : 'BASEMENT 2 · ZONE A'}
          </text>
          <text
            x="736"
            y="340"
            textAnchor="middle"
            fill="#F0BFC4"
            opacity="0.35"
            fontSize="14"
            fontWeight="700"
            letterSpacing="3"
            fontFamily="Cormorant Garamond, serif"
          >
            {floor === 'B1' ? 'BASEMENT 1 · ZONE B' : 'BASEMENT 2 · ZONE B'}
          </text>

          {/* Concrete Pillars */}
          {pillars.map(([px, py], i) => (
            <rect
              key={`pillar-${i}`}
              x={px - 6}
              y={py - 6}
              width="12"
              height="12"
              rx="2"
              fill="#79565C"
              stroke="#E8A0A8"
              strokeWidth="1"
            />
          ))}

          {/* Mall Lobby Concourse */}
          <rect
            x="315"
            y="500"
            width="410"
            height="112"
            rx="16"
            fill="#4A3339"
            stroke="rgba(205,170,116,0.4)"
            strokeWidth="2"
          />
          <text
            x="520"
            y="522"
            textAnchor="middle"
            fill="#F0BFC4"
            fontSize="10"
            fontWeight="700"
            letterSpacing="2"
          >
            MALL ACCESS CONCOURSE
          </text>

          {/* CHECKPOINTS */}
          {/* Entry Ramp */}
          <g
            onClick={() => onSelectCheckpoint?.(`${floor}-ENTRANCE`)}
            className="cursor-pointer"
          >
            <rect
              x="46"
              y="38"
              width="132"
              height="42"
              rx="10"
              fill="#1C2E15"
              stroke="#4F6B3A"
              strokeWidth="1.5"
            />
            <text x="112" y="56" textAnchor="middle" fill="#E6EDD9" fontSize="10" fontWeight="800">
              ENTRY RAMP
            </text>
            <text x="112" y="70" textAnchor="middle" fill="#E8A0A8" fontSize="9">
              {floor} INTAKE
            </text>
          </g>

          {/* Exit Ramp */}
          <g
            onClick={() => onSelectCheckpoint?.(`${floor}-EXIT`)}
            className="cursor-pointer"
          >
            <rect
              x="862"
              y="38"
              width="132"
              height="42"
              rx="10"
              fill="#5A4147"
              stroke="#B35862"
              strokeWidth="1.5"
            />
            <text x="928" y="56" textAnchor="middle" fill="#F3E1E1" fontSize="10" fontWeight="800">
              EXIT RAMP
            </text>
            <text x="928" y="70" textAnchor="middle" fill="#E8A0A8" fontSize="9">
              TO STREET
            </text>
          </g>

          {/* North Lift */}
          <g
            onClick={() => onSelectCheckpoint?.(`${floor}-LIFT-NORTH`)}
            className="cursor-pointer"
          >
            <rect
              x="464"
              y="38"
              width="112"
              height="42"
              rx="10"
              fill="#4A3339"
              stroke="#E8A0A8"
              strokeWidth="1.5"
            />
            <text x="520" y="57" textAnchor="middle" fill="#F0BFC4" fontSize="10" fontWeight="800">
              NORTH LIFT
            </text>
            <text x="520" y="70" textAnchor="middle" fill="#F4EADE" fontSize="8.5">
              Step-free B1↔B2
            </text>
          </g>

          {/* Central Mall Lift */}
          <g
            onClick={() => onSelectCheckpoint?.(`${floor}-LIFT-MAIN`)}
            className="cursor-pointer"
          >
            <rect
              x="462"
              y="536"
              width="116"
              height="64"
              rx="12"
              fill="#5A4147"
              stroke="#E8A0A8"
              strokeWidth="2.2"
            />
            <text x="520" y="555" textAnchor="middle" fill="#F3E8D2" fontSize="11" fontWeight="800">
              CENTRAL LIFT
            </text>
            <text x="520" y="585" textAnchor="middle" fill="#E8A0A8" fontSize="9">
              Step-free Lobby
            </text>
          </g>

          {/* Help Desk */}
          <g
            onClick={() => onSelectCheckpoint?.(`${floor}-HELPDESK`)}
            className="cursor-pointer"
          >
            <rect
              x="336"
              y="544"
              width="110"
              height="48"
              rx="11"
              fill="#3A2A15"
              stroke="#E8A0A8"
              strokeWidth="1.5"
            />
            <text x="391" y="565" textAnchor="middle" fill="#F3E8D2" fontSize="10.5" fontWeight="800">
              HELP DESK
            </text>
            <text x="391" y="580" textAnchor="middle" fill="#F0BFC4" fontSize="9">
              Valet & Security
            </text>
          </g>

          {/* QR Kiosk */}
          <g>
            <rect
              x="594"
              y="544"
              width="112"
              height="48"
              rx="11"
              fill="#4A3339"
              stroke="rgba(205,170,116,0.4)"
              strokeWidth="1.5"
            />
            <text x="650" y="565" textAnchor="middle" fill="#F0BFC4" fontSize="10" fontWeight="700">
              QR PILLAR
            </text>
            <text x="650" y="580" textAnchor="middle" fill="#F4EADE" fontSize="9">
              Indoor Checkpoint
            </text>
          </g>

          {/* West Stairs */}
          <g
            onClick={() => onSelectCheckpoint?.(`${floor}-STAIRS-W`)}
            className="cursor-pointer"
          >
            <rect
              x="28"
              y="298"
              width="52"
              height="68"
              rx="10"
              fill="#4A3339"
              stroke="rgba(205,170,116,0.4)"
              strokeWidth="1.5"
            />
            <path d="M40 344 H48 V336 H56 V328 H64 V320 H70" fill="none" stroke="#E8A0A8" strokeWidth="2" />
            <text x="54" y="358" textAnchor="middle" fill="#F0BFC4" fontSize="8.5" fontWeight="700">
              STAIRS
            </text>
          </g>

          {/* East Stairs */}
          <g
            onClick={() => onSelectCheckpoint?.(`${floor}-STAIRS-E`)}
            className="cursor-pointer"
          >
            <rect
              x="960"
              y="298"
              width="52"
              height="68"
              rx="10"
              fill="#4A3339"
              stroke="rgba(205,170,116,0.4)"
              strokeWidth="1.5"
            />
            <path d="M972 344 H980 V336 H988 V328 H996 V320 H1002" fill="none" stroke="#E8A0A8" strokeWidth="2" />
            <text x="986" y="358" textAnchor="middle" fill="#F0BFC4" fontSize="8.5" fontWeight="700">
              STAIRS
            </text>
          </g>

          {/* PARKING BAYS */}
          <g>
            {floorSlots.map((slot) => {
              const g = getSlotGeometry(slot.floor, slot.zone, slot.number);
              const isDest = slot.id === destinationSlotId;

              let fill: string = slotColors.free.fill;
              let stroke: string = slotColors.free.stroke;
              let textColor: string = '#4A3339';

              if (isDest) {
                fill = slotColors.yours.fill;
                stroke = slotColors.yours.stroke;
                textColor = '#F6ECE2';
              } else if (slot.occupied) {
                fill = slotColors.taken.fill;
                stroke = slotColors.taken.stroke;
                textColor = '#5A4147';
              } else if (slot.type === 'ev') {
                fill = slotColors.ev.fill;
                stroke = slotColors.ev.stroke;
                textColor = '#7A5B2C';
              } else if (slot.type === 'accessible') {
                fill = slotColors.access.fill;
                stroke = slotColors.access.stroke;
                textColor = '#5C1520';
              }

              return (
                <g
                  key={slot.id}
                  onClick={() => onSelectSlot?.(slot.id)}
                  className="cursor-pointer"
                >
                  <title>
                    {slot.id} · {slot.occupied ? `Occupied (${slot.vehiclePlate || 'Car'})` : 'Available'} ({slot.type})
                  </title>
                  <rect
                    x={g.x}
                    y={g.y}
                    width={g.width}
                    height={g.height}
                    rx="5"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isDest ? 3 : 1.2}
                    strokeDasharray={slot.type === 'ev' && !isDest && !slot.occupied ? '4 2' : undefined}
                  />

                  {slot.occupied && !isDest && (
                    <rect
                      x={g.x + 6}
                      y={g.y + 8}
                      width={g.width - 12}
                      height={g.height - 22}
                      rx="4"
                      fill="#5A4147"
                      opacity="0.3"
                    />
                  )}

                  <text
                    x={g.centerX}
                    y={g.y + g.height - 7}
                    textAnchor="middle"
                    fill={textColor}
                    fontSize="9.5"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {String(slot.number).padStart(2, '0')}
                  </text>

                  {slot.type === 'ev' && (
                    <text
                      x={g.centerX}
                      y={g.y + 13}
                      textAnchor="middle"
                      fill="#C47A84"
                      fontSize="8"
                      fontWeight="700"
                    >
                      ⚡EV
                    </text>
                  )}
                  {slot.type === 'accessible' && (
                    <text
                      x={g.centerX}
                      y={g.y + 13}
                      textAnchor="middle"
                      fill="#5C1520"
                      fontSize="8"
                      fontWeight="700"
                    >
                      ♿
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* CHAMPAGNE GOLD NAVIGATION ROUTE */}
          {routePathD && (
            <g>
              {/* Outer soft glow */}
              <path
                d={routePathD}
                fill="none"
                stroke="#E8A0A8"
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.25"
                filter="url(#goldRouteGlow)"
              />
              {/* Main gold line */}
              <path
                d={routePathD}
                fill="none"
                stroke="#D98993"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Animated dash flow */}
              <path
                d={routePathD}
                fill="none"
                stroke="#E8A0A8"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="12 12"
                className="route-line"
              />
            </g>
          )}

          {/* YOUR CAR DESTINATION PIN */}
          {destNode && (
            <g transform={`translate(${destNode.x}, ${destNode.y})`}>
              <circle r="18" fill="#E8A0A8" opacity="0.25" />
              <path
                d="M0,-28 C-9,-28 -16,-21 -16,-12 C-16,-2 0,10 0,10 C0,10 16,-2 16,-12 C16,-21 9,-28 0,-28 Z"
                fill="#D98993"
                stroke="#E8A0A8"
                strokeWidth="2.5"
              />
              <circle cx="0" cy="-12" r="5" fill="#E8A0A8" />
              <rect
                x="-38"
                y="-52"
                width="76"
                height="20"
                rx="6"
                fill="#4A3339"
                stroke="#E8A0A8"
                strokeWidth="1.2"
              />
              <text
                x="0"
                y="-39"
                textAnchor="middle"
                fill="#F3E8D2"
                fontSize="9.5"
                fontWeight="700"
                fontFamily="monospace"
              >
                {destinationSlotId}
              </text>
            </g>
          )}

          {/* USER LOCATION MARKER */}
          {userPosition.floor === floor && (
            <g
              transform={`translate(${userPosition.x}, ${userPosition.y})`}
              data-testid="user-location-marker"
            >
              <g transform={`rotate(${userPosition.headingDeg})`}>
                <circle r="13" fill="#E8A0A8" stroke="#4A3339" strokeWidth="3" />
                <polygon points="0,-9 6,6 0,3 -6,6" fill="#4A3339" />
              </g>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
