import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAppState } from '../context/StateContext';
import { Search, Compass, Plus, Navigation2, MapPin, Map, Layers, RefreshCw, Bookmark, PlusCircle, X, Users, Bell, Briefcase } from 'lucide-react';

interface MapViewProps {
  onCreateTripClick: () => void;
  showNotifications?: boolean;
  setShowNotifications?: (val: boolean) => void;
}

const getMarkerSvgHtml = (className: string, options: {
  isVisited?: boolean;
  isFavorite?: boolean;
  isTravelHistory?: boolean;
  isSearch?: boolean;
  category?: string;
  markerType?: string;
  title?: string;
}) => {
  const { isVisited, isFavorite, isTravelHistory, isSearch, category, markerType, title } = options;
  
  let gradStart = '#fb923c'; 
  let gradEnd = '#ea580c';   
  let glowHtml = '';
  let innerHtml = '📍';

  if (isSearch) {
    gradStart = '#ffffff';
    gradEnd = '#3b82f6';
    glowHtml = `<div class="absolute -inset-2.5 rounded-full bg-blue-500/20 opacity-75 blur-md animate-pulse"></div>`;
    innerHtml = `<span class="text-sm font-bold text-blue-600">📌</span>`;
  } else if (isTravelHistory) {
    gradStart = '#06b6d4'; 
    gradEnd = '#0891b2';   
    innerHtml = `<span class="text-[15px] font-black text-white" style="text-shadow: 0 1px 2px rgba(0,0,0,0.6);">✓</span>`;
  } else if (isVisited) {
    const fav = isFavorite || category === 'favorite' || markerType === 'favorite';
    if (fav) {
      gradStart = '#fbbf24'; 
      gradEnd = '#d97706';   
      innerHtml = `<span class="text-[15px] font-black text-white" style="text-shadow: 0 1px 2px rgba(0,0,0,0.6);">✓</span>`;
    } else {
      gradStart = '#10b981'; 
      gradEnd = '#047857';   
      innerHtml = `<span class="text-[15px] font-black text-white" style="text-shadow: 0 1px 2px rgba(0,0,0,0.6);">✓</span>`;
    }
  } else {
    const actualCat = category || markerType || 'custom';
    const ICON_EMOJIS: Record<string, string> = {
      food: '🍔',
      fuel: '⛽',
      petrol: '⛽',
      hotel: '🏨',
      stay: '⛺',
      landmark: '📸',
      attraction: '📸',
      favorite: '⭐',
      emergency: '🚨',
      note: '📝',
      custom: '📍'
    };
    innerHtml = ICON_EMOJIS[actualCat] || '📍';

    if (actualCat === 'hotel') {
      gradStart = '#818cf8'; 
      gradEnd = '#4f46e5';   
    } else if (actualCat === 'fuel' || actualCat === 'petrol') {
      gradStart = '#fbbf24'; 
      gradEnd = '#d97706';   
    } else if (actualCat === 'food') {
      gradStart = '#34d399'; 
      gradEnd = '#059669';   
    } else if (actualCat === 'attraction') {
      gradStart = '#c084fc'; 
      gradEnd = '#7e22ce';   
    } else if (actualCat === 'favorite') {
      gradStart = '#fbbf24'; 
      gradEnd = '#ca8a04';   
    } else if (actualCat === 'emergency') {
      gradStart = '#f87171'; 
      gradEnd = '#dc2626';   
    } else {
      gradStart = '#fb923c'; 
      gradEnd = '#ea580c';   
    }
  }

  const animationClass = isSearch || (!isVisited && className.includes('temp')) ? 'animate-bounce' : 'animate-fade-in';
  const labelHtml = title ? `
    <div class="mt-1 bg-slate-900/95 text-[10px] text-white px-2 py-0.5 rounded border border-white/5 whitespace-nowrap font-sans font-semibold shadow-md leading-tight">
      ${title.length > 20 ? title.substring(0, 18) + '...' : title}
    </div>
  ` : '';

  const safeGradId = className.replace(/[^a-zA-Z0-9-]/g, '_');

  return `
    <div class="relative flex flex-col items-center select-none ${animationClass}" style="transform: translateY(-8px);">
      ${glowHtml}
      <div class="relative w-9 h-11 flex flex-col items-center">
        <svg width="36" height="44" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-9 h-11 filter drop-shadow-[0_4px_5px_rgba(0,0,0,0.45)]">
          <defs>
            <linearGradient id="svg-grad-${safeGradId}" x1="0" y1="0" x2="36" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="${gradStart}"/>
              <stop offset="100%" stop-color="${gradEnd}"/>
            </linearGradient>
          </defs>
          <path d="M18 0C8.05888 0 0 8.05888 0 18C0 27.6 11.25 40.5 16.5 43.125C17.4375 43.5938 18.5625 43.5938 19.5 43.125C24.75 40.5 36 27.6 36 18C36 8.05888 27.9411 0 18 0Z" fill="url(#svg-grad-${safeGradId})"/>
          <circle cx="18" cy="18" r="13" fill="#030712"/>
        </svg>
        <div class="absolute top-[4px] left-[5px] w-7 h-7 flex items-center justify-center text-sm z-10 leading-none">
          ${innerHtml}
        </div>
      </div>
      ${labelHtml}
    </div>
  `;
};

export const MapView: React.FC<MapViewProps> = ({ 
  onCreateTripClick,
  showNotifications = false,
  setShowNotifications = () => {}
}) => {
  const { 
    currentUser, trips, tripEvents, friendsLocations, 
    userLocation, setUserLocation, activeTripId, setActiveTripId,
    savedMarkers, createSavedMarker, deleteSavedMarker, updateSavedMarker, addEventToTrip,
    usersList, startDirectChat, setActiveChatId, setActivePage,
    tripExpenses, tripMemberSettings, updateTripMemberSettings, notifications
  } = useAppState();

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});
  const routeLineRef = useRef<L.Polyline | null>(null);
  const visitedMarkersRef = useRef<L.Marker[]>([]);

  // Refs for tracking marker updates to prevent duplicates
  const savedMarkersRef = useRef<{ [key: string]: L.Marker }>({});
  const tempMarkerObjRef = useRef<L.Marker | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [mapStyle, setMapStyle] = useState<'streets' | 'topo'>('streets');
  const [locLoading, setLocLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  // Startup Location Permissions & Loading status
  const [locationStatus, setLocationStatus] = useState<'fetching' | 'granted' | 'denied'>('fetching');
  const [showTripMenu, setShowTripMenu] = useState(false);

  useEffect(() => {
    if (activeTripId && currentUser?.id) {
      const activeSetting = tripMemberSettings.find(s => s.tripId === activeTripId && s.userId === currentUser.id);
      if (activeSetting) {
        setSelectedMembers(activeSetting.visibleMembers);
        setShowTripMembers(activeSetting.membersHidden === true ? false : true);
      } else {
        const activeTrip = trips.find(t => t.id === activeTripId && !t.isDeleted);
        const otherMembers = activeTrip && activeTrip.members 
          ? activeTrip.members.filter(mId => mId !== currentUser.id) 
          : [];
        setSelectedMembers(otherMembers);
        setShowTripMembers(true);
      }
    } else {
      setSelectedMembers([]);
      setShowTripMembers(true);
    }
  }, [activeTripId, tripMemberSettings, currentUser?.id, showTripMenu, trips]);

  const toggleMemberCheckbox = (memberId: string) => {
    setSelectedMembers(prev => 
      prev.includes(memberId) 
        ? prev.filter(id => id !== memberId) 
        : [...prev, memberId]
    );
  };

  // Layer & dynamic filter states
  const [showMyLocation, setShowMyLocation] = useState(true);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [showFriends, setShowFriends] = useState(true);
  const [showTripMembers, setShowTripMembers] = useState(true);
  const [showSavedPlaces, setShowSavedPlaces] = useState(true);
  const [showCheckpoints, setShowCheckpoints] = useState(true);
  const [showExpenses, setShowExpenses] = useState(true);
  const [showRoute, setShowRoute] = useState(true);
  const [showPreviousTrips, setShowPreviousTrips] = useState(false);
  const [showLayersOverlay, setShowLayersOverlay] = useState(false);

  const handleToggleTripMembers = async () => {
    if (!activeTripId) return;
    const nextVal = !showTripMembers;
    setShowTripMembers(nextVal);
    await updateTripMemberSettings(activeTripId, selectedMembers, !nextVal);
  };

  const controlButtonClass = (isActive: boolean) => `
    flex h-12 w-12 items-center justify-center rounded-2xl border backdrop-blur-md shadow-2xl
    cursor-pointer transition-all active:scale-95 duration-150 relative select-none
    ${isActive 
      ? 'border-orange-500 bg-orange-500/15 text-orange-400 font-extrabold' 
      : 'border-white/10 bg-black/60 text-slate-300 hover:text-white hover:bg-white/5'}
  `;

  // Member profile overview modal inside map view
  const [selectedMemberProfile, setSelectedMemberProfile] = useState<any>(null);
  const [activePopupId, setActivePopupId] = useState<string | null>(null);

  const handleStartChat = async (targetId: string) => {
    try {
      const chatId = await startDirectChat(targetId);
      if (chatId) {
        setActiveChatId(chatId);
        setActivePage('chats');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const calculateDistanceInKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const handleTripSelection = (tripId: string) => {
    setActiveTripId(tripId);
    if (!navigator.geolocation) {
      alert("Browser Geolocation is not supported in this frame!");
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setLocationStatus('granted');
        mapRef.current?.setView([coords.lat, coords.lng], 14);
        setLocLoading(false);
      },
      (err) => {
        console.warn("Acquiring GPS location for active trip failed:", err);
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Dismiss state for Live Tracking Hub persistent widget
  const [hubDismissed, setHubDismissed] = useState(() => {
    return localStorage.getItem('tc_hub_dismissed') === 'true';
  });

  // Dynamic travel search registry for immediate fly-to fallback
  const SEARCH_DB: Record<string, { lat: number; lng: number; desc: string }> = {
    'zurich': { lat: 47.3769, lng: 8.5417, desc: 'Zurich Central Hub 🇨🇭' },
    'lucerne': { lat: 47.0502, lng: 8.3093, desc: 'Lucerne Lake Crossing 🇨🇭' },
    'interlaken': { lat: 46.6863, lng: 7.8632, desc: 'Interlaken Active Base 🇨🇭' },
    'chamonix': { lat: 45.9227, lng: 6.8685, desc: 'Chamonix Mont-Blanc 🇫🇷' },
    'paris': { lat: 48.8566, lng: 2.3522, desc: 'Paris romantic quarters 🇫🇷' },
    'yosemite': { lat: 37.8651, lng: -119.5383, desc: 'Yosemite Alpine Valley 🇺🇸' },
    'big sur': { lat: 36.2704, lng: -121.8081, desc: 'Big Sur Coastline highway 🇺🇸' },
    'tokyo': { lat: 35.6762, lng: 139.6503, desc: 'Shibuya City Hub 🇯🇵' },
    'london': { lat: 51.5074, lng: -0.1278, desc: 'London Bridge quarters 🇬🇧' }
  };

  // Temporary pin customisation state
  const [tempMarker, setTempMarker] = useState<{
    lat: number;
    lng: number;
    title: string;
    markerType: 'place' | 'food' | 'petrol' | 'hotel' | 'attraction' | 'note' | 'favorite' | 'emergency' | 'custom';
    description: string;
    isVisited?: boolean;
    photo?: string;
    linkToTrip?: boolean;
  } | null>(null);

  const [saveOption, setSaveOption] = useState<'place' | 'favorite' | 'traveled' | 'trip'>('place');
  const [isSavingFlow, setIsSavingFlow] = useState(false);

  const safeRemoveMarker = (mapInstance: L.Map, marker: L.Marker) => {
    try {
      if (typeof marker.off === 'function') {
        marker.off('popupclose');
        marker.off('popupopen');
      }
    } catch (e) {}
    try {
      if (typeof marker.isPopupOpen === 'function' && marker.isPopupOpen()) {
        marker.closePopup();
      }
    } catch (e) {
      console.warn("Could not check/close popup on marker: ", e);
    }
    try {
      mapInstance.removeLayer(marker);
    } catch (e) {
      console.warn("Could not remove marker layer: ", e);
    }
  };

  // Request Location Permissions immediately on component mount & track in real-time
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationStatus('denied');
      return;
    }

    setLocLoading(true);
    
    // Quick first position query
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setLocationStatus('granted');
        setLocLoading(false);
        if (mapRef.current) {
          mapRef.current.setView([coords.lat, coords.lng], 14);
        }
      },
      (err) => {
        console.warn("Initial quick location acquire failed:", err);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );

    // Watch for smooth real-time GPS changes
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setLocationStatus('granted');
        setLocLoading(false);
      },
      (err) => {
        console.warn("Real-time GPS tracker watch error:", err);
        // Map to denied state only if initial flow was declined or blocked
        if (err.code === err.PERMISSION_DENIED) {
          setLocationStatus('denied');
        }
        setLocLoading(false);
      },
      { enableHighAccuracy: true, maximumAge: 1500, timeout: 12000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  // Build Leaflet Map Canvas
  useEffect(() => {
    if (locationStatus !== 'granted' || !userLocation || !mapContainerRef.current) return;
    if (mapRef.current) return;

    const startCenter: [number, number] = [userLocation.lat, userLocation.lng];

    const map = L.map(mapContainerRef.current, {
      center: startCenter,
      zoom: 14,
      zoomControl: false, 
      attributionControl: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19
    }).addTo(map);

    mapRef.current = map;

    L.control.zoom({
      position: 'bottomright'
    }).addTo(map);

    // Click/Tap on Map registers a sharp temporary traveler Pin
    map.on('click', (event: L.LeafletMouseEvent) => {
      const { lat, lng } = event.latlng;
      setTempMarker({
        lat,
        lng,
        title: '',
        markerType: 'custom',
        description: '',
        isVisited: false,
        photo: '',
        linkToTrip: !!activeTripId
      });
    });

    return () => {
      if (mapRef.current) {
        const mapInst = mapRef.current;
        try {
          mapInst.closePopup();
        } catch (e) {}

        (Object.values(markersRef.current) as L.Marker[]).forEach(m => {
          try { safeRemoveMarker(mapInst, m); } catch (e) {}
        });
        markersRef.current = {};

        (Object.values(savedMarkersRef.current) as L.Marker[]).forEach(m => {
          try { safeRemoveMarker(mapInst, m); } catch (e) {}
        });
        savedMarkersRef.current = {};

        visitedMarkersRef.current.forEach(m => {
          try { safeRemoveMarker(mapInst, m); } catch (e) {}
        });
        visitedMarkersRef.current = [];

        if (tempMarkerObjRef.current) {
          try { safeRemoveMarker(mapInst, tempMarkerObjRef.current); } catch (e) {}
          tempMarkerObjRef.current = null;
        }

        if (routeLineRef.current) {
          try { mapInst.removeLayer(routeLineRef.current); } catch (e) {}
          routeLineRef.current = null;
        }

        try {
          mapInst.remove();
        } catch (e) {}
        mapRef.current = null;
      }
    };
  }, [locationStatus, userLocation]);

  // Handle Layer styles reload
  useEffect(() => {
    if (!mapRef.current) return;
    const styleUrl = mapStyle === 'topo' 
      ? 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    mapRef.current.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        mapRef.current?.removeLayer(layer);
      }
    });

    L.tileLayer(styleUrl, { maxZoom: 19 }).addTo(mapRef.current);
  }, [mapStyle]);

  // Render Core Companion Pin Avatars as CUSTOM SHARP PILGRIM pins & My live location as modern blue GPS dot
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Dedicated GPS indicator for Self Live Location
    const createSelfGPSIcon = (photoURL: string) => {
      const elHtml = `
        <div class="relative flex items-center justify-center select-none" style="width: 44px; height: 44px;">
          <!-- GPS pulsing blue radar ring shadow -->
          <div class="absolute inset-0 rounded-full bg-sky-500/30 border border-sky-400/40 animate-ping" style="animation-duration: 2.2s; transform-origin: center;"></div>
          
          <!-- Outer modern blue GPS bubble circle -->
          <div class="h-9 w-9 rounded-full bg-sky-500/25 border-2 border-sky-400 flex items-center justify-center shadow-lg shadow-sky-500/40 backdrop-blur-[1px] relative z-10">
            <!-- Inner white-ringed border frame containing profile pic -->
            <div class="h-6.5 w-6.5 rounded-full bg-slate-900 border border-white flex items-center justify-center overflow-hidden">
              ${photoURL ? `<img src="${photoURL}" class="h-full w-full object-cover rounded-full" />` : `<div class="h-3 w-3 rounded-full bg-sky-500 animate-pulse"></div>`}
            </div>
          </div>
          
          <!-- Concentric radar pulse node dot -->
          <div class="absolute bottom-[-1.5px] left-1/2 -translate-x-1/2 h-1.5 w-1.5 rounded-full bg-sky-400 ring-1 ring-white shadow"></div>
          
          <!-- Friendly human tag label -->
          <div class="absolute top-[38px] bg-slate-950/95 text-[8px] font-bold text-sky-400 px-2 py-0.5 rounded-full border border-sky-400/30 shadow-md whitespace-nowrap tracking-wider uppercase font-mono">
            My GPS Position
          </div>
        </div>
      `;
      return L.divIcon({
        html: elHtml,
        className: 'custom-leaflet-gps-marker',
        iconSize: [44, 52],
        iconAnchor: [22, 22],
        popupAnchor: [0, -20]
      });
    };

    // Dedicated sharp pointer pin for Friends/Buddies
    const createFriendAvatarIcon = (photoURL: string, displayName: string, lastSeen: string) => {
      const ringColor = 'border-emerald-500 ring-2 ring-emerald-500/15 shadow-emerald-500/30';
      const pointerColor = 'border-t-emerald-500';
      
      const elHtml = `
        <div class="relative flex flex-col items-center select-none animate-fade-in font-sans">
          <!-- Pulse animation concentric rings -->
          <div class="absolute top-1 left-1.2 h-8 w-8 rounded-full bg-emerald-500 opacity-25 animate-ping"></div>
          
          <!-- Round container with image -->
          <div class="relative z-10 h-10 w-10 overflow-hidden rounded-full border-2 ${ringColor} bg-slate-900 shadow-xl flex items-center justify-center">
            <img class="h-full w-full object-cover" src="${photoURL}" referrerPolicy="no-referrer" />
            <!-- Online status green badge dot inside the profile marker border -->
            <span class="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border border-slate-950"></span>
          </div>
          
          <!-- Sharp Pin triangle pointer at the bottom -->
          <div class="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] ${pointerColor} -mt-1 relative z-0"></div>
          
          <!-- Tiny Label & Last Seen tracker -->
          <div class="mt-1 flex flex-col items-center space-y-0.5">
            <div class="bg-slate-950/90 text-[10px] text-white font-bold px-1.5 py-0.5 rounded border border-white/10 shadow-sm whitespace-nowrap leading-none">
              👤 ${displayName.split(' ')[0]}
            </div>
            <div class="bg-slate-950/85 text-[8px] text-emerald-400 font-medium px-1 rounded shadow-sm opacity-90 font-mono">
              ${lastSeen}
            </div>
          </div>
        </div>
      `;
      return L.divIcon({
        html: elHtml,
        className: 'custom-leaflet-marker',
        iconSize: [44, 68],
        iconAnchor: [22, 54],
        popupAnchor: [0, -42]
      });
    };

    // Dedicated amber pointer pin for Active Trip Members
    const createTripMemberIcon = (photoURL: string, displayName: string, lastSeen: string) => {
      const ringColor = 'border-orange-500 ring-2 ring-orange-500/15 shadow-orange-500/30';
      const pointerColor = 'border-t-orange-500';
      
      const elHtml = `
        <div class="relative flex flex-col items-center select-none animate-fade-in font-sans">
          <!-- Pulse animation orange ring -->
          <div class="absolute top-1 left-1.2 h-8 w-8 rounded-full bg-orange-500 opacity-25 animate-ping"></div>
          
          <!-- Round container with image -->
          <div class="relative z-10 h-10 w-10 overflow-hidden rounded-full border-2 ${ringColor} bg-slate-900 shadow-xl flex items-center justify-center">
            <img class="h-full w-full object-cover" src="${photoURL}" referrerPolicy="no-referrer" />
            <!-- Status active orange dot -->
            <span class="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-orange-400 border border-slate-950"></span>
          </div>
          
          <!-- Sharp Pin triangle pointer -->
          <div class="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] ${pointerColor} -mt-1 relative z-0"></div>
          
          <!-- Tiny Label & Role -->
          <div class="mt-1 flex flex-col items-center space-y-0.5">
            <div class="bg-slate-950/95 text-[10px] text-white font-black px-1.5 py-0.5 rounded border border-orange-500/40 shadow-sm whitespace-nowrap leading-none">
              🏕️ ${displayName.split(' ')[0]}
            </div>
            <div class="bg-orange-500 text-slate-950 font-extrabold text-[7.5px] px-1 rounded uppercase tracking-wider font-mono">
              Crew
            </div>
          </div>
        </div>
      `;
      return L.divIcon({
        html: elHtml,
        className: 'custom-leaflet-marker',
        iconSize: [44, 68],
        iconAnchor: [22, 54],
        popupAnchor: [0, -42]
      });
    };

    const activeIds = new Set<string>();

    // 1. Render My Location Layer
    if (currentUser && showMyLocation) {
      const selfId = currentUser.id;
      activeIds.add(selfId);
      const selfCoords: [number, number] = userLocation 
        ? [userLocation.lat, userLocation.lng]
        : [46.6863, 7.8632];

      const currentIcon = createSelfGPSIcon(currentUser.photoURL);
      if (markersRef.current[selfId]) {
        markersRef.current[selfId].setLatLng(selfCoords);
        markersRef.current[selfId].setIcon(currentIcon);
      } else {
        const m = L.marker(selfCoords, {
          icon: currentIcon
        }).addTo(map);
        m.bindPopup(`<strong class="text-slate-900">Your live location</strong><p class="text-xs text-slate-500 mt-1">Acquired securely via device GPS</p>`);
        markersRef.current[selfId] = m;
      }
    }

    // 2. Friends Layer rendering bypassed in accordance with Privacy Rules (only My live location and selected Crew members are shown on map)

    // 3. Render Active Trip Members Layer
    if (activeTripId && showTripMembers) {
      const activeTrip = trips.find(t => t.id === activeTripId && !t.isDeleted);
      if (activeTrip && activeTrip.members) {
        const visibleMemberIds = selectedMembers;

        activeTrip.members.forEach((mId) => {
          if (mId === currentUser?.id) return; // skip self
          if (!visibleMemberIds.includes(mId)) return; // filter based on selection
          
          const memberUser = usersList.find(u => u.id === mId);
          if (!memberUser || !memberUser.liveLocation || typeof memberUser.liveLocation.latitude !== 'number') return;
          
          const mCoords: [number, number] = [memberUser.liveLocation.latitude, memberUser.liveLocation.longitude];
          const mKey = `trip_member_${mId}`;
          activeIds.add(mKey);

          // Calculate distance in km from self
          const uLat = userLocation?.lat ?? 46.6863;
          const uLng = userLocation?.lng ?? 7.8632;
          const distKm = calculateDistanceInKm(uLat, uLng, memberUser.liveLocation.latitude, memberUser.liveLocation.longitude);
          const distStr = distKm < 1 ? `${Math.round(distKm * 1000)}m` : `${distKm.toFixed(1)} km`;

          let lastSeenStr = 'Recent';
          if (memberUser.liveLocation.updatedAt) {
            try {
              const diffMs = Date.now() - new Date(memberUser.liveLocation.updatedAt).getTime();
              const diffMins = Math.floor(diffMs / 60000);
              if (diffMins < 1) lastSeenStr = 'Just now';
              else if (diffMins < 60) lastSeenStr = `${diffMins}m ago`;
              else {
                const diffHours = Math.floor(diffMins / 60);
                lastSeenStr = diffHours < 24 ? `${diffHours}h ago` : new Date(memberUser.liveLocation.updatedAt).toLocaleDateString();
              }
            } catch (e) {}
          }

          const memberIcon = createTripMemberIcon(memberUser.photoURL, memberUser.displayName, lastSeenStr);
          let m: L.Marker;

          if (markersRef.current[mKey]) {
            m = markersRef.current[mKey];
            m.setLatLng(mCoords);
            m.setIcon(memberIcon);
          } else {
            m = L.marker(mCoords, { icon: memberIcon }).addTo(map);
            markersRef.current[mKey] = m;
          }

          m.bindPopup(`
            <div class="text-slate-900 font-sans p-1.5 min-w-[190px] leading-snug">
              <div class="flex items-center space-x-3 pb-2 border-b border-slate-100">
                <img class="h-9 w-9 rounded-full object-cover border border-orange-500/30" src="${memberUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}" referrerPolicy="no-referrer" />
                <div>
                  <h4 class="font-bold text-xs text-slate-900 leading-tight">${memberUser.displayName}</h4>
                  <p class="text-[10px] text-slate-400 font-medium">@${memberUser.username}</p>
                </div>
              </div>
              <div class="mt-2 space-y-1">
                <p class="text-[10px] text-slate-500 flex items-center justify-between">
                  <span>Status:</span>
                  <span class="inline-flex items-center space-x-1 font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded text-[9px]">
                    <span class="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>Online</span>
                  </span>
                </p>
                <p class="text-[10px] text-slate-500 flex items-center justify-between">
                  <span>Distance:</span>
                  <span class="font-bold text-slate-800 font-mono">${distStr} away</span>
                </p>
                <p class="text-[10px] text-slate-500 flex items-center justify-between">
                  <span>Last seen:</span>
                  <span class="font-semibold text-slate-600 font-mono">${lastSeenStr}</span>
                </p>
              </div>
              <div class="mt-3 flex flex-col space-y-1 pt-2 border-t border-slate-100 font-sans font-semibold">
                <button id="btn-popup-viewprofile-${memberUser.id}" class="text-[10px] text-orange-600 hover:text-orange-700 font-black text-left py-1 hover:underline cursor-pointer flex items-center space-x-1.5">
                  <span>👤</span> <span>View Profile Details</span>
                </button>
                <button id="btn-popup-directchat-${memberUser.id}" class="text-[10px] text-orange-600 hover:text-orange-700 font-black text-left py-1 hover:underline cursor-pointer flex items-center space-x-1.5">
                  <span>💬</span> <span>Open Direct Message</span>
                </button>
                <button id="btn-popup-navigatemap-${memberUser.id}" class="text-[10px] text-indigo-650 hover:text-indigo-600 font-black text-left py-1 hover:underline cursor-pointer flex items-center space-x-1.5">
                  <span>🗺️</span> <span>Navigate on Map</span>
                </button>
              </div>
            </div>
          `);

          m.off('popupopen');
          m.on('popupopen', () => {
            const vpBtn = document.getElementById(`btn-popup-viewprofile-${memberUser.id}`);
            const dmBtn = document.getElementById(`btn-popup-directchat-${memberUser.id}`);
            const nvBtn = document.getElementById(`btn-popup-navigatemap-${memberUser.id}`);

            if (vpBtn) {
              vpBtn.onclick = () => {
                setSelectedMemberProfile(memberUser);
                m.closePopup();
              };
            }
            if (dmBtn) {
              dmBtn.onclick = () => {
                handleStartChat(memberUser.id);
                m.closePopup();
              };
            }
            if (nvBtn) {
              nvBtn.onclick = () => {
                map.setView(mCoords, 15);
              };
            }
          });
        });
      }
    }

    // Clean up stale markers
    Object.keys(markersRef.current).forEach((id) => {
      if (!activeIds.has(id)) {
        const marker = markersRef.current[id];
        if (marker) {
          safeRemoveMarker(map, marker);
        }
        delete markersRef.current[id];
      }
    });

  }, [currentUser, userLocation, friendsLocations, showMyLocation, showFriends, showTripMembers, activeTripId, trips, usersList, tripMemberSettings, selectedMembers]);

  // Handle active routes, checkpoints, expenses, and previous trips
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
      routeLineRef.current = null;
    }

    // Clean up temporary rendering layers
    visitedMarkersRef.current.forEach(m => safeRemoveMarker(map, m));
    visitedMarkersRef.current = [];

    // Early exit if NO Active Trip is selected to keep the map clean and simple
    if (!activeTripId) {
      return;
    }

    const activeTripEvents = tripEvents.filter(ev => ev.tripId === activeTripId && ev.coords && !ev.isDeleted);
    const tripEvsCoords = activeTripEvents.map(ev => ev.coords as { lat: number; lng: number });

    // Draw routing line if enabled and there are waypoints
    if (tripEvsCoords.length > 1 && showRoute) {
      const latlngs = tripEvsCoords.map(c => [c.lat, c.lng] as [number, number]);
      const line = L.polyline(latlngs, {
        color: '#f97316', 
        weight: 4,
        opacity: 0.8,
        dashArray: '5, 8',
        lineCap: 'round'
      }).addTo(map);
      routeLineRef.current = line;
    }

    // Draw active checkpoints if enabled
    if (activeTripId && showCheckpoints) {
      activeTripEvents.forEach(ev => {
        const divHtml = `
          <div class="relative flex flex-col items-center select-none animate-fade-in font-sans">
            <div class="h-8 w-8 flex items-center justify-center rounded-full border-2 border-orange-500 bg-slate-950 text-xs shadow-lg z-10 font-bold">
              📍
            </div>
            <div class="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px] border-t-orange-500 -mt-1 z-0"></div>
            <div class="mt-1 bg-slate-950/95 text-[9px] text-orange-400 font-extrabold px-1.5 py-0.5 rounded border border-white/5 whitespace-nowrap shadow-sm font-sans">
              ${ev.title}
            </div>
          </div>
        `;
        const icon = L.divIcon({
          html: divHtml,
          className: 'custom-checkpoint-marker',
          iconSize: [28, 42],
          iconAnchor: [14, 30]
        });

        const marker = L.marker([ev.coords.lat, ev.coords.lng], { icon }).addTo(map);
        marker.bindPopup(`
          <div class="text-slate-900 font-sans p-1.5 min-w-[140px] leading-snug">
            <span class="text-[9.5px] uppercase tracking-wider font-extrabold text-white bg-orange-500 px-1.5 py-0.5 rounded font-sans leading-none font-semibold">🏔️ Stop Checkpoint</span>
            <h5 class="font-bold text-xs mt-1.5">${ev.title}</h5>
            <p class="text-[10.5px] text-slate-500 mt-1">${ev.notes || 'No description logged.'}</p>
            <p class="text-[9px] text-slate-400 mt-1 font-mono">${new Date(ev.timestamp).toLocaleString()}</p>
          </div>
        `);
        visitedMarkersRef.current.push(marker);
      });
    }

    // Draw active expenses dispersed around destination if enabled
    if (activeTripId && showExpenses && tripExpenses) {
      const activeTrip = trips.find(t => t.id === activeTripId && !t.isDeleted);
      const activeTripExpenses = tripExpenses.filter(e => e.tripId === activeTripId && !e.isDeleted);
      const startCoords = activeTrip?.destinationCoords || { lat: 46.6863, lng: 7.8632 };

      activeTripExpenses.forEach((exp, idx) => {
        const angle = (idx * 2 * Math.PI) / Math.max(1, activeTripExpenses.length);
        const radius = 0.006; // dispersed slightly
        const expLat = startCoords.lat + radius * Math.cos(angle);
        const expLng = startCoords.lng + radius * Math.sin(angle);

        const payerUser = usersList.find(u => u.id === exp.payerId);
        const payerName = payerUser ? payerUser.displayName : 'Group Member';

        const divHtml = `
          <div class="relative flex flex-col items-center select-none animate-fade-in font-sans">
            <div class="h-7 w-7 flex items-center justify-center rounded-full border-2 border-emerald-500 bg-emerald-950 text-xs shadow-lg z-10 font-bold text-emerald-400">
              ₹
            </div>
            <div class="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px] border-t-emerald-500 -mt-1 z-0"></div>
            <div class="mt-1 bg-slate-950/95 text-[9px] text-emerald-400 font-extrabold px-1.5 py-0.5 rounded border border-white/5 whitespace-nowrap shadow-sm font-sans font-mono">
              ₹${exp.amount}
            </div>
          </div>
        `;

        const icon = L.divIcon({
          html: divHtml,
          className: 'custom-expense-marker',
          iconSize: [28, 42],
          iconAnchor: [14, 30]
        });

        const marker = L.marker([expLat, expLng], { icon }).addTo(map);
        marker.bindPopup(`
          <div class="text-slate-900 font-sans p-1.5 min-w-[155px] leading-snug">
            <span class="text-[9.5px] uppercase tracking-wider font-extrabold text-white bg-emerald-650 px-1.5 py-0.5 rounded font-sans leading-none">💰 Trip Expense</span>
            <h5 class="font-bold text-xs mt-1.5">${exp.title}</h5>
            <div class="mt-2 text-[10.5px] space-y-1 text-slate-600">
              <p>Amount: <strong class="text-slate-900">₹${exp.amount}</strong></p>
              <p>Paid by: <strong>${payerName}</strong></p>
              <p>Category: <span class="capitalize font-mono font-bold text-[9.5px] bg-slate-100 text-slate-700 px-1 py-0.5 rounded">${exp.category}</span></p>
              <p class="text-[9px] text-slate-400 border-t border-slate-100 pt-1 mt-1 font-mono">Split with ${exp.splitBetween.length} crew members</p>
            </div>
          </div>
        `);
        visitedMarkersRef.current.push(marker);
      });
    }

    // Draw historic previous trips if enabled
    if (showPreviousTrips) {
      const pastTrips = trips.filter(t => t.id !== activeTripId && !t.isDeleted);
      pastTrips.forEach((pt) => {
        if (!pt.destinationCoords) return;

        const pCoords: [number, number] = [pt.destinationCoords.lat, pt.destinationCoords.lng];
        
        const divHtml = `
          <div class="relative flex flex-col items-center select-none animate-fade-in font-sans opacity-70 hover:opacity-100 transition-opacity">
            <div class="h-8 w-8 flex items-center justify-center rounded-full border-2 border-slate-400 bg-slate-950 text-xs shadow-lg z-10 font-bold">
              ⏳
            </div>
            <div class="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px] border-t-slate-400 -mt-1 z-0"></div>
            <div class="mt-1 bg-slate-950/95 text-[9px] text-slate-400 font-extrabold px-1.5 py-0.5 rounded border border-white/5 whitespace-nowrap shadow-sm font-sans">
              ⏳ ${pt.name}
            </div>
          </div>
        `;

        const icon = L.divIcon({
          html: divHtml,
          className: 'custom-previous-trip-marker',
          iconSize: [28, 42],
          iconAnchor: [14, 30]
        });

        const marker = L.marker(pCoords, { icon }).addTo(map);
        marker.bindPopup(`
          <div class="text-slate-900 font-sans p-1.5 min-w-[150px] leading-snug">
            <span class="text-[9.5px] uppercase tracking-wider font-extrabold text-slate-600 bg-slate-105 px-1.5 py-0.5 rounded font-sans leading-none">⏳ Previous Journey</span>
            <h5 class="font-bold text-xs mt-1.5">${pt.name}</h5>
            <p class="text-[10.5px] text-slate-500 mt-1">Destination: <strong>${pt.destination}</strong></p>
            <p class="text-[9.5px] text-slate-400 mt-0.5 font-mono">Completed: ${new Date(pt.endDate).toLocaleDateString()}</p>
          </div>
        `);
        visitedMarkersRef.current.push(marker);
      });
    }

    // Finally, draw general visited places bubble (My Location Layer filter applies)
    if (currentUser && currentUser.visitedPlaces && showMyLocation) {
      currentUser.visitedPlaces.forEach((place) => {
        const safePlaceClass = `vis-${place.cityName.replace(/[^a-zA-Z0-9-]/g, '_')}`;
        const divHtml = getMarkerSvgHtml(safePlaceClass, {
          isTravelHistory: true,
          title: place.cityName.split(',')[0]
        });

        const icon = L.divIcon({
          html: divHtml,
          className: 'custom-visited-marker',
          iconSize: [36, 44],
          iconAnchor: [18, 44],
          popupAnchor: [0, -42]
        });

        const marker = L.marker([place.coords.lat, place.coords.lng], { icon }).addTo(map);
        marker.bindPopup(`
          <div class="text-slate-900 font-sans p-1 leading-snug">
            <h5 class="font-extrabold text-xs text-teal-600 flex items-center space-x-1"><span>✓</span> <span>Traveled Marker</span></h5>
            <p class="font-semibold mt-0.5 text-[11px] text-slate-800">${place.cityName}</p>
            <p class="text-[10px] text-slate-400 mt-1">Visited time: ${new Date(place.visitedAt).toLocaleDateString()}</p>
          </div>
        `);
        visitedMarkersRef.current.push(marker);
      });
    }

  }, [activeTripId, tripEvents, trips, currentUser, showCheckpoints, showExpenses, showRoute, showPreviousTrips, showMyLocation, tripExpenses, usersList]);

  // Render Persistent Saved Markers layer on map with modern Sharp travel Pins
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!showSavedPlaces) {
      Object.values(savedMarkersRef.current).forEach((marker: any) => {
        safeRemoveMarker(map, marker);
      });
      savedMarkersRef.current = {};
      return;
    }

    const ICON_EMOJIS: Record<string, string> = {
      food: '🍔',
      fuel: '⛽',
      hotel: '🏨',
      stay: '⛺',
      landmark: '📷',
      custom: '📍'
    };

    const currentSavedMarkers = savedMarkers.filter(sm => !sm.isDeleted && (!activeTripId || !sm.tripId || sm.tripId === activeTripId));
    const incomingIds = new Set(currentSavedMarkers.map(sm => sm.id));

    (Object.entries(savedMarkersRef.current) as [string, L.Marker][]).forEach(([id, marker]) => {
      if (!incomingIds.has(id)) {
        safeRemoveMarker(map, marker);
        delete savedMarkersRef.current[id];
      }
    });

    currentSavedMarkers.forEach(sm => {
      const existingMarker = savedMarkersRef.current[sm.id];
      const position: [number, number] = [sm.lat, sm.lng];

      if (existingMarker) {
        const currentLatLng = existingMarker.getLatLng();
        if (currentLatLng.lat !== sm.lat || currentLatLng.lng !== sm.lng) {
          existingMarker.setLatLng(position);
        }
      } else {
        const safeMarkerClass = `saved-${sm.id.replace(/[^a-zA-Z0-9-]/g, '_')}`;
        const divHtml = getMarkerSvgHtml(safeMarkerClass, {
          isVisited: sm.isVisited,
          isFavorite: sm.category === 'favorite' || sm.markerType === 'favorite',
          category: sm.category,
          markerType: sm.markerType,
          title: sm.title
        });

        const icon = L.divIcon({
          html: divHtml,
          className: 'custom-saved-marker',
          iconSize: [36, 44],
          iconAnchor: [18, 44],
          popupAnchor: [0, -42]
        });

        const m = L.marker(position, { icon }).addTo(map);
        
        m.bindPopup(`
          <div class="text-slate-900 font-sans p-1 min-w-[140px] leading-tight">
            <span class="text-[9px] uppercase tracking-wider font-bold text-orange-500 font-mono">${sm.category} marker</span>
            <h4 class="font-bold text-xs mt-0.5">${sm.title}</h4>
            <p class="text-[10px] text-slate-500 mt-1 leading-relaxed">${sm.description || "Saved waypoint pin."}</p>
            <div class="mt-2.5 flex flex-col space-y-1.5 pt-2 border-t border-slate-100 font-semibold font-sans">
              <button id="btn-popup-del-${sm.id}" class="text-[10.5px] text-rose-500 hover:underline text-left cursor-pointer flex items-center space-x-1.5 font-sans" data-confirm="false">
                <span>🗑️</span> <span id="btn-text-del-${sm.id}">Trash Marker</span>
              </button>
              <button id="btn-popup-link-${sm.id}" class="text-[10.5px] text-orange-600 hover:underline text-left cursor-pointer flex items-center space-x-1.5 font-sans"><span>🔗</span> <span>Link to Active Journey</span></button>
            </div>
          </div>
        `);

        m.on('popupopen', () => {
          setTempMarker(null);
          setActivePopupId(sm.id);
          const delBtn = document.getElementById(`btn-popup-del-${sm.id}`);
          const linkBtn = document.getElementById(`btn-popup-link-${sm.id}`);
          
          if (delBtn) {
            delBtn.onclick = () => {
              const textSpan = document.getElementById(`btn-text-del-${sm.id}`);
              const isConfirming = delBtn.getAttribute('data-confirm') === 'true';
              if (isConfirming) {
                m.closePopup();
                deleteSavedMarker(sm.id, true);
              } else {
                delBtn.setAttribute('data-confirm', 'true');
                if (textSpan) {
                  textSpan.innerText = 'Confirm Delete?';
                  textSpan.className = 'text-rose-600 font-extrabold animate-pulse';
                }
              }
            };
          }

          if (linkBtn) {
            linkBtn.onclick = () => {
              if (!activeTripId) {
                alert("Please activate a trip in Journeys View first to add stops!");
                return;
              }
              m.closePopup();
              addEventToTrip({
                tripId: activeTripId,
                title: sm.title,
                type: sm.category === 'hotel' ? 'hotel' : sm.category === 'fuel' ? 'petrol' : sm.category === 'food' ? 'food' : 'custom',
                timestamp: new Date().toISOString(),
                notes: sm.description,
                coords: { lat: sm.lat, lng: sm.lng }
              });
              alert(`Stop "${sm.title}" mapped into current active journey!`);
            };
          }
        });

        savedMarkersRef.current[sm.id] = m;
      }
    });

  }, [savedMarkers, activeTripId, showSavedPlaces]);

  const drawRoute = (targetCoords: { lat: number, lng: number }) => {
    const map = mapRef.current;
    if (!map) return;
    if (!userLocation) {
      alert("Route calculation needs a live GPS user origin position active!");
      return;
    }
    
    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
    }
    
    const latlngs: [number, number][] = [
      [userLocation.lat, userLocation.lng],
      [targetCoords.lat, targetCoords.lng]
    ];
    
    routeLineRef.current = L.polyline(latlngs, {
      color: '#f97316', // orange-500
      weight: 4,
      dashArray: '8, 8',
      opacity: 0.85
    }).addTo(map);
    
    map.fitBounds(routeLineRef.current.getBounds(), { padding: [50, 50] });
  };

  // Maintain active search temporary marker as highly bouncy custom pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tempMarkerObjRef.current) {
      safeRemoveMarker(map, tempMarkerObjRef.current);
      tempMarkerObjRef.current = null;
    }

    if (tempMarker) {
      const isSearch = tempMarker.title !== '';
      const safeTempClass = `temp-${isSearch ? 'search' : 'tap'}`;
      const pinHtml = getMarkerSvgHtml(safeTempClass, {
        isSearch: isSearch,
        category: tempMarker.markerType,
        markerType: tempMarker.markerType,
        title: isSearch ? '' : 'New Waypoint'
      });

      const icon = L.divIcon({
        html: pinHtml,
        className: 'custom-temp-marker',
        iconSize: [36, 44],
        iconAnchor: [18, 44],
        popupAnchor: [0, -42]
      });

      const m = L.marker([tempMarker.lat, tempMarker.lng], { icon }).addTo(map);
      tempMarkerObjRef.current = m;

      // Unify popup bindings
      if (isSearch) {
        // No Leaflet popup for search results - they open the gorgeous glassmorphism Bottom Sheet!
        setActivePopupId('search-target');
      } else {
        // Map Tap Interactive Popup Form
        m.bindPopup(`
          <div class="text-slate-950 font-sans p-2.5 min-w-[200px] leading-snug">
            <div class="pb-1.5 mb-2 border-b border-slate-100 flex items-center justify-between">
              <strong class="text-xs text-slate-800">📌 Draw Custom Waypoint</strong>
            </div>
            <div class="space-y-2">
              <div>
                <label class="block text-[9px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">Title</label>
                <input id="pop-temp-title" type="text" class="w-full rounded border border-slate-200 px-2 py-1 text-xs text-slate-800 outline-none focus:border-orange-500" placeholder="Spot name..." />
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <div>
                  <label class="block text-[9px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">Type</label>
                  <select id="pop-temp-type" class="w-full rounded border border-slate-200 px-1 py-1 text-xs text-slate-800 outline-none focus:border-orange-500">
                    <option value="place">📍 Place</option>
                    <option value="food">🍔 Food</option>
                    <option value="petrol">⛽ Petrol</option>
                    <option value="hotel">🏨 Hotel</option>
                    <option value="attraction">📸 Attraction</option>
                    <option value="note">📝 Note</option>
                    <option value="favorite">⭐ Favorite</option>
                    <option value="emergency">🚨 Emergency</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[9px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">Visited?</label>
                  <div class="flex items-center h-[26px]">
                    <input id="pop-temp-visited" type="checkbox" class="h-3.5 w-3.5 rounded border-slate-300 text-orange-500 bg-slate-100 cursor-pointer" />
                    <span class="text-[10px] text-slate-600 ml-1 font-semibold select-none">Yes</span>
                  </div>
                </div>
              </div>
              <div>
                <label class="block text-[9px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">Description</label>
                <textarea id="pop-temp-desc" class="w-full rounded border border-slate-200 px-2 py-1 text-xs text-slate-800 outline-none focus:border-orange-500 resize-none" rows="1" placeholder="Details..."></textarea>
              </div>
              <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 mt-1">
                <button id="pop-temp-btn-save" class="bg-orange-500 hover:bg-orange-600 text-white rounded py-1 px-2 text-center text-xs font-black cursor-pointer">Save</button>
                <button id="pop-temp-btn-cancel" class="border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded py-1 px-2 text-center text-xs font-bold cursor-pointer">Cancel</button>
              </div>
            </div>
          </div>
        `, { closeOnClick: false, autoClose: false });

        m.on('popupopen', () => {
          const saveBtn = document.getElementById('pop-temp-btn-save');
          const cancelBtn = document.getElementById('pop-temp-btn-cancel');

          if (saveBtn) {
            saveBtn.onclick = () => {
              const titleInput = document.getElementById('pop-temp-title') as HTMLInputElement;
              const typeSelect = document.getElementById('pop-temp-type') as HTMLSelectElement;
              const visitedCheck = document.getElementById('pop-temp-visited') as HTMLInputElement;
              const descInput = document.getElementById('pop-temp-desc') as HTMLTextAreaElement;

              const titleValue = titleInput?.value.trim() || 'Custom Waypoint';
              const typeValue = typeSelect?.value || 'custom';
              const isVisitedValue = visitedCheck?.checked || false;
              const descValue = descInput?.value.trim() || '';

              createSavedMarker({
                title: titleValue,
                name: titleValue,
                description: descValue,
                lat: tempMarker.lat,
                lng: tempMarker.lng,
                markerType: typeValue as any,
                category: typeValue === 'petrol' ? 'fuel' : typeValue === 'hotel' ? 'hotel' : typeValue === 'food' ? 'food' : 'custom',
                isVisited: isVisitedValue,
                tripId: activeTripId || undefined
              });

              alert(`"${titleValue}" successfully saved!`);
              m.closePopup();
              setTempMarker(null);
            };
          }

          if (cancelBtn) {
            cancelBtn.onclick = () => {
              m.closePopup();
              setTempMarker(null);
            };
          }
        });

        m.openPopup();
        setActivePopupId('map-tap-target');
      }

      m.on('popupclose', () => {
        setTimeout(() => {
          setTempMarker(null);
          setActivePopupId(null);
        }, 0);
      });
    }
  }, [tempMarker]);

  const triggerLocCheck = () => {
    if (!navigator.geolocation) {
      alert("Browser Geolocation is not supported in this frame!");
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setLocationStatus('granted');
        mapRef.current?.flyTo([coords.lat, coords.lng], 14, { animate: true });
        setLocLoading(false);
      },
      () => {
        alert("Could not detect device geolocation coordinates!");
        setLocLoading(false);
      },
      { timeout: 8000 }
    );
  };

  const handleQueryChange = (val: string) => {
    setSearchQuery(val);
    if (!val) {
      setSuggestions([]);
      return;
    }
    const matching = Object.keys(SEARCH_DB).filter(name => name.toLowerCase().includes(val.toLowerCase()));
    setSuggestions(matching);
  };

  const handleSuggestionSelect = (name: string) => {
    setSearchQuery(name);
    const offlineMatch = SEARCH_DB[name];
    if (offlineMatch) {
      mapRef.current?.flyTo([offlineMatch.lat, offlineMatch.lng], 14, { animate: true });
      setTempMarker({
        lat: offlineMatch.lat,
        lng: offlineMatch.lng,
        title: queryQuery(name),
        markerType: 'place',
        description: offlineMatch.desc
      });
    }
    setSuggestions([]);
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const queryStr = searchQuery.toLowerCase().trim();
    if (!queryStr) return;

    // Search Suggestions and database resolution immediately
    const offlineMatch = SEARCH_DB[queryStr];
    if (offlineMatch) {
      mapRef.current?.flyTo([offlineMatch.lat, offlineMatch.lng], 14, { animate: true });
      setTempMarker({
        lat: offlineMatch.lat,
        lng: offlineMatch.lng,
        title: queryQuery(queryStr),
        markerType: 'place',
        description: offlineMatch.desc
      });
      setSuggestions([]);
      return;
    }

    try {
      setLocLoading(true);
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(queryStr)}`);
      const data = await res.json();
      if (data && data.length > 0) {
        const first = data[0];
        const lat = parseFloat(first.lat);
        const lng = parseFloat(first.lon);
        
        mapRef.current?.flyTo([lat, lng], 14, { animate: true });
        setTempMarker({
          lat,
          lng,
          title: queryQuery(searchQuery),
          markerType: 'place',
          description: first.display_name
        });
        setSuggestions([]);
      } else {
        alert(`Could not find coordinates for "${searchQuery}" online.`);
      }
    } catch (err) {
      console.warn("Nominatim query issue:", err);
    } finally {
      setLocLoading(false);
    }
  };

  const queryQuery = (str: string) => {
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  const handleSaveMarkerHUD = () => {
    if (!tempMarker) return;
    const isLinked = tempMarker.linkToTrip && !!activeTripId;
    
    createSavedMarker({
      title: tempMarker.title || 'Saved Spot',
      name: tempMarker.title || 'Saved Spot',
      description: tempMarker.description || '',
      lat: tempMarker.lat,
      lng: tempMarker.lng,
      markerType: tempMarker.markerType,
      category: tempMarker.markerType === 'petrol' ? 'fuel' : tempMarker.markerType === 'hotel' ? 'hotel' : tempMarker.markerType === 'food' ? 'food' : 'custom',
      isVisited: !!tempMarker.isVisited,
      photo: tempMarker.photo || '',
      tripId: isLinked ? activeTripId : undefined
    });

    alert(`"${tempMarker.title || 'Saved Spot'}" successfully saved!`);
    setTempMarker(null);
  };

  return (
    <div id="map-view-wrapper" className="relative h-full w-full bg-[#050505]">
      
      {/* 1. ACQUIRING LOCATION LOADER VIEW (when fetching permission) */}
      {locationStatus === 'fetching' && (
        <div id="location-fetch-overlay" className="absolute inset-0 z-[1001] flex flex-col items-center justify-center bg-[#050505]/95 px-6 text-center backdrop-blur-md">
          <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-orange-500/10 text-4xl border border-orange-500/20 shadow-2xl animate-pulse">
            🗺️
            <div className="absolute inset-0 border border-orange-500/30 rounded-3xl animate-ping opacity-45"></div>
          </div>
          <h3 className="mt-6 text-xl font-extrabold tracking-tight text-white">Acquiring Location Coordinates</h3>
          <p className="mt-2 max-w-xs text-xs text-slate-400 leading-relaxed">
            Acquiring your real-time coordinates to instantly position the interactive traveler map...
          </p>
        </div>
      )}

      {/* 2. LOC PERMISSION DENIED OR TIMEOUT OPT-IN PANEL (includes Manual search & Suggestions to activate canvas) */}
      {locationStatus === 'denied' && (
        <div id="location-denied-overlay" className="absolute inset-0 z-[1001] flex flex-col items-center justify-center bg-[#050505]/95 px-6 text-center backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/40 p-8 shadow-2xl backdrop-blur-xl text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-3xl font-bold text-rose-400 border border-rose-500/20">
              📍
            </div>
            <h3 className="text-xl font-extrabold tracking-tight text-white mb-2">Location Access Needed</h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              TripChat requires location access to position travel pins in your local city. If you prefer manual navigation, enter any destination name (city, village, or spot) below to load the map instantly:
            </p>
            
            <form onSubmit={handleSearchSubmit} className="flex items-center space-x-2 rounded-2xl border border-white/10 bg-[#050505]/80 p-1.5 shadow-xl">
              <div className="flex flex-1 items-center px-2 py-1 space-x-2 text-slate-350">
                <Search className="h-4 w-4 text-slate-400 flex-shrink-0" />
                <input
                  id="map-places-search-denied"
                  type="text"
                  placeholder="Enter city (e.g. Zurich, Tokyo)..."
                  className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none focus:ring-0"
                  value={searchQuery}
                  onChange={e => handleQueryChange(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-orange-500 p-2.5 text-slate-950 hover:bg-orange-400 font-bold text-xs px-4 cursor-pointer"
              >
                Go
              </button>
            </form>

            {suggestions.length > 0 && (
              <div className="mt-2 max-h-36 overflow-y-auto rounded-xl border border-white/10 bg-[#050505] text-left text-xs z-20">
                {suggestions.map((name, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSuggestionSelect(name)}
                    className="w-full text-left px-3 py-2 text-slate-300 hover:bg-orange-500 hover:text-slate-950 font-semibold border-b border-white/5 last:border-0 cursor-pointer"
                  >
                    🌍 {name.charAt(0).toUpperCase() + name.slice(1)} (Quick Spot)
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={triggerLocCheck}
              className="mt-6 text-xs text-orange-400 font-bold hover:underline cursor-pointer"
            >
              🔄 Retry Permissions Detection
            </button>
          </div>
        </div>
      )}

      {/* 3. NORMAL OVERLAY LAYERS FOR SEARCH & NAVIGATION CONTROLS */}
      {locationStatus === 'granted' && (
        <>
          {/* Search and Navigation Panel */}
          <div className="absolute top-4 left-4 right-4 z-[999] md:left-6 md:right-auto md:w-96">
            <form onSubmit={handleSearchSubmit} className="flex items-center space-x-2 rounded-2xl border border-white/10 bg-[#0a0a0a]/85 p-1.5 shadow-2xl backdrop-blur-xl">
              <div className="flex flex-1 items-center px-2 py-1 space-x-2 text-slate-300">
                <Search className="h-4 w-4 text-slate-400 flex-shrink-0" />
                <input
                  id="map-places-search"
                  type="text"
                  placeholder="Search city, station, hotel..."
                  className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none focus:ring-0"
                  value={searchQuery}
                  onChange={e => handleQueryChange(e.target.value)}
                />
              </div>
              <button
                id="btn-map-search-execute"
                type="submit"
                className="rounded-xl bg-orange-500 p-2.5 text-slate-950 hover:bg-orange-400 transition-colors cursor-pointer"
              >
                <Compass className="h-4 w-4" />
              </button>
            </form>

            {/* Suggestions Overlay */}
            {suggestions.length > 0 && (
              <div className="mt-1 max-h-48 overflow-y-auto rounded-xl border border-white/10 bg-[#0a0a0a]/90 shadow-2xl backdrop-blur-xl">
                {suggestions.map((name, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSuggestionSelect(name)}
                    className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-orange-500 hover:text-slate-950 font-semibold border-b border-white/5 last:border-0 transition-colors cursor-pointer"
                  >
                    🌍 {name.charAt(0).toUpperCase() + name.slice(1)} (Suggestions spot)
                  </button>
                ))}
              </div>
            )}

            {activeTripId && trips.find(t => t.id === activeTripId && !t.isDeleted) && (
              <div className="mt-2.5 flex flex-col rounded-xl border border-orange-500/20 bg-slate-950/90 px-3 py-2 text-xs text-white backdrop-blur-md shadow-2xl">
                <div className="flex items-center justify-between pb-1.5 border-b border-white/5">
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-3.5 w-3.5 text-orange-400" />
                    <span className="font-bold text-white truncate max-w-[150px]">{trips.find(t => t.id === activeTripId)?.name}</span>
                  </div>
                  <button
                    id="btn-map-clear-routing"
                    className="text-[10px] uppercase tracking-wider font-extrabold text-orange-400 hover:text-white cursor-pointer"
                    onClick={() => setActiveTripId(null)}
                  >
                    Clear
                  </button>
                </div>

                {/* Left Panel Crew Visibility Toggles */}
                {(() => {
                  const activeTrip = trips.find(t => t.id === activeTripId);
                  if (!activeTrip) return null;
                  const peerMembers = (activeTrip.members || []).filter(mId => mId !== currentUser?.id);
                  if (peerMembers.length === 0) return null;

                  return (
                    <div className="mt-2">
                      <p className="text-[9.5px] uppercase tracking-widest text-slate-400 font-extrabold mb-1.5 font-mono">
                        Show Member Locations:
                      </p>
                      <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1 py-0.5 scrollbar-thin">
                        {peerMembers.map(mId => {
                          const memberUser = usersList.find(u => u.id === mId);
                          const name = memberUser ? memberUser.displayName : mId;
                          const isChecked = selectedMembers.includes(mId);
                          return (
                            <label key={mId} className="flex items-center space-x-2.5 cursor-pointer text-slate-300 hover:text-white select-none">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={async () => {
                                  const updated = isChecked
                                    ? selectedMembers.filter(id => id !== mId)
                                    : [...selectedMembers, mId];
                                  setSelectedMembers(updated);
                                  await updateTripMemberSettings(activeTripId, updated);
                                }}
                                className="rounded border-white/20 text-orange-500 bg-black/50 focus:ring-0 opacity-90 cursor-pointer h-3.5 w-3.5"
                              />
                              <span className="text-[11px] truncate font-medium">{name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

           {/* Floating View layer and GPS calibration toggles (top right) */}
          <div className="absolute top-20 right-4 z-[999] flex flex-col space-y-2 md:top-24 md:right-6">
            {activeTripId && (
              <>
                <button
                  id="btn-global-members-toggle"
                  onClick={() => setShowTripMembers(!showTripMembers)}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border shadow-xl backdrop-blur-md cursor-pointer transition-all active:scale-95 duration-150 text-lg ${showTripMembers ? 'border-orange-500 bg-orange-500/15 text-orange-400' : 'border-white/10 bg-black/60 text-slate-400 hover:text-white hover:bg-white/5'}`}
                  title=""
                >
                  <span>{showTripMembers ? "👥" : "🚫👥"}</span>
                </button>

                <button
                  id="btn-global-markers-toggle"
                  onClick={() => setShowSavedPlaces(!showSavedPlaces)}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border shadow-xl backdrop-blur-md cursor-pointer transition-all active:scale-95 duration-150 text-lg ${showSavedPlaces ? 'border-orange-500 bg-orange-500/15 text-orange-400' : 'border-white/10 bg-black/60 text-slate-400 hover:text-white hover:bg-white/5'}`}
                  title=""
                >
                  <span>{showSavedPlaces ? "📍" : "🚫📍"}</span>
                </button>
              </>
            )}

            <div className="relative">
              <button
                id="btn-switch-map-style"
                onClick={() => setShowLayersOverlay(!showLayersOverlay)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 shadow-xl backdrop-blur-md cursor-pointer transition-transform active:scale-95 duration-155 ${showLayersOverlay ? 'bg-orange-500 text-slate-950 font-black' : 'bg-black/50 text-white hover:bg-white/5'}`}
                title="Map Layers & Filters"
              >
                <Layers className="h-4 w-4" />
              </button>

              {/* FLOATING MAP LAYERS PANEL OVERLAY */}
              {showLayersOverlay && (
                <div id="layers-popup-menu" className="absolute right-12 top-0 z-[1000] w-64 rounded-2xl border border-white/10 bg-slate-950/95 p-4 shadow-2xl backdrop-blur-xl animate-fade-in text-xs font-sans text-left text-slate-200">
                  <h4 className="font-bold text-[10px] uppercase tracking-wider text-orange-500 mb-2.5 pb-1.5 border-b border-white/5 flex items-center justify-between">
                    <span className="flex items-center space-x-1.5">🗺️ <span>Layers & Overlays</span></span>
                    <button onClick={() => setShowLayersOverlay(false)} className="text-slate-500 hover:text-white pb-0.5">✕</button>
                  </h4>

                  {/* Tile Style Section */}
                  <div className="mb-3">
                    <p className="text-[9px] uppercase tracking-wider text-slate-500 font-bold mb-1.5 font-mono">Map Base Canvas</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => setMapStyle('streets')}
                        className={`py-1 rounded-md text-[10px] uppercase tracking-wider font-extrabold border text-center transition-all cursor-pointer ${mapStyle === 'streets' ? 'bg-orange-500 text-slate-950 border-orange-500 font-bold' : 'bg-[#0a0a0a] border-white/5 text-slate-400 hover:text-white'}`}
                      >
                        Streets
                      </button>
                      <button
                        onClick={() => setMapStyle('topo')}
                        className={`py-1 rounded-md text-[10px] uppercase tracking-wider font-extrabold border text-center transition-all cursor-pointer ${mapStyle === 'topo' ? 'bg-orange-500 text-slate-950 border-orange-500 font-bold' : 'bg-[#0a0a0a] border-white/5 text-slate-400 hover:text-white'}`}
                      >
                        Topo
                      </button>
                    </div>
                  </div>

                  {/* Overlays Checklist */}
                  <div className="space-y-1.5 border-t border-white/5 pt-2.5">
                    <p className="text-[9px] uppercase tracking-wider text-slate-500 font-bold mb-1 font-mono">Visible Layers</p>
                    
                    <label className="flex items-center space-x-2.5 py-1 hover:bg-white/5 px-1.5 rounded cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        className="rounded border-white/10 text-orange-500 focus:ring-0 opacity-80 cursor-pointer h-3.5 w-3.5"
                        checked={showMyLocation}
                        onChange={e => setShowMyLocation(e.target.checked)}
                      />
                      <span className="text-[11px] font-medium text-slate-200">My Live Location</span>
                    </label>

                    <label className="flex items-center space-x-2.5 py-1 hover:bg-white/5 px-1.5 rounded cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        className="rounded border-white/10 text-orange-500 focus:ring-0 opacity-80 cursor-pointer h-3.5 w-3.5"
                        checked={showFriends}
                        onChange={e => setShowFriends(e.target.checked)}
                      />
                      <span className="text-[11px] font-medium text-slate-200">Friends Location</span>
                    </label>

                    {activeTripId && (
                      <label className="flex items-center space-x-2.5 py-1 hover:bg-white/5 px-1.5 rounded cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          className="rounded border-white/10 text-orange-500 focus:ring-0 opacity-80 cursor-pointer h-3.5 w-3.5"
                          checked={showTripMembers}
                          onChange={e => setShowTripMembers(e.target.checked)}
                        />
                        <span className="text-[11px] text-orange-400 font-bold">Active Crew Members</span>
                      </label>
                    )}

                    <label className="flex items-center space-x-2.5 py-1 hover:bg-white/5 px-1.5 rounded cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        className="rounded border-white/10 text-orange-500 focus:ring-0 opacity-80 cursor-pointer h-3.5 w-3.5"
                        checked={showSavedPlaces}
                        onChange={e => setShowSavedPlaces(e.target.checked)}
                      />
                      <span className="text-[11px] font-medium text-slate-200">Saved Waypoints</span>
                    </label>

                    {activeTripId && (
                      <label className="flex items-center space-x-2.5 py-1 hover:bg-white/5 px-1.5 rounded cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          className="rounded border-white/10 text-orange-500 focus:ring-0 opacity-80 cursor-pointer h-3.5 w-3.5"
                          checked={showCheckpoints}
                          onChange={e => setShowCheckpoints(e.target.checked)}
                        />
                        <span className="text-[11px] font-medium text-slate-200">Journey stops (Checkpoints)</span>
                      </label>
                    )}

                    {activeTripId && (
                      <label className="flex items-center space-x-2.5 py-1 hover:bg-white/5 px-1.5 rounded cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          className="rounded border-white/10 text-orange-500 focus:ring-0 opacity-80 cursor-pointer h-3.5 w-3.5"
                          checked={showExpenses}
                          onChange={e => setShowExpenses(e.target.checked)}
                        />
                        <span className="text-[11px] font-medium text-slate-200">Active trip Expenses</span>
                      </label>
                    )}

                    <label className="flex items-center space-x-2.5 py-1 hover:bg-white/5 px-1.5 rounded cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        className="rounded border-white/10 text-orange-500 focus:ring-0 opacity-80 cursor-pointer h-3.5 w-3.5"
                        checked={showPreviousTrips}
                        onChange={e => setShowPreviousTrips(e.target.checked)}
                      />
                      <span className="text-[11px] font-medium text-slate-400">Previous Expeditions</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* FLOATING TRIP QUICK ACCESS BUTTON */}
            <div className="relative">
              <button
                id="btn-floating-trip"
                onClick={() => setShowTripMenu(!showTripMenu)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-black/50 text-white shadow-xl hover:bg-white/5 backdrop-blur-md cursor-pointer transition-transform active:scale-95 duration-150 animate-fade-in"
                title="Trip Workspace"
              >
                <span className="text-base select-none">🧳</span>
              </button>

              {/* Compact Floating Trip Menu Popup */}
              {showTripMenu && (
                <div id="trip-popup-menu" className="absolute right-12 bottom-0 z-[1000] w-56 rounded-2xl border border-white/10 bg-slate-950/95 p-3.5 shadow-2xl backdrop-blur-xl animate-fade-in text-xs font-sans text-left">
                  <h4 className="font-bold text-[10px] uppercase tracking-wider text-orange-500 mb-2 pb-1 border-b border-b-white/5 flex items-center space-x-1">
                    <span>🧳</span> <span>Trip Workspace</span>
                  </h4>
                  
                  <div className="space-y-2 mt-2">
                    <button
                      id="menu-btn-create-trip"
                      onClick={() => {
                        onCreateTripClick();
                        setShowTripMenu(false);
                      }}
                      className="w-full text-left px-2 py-1.5 hover:bg-white/5 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer font-bold flex items-center space-x-1.5"
                    >
                      <span>➕</span> <span>Create Trip</span>
                    </button>

                    <div className="py-0.5">
                      <p className="text-[9px] uppercase tracking-wider text-slate-500 font-bold px-2 mb-1">Select Active Trip</p>
                      {(() => {
                        const activeOrDraftTrips = trips.filter(t => t.status !== 'completed' && !t.isDeleted);
                        if (activeOrDraftTrips.length === 0) {
                          return <p className="text-[10px] text-slate-500 px-2 italic">No active trips planned yet</p>;
                        }
                        return (
                          <div className="max-h-28 overflow-y-auto space-y-0.5 scrollbar-thin pr-1">
                            {activeOrDraftTrips.map(t => (
                              <button
                                key={t.id}
                                onClick={() => {
                                  handleTripSelection(t.id);
                                  setShowTripMenu(false);
                                }}
                                className={`w-full text-left px-2 py-1 rounded-md transition-colors cursor-pointer flex items-center justify-between ${
                                  activeTripId === t.id 
                                    ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30 font-semibold' 
                                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                              >
                                <span className="truncate pr-1">{t.name}</span>
                                {activeTripId === t.id && <span className="text-[10px] text-orange-400 animate-pulse">●</span>}
                              </button>
                            ))}
                          </div>
                        );
                      })()}
                    </div>

                    {activeTripId && (
                      <>
                        <div className="border-t border-white/5 my-1 pt-1.5">
                          <p className="text-[9px] uppercase tracking-wider text-slate-500 font-bold px-2 mb-1">Active Trip Info</p>
                          {(() => {
                            const activeTrip = trips.find(t => t.id === activeTripId);
                            if (!activeTrip) return null;
                            
                            const relatedEvents = tripEvents.filter(ev => ev.tripId === activeTrip.id && !ev.isDeleted);
                            const membersCount = activeTrip.members ? activeTrip.members.length : 1;
                            
                            const peerMembers = (activeTrip.members || []).filter(mId => mId !== currentUser?.id);
                            
                            return (
                              <div className="bg-white/5 border border-white/5 rounded-lg p-2 text-slate-300 space-y-0.5 mb-2 leading-snug">
                                <p className="font-extrabold text-orange-400 text-[11px] truncate">🏔️ {activeTrip.name}</p>
                                <p className="text-[10px]">Members: <span className="font-bold text-white">{membersCount}</span></p>
                                <p className="text-[10px]">Stops Logged: <span className="font-bold text-white">{relatedEvents.length}</span></p>
                                <p className="text-[9px] text-slate-400 line-clamp-1 italic mt-0.5">{activeTrip.destination}</p>
                                
                                {peerMembers.length > 0 && (
                                  <div className="border-t border-white/5 my-1.5 pt-1.5">
                                    <p className="text-[9px] uppercase tracking-wider text-slate-500 font-bold mb-1 font-mono">Members Filter</p>
                                    <div className="max-h-24 overflow-y-auto space-y-1 my-1 pr-1 scrollbar-thin">
                                      {peerMembers.map(mId => {
                                        const memberUser = usersList.find(u => u.id === mId);
                                        const name = memberUser ? memberUser.displayName : mId;
                                        return (
                                          <label key={mId} className="flex items-center space-x-2 cursor-pointer text-slate-300 hover:text-white">
                                            <input
                                              type="checkbox"
                                              checked={selectedMembers.includes(mId)}
                                              onChange={() => toggleMemberCheckbox(mId)}
                                              className="rounded border-white/10 text-orange-500 focus:ring-0 opacity-80 cursor-pointer h-3.5 w-3.5"
                                            />
                                            <span className="text-[10.5px] truncate font-medium">{name}</span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                    <div className="flex items-center space-x-1.5 pt-1.5">
                                      <button
                                        onClick={async () => {
                                          await updateTripMemberSettings(activeTripId, selectedMembers);
                                        }}
                                        className="flex-1 bg-orange-500 hover:bg-orange-600 text-slate-950 font-bold py-1 px-1 rounded text-[10px] text-center transition-colors cursor-pointer"
                                      >
                                        Apply
                                      </button>
                                      <button
                                        onClick={async () => {
                                          setSelectedMembers([]);
                                          await updateTripMemberSettings(activeTripId, []);
                                        }}
                                        className="flex-1 bg-white/5 hover:bg-white/10 text-slate-200 py-1 px-1 rounded text-[10px] text-center transition-colors cursor-pointer border border-white/5"
                                      >
                                        Clear All
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </div>

                        <button
                          id="menu-btn-end-trip"
                          onClick={() => {
                            setActiveTripId(null);
                            setShowTripMenu(false);
                          }}
                          className="w-full text-left px-2 py-1 bg-rose-500/15 text-rose-400 hover:bg-rose-500 hover:text-slate-950 rounded-lg transition-all cursor-pointer font-bold flex items-center space-x-1.5"
                        >
                          <span>📴</span> <span>Turn Off Active Trip</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              id="btn-trigger-self-loc"
              onClick={triggerLocCheck}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-black/50 text-white shadow-xl hover:bg-white/5 backdrop-blur-md cursor-pointer transition-transform active:scale-95 duration-150 animate-fade-in"
              title="My Location / Return to center"
            >
              {locLoading ? (
                <RefreshCw className="h-4 w-4 text-orange-400 animate-spin" />
              ) : (
                <Navigation2 className="h-4 w-4 text-orange-400" />
              )}
            </button>
          </div>

          {/* USER MEMBER PROFILE DETAILS OVERVIEW MODAL */}
          {selectedMemberProfile && (
            <div className="absolute inset-0 z-[1001] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 font-sans">
              <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-slate-950 p-6 shadow-2xl text-slate-200 animate-fade-in">
                {/* Close Button */}
                <button
                  onClick={() => setSelectedMemberProfile(null)}
                  className="absolute top-4 right-4 text-slate-400 hover:text-white pb-0.5 rounded-lg p-1 hover:bg-white/5 cursor-pointer"
                  title="Close Profile"
                >
                  <X className="h-4 w-4" />
                </button>

                {/* Profile Header */}
                <div className="flex flex-col items-center text-center mt-2">
                  <div className="relative">
                    <img
                      src={selectedMemberProfile.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}
                      alt={selectedMemberProfile.displayName}
                      className="h-20 w-20 rounded-full border-2 border-orange-500 object-cover shadow-xl"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full bg-emerald-500 border-2 border-slate-950"></span>
                  </div>
                  <h3 className="text-base font-extrabold text-white mt-3.5 leading-snug">
                    {selectedMemberProfile.displayName}
                  </h3>
                  <p className="text-xs text-slate-400 font-medium font-mono">
                    @{selectedMemberProfile.username || 'traveler'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {selectedMemberProfile.email || 'No email shared'}
                  </p>
                </div>

                {/* Location Node Details */}
                <div className="mt-5 space-y-3 bg-slate-900/50 rounded-xl p-3.5 border border-white/5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Position coordinates:</span>
                    <span className="font-bold text-white font-mono">
                      {selectedMemberProfile.liveLocation ? `${selectedMemberProfile.liveLocation.latitude.toFixed(5)}, ${selectedMemberProfile.liveLocation.longitude.toFixed(5)}` : 'Not acquired'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Shared Privacy Target:</span>
                    <span className="capitalize font-mono font-bold text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                      {selectedMemberProfile.locationSharing || 'Followers'}
                    </span>
                  </div>

                  {selectedMemberProfile.bio && (
                    <div className="text-[11px] text-slate-400 pt-2 border-t border-white/5 leading-relaxed text-center">
                      "{selectedMemberProfile.bio}"
                    </div>
                  )}
                </div>

                {/* Actions Grid */}
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => {
                      if (selectedMemberProfile.liveLocation) {
                        const mCoords: [number, number] = [selectedMemberProfile.liveLocation.latitude, selectedMemberProfile.liveLocation.longitude];
                        mapRef.current?.setView(mCoords, 16);
                      }
                      setSelectedMemberProfile(null);
                    }}
                    className="flex items-center justify-center space-x-1.5 rounded-xl border border-white/10 bg-slate-900 text-white hover:bg-white/5 py-2.5 text-xs font-bold transition-all cursor-pointer shadow-md"
                  >
                    <span>🧭</span> <span>Track on Map</span>
                  </button>

                  <button
                    onClick={() => {
                      handleStartChat(selectedMemberProfile.id);
                      setSelectedMemberProfile(null);
                    }}
                    className="flex items-center justify-center space-x-1.5 rounded-xl bg-orange-500 text-slate-950 hover:bg-orange-400 py-2.5 text-xs font-bold transition-all cursor-pointer shadow-lg shadow-orange-500/10"
                  >
                    <span>💬</span> <span>Direct Chat</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bottom overlay launcher HUD bar */}
          {!hubDismissed && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[999] w-full max-w-sm px-4">
              <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/60 p-3 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center space-x-3.5 pr-4 pl-1">
                  <div className="rounded-xl bg-orange-500/10 p-2.5 text-orange-400">
                    <Map className="h-5 w-5" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">Live Tracking Hub</h5>
                    <p className="text-[10px] text-slate-400">Tap anywhere to drop custom pins</p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    id="fab-map-create-trip"
                    onClick={onCreateTripClick}
                    className="flex h-11 items-center space-x-1 px-4 text-xs font-bold uppercase tracking-wider rounded-xl bg-orange-500 text-slate-950 hover:bg-orange-400 shadow-lg shadow-orange-500/20 cursor-pointer transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Plan Trip</span>
                  </button>

                  <button
                    id="btn-dismiss-tracking-hub"
                    onClick={() => {
                      setHubDismissed(true);
                      localStorage.setItem('tc_hub_dismissed', 'true');
                    }}
                    className="rounded-lg p-2 text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
                    title="Dismiss permanently"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* 4. SEARCH BOTTOM SHEET (Modern Popup Flow) */}
      {tempMarker && tempMarker.title !== '' && (
        <div 
          id="search-bottom-sheet" 
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000] w-full max-w-[480px] p-4 select-none animate-fade-in"
        >
          <div className="rounded-3xl border border-white/10 bg-[#090d16]/95 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.7)] backdrop-blur-2xl text-slate-100 relative overflow-hidden">
            {/* Ambient Background Glow */}
            <div className="absolute -right-20 -top-20 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl"></div>
            <div className="absolute -left-20 -bottom-20 h-40 w-40 rounded-full bg-orange-500/5 blur-3xl"></div>

            {/* Top Drag/Dismiss Handle */}
            <div 
              onClick={() => {
                setTempMarker(null);
                setIsSavingFlow(false);
              }}
              className="w-12 h-1 bg-white/20 rounded-full mx-auto mb-4 cursor-pointer hover:bg-white/45 transition-colors"
              title="Close panel"
            ></div>

            {/* Main Info Header */}
            <div className="flex items-start justify-between">
              <div className="space-y-1 pr-6">
                <div className="flex items-center space-x-2">
                  <span className="text-base">📍</span>
                  <span className="text-[10px] tracking-wider uppercase font-extrabold text-blue-400 font-mono">Geocoded Location</span>
                </div>
                <h3 className="text-base font-black text-white leading-tight tracking-tight mt-0.5">
                  {tempMarker.title}
                </h3>
                <p className="text-xs text-slate-400 leading-normal font-sans line-clamp-2 mt-1">
                  {tempMarker.description}
                </p>
                <div className="flex items-center space-x-1 mt-1 text-[11px] text-amber-400">
                  <span>⭐⭐⭐⭐⭐</span>
                  <span className="text-slate-500 font-mono ml-1 font-bold">4.9 (Highly Recommended)</span>
                </div>
              </div>

              {/* Close Button */}
              <button 
                onClick={() => {
                  setTempMarker(null);
                  setIsSavingFlow(false);
                }}
                className="rounded-full bg-white/5 border border-white/10 hover:bg-white/10 p-1.5 text-slate-400 hover:text-white cursor-pointer transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Inline Sub-flow: Save Place Option selector */}
            {isSavingFlow ? (
              <div className="mt-5 pt-4 border-t border-white/5 space-y-4 animate-fade-in">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider">Save Options</h4>
                  <button 
                    onClick={() => setIsSavingFlow(false)} 
                    className="text-xs text-slate-400 hover:text-white hover:underline transition-all cursor-pointer font-semibold"
                  >
                    Back
                  </button>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button 
                    onClick={() => {
                      createSavedMarker({
                        title: tempMarker.title,
                        name: tempMarker.title,
                        description: tempMarker.description || '',
                        lat: tempMarker.lat,
                        lng: tempMarker.lng,
                        markerType: 'place',
                        category: 'custom',
                        isVisited: false,
                        tripId: activeTripId || undefined
                      });
                      alert(`"${tempMarker.title}" successfully saved as a Personal Place!`);
                      setTempMarker(null);
                      setIsSavingFlow(false);
                    }}
                    className="flex flex-col items-start p-3 rounded-2xl bg-white/5 hover:bg-blue-600/10 hover:border-blue-500/30 text-left border border-white/10 text-slate-200 transition-all cursor-pointer active:scale-[0.98]"
                  >
                    <span className="text-lg mb-1">📌</span>
                    <span className="font-extrabold text-white text-xs">Personal Place</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">Classic map location marker</span>
                  </button>

                  <button 
                    onClick={() => {
                      createSavedMarker({
                        title: tempMarker.title,
                        name: tempMarker.title,
                        description: tempMarker.description || '',
                        lat: tempMarker.lat,
                        lng: tempMarker.lng,
                        markerType: 'favorite',
                        category: 'favorite',
                        isVisited: false,
                        tripId: activeTripId || undefined
                      });
                      alert(`"${tempMarker.title}" successfully marked as Favorite!`);
                      setTempMarker(null);
                      setIsSavingFlow(false);
                    }}
                    className="flex flex-col items-start p-3 rounded-2xl bg-white/5 hover:bg-amber-600/10 hover:border-amber-500/30 text-left border border-white/10 text-slate-200 transition-all cursor-pointer active:scale-[0.98]"
                  >
                    <span className="text-lg mb-1">⭐</span>
                    <span className="font-extrabold text-amber-400 text-xs">Favorite</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">Draw gold pin marker</span>
                  </button>

                  <button 
                    onClick={() => {
                      createSavedMarker({
                        title: tempMarker.title,
                        name: tempMarker.title,
                        description: tempMarker.description || '',
                        lat: tempMarker.lat,
                        lng: tempMarker.lng,
                        markerType: 'place',
                        category: 'custom',
                        isVisited: true,
                        tripId: activeTripId || undefined
                      });
                      alert(`"${tempMarker.title}" saved & marked Traveled!`);
                      setTempMarker(null);
                      setIsSavingFlow(false);
                    }}
                    className="flex flex-col items-start p-3 rounded-2xl bg-white/5 hover:bg-emerald-600/10 hover:border-emerald-500/30 text-left border border-white/10 text-slate-200 transition-all cursor-pointer active:scale-[0.98]"
                  >
                    <span className="text-lg mb-1">✓</span>
                    <span className="font-extrabold text-emerald-400 text-xs">Traveled Place</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">Elegant Visited marker with checkmark</span>
                  </button>

                  <button 
                    onClick={() => {
                      if (!activeTripId) {
                        alert("Please activate a trip in Journeys View first to add stops!");
                        return;
                      }
                      addEventToTrip({
                        tripId: activeTripId,
                        title: tempMarker.title,
                        type: 'custom',
                        timestamp: new Date().toISOString(),
                        notes: tempMarker.description,
                        coords: { lat: tempMarker.lat, lng: tempMarker.lng }
                      });
                      alert(`Stop "${tempMarker.title}" added to active journey!`);
                      setTempMarker(null);
                      setIsSavingFlow(false);
                    }}
                    className="flex flex-col items-start p-3 rounded-2xl bg-white/5 hover:bg-purple-600/10 hover:border-purple-500/30 text-left border border-white/10 text-slate-200 transition-all cursor-pointer active:scale-[0.98]"
                  >
                    <span className="text-lg mb-1">🧳</span>
                    <span className="font-extrabold text-purple-400 text-xs">Active Trip</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">Schedule into active timeline</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Main Controls Grid */
              <div className="mt-5 grid grid-cols-4 gap-2 pt-2 border-t border-white/5">
                <button 
                  onClick={() => setIsSavingFlow(true)} 
                  className="flex flex-col items-center justify-center space-y-1 py-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-bold transition-all cursor-pointer text-slate-100 hover:text-white"
                >
                  <span className="text-lg">💾</span>
                  <span className="text-[11px]">Save</span>
                </button>

                <button 
                  onClick={() => {
                    createSavedMarker({
                      title: tempMarker.title,
                      name: tempMarker.title,
                      description: tempMarker.description || '',
                      lat: tempMarker.lat,
                      lng: tempMarker.lng,
                      markerType: 'place',
                      category: 'custom',
                      isVisited: true,
                      tripId: activeTripId || undefined
                    });
                    alert(`"${tempMarker.title}" marked as traveled successfully!`);
                    setTempMarker(null);
                  }}
                  className="flex flex-col items-center justify-center space-y-1 py-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-bold transition-all cursor-pointer text-emerald-400"
                >
                  <span className="text-lg">✓</span>
                  <span className="text-[11px] whitespace-nowrap">Mark Traveled</span>
                </button>

                <button 
                  onClick={() => {
                    if (!activeTripId) {
                      alert("Please activate a trip in Journeys View first to add stops!");
                      return;
                    }
                    addEventToTrip({
                      tripId: activeTripId,
                      title: tempMarker.title,
                      type: 'custom',
                      timestamp: new Date().toISOString(),
                      notes: tempMarker.description,
                      coords: { lat: tempMarker.lat, lng: tempMarker.lng }
                    });
                    alert(`Stop "${tempMarker.title}" added to active journey!`);
                    setTempMarker(null);
                  }}
                  className="flex flex-col items-center justify-center space-y-1 py-2.5 rounded-xl border border-blue-500/20 bg-blue-500/10 hover:bg-blue-500/20 text-xs font-bold transition-all cursor-pointer text-blue-400"
                >
                  <span className="text-lg">🧳</span>
                  <span className="text-[11px]">Add to Trip</span>
                </button>

                <button 
                  onClick={() => {
                    drawRoute({ lat: tempMarker.lat, lng: tempMarker.lng });
                    alert(`Routing generated to "${tempMarker.title}" from your origin location!`);
                  }}
                  className="flex flex-col items-center justify-center space-y-1 py-2.5 rounded-xl border border-violet-500/20 bg-violet-500/10 hover:bg-violet-500/20 text-xs font-bold transition-all cursor-pointer text-violet-400"
                >
                  <span className="text-lg">🧭</span>
                  <span className="text-[11px]">Navigate</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Raw Leaflet Canvas Div Container */}
      <div id="map-leaflet-box" ref={mapContainerRef} className="h-full w-full z-0 relative"></div>
      
    </div>
  );
};
