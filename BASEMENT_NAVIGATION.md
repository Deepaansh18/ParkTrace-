# Basement Navigation Demo

This project now opens the indoor parking map in a perspective/isometric presentation by default. Use the **3D VIEW / 2D VIEW** control on the navigation screen to switch between the perspective presentation and the top-down floor plan.

## Sample facility layout

The B1 and B2 floor plans in `src/components/IndoorParkingMap.tsx` and the route graph in `src/utils/dijkstra.ts` are a fictional sample facility layout created for demonstration. They include entry/exit ramps, central and north lifts, stairs, a help desk, QR checkpoint marker, driving aisles, parking bays, and route nodes. Replace these coordinates and graph nodes with surveyed facility measurements before using this for real-world directions.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, sign in, and open **Navigate** (or `/#/navigate`). The navigation playback is currently a software simulation through the sample graph. GPS is not reliable in basements; real vehicle positioning requires installed indoor positioning infrastructure such as BLE/UWB anchors or checkpoint scans and a calibrated map.

## Validation note

The source edits were reviewed, but a production build could not be run in this Linux workspace because the ZIP contains Windows-installed dependencies and Vite/Rolldown's Linux native optional binding is missing. Reinstall dependencies on your computer with `npm install`, then run `npm run build`.
