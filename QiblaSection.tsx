
import React, { useState, useEffect, useMemo } from 'react';
import { Compass, Navigation, MapPin } from 'lucide-react';
import { Language } from '../types';
import { getT } from '../translations';

interface QiblaSectionProps {
  language: Language;
}

const QiblaSection: React.FC<QiblaSectionProps> = ({ language }) => {
  const [heading, setHeading] = useState<number | null>(null);
  const [qiblaDir, setQiblaDir] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locationLoaded, setLocationLoaded] = useState(false);
  
  const T = useMemo(() => getT(language), [language]);

  const calculateQibla = (lat: number, lon: number) => {
    const kaabaLat = 21.4225 * Math.PI / 180;
    const kaabaLon = 39.8262 * Math.PI / 180;
    const myLat = lat * Math.PI / 180;
    const myLon = lon * Math.PI / 180;

    const y = Math.sin(kaabaLon - myLon);
    const x = Math.cos(myLat) * Math.tan(kaabaLat) - Math.sin(myLat) * Math.cos(kaabaLon - myLon);
    let qibla = Math.atan2(y, x) * 180 / Math.PI;
    return (qibla + 360) % 360;
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const dir = calculateQibla(position.coords.latitude, position.coords.longitude);
          setQiblaDir(dir);
          setLocationLoaded(true);
        },
        () => setError("Localisation requise")
      );
    }

    const handleOrientation = (event: any) => {
      let compass = event.webkitCompassHeading || event.alpha;
      if (compass !== null && compass !== undefined) {
        setHeading(compass);
      }
    };

    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', handleOrientation, true);
    } else {
      setError(T.compassError);
    }

    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [T]);

  const rotation = heading !== null && qiblaDir !== null ? (qiblaDir - heading) : 0;

  return (
    <div className="flex flex-col items-center justify-center p-4 space-y-8 animate-in fade-in zoom-in duration-500">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-emerald-900">{T.qibla}</h2>
        <p className="text-gray-500 text-sm">Tournez votre appareil pour trouver la direction</p>
      </div>

      <div className="relative w-72 h-72">
        {/* Decorative Ring */}
        <div className="absolute inset-0 rounded-full border-8 border-emerald-50 shadow-inner" />
        
        {/* Direction Indicator */}
        <div 
          className="absolute inset-0 flex items-center justify-center transition-transform duration-300 ease-out"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          <div className="relative w-full h-full">
            {/* The Arrow/Needle */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -mt-4">
               <div className="w-12 h-12 bg-white rounded-full shadow-lg border-2 border-emerald-500 flex items-center justify-center z-10">
                 <img src="https://cdn-icons-png.flaticon.com/512/106/106137.png" alt="Kaaba" className="w-8 h-8 object-contain" />
               </div>
            </div>
            
            {/* Center Pin */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-emerald-600 rounded-full shadow-md z-20 border-2 border-white" />
            
            {/* Golden Needle */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 h-32 w-1.5 bg-gradient-to-t from-emerald-600 to-amber-400 rounded-full origin-bottom" style={{ top: '0' }} />
          </div>
        </div>

        {/* Static Compass Points */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-64 h-64 rounded-full border border-dashed border-gray-200" />
          <span className="absolute top-2 font-bold text-gray-400">N</span>
          <span className="absolute bottom-2 font-bold text-gray-400">S</span>
          <span className="absolute left-2 font-bold text-gray-400">W</span>
          <span className="absolute right-2 font-bold text-gray-400">E</span>
        </div>
      </div>

      <div className="bg-white px-6 py-4 rounded-3xl shadow-sm border border-emerald-50 w-full text-center">
        {error ? (
          <p className="text-red-500 text-sm font-medium">{error}</p>
        ) : !locationLoaded ? (
          <div className="flex items-center justify-center gap-2 text-emerald-600">
            <MapPin size={16} className="animate-bounce" />
            <p className="text-sm font-medium">Recherche de votre position...</p>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 text-emerald-700">
            <Navigation size={18} className="rotate-45" />
            <p className="font-bold">Angle: {Math.round(qiblaDir || 0)}° Nord-Est</p>
          </div>
        )}
      </div>

      {/* Manual Request Button for iOS */}
      {typeof (DeviceOrientationEvent as any).requestPermission === 'function' && (
        <button 
          onClick={() => (DeviceOrientationEvent as any).requestPermission()}
          className="px-6 py-3 bg-emerald-600 text-white rounded-full font-bold shadow-md hover:bg-emerald-700 transition-colors"
        >
          Activer la boussole (iOS)
        </button>
      )}
    </div>
  );
};

export default QiblaSection;
