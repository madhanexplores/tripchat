import React from 'react';
import { useAppState } from '../context/StateContext';
import { Trip, TripExpense } from '../types';
import { Compass, Activity, Landmark, Award, Fuel, Utensils, Hotel, Coins, MapPin, Calendar, CircleDot } from 'lucide-react';

function getHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export const DashboardView: React.FC = () => {
  const { currentUser, trips, tripExpenses, tripEvents, savedMarkers } = useAppState();

  // 1. Filter out deleted or irrelevant trips
  const userTrips = trips.filter(t => !t.isDeleted);
  const activeTripsCount = userTrips.filter(t => t.status === 'active').length;
  const completedTripsCount = userTrips.filter(t => t.status === 'completed').length;

  // 2. Filter out deleted expenses belonging to active user trips
  const userExpenses = tripExpenses.filter(e => !e.isDeleted && userTrips.some(t => t.id === e.tripId));
  const totalExpensesLogged = userExpenses.reduce((sum, e) => sum + e.amount, 0);

  // 3. Dynamic distance tracker from checkpoints (trip events + saved markers + destination coords)
  const totalDistance = userTrips.reduce((acc, trip) => {
    const eventsForTrip = tripEvents.filter(e => e.tripId === trip.id && !e.isDeleted && e.coords);
    const markersForTrip = savedMarkers.filter(m => m.tripId === trip.id && !m.isDeleted && m.lat !== undefined && m.lng !== undefined);
    
    const points: { lat: number; lng: number }[] = [];
    eventsForTrip.forEach(e => {
      if (e.coords) points.push(e.coords);
    });
    markersForTrip.forEach(m => {
      points.push({ lat: m.lat, lng: m.lng });
    });
    
    if (trip.status === 'completed' && trip.destinationCoords) {
      points.push(trip.destinationCoords);
    }
    
    if (points.length < 2) {
      if (points.length === 1 && trip.destinationCoords) {
        return acc + Math.round(getHaversineDistance(points[0].lat, points[0].lng, trip.destinationCoords.lat, trip.destinationCoords.lng));
      }
      return acc;
    }
    
    let dist = 0;
    for (let i = 0; i < points.length - 1; i++) {
      dist += getHaversineDistance(points[i].lat, points[i].lng, points[i + 1].lat, points[i + 1].lng);
    }
    return acc + Math.round(dist);
  }, 0);

  // 4. Unique saved locations count
  const uniqueSavedLocations = Array.from(new Set(
    savedMarkers
      .filter(m => !m.isDeleted)
      .map(m => `${m.lat.toFixed(4)},${m.lng.toFixed(4)}`)
  ));
  const visitedPlacesCount = uniqueSavedLocations.length;

  // 5. Aggregate expenses by category
  const categories: Record<string, number> = {
    petrol: 0,
    food: 0,
    toll: 0,
    hotel: 0,
    parking: 0,
    shopping: 0,
    miscellaneous: 0
  };

  userExpenses.forEach(exp => {
    if (categories[exp.category] !== undefined) {
      categories[exp.category] += exp.amount;
    } else {
      categories['miscellaneous'] += exp.amount;
    }
  });

  const maxExpenseAmt = Math.max(...Object.values(categories), 1);

  // Filter history of unique places currently visited (from savedMarkers)
  const uniqueVisitedList = savedMarkers.filter(m => !m.isDeleted).slice(0, 5);

  return (
    <div id="dashboard-view-cockpit" className="h-full overflow-y-auto bg-[#050505] font-sans text-slate-100 p-4 md:p-8">
      
      {/* Header Banner */}
      <div className="mb-8">
        <span className="text-[10px] font-mono tracking-widest text-orange-400 font-black uppercase">Travel HUD Analytical Dashboard</span>
        <h2 className="text-3xl font-black text-white mt-1">Travel Analytics</h2>
        <p className="text-xs text-slate-400 leading-relaxed max-w-md">Statistics, budgets, categories, and visited cities gathered from your travel logs.</p>
      </div>

      {/* Grid Bento Statistics Box Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        
        {/* Total Trips Card */}
        <div className="rounded-2xl border border-white/5 bg-slate-900/30 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Total Trips</span>
            <span className="rounded-lg bg-orange-500/10 p-2 text-orange-400">
              <Compass className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-white">{userTrips.length}</h3>
            <p className="text-[10px] text-slate-400 mt-1">
              Active: <span className="text-orange-400 font-bold">{activeTripsCount}</span> | Completed: <span className="text-slate-400 font-bold">{completedTripsCount}</span>
            </p>
          </div>
        </div>

        {/* Distance Traveled Card */}
        <div className="rounded-2xl border border-white/5 bg-slate-900/30 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Distance Traveled</span>
            <span className="rounded-lg bg-indigo-500/10 p-2 text-indigo-400">
              <Activity className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-white">
              {totalDistance.toLocaleString()} <span className="text-xs font-bold text-indigo-400 font-sans">KM</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">Calculated path checkpoint segments</p>
          </div>
        </div>

        {/* Total Expenses Card */}
        <div className="rounded-2xl border border-white/5 bg-slate-900/30 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Total Expenses</span>
            <span className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400">
              <Landmark className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-white">
              ₹{totalExpensesLogged.toLocaleString()}
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">Sum of all road trip receipts</p>
          </div>
        </div>

        {/* Achievements Card */}
        <div className="rounded-2xl border border-white/5 bg-slate-900/30 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">Achievements</span>
            <span className="rounded-lg bg-yellow-500/10 p-2 text-yellow-400 font-semibold">
              <Award className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-white">
              {currentUser?.achievements ? currentUser.achievements.length : 0} <span className="text-xs font-semibold text-yellow-400 font-mono">Unlocked</span>
            </h3>
            <p className="text-[10px] text-slate-400 mt-1">Explore roads to trigger trophies</p>
          </div>
        </div>

      </div>

      {/* Secondary Detailed row splitting graphs & histories */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Category Expenses Breakdown chart */}
        <div className="rounded-3xl border border-white/5 bg-slate-900/30 p-6 backdrop-blur-md col-span-1 md:col-span-2">
          <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-6">Spending Breakdown by Category</h3>

          {totalExpensesLogged === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <span className="text-3xl mb-2">💸</span>
              <p className="text-xs font-bold text-slate-500 tracking-tight">No Expenses Yet</p>
              <p className="text-[10px] text-slate-600 mt-0.5">Expenses added inside active trips will generate segments here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(categories).map(([cat, amt]) => {
                const pct = (amt / maxExpenseAmt) * 100;
                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span className="font-semibold capitalize flex items-center space-x-1.5">
                        <span className="h-2 w-2 rounded-full bg-orange-400"></span>
                        <span>{cat}</span>
                      </span>
                      <span className="font-mono text-slate-400 font-semibold">₹{amt} logged</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-950 overflow-hidden">
                      <div 
                        className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-500"
                        style={{ width: `${Math.max(pct, amt > 0 ? 5 : 0)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-4 border-t border-white/5 pt-4 text-[10px] text-slate-500">
            <span className="flex items-center space-x-1">
              <Fuel className="h-3 w-3 text-orange-400" />
              <span>Fuel/Petrol</span>
            </span>
            <span className="flex items-center space-x-1">
              <Utensils className="h-3 w-3 text-emerald-400" />
              <span>Diners/Food</span>
            </span>
            <span className="flex items-center space-x-1">
              <Hotel className="h-3 w-3 text-indigo-400" />
              <span>Hotels/Stay</span>
            </span>
            <span className="flex items-center space-x-1">
              <Coins className="h-3 w-3 text-amber-400" />
              <span>Tolls/Fees</span>
            </span>
          </div>
        </div>

        {/* Visited Places Heatmap List */}
        <div className="rounded-3xl border border-white/5 bg-slate-900/30 p-6 backdrop-blur-md col-span-1 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Visited Locations Tracker</h3>
            <p className="text-[10px] text-slate-500 mt-1 pb-4">GPS-verified landmarks checked on live maps</p>

            {visitedPlacesCount === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <span className="text-3xl mb-2">📍</span>
                <p className="text-xs font-bold text-slate-500 tracking-tight">No Places Visited Yet</p>
                <p className="text-[10px] text-slate-600 mt-0.5">Use markers on live maps to populate your timeline.</p>
              </div>
            ) : (
              <div className="space-y-3.5 max-h-56 overflow-y-auto pr-1">
                {uniqueVisitedList.map((place, index) => (
                  <div key={place.id || index} className="flex items-center justify-between border-b border-white/5 pb-2.5 last:border-0 hover:bg-white/1 flex-wrap">
                    <div className="flex items-center space-x-2.5 max-w-[70%]">
                      <div className="rounded bg-orange-500/10 p-1.5 text-orange-400">
                        <CircleDot className="h-2.5 w-2.5 animate-pulse" />
                      </div>
                      <div className="truncate">
                        <h4 className="font-bold text-white text-xs truncate" title={place.name}>{place.name}</h4>
                        <span className="text-[9px] font-mono text-slate-500">Stamp: {new Date(place.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <span className="text-[9px] uppercase tracking-wider font-extrabold text-orange-400 bg-orange-500/5 border border-orange-500/10 px-1.5 py-0.5 rounded font-mono shrink-0">GPS Checked</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-[#050505]/40 p-3.5 border border-white/5 text-center mt-4 text-xs">
            <h5 className="text-[10px] font-bold text-white uppercase tracking-wider">Active Travel Heatmap</h5>
            <p className="text-[9px] text-slate-500 mt-1">Unique pinned hotspots: {visitedPlacesCount} regions verified across live operations.</p>
          </div>
        </div>

      </div>

      {/* Bottom active trip progress checklist */}
      <div className="mt-8 rounded-3xl border border-white/5 bg-slate-900/20 p-6 backdrop-blur-md">
        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-4 font-mono">Recent Travel Itineraries</h3>

        <div className="space-y-3">
          {userTrips.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center border border-dashed border-white/5 rounded-2xl">
              <span className="text-3xl mb-2">🧭</span>
              <p className="text-xs font-bold text-slate-500 tracking-tight">No Trips Yet</p>
              <p className="text-[10px] text-slate-600 mt-0.5">Get started by creating a new road trip in the trips segment.</p>
            </div>
          ) : (
            userTrips.slice(0, 3).map(t => (
              <div key={t.id} className="flex items-center justify-between bg-slate-950/20 border border-white/5 rounded-2xl p-4 flex-wrap gap-2">
                <div className="flex items-center space-x-3.5">
                  <div className="h-10 w-16 overflow-hidden rounded-lg">
                    <img src={t.coverImage} className="h-full w-full object-cover" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">{t.name}</h4>
                    <span className="text-[10px] text-slate-400 capitalize flex items-center space-x-1.5 mt-0.5">
                      <MapPin className="h-3 w-3 text-slate-600" />
                      <span>{t.destination}</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-4 text-xs">
                  <span className="flex items-center space-x-1 text-[10px] text-slate-500">
                    <Calendar className="h-3 w-3" />
                    <span>{new Date(t.startDate).toLocaleDateString()}</span>
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold font-mono uppercase ${t.status === 'active' ? 'bg-orange-500/10 text-orange-400' : 'bg-slate-800 text-slate-400'}`}>
                    {t.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
};
