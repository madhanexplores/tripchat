import React, { useState } from 'react';
import { useAppState } from '../context/StateContext';
import { UserProfile } from '../types';
import { MapPin, Calendar, Award, Users, Edit3, Save, Search, UserCheck, Compass, LogOut } from 'lucide-react';

export const ProfileView: React.FC = () => {
  const { 
    currentUser, usersList, followToggle, achievements, 
    updateProfile, getFriendRequests, acceptFriendRequest, friendRequests,
    signOutUser
  } = useAppState();

  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [photoURL, setPhotoURL] = useState(currentUser?.photoURL || '');
  const [coverURL, setCoverURL] = useState(currentUser?.coverURL || '');
  const [locationSharing, setLocationSharing] = useState<'Everyone' | 'Followers' | 'Following' | 'Mutual Friends Only' | 'Nobody'>(currentUser?.locationSharing || 'Everyone');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'cover') => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit (1.5MB max to prevent Firestore document bloat)
    if (file.size > 1.5 * 1024 * 1024) {
      alert("Image is too large. Please select an image under 1.5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result as string;
      if (type === 'avatar') {
        setPhotoURL(dataUrl);
      } else {
        setCoverURL(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  // Directory sub views
  const [activeTab, setActiveTab] = useState<'achievements' | 'network' | 'search'>('achievements');
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedUserProfile, setSelectedUserProfile] = useState<UserProfile | null>(null);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;

    await updateProfile({
      displayName,
      bio,
      photoURL: photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
      coverURL: coverURL || 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800',
      locationSharing
    });
    setIsEditing(false);
    alert("Profile configurations saved securely!");
  };

  // Safe checks for user array lists
  const followingList = currentUser?.following || [];
  const followersList = currentUser?.followers || [];
  
  // Filter registered users matching search query
  const searchedUsersList = usersList.filter(u => 
    u.id !== currentUser?.id && 
    (u.username.toLowerCase().includes(searchQuery.toLowerCase()) || 
     u.displayName.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getMutualFriends = (targetUser: UserProfile) => {
    if (!currentUser) return [];
    // Mutual follow check
    const myContacts = [...currentUser.following];
    const targetContacts = [...targetUser.following];
    
    return usersList.filter(u => 
      u.id !== currentUser.id && 
      u.id !== targetUser.id && 
      myContacts.includes(u.id) && 
      targetContacts.includes(u.id)
    );
  };

  return (
    <div id="profile-view-wrapper" className="h-full overflow-y-auto bg-[#050505] font-sans text-slate-100 pb-12">
      
      {/* 1. COVER AND HEADER BLOCK */}
      <div className="relative h-60 w-full bg-slate-900">
        <img 
          src={currentUser?.coverURL || 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800'} 
          className="h-full w-full object-cover opacity-60" 
          alt="Cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] to-transparent"></div>

        {/* Quick edit & Sign out floating actions */}
        <div className="absolute top-4 right-4 flex items-center space-x-2.5">
          <button
            id="btn-edit-profile-toggle"
            onClick={() => {
              if (!isEditing && currentUser) {
                setDisplayName(currentUser.displayName);
                setBio(currentUser.bio);
                setPhotoURL(currentUser.photoURL);
                setCoverURL(currentUser.coverURL);
              }
              setIsEditing(!isEditing);
            }}
            className="flex items-center space-x-1.5 rounded-xl border border-white/10 bg-[#050505]/80 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-900 backdrop-blur-md cursor-pointer transition-colors"
          >
            <Edit3 className="h-3.5 w-3.5 text-orange-400" />
            <span>{isEditing ? 'Cancel' : 'Edit Profile'}</span>
          </button>

          <button
            id="btn-profile-signout"
            type="button"
            onClick={signOutUser}
            className="flex items-center space-x-1.5 rounded-xl border border-rose-500/20 bg-rose-950/40 hover:bg-rose-900 px-3.5 py-2 text-xs font-bold text-rose-300 backdrop-blur-md cursor-pointer transition-colors"
          >
            <LogOut className="h-3.5 w-3.5 text-rose-400" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* 2. PROFILE DETAILS CARD FRAME */}
      <div className="relative max-w-4xl mx-auto px-6 -mt-20 z-20">
        
        {isEditing ? (
          /* Profile editing form display */
          <form onSubmit={handleProfileSave} className="rounded-3xl border border-white/10 bg-slate-900/90 p-6 shadow-2xl backdrop-blur-xl space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-orange-400 font-mono">Edit Profile Configurations</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  className="w-full rounded-lg border border-white/10 bg-[#050505] px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Bio Description</label>
                <input
                  type="text"
                  className="w-full rounded-lg border border-white/10 bg-[#050505] px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/40 border border-white/5 space-y-3">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-orange-400 font-mono flex items-center space-x-1.5">
                <span>🔒</span> <span>Location Sharing Privacy Settings</span>
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Who can track your live position?</label>
                  <select
                    className="w-full rounded-lg border border-white/10 bg-[#050505] px-3 py-2 text-xs text-white outline-none focus:border-orange-500 cursor-pointer"
                    value={locationSharing}
                    onChange={e => setLocationSharing(e.target.value as any)}
                  >
                    <option value="Everyone">Everyone</option>
                    <option value="Followers">Followers Only (People following you)</option>
                    <option value="Following">Following Only (People you follow)</option>
                    <option value="Mutual Friends Only">Mutual Friends Only (Follow each other)</option>
                    <option value="Nobody">Nobody (Fully Private)</option>
                  </select>
                </div>
                <p className="text-[10px] text-slate-400 self-center leading-relaxed">
                  Only selected travelers will see your live position indicator under the "Friends" layer on their map view. Change to "Nobody" to freeze sharing immediately.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Avatar Profile Picture</label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="Pasted image URL..."
                    className="flex-grow rounded-lg border border-white/10 bg-[#050505] px-3 py-2 text-[11px] text-white outline-none focus:border-orange-500 font-mono"
                    value={photoURL}
                    onChange={e => setPhotoURL(e.target.value)}
                  />
                  <label className="flex h-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-3.5 text-[11px] text-white font-bold cursor-pointer transition-colors shrink-0">
                    <span>Upload File</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => handleFileChange(e, 'avatar')}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Background Cover Picture</label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    placeholder="Pasted image URL..."
                    className="flex-grow rounded-lg border border-white/10 bg-[#050505] px-3 py-2 text-[11px] text-white outline-none focus:border-orange-500 font-mono"
                    value={coverURL}
                    onChange={e => setCoverURL(e.target.value)}
                  />
                  <label className="flex h-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-3.5 text-[11px] text-white font-bold cursor-pointer transition-colors shrink-0">
                    <span>Upload File</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => handleFileChange(e, 'cover')}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                id="btn-edit-profile-save"
                type="submit"
                className="rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-orange-400 flex items-center space-x-2 shadow-lg shadow-orange-500/20 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Profile details</span>
              </button>
            </div>
          </form>
        ) : (
          /* Profile visual view display */
          <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-6 border-b border-white/5 pb-8">
            <div className="flex flex-col md:flex-row items-center md:items-end space-y-4 md:space-y-0 md:space-x-5 text-center md:text-left">
              <img 
                src={currentUser?.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'} 
                className="h-28 w-28 rounded-full border-[3px] border-slate-950 object-cover shadow-2xl bg-slate-900" 
                alt="Avatar"
              />
              <div className="pb-1">
                <h2 className="text-2xl font-black text-white tracking-tight">{currentUser?.displayName}</h2>
                <span className="text-xs text-orange-400 font-bold font-mono">@{currentUser?.username}</span>
                <p className="mt-2 text-xs text-slate-300 max-w-sm leading-relaxed">{currentUser?.bio}</p>
                
                {currentUser?.phoneNumber && (
                  <span className="inline-block mt-3 text-[10px] text-slate-500 font-mono">🔐 verified phone: {currentUser.phoneNumber}</span>
                )}
              </div>
            </div>

            {/* Social connection follower count stats card */}
            <div className="flex items-center space-x-6 bg-slate-900/40 border border-white/5 px-6 py-3.5 rounded-2xl backdrop-blur-md">
              <div className="text-center">
                <span className="block text-lg font-black text-white">{followersList.length}</span>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider font-mono">Followers</span>
              </div>
              <div className="h-8 border-l border-white/15"></div>
              <div className="text-center">
                <span className="block text-lg font-black text-white">{followingList.length}</span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Following</span>
              </div>
            </div>
          </div>
        )}

        {/* -------------------- PROFILE SUB MENUS -------------------- */}
        <div className="flex border-b border-white/5 mt-8 mb-6">
          <button
            id="btn-profile-tab-achievements"
            onClick={() => setActiveTab('achievements')}
            className={`border-b-2 px-5 py-3 text-xs font-bold tracking-tight transition-all ${activeTab === 'achievements' ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            Unlocked Badges
          </button>
          <button
            id="btn-profile-tab-network"
            onClick={() => setActiveTab('network')}
            className={`border-b-2 px-5 py-3 text-xs font-bold tracking-tight transition-all ${activeTab === 'network' ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            My Friends Network
          </button>
          <button
            id="btn-profile-tab-search"
            onClick={() => setActiveTab('search')}
            className={`border-b-2 px-5 py-3 text-xs font-bold tracking-tight transition-all ${activeTab === 'search' ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            Search Travel Buddies
          </button>
        </div>

        {/* TAB 1: ACHIEVEMENTS TROPHIES LIST */}
        {activeTab === 'achievements' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {achievements.map(ach => {
              const hasUnlocked = currentUser?.achievements.includes(ach.id);
              return (
                <div 
                  key={ach.id} 
                  className={`flex items-start space-x-4 border rounded-2xl p-4 transition-all ${hasUnlocked ? 'border-yellow-500/20 bg-yellow-500/5 shadow-md' : 'border-white/5 bg-slate-900/10 opacity-50'}`}
                >
                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center text-2xl border ${hasUnlocked ? 'bg-yellow-500/15 border-yellow-500/30 text-yellow-400 shadow-sm' : 'bg-slate-950 border-slate-800 text-slate-600'}`}>
                    {ach.badgeIcon}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className={`font-bold text-sm leading-tight ${hasUnlocked ? 'text-white' : 'text-slate-500 font-medium'}`}>{ach.title}</h4>
                      {hasUnlocked && (
                        <span className="text-[9px] uppercase tracking-widest font-bold text-yellow-400 bg-yellow-400/10 px-1 py-0.5 rounded font-mono">UNLOCKED</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-400 leading-normal">{ach.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: MY FRIENDS NETWORK */}
        {activeTab === 'network' && (
          <div className="space-y-6">
            
            {/* Friend Requests alerts if pending */}
            {getFriendRequests().length > 0 && (
              <div className="rounded-2xl border border-orange-500/15 bg-orange-500/5 p-4 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-orange-400 font-mono">Incoming Request approvals</h4>
                <div className="space-y-2">
                  {getFriendRequests().map(req => {
                    const sender = usersList.find(x => x.id === req.senderId);
                    return sender ? (
                      <div key={req.id} className="flex items-center justify-between bg-slate-950/40 p-3 rounded-xl border border-white/5 flex-wrap">
                        <div className="flex items-center space-x-2.5">
                          <img src={sender.photoURL} className="h-7 w-7 rounded-full object-cover" />
                          <div>
                            <h5 className="font-bold text-xs text-white">{sender.displayName}</h5>
                            <span className="text-[9px] text-slate-500">@{sender.username}</span>
                          </div>
                        </div>

                        <div className="flex space-x-2">
                          <button
                            id={`accept-req-btn-${req.id}`}
                            onClick={() => acceptFriendRequest(req.id)}
                            className="rounded-lg bg-orange-500 px-3.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-orange-400 shadow-md shadow-orange-500/20"
                          >
                            Accept
                          </button>
                        </div>
                      </div>
                    ) : null;
                  })}
                </div>
              </div>
            )}

            {/* List of followed buddies */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 font-mono">Companion Connections</h3>
              
              {followingList.length === 0 ? (
                <p className="text-xs text-slate-600 font-medium py-3">You are not following any other traveler companions yet. Search and discover profiles below!</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {followingList.map(fid => {
                    const friend = usersList.find(u => u.id === fid);
                    if (!friend) return null;
                    return (
                      <div 
                        key={friend.id} 
                        onClick={() => setSelectedUserProfile(friend)}
                        className="rounded-2xl border border-white/5 bg-slate-900/20 p-4 hover:border-orange-500/20 cursor-pointer transition-all flex items-center justify-between"
                      >
                        <div className="flex items-center space-x-3">
                          <img src={friend.photoURL} className="h-10 w-10 rounded-full object-cover border border-white/5" />
                          <div>
                            <h4 className="font-bold text-white text-xs leading-none">{friend.displayName}</h4>
                            <span className="text-[9.5px] text-orange-400 font-bold font-mono">@{friend.username}</span>
                            <span className="block text-[9px] text-slate-500 truncate mt-1 max-w-[150px]">{friend.bio}</span>
                          </div>
                        </div>

                        <button
                          id={`unfollow-btn-${friend.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            followToggle(friend.id);
                          }}
                          className="rounded-lg border border-white/10 bg-slate-950 px-3 py-1.5 text-[10px] font-bold text-slate-300 hover:text-white"
                        >
                          Unfollow
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: DISCOVER TRAVEL BUDDIES (SEARCH REGISTER) */}
        {activeTab === 'search' && (
          <div className="space-y-6">
            <div className="relative">
              <div className="flex items-center space-x-2 rounded-2xl border border-white/10 bg-slate-900/60 p-2.5 shadow-md">
                <Search className="h-4 w-4 text-slate-400 pl-1" />
                <input
                  id="profile-search-travelers"
                  type="text"
                  placeholder="Search usernames or fullnames... eg. bob, alice"
                  className="w-full bg-transparent text-xs text-white placeholder-slate-500 outline-none"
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
              </div>

              {showSuggestions && searchQuery.trim().length > 0 && searchedUsersList.length > 0 && (
                <div className="absolute left-0 right-0 z-50 mt-2 rounded-2xl border border-white/10 bg-[#0f0f0f]/95 backdrop-blur-xl shadow-2xl overflow-hidden py-1 divide-y divide-white/5 max-h-60 overflow-y-auto">
                  <div className="px-4 py-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-black/20 font-mono">
                    Related Names
                  </div>
                  {searchedUsersList.slice(0, 5).map(buddy => (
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

            <div className="space-y-3">
              {searchedUsersList.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No matching traveler buddies identified. Try typing "bob", "alice" or "charlie"!</p>
              ) : (
                searchedUsersList.map(buddy => {
                  const alreadyFollowing = followingList.includes(buddy.id);
                  return (
                    <div 
                      key={buddy.id}
                      onClick={() => setSelectedUserProfile(buddy)}
                      className="rounded-2xl border border-white/5 bg-slate-900/10 p-4 hover:bg-slate-900/30 flex items-center justify-between cursor-pointer flex-wrap gap-3"
                    >
                      <div className="flex items-center space-x-3">
                        <img src={buddy.photoURL} className="h-10 w-10 rounded-full object-cover border border-white/5" />
                        <div>
                          <h4 className="font-bold text-white text-xs">{buddy.displayName}</h4>
                          <span className="text-[10px] text-orange-400 font-bold font-mono">@{buddy.username}</span>
                          <span className="block text-[9.5px] text-slate-400 mt-0.5">{buddy.bio}</span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <button
                          id={`follow-btn-${buddy.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            followToggle(buddy.id);
                          }}
                          className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${alreadyFollowing ? 'border border-white/10 bg-[#050505] text-slate-300 hover:text-white' : 'bg-orange-500 text-slate-950 hover:bg-orange-400 shadow-lg shadow-orange-500/20'}`}
                        >
                          {alreadyFollowing ? 'following' : 'Follow Companion'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

      </div>

      {/* -------------------- DETAILED DRILLDOWN VIEW POPUP MODAL -------------------- */}
      {selectedUserProfile && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl">
            <button
              id="btn-close-buddy-modal"
              onClick={() => setSelectedUserProfile(null)}
              className="absolute top-4 right-4 text-xs font-black uppercase text-slate-500 hover:text-white bg-slate-950 px-2 py-1 rounded"
            >
              Close
            </button>

            <div className="text-center pb-4 border-b border-white/5">
              <img src={selectedUserProfile.photoURL} className="mx-auto h-20 w-20 rounded-full object-cover border border-orange-500/30 shadow-lg" />
              <h3 className="text-lg font-black text-white mt-3.5">{selectedUserProfile.displayName}</h3>
              <span className="text-xs text-orange-400 font-bold font-mono">@{selectedUserProfile.username}</span>
              <p className="text-xs text-slate-300 mt-2 hover:line-clamp-none line-clamp-3">{selectedUserProfile.bio}</p>
            </div>

            {/* Travel stats of details user */}
            <div className="grid grid-cols-3 gap-2 text-center py-4 text-xs">
              <div className="p-2 border-r border-white/5">
                <span className="block text-sm font-black text-white">{selectedUserProfile.totalTrips || 0}</span>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-mono">Trips</span>
              </div>
              <div className="p-2 border-r border-white/5">
                <span className="block text-sm font-black text-white">{selectedUserProfile.totalDistance || 0} km</span>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-mono font-medium">Distance</span>
              </div>
              <div className="p-2">
                <span className="block text-sm font-black text-white">₹{selectedUserProfile.totalExpenses || 0}</span>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-mono">Expenses</span>
              </div>
            </div>

            {/* MUTUAL FRIENDS SECTION */}
            <div className="mt-2 border-t border-white/5 pt-4">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-orange-400 mb-2 font-mono">Mutual Traveling Companions</h4>
              
              {getMutualFriends(selectedUserProfile).length === 0 ? (
                <p className="text-[10px] text-slate-500">No mutual buddies discovered in this state segment paths yet.</p>
              ) : (
                <div className="flex items-center -space-x-1.5 overflow-hidden">
                  {getMutualFriends(selectedUserProfile).slice(0, 4).map(u => (
                    <img 
                      key={u.id} 
                      src={u.photoURL} 
                      className="h-7 w-7 rounded-full border border-slate-900 object-cover" 
                      title={u.displayName}
                    />
                  ))}
                  <p className="text-[10px] text-slate-400 ml-3">{getMutualFriends(selectedUserProfile).length} common buddies</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
