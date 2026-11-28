import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import {
  Download,
  RotateCcw,
  AlertTriangle,
  Info,
  CheckCircle2,
  Search,
  Zap,
  Accessibility,
  Shield,
  LayoutGrid,
  LogOut,
  Layers,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { useParking } from '../context/ParkingContext';
import { getTranslations } from '../data/translations';
import { SIMULATED_24H_TREND, SIMULATED_PEAK_HOURS } from '../data/seedData';
import type { FloorId, SlotType, ZoneId } from '../types/parking';
import { calculateDurationMinutes, calculateParkingFee, sessionsToCsv } from '../utils/parkingLogic';
import { chartTheme, chartSeries, sankeyStageColors, palette } from '../theme/palette';

export function AdminDashboardView() {
  const {
    slots,
    sessions,
    activities,
    stats,
    language,
    settings,
    endParkingSession,
    updateSlotType,
    resetDemoData,
  } = useParking();
  const t = getTranslations(language);
  const isHi = language === 'hi';

  const [floorFilter, setFloorFilter] = useState<'ALL' | FloorId>('ALL');
  const [zoneFilter, setZoneFilter] = useState<'ALL' | ZoneId>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [opsPanel, setOpsPanel] = useState<'sessions' | 'available' | 'special'>('sessions');
  const [specialFloor, setSpecialFloor] = useState<FloorId>('B2');
  const [actionToast, setActionToast] = useState('');

  const showToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(''), 3000);
  };

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (floorFilter !== 'ALL' && s.floor !== floorFilter) return false;
      if (zoneFilter !== 'ALL' && s.zone !== zoneFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (q && !s.vehiclePlate.toLowerCase().includes(q) && !s.slotId.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sessions, floorFilter, zoneFilter, statusFilter, searchQuery]);

  const availableSlots = useMemo(
    () =>
      slots.filter((s) => {
        if (s.occupied) return false;
        if (floorFilter !== 'ALL' && s.floor !== floorFilter) return false;
        if (zoneFilter !== 'ALL' && s.zone !== zoneFilter) return false;
        return true;
      }),
    [slots, floorFilter, zoneFilter]
  );

  const floorDonutB1 = [
    { name: 'Occupied', value: stats.floors.B1.occupied, color: palette.wine600 },
    { name: 'Available', value: stats.floors.B1.available, color: palette.ok },
  ];
  const floorDonutB2 = [
    { name: 'Occupied', value: stats.floors.B2.occupied, color: palette.wine700 },
    { name: 'Available', value: stats.floors.B2.available, color: palette.ok },
  ];

  const handleExportCsv = () => {
    const csv = sessionsToCsv(sessions, settings.hourlyRate);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wheres-my-car-sessions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported parking sessions CSV.');
  };

  const handleResetDemo = () => {
    resetDemoData();
    showToast('Demonstration dataset restored (120 slots · 78 occupied · 42 available).');
  };

  const pipelineStages = [
    { id: 'arrivals', label: 'Arrivals', count: 140, color: sankeyStageColors.arrivals },
    { id: 'registered', label: 'Registered', count: 128, color: sankeyStageColors.registered },
    { id: 'parked', label: 'Parked', count: stats.occupiedSlots, color: sankeyStageColors.parked },
    { id: 'retrieval', label: 'Retrieval', count: 32, color: sankeyStageColors.retrieval },
    { id: 'exited', label: 'Exited', count: 62, color: sankeyStageColors.exited },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold text-wine-900">
            {t.admin.title}
          </h1>
          <p className="text-sm text-ink-soft mt-1">
            {t.admin.subtitle} ·{' '}
            <span className="text-wine-700 font-semibold">{t.common.simulatedAnalytics}</span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn btn-primary text-xs py-2 px-4 min-h-[40px] shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>{t.admin.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={handleResetDemo}
            className="btn btn-ghost text-xs py-2 px-4 min-h-[40px]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.admin.resetDemo}</span>
          </button>
        </div>
      </div>

      {actionToast && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-ok-soft border border-ok/40 text-xs font-semibold text-ok flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-ok shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* Top 6 KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="card p-4">
          <p className="text-xs text-ink-muted">Total Slots</p>
          <p className="text-2xl font-display font-bold tabular-nums text-wine-900 mt-1">
            {stats.totalSlots}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-ink-muted">Occupied</p>
          <p className="text-2xl font-display font-bold tabular-nums text-wine-700 mt-1">
            {stats.occupiedSlots}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-ink-muted">Available</p>
          <p className="text-2xl font-display font-bold tabular-nums text-ok mt-1">
            {stats.availableSlots}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-ink-muted">Active Sessions</p>
          <p className="text-2xl font-display font-bold tabular-nums text-gold-700 mt-1">
            {stats.activeTrackedSessions}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-ink-muted">Avg. Duration</p>
          <p className="text-2xl font-display font-bold tabular-nums text-wine-900 mt-1">
            {stats.averageDurationMinutes}m
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-ink-muted">Est. Revenue</p>
          <p className="text-2xl font-display font-bold tabular-nums text-ok mt-1">
            ₹{stats.estimatedRevenue}
          </p>
        </div>
      </section>

      {/* Sankey / Facility Pipeline Stages Strip */}
      <section className="card p-5 border border-line space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-wine-900 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-wine-700" />
            <span>Facility Vehicle Journey Pipeline</span>
          </h3>
          <span className="badge-sim">{t.badgeSim}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
          {pipelineStages.map((stg, idx) => (
            <div
              key={stg.id}
              className="p-3 rounded-xl border border-line bg-cream-100 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>{stg.label}</span>
                <span className="text-[10px] font-mono">Stage 0{idx + 1}</span>
              </div>
              <p
                className="text-xl font-display font-bold mt-1"
                style={{ color: stg.color }}
              >
                {stg.count}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Dynamic Operational Insights */}
      <section aria-label="Operational insights" className="grid md:grid-cols-3 gap-4">
        {stats.insights.map((ins) => (
          <div
            key={ins.id}
            className={`rounded-2xl border p-4 flex items-start gap-3 ${
              ins.severity === 'warning'
                ? 'bg-gold-100 border-gold-300 text-gold-900'
                : ins.severity === 'optimal'
                  ? 'bg-ok-soft border-ok/30 text-ink'
                  : 'bg-cream-50 border-line text-ink'
            }`}
          >
            {ins.severity === 'warning' ? (
              <AlertTriangle className="w-5 h-5 text-warn shrink-0 mt-0.5" />
            ) : ins.severity === 'optimal' ? (
              <CheckCircle2 className="w-5 h-5 text-ok shrink-0 mt-0.5" />
            ) : (
              <Info className="w-5 h-5 text-wine-700 shrink-0 mt-0.5" />
            )}
            <p className="text-xs leading-relaxed font-medium">{ins.message}</p>
          </div>
        ))}
      </section>

      {/* Recharts Grid */}
      <section className="grid lg:grid-cols-12 gap-5">
        {/* Floor-wise Occupancy Donuts */}
        <div className="lg:col-span-5 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-wine-900">Floor-wise Occupancy</h3>
            <span className="text-[11px] font-semibold text-ok">Live</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { title: 'Basement 1', data: floorDonutB1, stat: stats.floors.B1 },
              { title: 'Basement 2', data: floorDonutB2, stat: stats.floors.B2 },
            ].map((item) => (
              <div key={item.title} className="text-center">
                <div className="h-36 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={item.data}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={36}
                        outerRadius={54}
                        paddingAngle={3}
                        stroke="none"
                        isAnimationActive={false}
                      >
                        {item.data.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={chartTheme.tooltip.contentStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-sm font-bold text-wine-900">{item.title}</p>
                <p className="text-xs font-mono tabular-nums text-ink-muted mt-0.5">
                  {item.stat.occupied}/{item.stat.total} ({item.stat.rate}%)
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 24-Hour Occupancy Trend */}
        <div className="lg:col-span-7 card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-wine-900">24-Hour Occupancy Trend</h3>
              <p className="text-[11px] text-ink-muted">
                Hourly facility fill rate (%) · {t.common.simulatedAnalytics}
              </p>
            </div>
            <span className="badge-sim">{t.badgeSim}</span>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={SIMULATED_24H_TREND}>
                <defs>
                  <linearGradient id="wineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={palette.wine600} stopOpacity={0.4} />
                    <stop offset="95%" stopColor={palette.wine600} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" stroke={chartTheme.grid.stroke} />
                <XAxis dataKey="hour" stroke={chartTheme.axis.stroke} fontSize={11} />
                <YAxis stroke={chartTheme.axis.stroke} fontSize={11} unit="%" />
                <Tooltip contentStyle={chartTheme.tooltip.contentStyle} />
                <Area
                  type="monotone"
                  dataKey="occupancy"
                  stroke={palette.wine600}
                  strokeWidth={2.5}
                  fill="url(#wineAreaGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Peak-Hour Vehicle Flow */}
        <div className="lg:col-span-6 card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-wine-900">Peak-Hour Vehicle Flow</h3>
              <p className="text-[11px] text-ink-muted">
                Arrivals vs. departures · {t.common.simulatedAnalytics}
              </p>
            </div>
            <span className="badge-sim">{t.badgeSim}</span>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SIMULATED_PEAK_HOURS}>
                <CartesianGrid strokeDasharray="3 6" stroke={chartTheme.grid.stroke} />
                <XAxis dataKey="window" stroke={chartTheme.axis.stroke} fontSize={11} />
                <YAxis stroke={chartTheme.axis.stroke} fontSize={11} />
                <Tooltip contentStyle={chartTheme.tooltip.contentStyle} />
                <Bar dataKey="arrivals" name="Arrivals" fill={palette.wine600} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="departures" name="Departures" fill={palette.gold500} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Zone Utilization Heatmap */}
        <div className="lg:col-span-6 card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-wine-900">Zone-Utilization Heatmap</h3>
              <p className="text-[11px] text-ink-muted">
                Click any zone to filter tracked sessions below
              </p>
            </div>
            <span className="text-[11px] font-semibold text-ok">Live Bays</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {stats.zones.map((z) => {
              const zSlots = slots.filter((s) => s.floor === z.floor && s.zone === z.zone);
              const heatColor =
                z.rate >= 80
                  ? 'border-wine-600 bg-wine-50'
                  : z.rate >= 60
                    ? 'border-gold-400 bg-gold-50'
                    : 'border-ok/40 bg-ok-soft';

              return (
                <button
                  key={`${z.floor}-${z.zone}`}
                  type="button"
                  onClick={() => {
                    setFloorFilter(z.floor);
                    setZoneFilter(z.zone);
                    setOpsPanel('sessions');
                  }}
                  className={`text-left p-3.5 rounded-xl border transition-colors hover:brightness-95 cursor-pointer ${heatColor}`}
                >
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-bold text-wine-900">{z.label}</span>
                    <span className="font-mono font-bold tabular-nums text-ink">{z.rate}%</span>
                  </div>
                  <div className="grid grid-cols-10 gap-1">
                    {zSlots.map((slot) => (
                      <span
                        key={slot.id}
                        className={`h-2.5 rounded-sm ${
                          slot.occupied ? 'bg-wine-600' : 'bg-ok'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-ink-muted mt-2 font-mono tabular-nums">
                    {z.occupied} full · {z.available} open
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* OPERATIONS MANAGEMENT TABS */}
      <section className="card p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-pill bg-cream-100 border border-line self-start"
            role="tablist"
            aria-label="Admin management panels"
          >
            <button
              type="button"
              role="tab"
              aria-selected={opsPanel === 'sessions'}
              onClick={() => setOpsPanel('sessions')}
              className={`px-4 py-1.5 rounded-pill text-xs font-semibold cursor-pointer whitespace-nowrap ${
                opsPanel === 'sessions'
                  ? 'bg-wine-600 text-cream-100 shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.admin.activeTableTitle} ({sessions.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={opsPanel === 'available'}
              onClick={() => setOpsPanel('available')}
              className={`px-4 py-1.5 rounded-pill text-xs font-semibold cursor-pointer whitespace-nowrap ${
                opsPanel === 'available'
                  ? 'bg-wine-600 text-cream-100 shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Available Slots ({stats.availableSlots})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={opsPanel === 'special'}
              onClick={() => setOpsPanel('special')}
              className={`px-4 py-1.5 rounded-pill text-xs font-semibold cursor-pointer whitespace-nowrap ${
                opsPanel === 'special'
                  ? 'bg-wine-600 text-cream-100 shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.admin.manageSpecial}
            </button>
          </div>

          {opsPanel !== 'special' && (
            <div className="flex flex-wrap items-center gap-2">
              {opsPanel === 'sessions' && (
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter plate or slot..."
                    aria-label="Filter admin sessions"
                    className="field h-9 pl-8 pr-3 text-xs w-48"
                  />
                </div>
              )}

              <select
                value={floorFilter}
                onChange={(e) => setFloorFilter(e.target.value as 'ALL' | FloorId)}
                aria-label="Filter by floor"
                className="field h-9 px-3 text-xs w-32"
              >
                <option value="ALL">All Floors</option>
                <option value="B1">Basement 1</option>
                <option value="B2">Basement 2</option>
              </select>

              <select
                value={zoneFilter}
                onChange={(e) => setZoneFilter(e.target.value as 'ALL' | ZoneId)}
                aria-label="Filter by zone"
                className="field h-9 px-3 text-xs w-28"
              >
                <option value="ALL">All Zones</option>
                <option value="ZA">Zone A</option>
                <option value="ZB">Zone B</option>
              </select>
            </div>
          )}
        </div>

        {/* PANEL 1: TRACKED SESSIONS TABLE */}
        {opsPanel === 'sessions' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line text-xs font-semibold text-ink-muted">
                  <th className="py-3 pr-4">Vehicle Plate</th>
                  <th className="py-3 px-4">Slot Details</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Duration</th>
                  <th className="py-3 px-4 text-right">Fee</th>
                  <th className="py-3 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70 text-sm">
                {filteredSessions.map((s) => {
                  const mins = calculateDurationMinutes(s.startTime, s.endTime);
                  const fee =
                    s.status === 'completed' && typeof s.feePaid === 'number'
                      ? s.feePaid
                      : calculateParkingFee(s.startTime, settings.hourlyRate, s.endTime);

                  return (
                    <tr key={s.id} className="hover:bg-cream-100 transition-colors">
                      <td className="py-3.5 pr-4">
                        <p className="font-mono font-bold text-wine-900">{s.vehiclePlate}</p>
                        <p className="text-xs text-ink-muted">
                          {s.vehicleType}
                          {s.model ? ` · ${s.model}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-mono font-semibold text-wine-700">{s.slotId}</p>
                        <p className="text-xs text-ink-muted">
                          {s.floor === 'B1' ? 'Basement 1' : 'Basement 2'} ·{' '}
                          {s.zone === 'ZA' ? 'Zone A' : 'Zone B'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            s.status === 'active' ? 'text-ok' : 'text-ink-muted'
                          }`}
                        >
                          {s.status === 'active' ? 'Active' : 'Completed'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-ink text-xs">
                        {mins}m
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-ok text-xs font-semibold">
                        ₹{fee}
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        {s.status === 'active' ? (
                          <button
                            type="button"
                            onClick={() => {
                              endParkingSession(s.id);
                              showToast(`Ended session for ${s.vehiclePlate}. Slot ${s.slotId} is now available.`);
                            }}
                            className="btn btn-ghost text-xs py-1 px-3 min-h-[32px] text-bad border-bad"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>End Session</span>
                          </button>
                        ) : (
                          <span className="text-xs text-ink-muted">Closed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* PANEL 2: VIEW AVAILABLE SLOTS */}
        {opsPanel === 'available' && (
          <div className="space-y-4">
            <p className="text-xs text-ink-muted">
              Showing <strong className="text-wine-900">{availableSlots.length}</strong> open bays.
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2.5">
              {availableSlots.map((slot) => (
                <div
                  key={slot.id}
                  className="p-2.5 rounded-xl bg-ok-soft border border-ok/30 text-center"
                >
                  <p className="font-mono text-xs font-bold text-ok">{slot.id}</p>
                  <p className="text-[10px] text-ink-muted capitalize mt-0.5">{slot.type}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PANEL 3: MANAGE SPECIAL SLOTS */}
        {opsPanel === 'special' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-ink-muted">
                Assign EV Charging, Accessible, or Reserved designations to any bay.
              </p>
              <div className="flex items-center gap-2">
                {(['B1', 'B2'] as FloorId[]).map((fl) => (
                  <button
                    key={fl}
                    type="button"
                    onClick={() => setSpecialFloor(fl)}
                    className={`btn text-xs py-1 px-3 min-h-[34px] ${
                      specialFloor === fl ? 'btn-primary' : 'btn-ghost'
                    }`}
                  >
                    {fl === 'B1' ? 'Basement 1' : 'Basement 2'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto pr-1">
              {slots
                .filter((s) => s.floor === specialFloor)
                .map((slot) => (
                  <div
                    key={slot.id}
                    className="p-3 rounded-xl bg-cream-100 border border-line flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-wine-900 flex items-center gap-1.5">
                        {slot.type === 'ev' && <Zap className="w-3.5 h-3.5 text-gold-700" />}
                        {slot.type === 'accessible' && (
                          <Accessibility className="w-3.5 h-3.5 text-wine-700" />
                        )}
                        {slot.type === 'reserved' && (
                          <Shield className="w-3.5 h-3.5 text-warn" />
                        )}
                        {slot.type === 'regular' && (
                          <LayoutGrid className="w-3.5 h-3.5 text-ink-muted" />
                        )}
                        {slot.id}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {slot.occupied ? `Occupied (${slot.vehiclePlate})` : 'Available'}
                      </p>
                    </div>
                    <select
                      value={slot.type}
                      onChange={(e) => {
                        const nextType = e.target.value as SlotType;
                        updateSlotType(slot.id, nextType);
                        showToast(`Slot ${slot.id} set to ${nextType.toUpperCase()}.`);
                      }}
                      aria-label={`Category for ${slot.id}`}
                      className="field h-8 px-2 text-xs w-32"
                    >
                      <option value="regular">Regular</option>
                      <option value="ev">EV Charging</option>
                      <option value="accessible">Accessible</option>
                      <option value="reserved">Reserved</option>
                    </select>
                  </div>
                ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
