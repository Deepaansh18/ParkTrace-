/**
 * Single source of truth for colours used in JS (Recharts, SVG map, QR codes).
 * Tailwind classes cover everything else.
 */
export const palette = {
  wine950: "#3C2227",
  wine900: "#5A3038",
  wine800: "#81454F",
  wine700: "#A95763",
  wine600: "#C96F7B",
  wine500: "#D98993",
  gold100: "#FBEAEC",
  gold300: "#F0BFC4",
  gold400: "#E8A0A8",
  gold500: "#D98993",
  gold700: "#75414B",
  gold800: "#633942",
  cream50: "#FFFBFB",
  cream100: "#FBEAEC",
  cream200: "#FFF5F5",
  cream300: "#F7D9DC",
  taupe: "#B88C92",
  ink: "#5A3038",
  inkSoft: "#A95763",
  inkMuted: "#6B5548",
  line: "#E0CFBA",
  ok: "#4F6B3A",
  warn: "#8A5A12",
  bad: "#A4262C",
} as const;

/** Ordered series colours for bar / area / pie / radar charts. */
export const chartSeries = [
  palette.wine600,
  palette.gold500,
  palette.wine900,
  palette.taupe,
  "#B35862",
  palette.gold300,
];

/** Sankey pipeline stages: Arrivals → Registered → Parked → Retrieval → Exited */
export const sankeyStageColors: Record<string, string> = {
  arrivals: palette.wine900,
  registered: palette.wine700,
  parked: palette.wine600,
  retrieval: palette.gold500,
  exited: palette.gold700,
  dropoff: palette.taupe, // abandoned branch
};

/** Shared Recharts props so every chart looks like it belongs to the same house. */
export const chartTheme = {
  grid: { stroke: palette.line, strokeDasharray: "3 6" },
  axis: { stroke: palette.inkMuted, fontSize: 12, tickLine: false },
  tooltip: {
    contentStyle: {
      background: palette.wine900,
      border: `1px solid ${palette.gold400}`,
      borderRadius: 12,
      color: palette.cream100,
      boxShadow: "0 12px 30px -12px rgba(43,6,9,.5)",
    },
    labelStyle: { color: palette.gold300 },
    cursor: { fill: "rgba(205,170,116,.12)" },
  },
};

/** SVG parking-map colours (mirrors .slot-* classes in index.css). */
export const slotColors = {
  free:   { fill: "#E6EDD9", stroke: palette.ok },
  taken:  { fill: "#D6C3AE", stroke: palette.inkMuted },
  ev:     { fill: "#FBEAEC", stroke: "#97753F" },
  access: { fill: "#FFFBFB", stroke: palette.wine700 },
  yours:  { fill: palette.wine600, stroke: palette.gold400 },
  route:  palette.gold400,
};

/** QR codes: dark wine on cream scans fine and matches the brand. */
export const qrColors = { fgColor: palette.wine900, bgColor: palette.cream100 };
