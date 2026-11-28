import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Car, MapPinned, LayoutDashboard, Mic, Navigation } from 'lucide-react';
import { useParking } from '../context/ParkingContext';

/** Desktop: wine rail. Mobile: wine bottom bar. */
export default function Sidebar() {
  const { language } = useParking();
  const isHi = language === 'hi';

  const items = [
    { to: '/', label: isHi ? 'होम' : 'Home', icon: Home },
    { to: '/park', label: isHi ? 'पार्क' : 'Park', icon: Car },
    { to: '/find', label: isHi ? 'खोजें' : 'Find', icon: MapPinned },
    { to: '/navigate', label: isHi ? 'मैप' : 'Map', icon: Navigation },
    { to: '/parky', label: isHi ? 'पार्की' : 'Parky', icon: Mic },
    { to: '/admin', label: isHi ? 'ऑपरेटर' : 'Operator', icon: LayoutDashboard },
  ];

  return (
    <nav
      aria-label="Main"
      className="on-wine bg-wine-panel text-cream-100
                 fixed bottom-0 inset-x-0 z-40 flex justify-around border-t border-gold-400/30 py-2
                 md:static md:inset-auto md:w-64 md:flex-col md:justify-start md:gap-1 md:border-t-0 md:border-r md:px-4 md:py-8 select-none"
    >
      <div className="hidden md:block px-3 pb-8">
        <NavLink to="/" className="block no-underline">
          <p className="font-display text-2xl text-gold-300 font-semibold">ParkTrace</p>
          <p className="text-sm text-cream-300/80">Never forget where you parked.</p>
        </NavLink>
        <hr className="hairline mt-5" />
      </div>
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `flex min-h-[48px] items-center gap-3 rounded-xl px-4 py-2 text-sm md:text-base transition-colors
             flex-col md:flex-row
             ${isActive ? 'bg-gold-400 text-wine-900 font-semibold shadow-sm' : 'text-cream-200 hover:bg-wine-800'}`
          }
        >
          <Icon size={20} aria-hidden />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
export { Sidebar };
