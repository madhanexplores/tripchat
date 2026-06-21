import React, { useState } from 'react';
import { useAppState } from '../context/StateContext';
import { UserProfile } from '../types';
import { Search, Compass, MessageSquare, Plus, Check, Globe, HelpCircle, UserCheck, Shield } from 'lucide-react';
import { InstagramProfileView } from './InstagramProfileView';

interface DiscoverViewProps {
  onStartChat: (userId: string) => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({ onStartChat }) => {
  const { currentUser, usersList, followToggle, friendRequests } = useAppState();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const getFollowStatus = (targetUserId: string) => {
    if (!currentUser) return 'none';
    if (currentUser.following.includes(targetUserId)) return 'following';
    
    // Check pending request
    const pendingReq = friendRequests.find(r => 
      r.senderId === currentUser.id && 
      r.receiverId === targetUserId && 
      r.status === 'pending'
    );
    if (pendingReq) return 'pending';
    
    return 'none';
  };

  // Filter listed guides - excluding ourselves
  const discoveredUsers = usersList.filter(u => {
    if (u.id === currentUser?.id) return false;
    
    // If query is empty, let's recommend all users (especiallyAlice, Bob, Charlie)
    if (!searchQuery.trim()) return true;
    
    return (
      u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.displayName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div id="discover-view-hub" className="h-full bg-[#050505] font-sans text-slate-100 flex flex-col p-4 md:p-8 overflow-y-auto pb-16">
      
      {/* Search Header Banner */}
      <div className="max-w-4xl mx-auto w-full space-y-6 pt-2">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white m-0">Discover Travelers</h2>
            <p className="text-xs text-slate-400 uppercase tracking-widest font-bold mt-1">FIND & COORDINATE RIDES WITH ROAD TRIP COMPANIONS</p>
          </div>
          
          <div className="flex items-center space-x-1.5 bg-orange-500/10 border border-orange-500/20 rounded-full px-3 py-1 text-[10px] font-mono text-orange-400">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-400 animate-pulse"></span>
            <span>ACTIVE GUIDES STREAM</span>
          </div>
        </div>

        {/* Global Travel Guides Search Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-500" />
          <input
            id="travelers-search-box"
            type="text"
            placeholder="Search companion tags, usernames, display names... eg: Alice, Bob"
            className="w-full rounded-2xl border border-white/10 bg-[#0a0a0a] pl-11 pr-5 py-3.5 text-xs text-white placeholder-slate-600 outline-none focus:border-orange-500 focus:bg-black transition-all font-medium shadow-2xl"
            value={searchQuery}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => {
              setTimeout(() => setShowSuggestions(false), 200);
            }}
            onChange={e => {
              setSearchQuery(e.target.value);
              setShowSuggestions(true);
            }}
          />

          {showSuggestions && searchQuery.trim().length > 0 && usersList.filter(u => u.id !== currentUser?.id && (u.username.toLowerCase().includes(searchQuery.toLowerCase()) || u.displayName.toLowerCase().includes(searchQuery.toLowerCase()))).length > 0 && (
            <div className="absolute left-0 right-0 z-50 mt-2 rounded-2xl border border-white/10 bg-[#0f0f0f]/95 backdrop-blur-xl shadow-2xl overflow-hidden py-1 divide-y divide-white/5 max-h-60 overflow-y-auto">
              <div className="px-4 py-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-black/20 font-mono">
                Related Names
              </div>
              {usersList
                .filter(u => u.id !== currentUser?.id && (u.username.toLowerCase().includes(searchQuery.toLowerCase()) || u.displayName.toLowerCase().includes(searchQuery.toLowerCase())))
                .slice(0, 5)
                .map(buddy => (
                  <button
                    key={buddy.id}
                    type="button"
                    onMouseDown={() => {
                      setSearchQuery(buddy.displayName);
                      setShowSuggestions(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-orange-500/10 text-left transition-colors cursor-pointer group/item text-white"
                  >
                    <div className="flex items-center space-x-3">
                      <img 
                        src={buddy.photoURL} 
                        className="h-6 w-6 rounded-md object-cover border border-white/5" 
                        alt=""
                      />
                      <div>
                        <span className="font-bold text-xs group-hover/item:text-orange-400 transition-colors">
                          {buddy.displayName}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono ml-2">
                          @{buddy.username}
                        </span>
                      </div>
                    </div>
                    <span className="text-[9px] uppercase font-mono px-2 py-0.5 rounded bg-white/5 text-slate-400 group-hover/item:bg-orange-500/20 group-hover/item:text-orange-400 font-bold transition-all">
                      Fill
                    </span>
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* Dynamic Travelers Grid list */}
        <div className="space-y-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-[#555] font-mono">
            {searchQuery.trim() ? `Search Results (${discoveredUsers.length})` : 'Recommended Companions'}
          </h3>

          {discoveredUsers.length === 0 ? (
            <div className="text-center py-16 bg-slate-900/15 border border-white/5 rounded-3xl p-6">
              <HelpCircle className="h-8 w-8 text-slate-600 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-400">No companions identified matching "{searchQuery}"</p>
              <button
                onClick={() => setSearchQuery('')}
                className="mt-3.5 text-[10px] uppercase font-black tracking-wider text-orange-500 hover:text-orange-400"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {discoveredUsers.map(user => {
                const fStatus = getFollowStatus(user.id);
                return (
                  <div 
                    key={user.id}
                    className="p-5 rounded-2xl bg-slate-900/10 border border-white/5 hover:border-white/10 transition-all flex flex-col justify-between hover:scale-[1.01]"
                  >
                    <div className="flex items-start space-x-4 min-w-0">
                      <img 
                        src={user.photoURL} 
                        className="h-12 w-12 rounded-xl object-cover border border-white/5 shrink-0" 
                        alt={user.displayName}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-sm text-white truncate leading-tight">{user.displayName}</h4>
                          {user.isPrivate && (
                            <span className="text-[8px] bg-slate-950 px-1.5 py-0.5 rounded text-slate-500 font-mono font-bold leading-normal">PRIVATE</span>
                          )}
                        </div>
                        <p className="text-[10px] text-orange-400 font-bold font-mono mt-0.5">@{user.username}</p>
                        
                        <p className="text-xs text-slate-400 line-clamp-2 mt-2 leading-relaxed">
                          {user.bio || "Active traveler exploring Swiss Alpine peaks and road networks."}
                        </p>
                      </div>
                    </div>

                    {/* Meta stats inside card */}
                    <div className="grid grid-cols-3 gap-2 text-center py-2 bg-black/20 rounded-xl my-4 text-[10px] font-mono text-slate-300">
                      <div>
                        <span className="block font-black text-xs text-white">{user.totalTrips || 0}</span>
                        <span className="text-[8px] text-slate-500 font-bold">TRIPS</span>
                      </div>
                      <div className="border-x border-white/5">
                        <span className="block font-black text-xs text-white">{user.followersCount || 0}</span>
                        <span className="text-[8px] text-slate-500 font-bold">FOLLOWERS</span>
                      </div>
                      <div>
                        <span className="block font-black text-xs text-white">{user.visitedPlaces?.length || 0}</span>
                        <span className="text-[8px] text-slate-500 font-bold font-medium">VISITED</span>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center space-x-2 pt-2 border-t border-white/5">
                      <button
                        onClick={() => followToggle(user.id)}
                        className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                          fStatus === 'following'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20'
                            : fStatus === 'pending'
                              ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 font-bold'
                              : 'bg-orange-500 text-slate-950 hover:bg-orange-400'
                        }`}
                      >
                        {fStatus === 'following' ? 'Unfollow' : fStatus === 'pending' ? 'Pending' : 'Follow User'}
                      </button>

                      <button
                        onClick={() => onStartChat(user.id)}
                        className="p-2 border border-white/10 bg-slate-950 rounded-xl hover:text-orange-500 hover:border-orange-500/20 transition-all cursor-pointer"
                        title="Start Conversation"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                      </button>

                      <button
                        onClick={() => setSelectedUser(user)}
                        className="py-2 px-3 border border-white/10 bg-slate-900 rounded-xl text-[10px] font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        View Profile
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Profile Detail Drilldown Popup */}
      {selectedUser && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 px-4 py-8 md:p-6 backdrop-blur-xl animate-fade-in">
          <div className="relative w-full max-w-lg h-full max-h-[620px]">
            <InstagramProfileView 
              user={selectedUser} 
              onClose={() => setSelectedUser(null)} 
              onMessage={(userId) => {
                setSelectedUser(null);
                onStartChat(userId);
              }}
            />
          </div>
        </div>
      )}

    </div>
  );
};
