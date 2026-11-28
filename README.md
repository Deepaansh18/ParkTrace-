# ParkTrace 🚗
### Smart Parking & Indoor Navigation System

ParkTrace is a smart parking management and vehicle-location application designed to make parking easier in multi-level parking facilities.

It helps users record where they parked, locate their vehicles later, and navigate through basement parking levels using an interactive parking map.

**Park your vehicle. Remember its location. Find it easily.**

---

## ✨ Key Features

### 🚘 Smart Parking
- Register and manage vehicle details.
- Scan a QR code or manually select a parking location.
- Generate and view digital parking tickets.
- Save parking information for future reference.

### 🧭 Indoor Navigation
- Interactive multi-level basement parking map.
- B1 and B2 sample parking layouts.
- 2D and perspective map views.
- Route calculation using the Dijkstra shortest-path algorithm.
- Simulated navigation playback.

### 🔍 Find My Car
- Search for a parked vehicle.
- Retrieve saved parking location details.
- View the corresponding floor and parking bay.

### 📊 Admin Dashboard
- View parking occupancy information.
- Monitor parking space availability.
- Access parking statistics and dashboard insights.
- Export occupancy data as CSV.

### 🎙️ Additional Features
- Parky voice assistant interface.
- English and Hindi language support.
- Parking history and digital ticket views.
- QR scanning support where camera access is available.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React 19 | User interface |
| TypeScript | Application logic and type safety |
| Vite | Development server and build tool |
| Tailwind CSS | Styling |
| Lucide React | Icons |
| Motion | UI animations |
| Recharts | Dashboard visualizations |
| HTML5 QR Code | QR scanning |
| QRCode | QR code generation |
| Google Gemini API | AI integration |

---

## 🏗️ Project Structure

```text
ParkTrace/
├── public/
├── src/
│   ├── assets/
│   │   └── images/
│   ├── components/
│   ├── context/
│   ├── data/
│   ├── theme/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── BASEMENT_NAVIGATION.md
├── DEPLOYMENT.md
├── RUN_LOCALLY.md
├── package.json
└── README.md
```

---

## 💻 Getting Started

### Prerequisites

- Node.js
- npm
- Git
- Visual Studio Code (recommended)

### 1. Clone the repository

```bash
git clone https://github.com/Deepaansh18/ParkTrace-.git
```

### 2. Navigate to the project directory

```bash
cd ParkTrace-
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

If your Gemini API integration requires an API key, create a `.env.local` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Keep API keys private. Never upload `.env.local` or expose credentials in public source code.

### 5. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually `http://localhost:3000`.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Creates a production build |
| `npm run preview` | Previews the production build |
| `npm run lint` | Runs TypeScript checks, if configured |

---

## 🗺️ How Indoor Navigation Works

ParkTrace uses a graph-based approach for its sample indoor parking navigation system.

1. Parking areas and navigation points are represented as nodes.
2. Connections between locations are represented as graph edges.
3. The Dijkstra algorithm calculates a shortest route through the graph.
4. The application displays the selected route on the indoor parking map.
5. Navigation playback demonstrates the route through the sample facility.

### Important Technical Note

The current B1 and B2 layouts are demonstration layouts. Navigation playback is simulated using the sample route graph.

GPS is generally unreliable in underground parking facilities. Real-world vehicle positioning would require additional infrastructure, such as BLE/UWB positioning anchors or QR checkpoint scans, along with a calibrated parking map.

---

## 🚀 Future Improvements

- Real-time parking occupancy updates.
- Integration with actual parking facility layouts.
- QR-based indoor navigation checkpoints.
- BLE/UWB-based indoor positioning.
- Backend database for persistent parking records.
- User authentication and role-based access.
- Cloud deployment and production integration.

---

## 🔐 Security

- Keep API keys and credentials in environment variables.
- Never commit `.env.local` or other secret files.
- Review environment configuration before deploying publicly.

---

## 👨‍💻 Author

**Deepaansh**

GitHub: [@Deepaansh18](https://github.com/Deepaansh18)

Project Repository: [ParkTrace](https://github.com/Deepaansh18/ParkTrace-)

---

## 📄 License

This project is currently available as a public repository. A separate open-source license has not yet been added.

---

<p align="center">
  **ParkTrace — Making Every Parking Spot Easy to Find.** 🚗
</p>
