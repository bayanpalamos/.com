
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Clock, MapPin, Sparkles, BookOpen, Sun, Moon, Settings2, Loader2, Languages, Volume2, VolumeX, Compass, Heart } from 'lucide-react';
import PrayerCard from './components/PrayerCard';
import AdhkarSection from './components/AdhkarSection';
import QuranSection from './components/QuranSection';
import QiblaSection from './components/QiblaSection';
import DuasSection from './components/DuasSection';
import LocationPicker from './components/LocationPicker';
import LanguagePicker from './components/LanguagePicker';
import { DEFAULT_CITY, DEFAULT_COUNTRY } from './constants';
import { DailyReflection, PrayerTime, Language } from './types';
import { getSpiritualReflection, getPrayerTimes } from './services/geminiService';
import { getT } from './translations';

const App: React.FC = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [city, setCity] = useState(DEFAULT_CITY);
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [language, setLanguage] = useState<Language>((localStorage.getItem('app_lang') as Language) || 'fr');
  const [prayers, setPrayers] = useState<PrayerTime[]>([]);
  const [loadingPrayers, setLoadingPrayers] = useState(true);
  const [reflection, setReflection] = useState<DailyReflection | null>(null);
  const [loadingReflection, setLoadingReflection] = useState(false);
  const [view, setView] = useState<'prayers' | 'adhkar' | 'quran' | 'qibla' | 'duas'>('prayers');
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [isAdhanEnabled, setIsAdhanEnabled] = useState(localStorage.getItem('adhan_enabled') === 'true');
  
  const lastAdhanPlayed = useRef<string>("");
  const adhanAudio = useRef<HTMLAudioElement | null>(null);

  const T = useMemo(() => getT(language), [language]);

  useEffect(() => {
    localStorage.setItem('app_lang', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('adhan_enabled', isAdhanEnabled.toString());
  }, [isAdhanEnabled]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);

      if (isAdhanEnabled && prayers.length > 0) {
        const timeStr = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false });
        const currentPrayerHit = prayers.find(p => p.time === timeStr && p.id !== 'sunrise');
        
        if (currentPrayerHit && lastAdhanPlayed.current !== `${currentPrayerHit.id}-${timeStr}`) {
          lastAdhanPlayed.current = `${currentPrayerHit.id}-${timeStr}`;
          playAdhan();
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isAdhanEnabled, prayers]);

  const playAdhan = () => {
    if (!adhanAudio.current) {
      adhanAudio.current = new Audio('https://www.islamicfinder.org/prayer-times/adhan/makkah.mp3');
    }
    adhanAudio.current.currentTime = 0;
    adhanAudio.current.play().catch(e => console.error("Adhan error:", e));
  };

  const timeString = useMemo(() => {
    return currentTime.toLocaleTimeString(language === 'ar' ? 'ar-EG' : 'fr-FR', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  }, [currentTime, language]);

  useEffect(() => {
    const loadPrayers = async () => {
      setLoadingPrayers(true);
      const data = await getPrayerTimes(city, country, language);
      setPrayers(data);
      setLoadingPrayers(false);
    };
    loadPrayers();
  }, [city, country, language]);

  const activeAndNext = useMemo(() => {
    if (prayers.length === 0) return null;
    const nowStr = currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false });
    let active = prayers[0];
    let nextIdx = 0;

    for (let i = 0; i < prayers.length; i++) {
      if (nowStr >= prayers[i].time) {
        active = prayers[i];
        nextIdx = (i + 1) % prayers.length;
      }
    }
    return { active, next: prayers[nextIdx] };
  }, [currentTime, prayers]);

  useEffect(() => {
    if (activeAndNext) {
      const loadReflection = async () => {
        setLoadingReflection(true);
        const res = await getSpiritualReflection(activeAndNext.active.name, language);
        setReflection(res);
        setLoadingReflection(false);
      };
      loadReflection();
    }
  }, [activeAndNext?.active.id, language]);

  const handleLocationUpdate = (newCity: string, newCountry: string) => {
    setCity(newCity);
    setCountry(newCountry);
    setShowLocationPicker(false);
  };

  const isRTL = language === 'ar';

  return (
    <div className={`min-h-screen bg-slate-50 flex flex-col max-w-md mx-auto shadow-2xl overflow-hidden relative ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {showLocationPicker && (
        <LocationPicker 
          currentCity={city} 
          currentCountry={country} 
          language={language}
          onSave={handleLocationUpdate} 
          onClose={() => setShowLocationPicker(false)}
        />
      )}

      {showLanguagePicker && (
        <LanguagePicker 
          currentLanguage={language} 
          onSelect={(lang) => setLanguage(lang)} 
          onClose={() => setShowLanguagePicker(false)}
        />
      )}

      {/* Header Section */}
      <header className="bg-emerald-900 text-white p-6 pb-24 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 islamic-pattern" />
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{T.appName}</h1>
              <button 
                onClick={() => setShowLocationPicker(true)}
                className="flex items-center text-emerald-200 text-sm mt-1 hover:text-white transition-colors"
              >
                <MapPin size={14} className={isRTL ? 'ml-1' : 'mr-1'} />
                <span>{city}, {country}</span>
              </button>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setIsAdhanEnabled(!isAdhanEnabled)}
                className={`p-2 rounded-xl backdrop-blur-md transition-all ${
                  isAdhanEnabled ? 'bg-amber-500/80 text-white' : 'bg-emerald-800/50 text-emerald-300'
                }`}
                title={isAdhanEnabled ? T.adhanEnabled : T.adhanDisabled}
              >
                {isAdhanEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
              </button>
              <button 
                onClick={() => setShowLanguagePicker(true)}
                className="bg-emerald-800/50 p-2 rounded-xl backdrop-blur-md hover:bg-emerald-700/50 transition-colors"
              >
                <Languages size={20} className="text-emerald-300" />
              </button>
            </div>
          </div>

          <div className="text-center py-4">
            <div className="text-5xl font-extrabold tracking-tighter mb-2 font-mono">{timeString}</div>
            {activeAndNext && (
              <div className="bg-emerald-800/40 inline-block px-4 py-1 rounded-full text-xs font-medium border border-emerald-700/50">
                {T.nextPrayer} : <span className="text-emerald-300">{activeAndNext.next.name} à {activeAndNext.next.time}</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 -mt-16 relative z-20 bg-slate-50 rounded-t-[32px] p-6 pb-24 shadow-inner min-h-[600px]">
        
        {/* Navigation Tabs Top */}
        <div className="flex gap-2 mb-8 bg-gray-100 p-1.5 rounded-[22px]">
          {(['prayers', 'duas'] as const).map((tab) => (
            <button 
              key={tab}
              onClick={() => setView(tab)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-[18px] font-bold text-sm transition-all ${
                view === tab ? 'bg-white shadow-md text-emerald-700' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              {tab === 'prayers' ? <Sun size={18} /> : <Heart size={18} />}
              {T[tab]}
            </button>
          ))}
        </div>

        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          {view === 'prayers' && (
            <div className="space-y-4">
              <div className="bg-white p-6 rounded-3xl border border-emerald-100 shadow-sm relative overflow-hidden group">
                <div className={`absolute top-0 ${isRTL ? 'left-0' : 'right-0'} p-3 opacity-10 group-hover:scale-110 transition-transform text-emerald-600`}>
                  <Sparkles size={40} />
                </div>
                <h4 className="text-emerald-600 text-xs font-bold uppercase tracking-widest mb-3 flex items-center">
                  <Sparkles size={14} className={isRTL ? 'ml-1' : 'mr-1'} />
                  {T.wisdom}
                </h4>
                {loadingReflection ? (
                  <div className="animate-pulse space-y-2">
                    <div className="h-4 bg-gray-50 rounded w-3/4"></div>
                  </div>
                ) : (
                  <>
                    <p className="font-arabic text-xl text-right mb-3 text-gray-800" dir="rtl">
                      {reflection?.arabicContent}
                    </p>
                    <p className="text-gray-600 text-sm leading-relaxed italic">
                      "{reflection?.content}"
                    </p>
                  </>
                )}
              </div>

              <div className="grid gap-3 mt-6">
                {loadingPrayers ? (
                  <div className="flex flex-col items-center justify-center py-10 text-emerald-800 opacity-50">
                    <Loader2 className="animate-spin mb-2" />
                    <p className="text-xs font-medium">{T.loadingPrayers}</p>
                  </div>
                ) : (
                  prayers.map(p => (
                    <PrayerCard 
                      key={p.id} 
                      prayer={p} 
                      isActive={activeAndNext?.active.id === p.id}
                      isNext={activeAndNext?.next.id === p.id}
                    />
                  ))
                )}
              </div>
            </div>
          )}

          {view === 'quran' && <QuranSection language={language} />}
          {view === 'adhkar' && <AdhkarSection language={language} />}
          {view === 'qibla' && <QiblaSection language={language} />}
          {view === 'duas' && <DuasSection language={language} />}
        </div>
      </main>

      {/* Bottom Nav with Labels */}
      <footer className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/95 backdrop-blur-md border-t border-gray-100 flex justify-around p-3 z-50 shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.1)]">
        {[
          { id: 'prayers', icon: Sun, label: T.prayers },
          { id: 'quran', icon: BookOpen, label: T.quran },
          { id: 'duas', icon: Heart, label: T.duas },
          { id: 'adhkar', icon: Moon, label: T.adhkar },
          { id: 'qibla', icon: Compass, label: T.qibla },
        ].map((item) => (
          <button 
            key={item.id}
            onClick={() => setView(item.id as any)} 
            className={`flex flex-col items-center gap-1 p-2 transition-all min-w-[60px] ${
              view === item.id ? 'text-emerald-600 scale-110' : 'text-gray-300'
            }`}
          >
            <item.icon size={22} strokeWidth={view === item.id ? 2.5 : 2} />
            <span className={`text-[10px] font-bold ${view === item.id ? 'opacity-100' : 'opacity-60'}`}>
              {item.label}
            </span>
          </button>
        ))}
      </footer>
    </div>
  );
};

export default App;
