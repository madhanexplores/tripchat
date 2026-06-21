import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useAppState } from '../context/StateContext';
import { TripPlace } from '../types';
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
  
  // Classify markers to the correct status
  let type: 'traveled' | 'want_to_go' | 'favorite' | 'trip' | 'petrol' | 'food' | 'hotel' | 'personal' = 'personal';

  if (isVisited || isTravelHistory || markerType === 'traveled' || category === 'traveled') {
    type = 'traveled';
  } else if (markerType === 'want_to_go' || category === 'want_to_go') {
    type = 'want_to_go';
  } else if (markerType === 'favorite' || isFavorite || category === 'favorite') {
    type = 'favorite';
  } else if (markerType === 'trip' || category === 'trip') {
    type = 'trip';
  } else if (markerType === 'petrol' || category === 'petrol' || category === 'fuel') {
    type = 'petrol';
  } else if (markerType === 'food' || category === 'food') {
    type = 'food';
  } else if (markerType === 'hotel' || category === 'hotel') {
    type = 'hotel';
  }

  let gradStart = '#3b82f6'; 
  let gradEnd = '#1d4ed8';   
  let innerHtml = '📍';
  let innerCircleFill = '#172554'; 
  const svgPathD = "M18 44 C27 30, 33 20, 33 14 C33 7, 26 2, 18 2 C10 2, 3 7, 3 14 C3 20, 9 30, 18 44 Z"; 

  switch (type) {
    case 'traveled':
      gradStart = '#10b981';
      gradEnd = '#047857';
      innerHtml = `<span class="text-[15px] font-black text-white" style="text-shadow: 0 1px 2px rgba(0,0,0,0.5);">✓</span>`;
      innerCircleFill = '#022c22';
      break;

    case 'want_to_go':
      gradStart = '#a855f7';
      gradEnd = '#3b82f6';
      innerHtml = `<span class="text-xs">🎯</span>`;
      innerCircleFill = '#1e1b4b';
      break;

    case 'favorite':
      gradStart = '#fbbf24';
      gradEnd = '#ca8a04';
      innerHtml = `<span class="text-xs">⭐</span>`;
      innerCircleFill = '#451a03';
      break;

    case 'trip':
      gradStart = '#f97316';
      gradEnd = '#c2410c';
      innerHtml = `<span class="text-xs">🧳</span>`;
      innerCircleFill = '#431407';
      break;

    case 'petrol':
      gradStart = '#fbbf24';
      gradEnd = '#d97706';
      innerHtml = `<span class="text-xs">⛽</span>`;
      innerCircleFill = '#3f1a01';
      break;

    case 'food':
      gradStart = '#ef4444';
      gradEnd = '#b91c1c';
      innerHtml = `<span class="text-xs">🍔</span>`;
      innerCircleFill = '#450a0a';
      break;

    case 'hotel':
      gradStart = '#818cf8';
      gradEnd = '#4f46e5';
      innerHtml = `<span class="text-xs">🏨</span>`;
      innerCircleFill = '#1e1b4b';
      break;

    default: // personal/custom
      gradStart = '#3b82f6';
      gradEnd = '#1d4ed8';
      innerHtml = `<span class="text-xs">📍</span>`;
      innerCircleFill = '#172554';
      break;
  }

  let glowHtml = '';
  if (isSearch) {
    glowHtml = `<div class="absolute -inset-2.5 rounded-full bg-blue-500/25 opacity-75 blur-md animate-pulse"></div>`;
  }

  const animationClass = isSearch || (!isVisited && className.includes('temp')) ? 'animate-bounce' : 'animate-fade-in';
  
  const labelHtml = title ? `
    <div class="mt-1 bg-white/95 text-[10px] text-slate-800 px-2 py-0.5 rounded border border-black/5 whitespace-nowrap font-sans font-semibold shadow-md leading-tight">
      ${title.length > 20 ? title.substring(0, 18) + '...' : title}
    </div>
  ` : '';

  const safeGradId = className.replace(/[^a-zA-Z0-9-]/g, '_');

  return `
    <div class="relative flex flex-col items-center select-none ${animationClass}" style="transform: translateY(-8px);">
      ${glowHtml}
      <div class="relative w-9 h-11 flex flex-col items-center">
        <svg width="36" height="44" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" class="w-9 h-11 filter drop-shadow-[0_4px_5px_rgba(0,0,0,0.35)]">
          <defs>
            <linearGradient id="svg-grad-${safeGradId}" x1="0" y1="0" x2="36" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="${gradStart}"/>
              <stop offset="100%" stop-color="${gradEnd}"/>
            </linearGradient>
          </defs>
          <path d="${svgPathD}" fill="url(#svg-grad-${safeGradId})"/>
          <circle cx="18" cy="15" r="9" fill="${innerCircleFill}"/>
        </svg>
        <div class="absolute top-[5px] left-[5px] w-7.5 h-5 flex items-center justify-center text-sm z-10 leading-none">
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
    tripExpenses, tripMemberSettings, updateTripMemberSettings, notifications,
    updateTrip, mapPrefill, setMapPrefill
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

  // Unified popup state management
  const [selectedSavedMarker, setSelectedSavedMarker] = useState<any | null>(null);
  const [isEditingSelectedMarker, setIsEditingSelectedMarker] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editMarkerType, setEditMarkerType] = useState<string>('place');

  // Popup coordinates tracking overlay
  const [popupCoords, setPopupCoords] = useState<{ x: number; y: number } | null>(null);

  // Dynamic references for event handlers
  const activeTripIdRef = useRef(activeTripId);
  const tempMarkerRef = useRef<any>(null);
  const selectedSavedMarkerRef = useRef<any>(null);

  useEffect(() => {
    activeTripIdRef.current = activeTripId;
  }, [activeTripId]);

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
  const [showSavedPlacesFilter, setShowSavedPlacesFilter] = useState(true);
  const [showTraveledFilter, setShowTraveledFilter] = useState(true);
  const [showWantToGoFilter, setShowWantToGoFilter] = useState(true);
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

  useEffect(() => {
    tempMarkerRef.current = tempMarker;
    if (tempMarker) {
      setNewTitle(tempMarker.title || '');
      setNewDescription(tempMarker.description || '');
      setSelectedSavedMarker(null);
      setIsEditingSelectedMarker(false);
    }
  }, [tempMarker]);

  useEffect(() => {
    selectedSavedMarkerRef.current = selectedSavedMarker;
    setIsConfirmingDelete(false); // Reset delete confirmation on selected marker change
    if (selectedSavedMarker) {
      setEditTitle(selectedSavedMarker.title || selectedSavedMarker.name || '');
      setEditDescription(selectedSavedMarker.description || '');
      setEditMarkerType(selectedSavedMarker.markerType || selectedSavedMarker.category || 'place');
      setTempMarker(null);
    }
  }, [selectedSavedMarker]);

  const updatePopupCoords = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    let latlng: { lat: number; lng: number } | null = null;
    if (tempMarker) {
      latlng = { lat: tempMarker.lat, lng: tempMarker.lng };
    } else if (selectedSavedMarker) {
      latlng = { lat: selectedSavedMarker.lat, lng: selectedSavedMarker.lng };
    }
    if (latlng) {
      const point = map.latLngToContainerPoint([latlng.lat, latlng.lng]);
      setPopupCoords({ x: point.x, y: point.y });
    } else {
      setPopupCoords(null);
    }
  }, [tempMarker, selectedSavedMarker]);

  useEffect(() => {
    updatePopupCoords();
  }, [tempMarker, selectedSavedMarker, updatePopupCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleMapEvent = () => {
      updatePopupCoords();
    };

    map.on('move zoom viewreset drag fontchange resize', handleMapEvent);
    return () => {
      map.off('move zoom viewreset drag fontchange resize', handleMapEvent);
    };
  }, [updatePopupCoords]);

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
    if (locationStatus !== 'granted' || !mapContainerRef.current) return;
    if (mapRef.current) return;

    const centerLat = userLocation?.lat ?? 11.4102;
    const centerLng = userLocation?.lng ?? 76.6950;
    const startCenter: [number, number] = [centerLat, centerLng];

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
      // 1. Single Popup / Clicking empty map closes popup rule:
      if (tempMarkerRef.current || selectedSavedMarkerRef.current) {
        setTempMarker(null);
        setSelectedSavedMarker(null);
        setIsEditingSelectedMarker(false);
        return;
      }

      // 2. Otherwise register a new temporary location pin
      const { lat, lng } = event.latlng;
      setTempMarker({
        lat,
        lng,
        title: 'Custom Location',
        markerType: 'custom',
        description: `${lat.toFixed(5)}°N, ${lng.toFixed(5)}°E`,
        isVisited: false,
        photo: '',
        linkToTrip: !!activeTripIdRef.current
      });
      setSelectedSavedMarker(null);
      setIsEditingSelectedMarker(false);
      map.panTo([lat, lng]); // Smooth pan on click!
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
  }, [locationStatus]);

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

    // Draw Trip's Places (planned, visited, active)
    const activeTrip = trips.find(t => t.id === activeTripId && !t.isDeleted);
    if (activeTrip && activeTrip.places) {
      activeTrip.places.forEach(place => {
        // Classify the style depending on status
        let mType = 'want_to_go';
        let titleSuffix = 'Planned Place';
        if (place.status === 'visited') {
          mType = 'traveled';
          titleSuffix = '✓ Visited Place';
        } else if (place.status === 'active') {
          mType = 'personal'; // personal is blue/pulsing pin
          titleSuffix = '📍 ACTIVE DESTINATION';
        }

        const isSearchActive = place.status === 'active'; // adds nice pulse/glow effect
        const divHtml = getMarkerSvgHtml(`trip-place-${place.id}`, {
          markerType: mType,
          title: place.status === 'active' ? `${place.title} (ACTIVE)` : place.title,
          isSearch: isSearchActive
        });

        const icon = L.divIcon({
          html: divHtml,
          className: 'custom-saved-marker',
          iconSize: [36, 44],
          iconAnchor: [18, 44],
          popupAnchor: [0, -42]
        });

        const marker = L.marker([place.coords.lat, place.coords.lng], { icon }).addTo(map);
        
        let displayStatusColor = 'text-purple-600 bg-purple-50';
        if (place.status === 'visited') {
          displayStatusColor = 'text-emerald-600 bg-emerald-50';
        } else if (place.status === 'active') {
          displayStatusColor = 'text-white bg-blue-600 animate-pulse';
        }

        marker.bindPopup(`
          <div class="text-slate-900 font-sans p-1 min-w-[160px] leading-normal">
            <span class="inline-block text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded ${displayStatusColor} font-mono">${titleSuffix}</span>
            <h4 class="font-extrabold text-xs text-slate-900 mt-1.5 leading-snug">${place.title}</h4>
            <p class="text-[10px] text-slate-500 mt-1 leading-relaxed">${place.description || "Trip Workspace Location."}</p>
            ${place.visitedAt ? `<p class="text-[9px] text-emerald-600 mt-1 font-mono font-bold">Completed: ${new Date(place.visitedAt).toLocaleString()}</p>` : ''}
          </div>
        `);
        
        visitedMarkersRef.current.push(marker);
      });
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

    // Clean up all existing saved markers first before redrawing
    Object.values(savedMarkersRef.current).forEach((marker: any) => {
      safeRemoveMarker(map, marker);
    });
    savedMarkersRef.current = {};

    if (!showSavedPlaces) return;

    const currentSavedMarkers = savedMarkers.filter(sm => {
      if (sm.isDeleted) return false;
      if (activeTripId && sm.tripId && sm.tripId !== activeTripId) return false;

      // Classify marker status for filtering
      const isTraveled = sm.isVisited || sm.markerType === 'traveled';
      const isWantToGo = sm.markerType === 'want_to_go';
      const isSaved = !isTraveled && !isWantToGo;

      if (isTraveled && !showTraveledFilter) return false;
      if (isWantToGo && !showWantToGoFilter) return false;
      if (isSaved && !showSavedPlacesFilter) return false;

      return true;
    });

    currentSavedMarkers.forEach(sm => {
      const position: [number, number] = [sm.lat, sm.lng];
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
      
      m.on('click', (e) => {
        setSelectedSavedMarker(sm);
        setTempMarker(null);
        setIsEditingSelectedMarker(false);
        map.panTo(position); // Smoothly center map to selected saved pin
        L.DomEvent.stopPropagation(e);
      });

      savedMarkersRef.current[sm.id] = m;
    });

  }, [savedMarkers, activeTripId, showSavedPlaces, showSavedPlacesFilter, showTraveledFilter, showWantToGoFilter]);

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
      const isCustomLocation = tempMarker.title === 'Custom Location';
      const safeTempClass = `temp-${isCustomLocation ? 'tap' : 'search'}`;
      const pinHtml = getMarkerSvgHtml(safeTempClass, {
        isSearch: !isCustomLocation,
        category: tempMarker.markerType,
        markerType: tempMarker.markerType,
        title: isCustomLocation ? 'Custom Location' : ''
      });

      const icon = L.divIcon({
        html: pinHtml,
        className: 'custom-temp-marker',
        iconSize: [36, 44],
        iconAnchor: [18, 44],
        popupAnchor: [0, -42]
      });

      const m = L.marker([tempMarker.lat, tempMarker.lng], { icon }).addTo(map);
      
      m.on('click', (e) => {
        map.panTo([tempMarker.lat, tempMarker.lng]);
        L.DomEvent.stopPropagation(e);
      });

      tempMarkerObjRef.current = m;

      setActivePopupId('search-target');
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
                      <span className="text-[11px] font-bold text-slate-100 flex items-center space-x-1"><span>📍</span> <span>Saved Waypoints</span></span>
                    </label>

                    {showSavedPlaces && (
                      <div className="pl-4 ml-1.5 border-l border-white/10 space-y-1 my-1">
                        <label className="flex items-center space-x-2 py-0.5 hover:bg-white/5 px-1.5 rounded cursor-pointer transition-colors">
                          <input
                            type="checkbox"
                            className="rounded border-white/10 text-blue-500 focus:ring-0 opacity-80 cursor-pointer h-3 w-3"
                            checked={showSavedPlacesFilter}
                            onChange={e => setShowSavedPlacesFilter(e.target.checked)}
                          />
                          <span className="text-[10px] font-medium text-slate-300 flex items-center space-x-1"><span>📍</span> <span>Saved Places</span></span>
                        </label>

                        <label className="flex items-center space-x-2 py-0.5 hover:bg-white/5 px-1.5 rounded cursor-pointer transition-colors">
                          <input
                            type="checkbox"
                            className="rounded border-white/10 text-emerald-500 focus:ring-0 opacity-80 cursor-pointer h-3 w-3"
                            checked={showTraveledFilter}
                            onChange={e => setShowTraveledFilter(e.target.checked)}
                          />
                          <span className="text-[10px] font-medium text-slate-300 flex items-center space-x-1"><span>✓</span> <span>Traveled Places</span></span>
                        </label>

                        <label className="flex items-center space-x-2 py-0.5 hover:bg-white/5 px-1.5 rounded cursor-pointer transition-colors">
                          <input
                            type="checkbox"
                            className="rounded border-white/10 text-purple-500 focus:ring-0 opacity-80 cursor-pointer h-3 w-3"
                            checked={showWantToGoFilter}
                            onChange={e => setShowWantToGoFilter(e.target.checked)}
                          />
                          <span className="text-[10px] font-medium text-slate-300 flex items-center space-x-1"><span>🎯</span> <span>Want To Go Places</span></span>
                        </label>
                      </div>
                    )}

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
          {!hubDismissed && !tempMarker && !selectedSavedMarker && (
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

      {/* 4. UNIFIED MARKER POPUP PANEL (White / Frosted Glass Theme, Mobile Responsive, One Popup Only) */}
      {(tempMarker || selectedSavedMarker) && popupCoords && (
        <div 
          id="unified-marker-popup" 
          className="absolute z-[1000] w-[280px] max-w-[280px] select-none animate-fade-in pointer-events-auto"
          style={{
            left: `${popupCoords.x}px`,
            top: `${popupCoords.y - 12}px`, // position above the marker pin
            transform: 'translate(-50%, -100%)', // align bottom-center of card to marker point
          }}
        >
          <div className="rounded-2xl border border-white/60 bg-white/95 backdrop-blur-md p-3.5 shadow-[0_10px_25px_rgba(0,0,0,0.15)] text-slate-800 relative overflow-visible transition-all duration-200">
            {/* Tiny Arrow Tip at Bottom Center */}
            <div className="absolute bottom-[-5px] left-1/2 -translate-x-1/2 rotate-45 w-2.5 h-2.5 bg-white border-b border-r border-white/60 z-10 shadow-sm"></div>

            {/* Top Close Button */}
            <button 
              id="btn-popup-close"
              onClick={() => {
                setTempMarker(null);
                setSelectedSavedMarker(null);
                setIsEditingSelectedMarker(false);
              }}
              className="absolute top-2.5 right-2.5 rounded-full bg-slate-100/80 hover:bg-slate-200 p-1 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              title="Close panel"
            >
              <X className="h-3 w-3" />
            </button>

            {tempMarker ? (
              /* =========================================================================
                 CREATION MODE
                 ========================================================================= */
              <div className="space-y-3 font-sans">
                <div className="flex items-center space-x-1.5 text-slate-700 pb-1 border-b border-slate-100">
                  <span className="text-sm">📍</span>
                  <h3 className="text-xs font-black text-slate-900">New Place</h3>
                </div>

                <div className="space-y-2 text-[11px]">
                  <div>
                    <label className="block text-[8px] uppercase tracking-wider text-slate-400 font-bold mb-0.5 animate-pulse-once">Title</label>
                    <input 
                      id="input-create-title"
                      type="text" 
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all font-sans"
                      placeholder="Enter Place Name"
                    />
                  </div>
                  <div>
                    <label className="block text-[8px] uppercase tracking-wider text-slate-400 font-bold mb-0.5 animate-pulse-once">Description</label>
                    <textarea 
                      id="input-create-desc"
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all font-sans resize-none"
                      rows={2}
                      placeholder="Enter Notes"
                    ></textarea>
                  </div>
                </div>

                {/* Grid of Action Buttons as defined in requested Wireframe list */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {/* ⭐ Save Place */}
                  <button
                    id="btn-popup-save-place"
                    onClick={() => {
                      const finalTitle = newTitle.trim() || 'Saved Place';
                      createSavedMarker({
                        title: finalTitle,
                        name: finalTitle,
                        description: newDescription.trim() || '',
                        lat: tempMarker.lat,
                        lng: tempMarker.lng,
                        markerType: 'place',
                        category: 'place',
                        isVisited: false,
                        tripId: activeTripId || undefined
                      });

                      if (activeTripId) {
                        const activeTrip = trips.find(t => t.id === activeTripId && !t.isDeleted);
                        if (activeTrip) {
                          const currentPlaces = activeTrip.places || [];
                          const placeExists = currentPlaces.some(p => p.title === finalTitle);
                          if (!placeExists) {
                            const newPlace: TripPlace = {
                              id: `place_${Date.now()}`,
                              tripId: activeTrip.id,
                              title: finalTitle,
                              description: newDescription.trim() || '',
                              coords: { lat: tempMarker.lat, lng: tempMarker.lng },
                              status: 'planned'
                            };
                            updateTrip(activeTrip.id, { places: [...currentPlaces, newPlace] });
                          }
                        }
                      }

                      setTempMarker(null);
                    }}
                    className="flex flex-col items-center justify-center py-1.5 px-2 rounded-xl border border-blue-100 bg-blue-50/40 hover:bg-blue-100/60 text-blue-700 transition-all font-bold text-[10px] cursor-pointer active:scale-95 space-y-0.5"
                  >
                    <span className="text-sm">⭐</span>
                    <span className="font-sans">Save Place</span>
                  </button>

                  {/* 🎯 Want To Go */}
                  <button
                    id="btn-popup-want-to-go"
                    onClick={() => {
                      const finalTitle = newTitle.trim() || 'Future Destination';
                      createSavedMarker({
                        title: finalTitle,
                        name: finalTitle,
                        description: newDescription.trim() || '',
                        lat: tempMarker.lat,
                        lng: tempMarker.lng,
                        markerType: 'want_to_go',
                        category: 'want_to_go',
                        isVisited: false,
                        tripId: activeTripId || undefined
                      });

                      if (activeTripId) {
                        const activeTrip = trips.find(t => t.id === activeTripId && !t.isDeleted);
                        if (activeTrip) {
                          const currentPlaces = activeTrip.places || [];
                          const placeExists = currentPlaces.some(p => p.title === finalTitle);
                          if (!placeExists) {
                            const newPlace: TripPlace = {
                              id: `place_${Date.now()}`,
                              tripId: activeTrip.id,
                              title: finalTitle,
                              description: newDescription.trim() || '',
                              coords: { lat: tempMarker.lat, lng: tempMarker.lng },
                              status: 'planned'
                            };
                            updateTrip(activeTrip.id, { places: [...currentPlaces, newPlace] });
                          }
                        }
                      }

                      setTempMarker(null);
                    }}
                    className="flex flex-col items-center justify-center py-1.5 px-2 rounded-xl border border-purple-100 bg-purple-50/40 hover:bg-purple-100/60 text-purple-700 transition-all font-bold text-[10px] cursor-pointer active:scale-95 space-y-0.5"
                  >
                    <span className="text-sm">🎯</span>
                    <span className="font-sans">Want To Go</span>
                  </button>

                  {/* ✅ Traveled */}
                  <button
                    id="btn-popup-traveled"
                    onClick={() => {
                      const finalTitle = newTitle.trim() || 'Visited Place';
                      createSavedMarker({
                        title: finalTitle,
                        name: finalTitle,
                        description: newDescription.trim() || '',
                        lat: tempMarker.lat,
                        lng: tempMarker.lng,
                        markerType: 'traveled',
                        category: 'traveled',
                        isVisited: true,
                        tripId: activeTripId || undefined
                      });

                      if (activeTripId) {
                        const activeTrip = trips.find(t => t.id === activeTripId && !t.isDeleted);
                        if (activeTrip) {
                          const currentPlaces = activeTrip.places || [];
                          const placeExists = currentPlaces.some(p => p.title === finalTitle);
                          if (!placeExists) {
                            const newPlace: TripPlace = {
                              id: `place_${Date.now()}`,
                              tripId: activeTrip.id,
                              title: finalTitle,
                              description: newDescription.trim() || '',
                              coords: { lat: tempMarker.lat, lng: tempMarker.lng },
                              status: 'visited',
                              visitedAt: new Date().toISOString()
                            };
                            updateTrip(activeTrip.id, { places: [...currentPlaces, newPlace] });
                          } else {
                            const updated = currentPlaces.map(p => 
                              p.title === finalTitle 
                                ? { ...p, status: 'visited' as const, visitedAt: new Date().toISOString() } 
                                : p
                            );
                            updateTrip(activeTrip.id, { places: updated });
                          }
                        }
                      }

                      setTempMarker(null);
                    }}
                    className="flex flex-col items-center justify-center py-1.5 px-2 rounded-xl border border-emerald-100 bg-emerald-50/40 hover:bg-emerald-100/60 text-emerald-700 transition-all font-bold text-[10px] cursor-pointer active:scale-95 space-y-0.5"
                  >
                    <span className="text-sm">✅</span>
                    <span className="font-sans">Traveled</span>
                  </button>

                  {/* 🧳 Make Trip */}
                  <button
                    id="btn-popup-make-trip"
                    onClick={() => {
                      const finalTitle = newTitle.trim() || 'Custom Location';
                      setMapPrefill({
                        destination: finalTitle,
                        name: finalTitle,
                        description: newDescription.trim() || '',
                        lat: tempMarker.lat,
                        lng: tempMarker.lng
                      });
                      onCreateTripClick();
                      setTempMarker(null);
                    }}
                    className="flex flex-col items-center justify-center py-1.5 px-2 rounded-xl border border-orange-100 bg-orange-50/40 hover:bg-orange-100/60 text-orange-700 transition-all font-bold text-[10px] cursor-pointer active:scale-95 space-y-0.5"
                  >
                    <span className="text-sm">🧳</span>
                    <span className="font-sans">Make Trip</span>
                  </button>
                </div>
              </div>
            ) : (
              /* =========================================================================
                 VIEW / EDIT MODE FOR SAVED MARKERS
                 ========================================================================= */
              <div className="space-y-3 font-sans">
                {isConfirmingDelete ? (
                  /* --- CUSTOM CONFIRM DELETE DIALOG --- */
                  <div className="space-y-3 font-sans py-1">
                    <p className="text-xs font-bold text-slate-800 text-center">Delete this marker?</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        id="btn-confirm-delete-cancel"
                        onClick={() => setIsConfirmingDelete(false)}
                        className="w-full flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 px-3 py-1.5 text-[10.5px] font-bold transition-all cursor-pointer active:scale-95 font-sans"
                      >
                        Cancel
                      </button>
                      <button
                        id="btn-confirm-delete-confirm"
                        onClick={() => {
                          // Remove marker from trip if linked
                          if (activeTripId) {
                            const activeTrip = trips.find(t => t.id === activeTripId && !t.isDeleted);
                            if (activeTrip) {
                              const currentPlaces = activeTrip.places || [];
                              const updatedPlaces = currentPlaces.filter(p => p.title !== selectedSavedMarker.title);
                              updateTrip(activeTrip.id, { places: updatedPlaces });
                            }
                          }
                          // Remove marker from map
                          const m = savedMarkersRef.current[selectedSavedMarker.id];
                          if (m && mapRef.current) {
                            safeRemoveMarker(mapRef.current, m);
                            delete savedMarkersRef.current[selectedSavedMarker.id];
                          }
                          // Remove marker from Firebase (soft delete)
                          deleteSavedMarker(selectedSavedMarker.id, true);
                          // Close popup
                          setSelectedSavedMarker(null);
                          setIsConfirmingDelete(false);
                        }}
                        className="w-full flex items-center justify-center rounded-xl bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 text-[10.5px] font-bold transition-all cursor-pointer active:scale-95 font-sans"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ) : !isEditingSelectedMarker ? (
                  /* --- VIEW MODE --- */
                  <div className="space-y-2.5">
                    <div className="space-y-1 pr-2">
                      <div className="flex items-center space-x-1">
                        {selectedSavedMarker.markerType === 'traveled' || selectedSavedMarker.isVisited ? (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[8.5px] font-extrabold bg-emerald-100 text-emerald-800 font-sans">
                            ✅ Traveled Place
                          </span>
                        ) : selectedSavedMarker.markerType === 'want_to_go' ? (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[8.5px] font-extrabold bg-purple-100 text-purple-800 font-sans">
                            🎯 Want To Go
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[8.5px] font-extrabold bg-blue-100 text-blue-800 font-sans">
                            ⭐ Saved Place
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs font-black text-slate-900 leading-snug">
                        📍 {selectedSavedMarker.title || selectedSavedMarker.name}
                      </h3>
                      <p className="text-[10.5px] text-slate-500 font-medium leading-relaxed font-sans max-h-24 overflow-y-auto">
                        {selectedSavedMarker.description || "No description / notes provided."}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                      <button
                        id="btn-edit-marker-trigger"
                        onClick={() => setIsEditingSelectedMarker(true)}
                        className="flex items-center justify-center space-x-1 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-[10.5px] font-bold text-white transition-colors cursor-pointer active:scale-95 font-sans"
                      >
                        <span>✏️</span>
                        <span>Edit</span>
                      </button>
                      <button
                        id="btn-delete-marker-trigger"
                        onClick={() => setIsConfirmingDelete(true)}
                        className="flex items-center justify-center space-x-1 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-[10.5px] font-bold transition-all cursor-pointer active:scale-95 font-sans"
                      >
                        <span>🗑️</span>
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* --- EDIT MODE --- */
                  <div className="space-y-2.5 font-sans">
                    <div className="flex items-center space-x-1.5 text-slate-700 pb-1 border-b border-slate-100 font-sans">
                      <span className="text-base">✏️</span>
                      <h3 className="text-xs font-black text-slate-900 font-sans">Edit Place</h3>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <label className="block text-[8px] uppercase tracking-wider text-slate-400 font-bold mb-0.5 font-sans">Title</label>
                        <input 
                          id="edit-input-title"
                          type="text" 
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all font-sans"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-[8px] uppercase tracking-wider text-slate-400 font-bold mb-0.5 font-sans">Description</label>
                        <textarea 
                          id="edit-input-desc"
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all font-sans resize-none"
                          rows={2}
                        ></textarea>
                      </div>

                      <div>
                        <label className="block text-[8px] uppercase tracking-wider text-slate-400 font-bold mb-1 font-sans">Type</label>
                        <div className="grid grid-cols-3 gap-1">
                          <button
                            type="button"
                            onClick={() => setEditMarkerType('place')}
                            className={`px-1 py-1 text-[9.5px] font-bold rounded-lg border transition-all cursor-pointer ${
                              editMarkerType === 'place' 
                                ? 'bg-blue-50 border-blue-300 text-blue-700 font-black' 
                                : 'bg-slate-50/50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            ⭐ Saved
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditMarkerType('want_to_go')}
                            className={`px-1 py-1 text-[9.5px] font-bold rounded-lg border transition-all cursor-pointer ${
                              editMarkerType === 'want_to_go' 
                                ? 'bg-purple-50 border-purple-300 text-purple-700 font-black' 
                                : 'bg-slate-50/50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            🎯 Future
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditMarkerType('traveled')}
                            className={`px-1 py-1 text-[9.5px] font-bold rounded-lg border transition-all cursor-pointer ${
                              editMarkerType === 'traveled' 
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-700 font-black' 
                                : 'bg-slate-50/50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            ✅ Visited
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-100">
                      <button
                        id="btn-edit-save"
                        onClick={() => {
                          const updatedTitle = editTitle.trim() || selectedSavedMarker.title || 'Saved Place';
                          updateSavedMarker(selectedSavedMarker.id, {
                            title: updatedTitle,
                            name: updatedTitle,
                            description: editDescription.trim(),
                            markerType: editMarkerType as any,
                            category: editMarkerType,
                            isVisited: editMarkerType === 'traveled'
                          });
                          setSelectedSavedMarker(null);
                          setIsEditingSelectedMarker(false);
                        }}
                        className="w-full flex items-center justify-center rounded-xl bg-orange-500 hover:bg-orange-600 py-1.5 text-[10.5px] font-bold text-white transition-colors cursor-pointer active:scale-95 font-sans"
                      >
                        Save
                      </button>
                      <button
                        id="btn-edit-cancel"
                        onClick={() => setIsEditingSelectedMarker(false)}
                        className="w-full flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 py-1.5 text-[10.5px] font-bold transition-all cursor-pointer active:scale-95 font-sans"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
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
