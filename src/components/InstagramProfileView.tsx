import React from 'react';
import { UserProfile } from '../types';
import { useAppState } from '../context/StateContext';
import { 
  MapPin, Calendar, Heart, ShieldAlert, ArrowLeft, MessageSquare, 
  UserCheck, Compass, Globe, Lock, Users, Grid, Award
} from 'lucide-react';

interface InstagramProfileViewProps {
  user: UserProfile;
  onClose?: () => void;
  onMessage?: (userId: string) => void;
}

export const InstagramProfileView: React.FC<InstagramProfileViewProps> = ({ user, onClose, onMessage }) => {
  const { currentUser, followToggle, friendRequests } = useAppState();
  
  const getFollowStatus = (targetUserId: string) => {
    if (!currentUser) return 'none';
    if (currentUser.following.includes(targetUserId)) return 'following';
    
    const pendingReq = friendRequests.find(r => 
      r.senderId === currentUser.id && 
      r.receiverId === targetUserId && 
      r.status === 'pending'
    );
    if (pendingReq) return 'pending';
    
    return 'none';
  };

  const status = getFollowStatus(user.id);
  const isMe = currentUser?.id === user.id;

  // Tabs within profile modal
  const [activeTab, setActiveTab] = React.useState<'visited' | 'trips' | 'about'>('visited');

  return (
    <div className="bg-[#050505] text-slate-100 flex flex-col h-full rounded-3xl overflow-hidden border border-white/10 shadow-2xl relative">
      {/* Cover Image & Header */}
      <div className="relative h-48 w-full bg-slate-900 flex-shrink-0">
        <img 
          src={user.coverURL || 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&fit=crop'} 
          className="h-full w-full object-cover opacity-60" 
          alt="Cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] to-transparent"></div>
        
        {onClose && (
          <button 
            onClick={onClose}
            className="absolute top-4 left-4 bg-black/70 hover:bg-black p-2.5 rounded-full text-slate-350 hover:text-white transition-all cursor-pointer border border-white/5"
            title="Go Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}

        {user.isPrivate && (
          <div className="absolute top-4 right-4 bg-teal-500/10 border border-teal-500/30 text-teal-400 font-extrabold text-[9px] uppercase tracking-widest px-2.5 py-1 rounded-full flex items-center space-x-1">
            <Lock className="h-3 w-3" />
            <span>Private</span>
          </div>
        )}
      </div>

      {/* Main Stats and Meta Overview */}
      <div className="px-6 -mt-14 relative z-10 flex-shrink-0 pb-3">
        <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center sm:items-end space-y-3 sm:space-y-0 sm:space-x-4 text-center sm:text-left">
            <img 
              src={user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop'} 
              className="h-28 w-28 rounded-full border-4 border-slate-950 object-cover shadow-2xl bg-slate-900" 
              alt="Avatar"
            />
            <div className="pb-1">
              <h2 className="text-xl font-black text-white leading-tight">{user.displayName}</h2>
              <span className="text-xs text-orange-400 font-black font-mono">@{user.username}</span>
            </div>
          </div>

          {/* Social CTAs */}
          {!isMe && (
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => followToggle(user.id)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                  status === 'following'
                    ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25'
                    : status === 'pending'
                      ? 'bg-yellow-500/15 text-yellow-500 border border-yellow-500/30 font-bold'
                      : 'bg-orange-500 text-slate-950 hover:bg-orange-400 hover:scale-[1.02] shadow-lg shadow-orange-500/10'
                }`}
              >
                {status === 'following' ? 'Following' : status === 'pending' ? 'Requested' : 'Follow'}
              </button>
              
              {onMessage && (
                <button
                  onClick={() => onMessage(user.id)}
                  className="p-2.5 rounded-xl border border-white/10 bg-slate-900 text-slate-300 hover:text-white hover:scale-[1.02] transition-colors"
                  title="Message Companion"
                >
                  <MessageSquare className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Grid statistics (Followers, Following, Distance) */}
      <div className="px-6 py-4 border-y border-white/5 grid grid-cols-3 gap-2 text-center text-xs font-mono font-black text-white bg-slate-950/20 flex-shrink-0">
        <div className="p-1 px-2">
          <span className="block text-base text-orange-500">{user.totalTrips || 0}</span>
          <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest font-mono">Trips</span>
        </div>
        <div className="border-x border-white/5 p-1 px-2">
          <span className="block text-base text-orange-500">{user.followersCount || 0}</span>
          <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest font-mono">Followers</span>
        </div>
        <div className="p-1 px-2">
          <span className="block text-base text-orange-500">{user.followingCount || 0}</span>
          <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest font-mono">Following</span>
        </div>
      </div>

      {/* Navigation Sub-tabs */}
      <div className="flex border-b border-white/5 bg-[#050505] text-xs font-bold font-mono tracking-widest uppercase flex-shrink-0">
        <button
          onClick={() => setActiveTab('visited')}
          className={`flex-1 py-3 text-center border-b-2 transition-all flex items-center justify-center space-x-1.5 ${activeTab === 'visited' ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-500 hover:text-slate-350'}`}
        >
          <Grid className="h-3.5 w-3.5" />
          <span>Check-ins</span>
        </button>
        <button
          onClick={() => setActiveTab('trips')}
          className={`flex-1 py-3 text-center border-b-2 transition-all flex items-center justify-center space-x-1.5 ${activeTab === 'trips' ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-500 hover:text-slate-350'}`}
        >
          <Compass className="h-3.5 w-3.5" />
          <span>Trips Feed</span>
        </button>
        <button
          onClick={() => setActiveTab('about')}
          className={`flex-1 py-3 text-center border-b-2 transition-all flex items-center justify-center space-x-1.5 ${activeTab === 'about' ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-500 hover:text-slate-350'}`}
        >
          <Award className="h-3.5 w-3.5" />
          <span>Bio Info</span>
        </button>
      </div>

      {/* Tab content space */}
      <div className="flex-1 overflow-y-auto p-6 bg-slate-950/10 min-h-0">
        {/* CHECK-INS */}
        {activeTab === 'visited' && (
          <div className="space-y-3">
            {user.visitedPlaces && user.visitedPlaces.length > 0 ? (
              <div className="grid grid-cols-1 gap-2.5">
                {user.visitedPlaces.map((place, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-900/30 border border-white/5 hover:border-white/10 transition-colors">
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="h-8 w-8 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400 shrink-0">
                        <MapPin className="h-4 w-4" />
                      </div>
                      <div className="truncate">
                        <h4 className="font-bold text-xs text-white truncate leading-tight">{place.cityName}</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-none">GPS: {place.coords.lat.toFixed(4)}, {place.coords.lng.toFixed(4)}</p>
                      </div>
                    </div>
                    <span className="text-[9px] font-mono font-black uppercase text-slate-500 shrink-0">
                      {new Date(place.visitedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-slate-600 flex flex-col items-center">
                <MapPin className="h-6 w-6 text-slate-700 mb-2" />
                <p className="text-xs font-semibold">No Checkpoint Locations Registered</p>
              </div>
            )}
          </div>
        )}

        {/* TRIPS FEED */}
        {activeTab === 'trips' && (
          <div className="space-y-4">
            {user.totalTrips > 0 ? (
              <div className="grid grid-cols-1 gap-3">
                <div className="p-4 rounded-2xl bg-slate-900/30 border border-orange-500/15 relative overflow-hidden">
                  <div className="absolute top-0 right-0 h-1 text-xs px-2.5 font-bold uppercase tracking-widest bg-orange-500/10 text-orange-400 border-l border-b border-orange-500/20 font-mono scale-90 rounded-bl-xl leading-relaxed">
                    Active Catalog
                  </div>
                  <h4 className="text-sm font-bold text-white mt-1">Alpine Jungfrau Route</h4>
                  <p className="text-[11px] text-slate-400 mt-1 leading-normal">Coordinating pitstops, high-altitude passes, and local petrol refills around Switzerland ridges.</p>
                  <div className="flex items-center space-x-4 mt-3.5 text-[10px] font-mono text-slate-500">
                    <span className="flex items-center space-x-1">
                      <Calendar className="h-3 w-3 text-orange-500/70" />
                      <span>7-14 June 2026</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Globe className="h-3 w-3 text-orange-500/70" />
                      <span>Switzerland Pass</span>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-10 text-slate-600 flex flex-col items-center">
                <Compass className="h-6 w-6 text-slate-700 mb-2" />
                <p className="text-xs font-semibold">No Travel Expeditions Listed</p>
              </div>
            )}
          </div>
        )}

        {/* BIO ABOUT */}
        {activeTab === 'about' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-900/30 border border-white/5 space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1">About Explorer</label>
                <p className="text-xs text-slate-200 leading-relaxed font-sans">{user.bio || "No explorer bio drafted yet."}</p>
              </div>

              {user.achievements && user.achievements.length > 0 && (
                <div className="border-t border-white/5 pt-4">
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-2">Unlocked Badges</label>
                  <div className="flex flex-wrap gap-2">
                    {user.achievements.map((achId, ai) => (
                      <span key={ai} className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-[10px] font-bold font-mono">
                        <span>🏆</span>
                        <span>{achId.replace('ach_', '').replace('_', ' ')}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
