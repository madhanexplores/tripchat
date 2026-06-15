import React, { useState } from 'react';
import { StateProvider, useAppState } from './context/StateContext';
import { AuthScreen } from './components/AuthScreen';
import { MapView } from './components/MapView';
import { TripsView } from './components/TripsView';
import { ChatsView } from './components/ChatsView';
import { DiscoverView } from './components/DiscoverView';
import { DashboardView } from './components/DashboardView';
import { ProfileView } from './components/ProfileView';

import { 
  Compass, Map, MessageSquare, LayoutDashboard, User, Bell, LogOut, Check, Heart, ShieldAlert, Globe 
} from 'lucide-react';

type NavPage = 'home' | 'trips' | 'chats' | 'discover' | 'dashboard' | 'profile';

const AppContent: React.FC = () => {
  const { 
    currentUser, isSyncing, signOutUser, notifications, markNotificationRead, 
    updateProfile, checkUsernameUnique, startDirectChat, setActiveChatId,
    activePage, setActivePage, respondToTripInvite
  } = useAppState();
  const [showNotifications, setShowNotifications] = useState(false);

  // Redirection helper from discover Traveler cards
  const handleStartChatFromDiscover = async (userId: string) => {
    const cid = await startDirectChat(userId);
    if (cid) {
      setActiveChatId(cid);
    }
    setActivePage('chats');
  };

  // Post-Signup Custom Handle
  const [newHandle, setNewHandle] = useState('');
  const [handleErr, setHandleErr] = useState('');
  const [handleSuccess, setHandleSuccess] = useState(false);
  const [wizardLoading, setWizardLoading] = useState(false);

  if (isSyncing) {
    return (
      <div id="auth-sync-splash" className="flex min-h-screen flex-col items-center justify-center bg-[#050505] text-slate-100 font-sans">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500/10 text-3xl border border-orange-500/20 shadow-2xl animate-pulse">
          🧭
          <div className="absolute inset-0 border border-orange-500/30 rounded-2xl animate-ping opacity-45"></div>
        </div>
        <h3 className="mt-5 text-xs font-semibold uppercase tracking-widest text-orange-500/80 font-mono animate-pulse">Connecting to TripChat...</h3>
      </div>
    );
  }

  const handleSaveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = newHandle.toLowerCase().trim().replace(/[^ a-z0-9_]/g, '').replace(/\s+/g, '_');
    if (!formatted) {
      setHandleErr('Handle must be alphanumeric');
      return;
    }
    if (formatted.length < 3) {
      setHandleErr('Handle must be at least 3 characters long');
      return;
    }
    setWizardLoading(true);
    setHandleErr('');

    const isAvailable = await checkUsernameUnique(formatted, currentUser?.id);
    if (!isAvailable) {
      setHandleErr('This handle is already taken. Choose another!');
      setWizardLoading(false);
      return;
    }

    if (currentUser) {
      const ok = await updateProfile({
        username: formatted,
        needsUsernameSet: false
      });
      if (ok) {
        setHandleSuccess(true);
      } else {
        setHandleErr('Failed to save handle profile. Please try again.');
      }
    }
    setWizardLoading(false);
  };

  // Deep-link helper callback directly from Map actions
  const handleMapCreateTripClick = () => {
    setActivePage('trips');
  };

  if (!currentUser) {
    return <AuthScreen />;
  }

  // Choose Unique Username Handle screen overlay
  if (currentUser.needsUsernameSet) {
    return (
      <div id="username-selector-shell" className="relative flex min-h-screen items-center justify-center bg-[#050505] font-sans text-slate-100 px-4 md:px-0">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=1200" 
            alt="Scenic road background" 
            className="h-full w-full object-cover opacity-20 blur-xs"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] to-transparent"></div>
        </div>

        <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/70 p-8 shadow-2xl backdrop-blur-xl text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/15 text-3xl font-bold text-orange-400 border border-orange-500/30">
            🧭
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-white mb-2">
            Unlock Your Explorer Handle
          </h2>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            Welcome to TripChat! Create your unique handle to sync routes, build shared road trips, and pin your live markers. This can only contain lowercase letters, numbers, and underscores.
          </p>

          <form onSubmit={handleSaveUsername} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Your Travel Username</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500 text-sm font-semibold">@</span>
                <input
                  id="target-username-handle"
                  type="text"
                  required
                  placeholder="enter_cool_tag"
                  className="w-full rounded-xl border border-white/10 bg-[#050505]/50 pl-8 pr-4 py-3 text-sm text-white focus:border-orange-500 focus:outline-none"
                  value={newHandle}
                  onChange={e => {
                    const typed = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
                    setNewHandle(typed);
                    setHandleErr('');
                  }}
                />
              </div>
              {handleErr && (
                <p className="mt-1.5 text-xs text-rose-400 font-semibold flex items-center">
                  ⚠️ {handleErr}
                </p>
              )}
            </div>

            <button
              id="submit-handle-pass"
              type="submit"
              disabled={wizardLoading || !newHandle}
              className="w-full rounded-xl bg-orange-500 py-3 text-center text-sm font-bold text-slate-950 hover:bg-orange-400 shadow-md transition-all cursor-pointer disabled:opacity-40"
            >
              {wizardLoading ? 'Validating Handle...' : 'Activate Travel Pass'}
            </button>
          </form>

          <button
            type="button"
            onClick={signOutUser}
            className="mt-4 text-xs font-bold text-slate-500 hover:text-slate-300 transition-colors cursor-pointer block mx-auto py-1"
          >
            Sign Out Session
          </button>
        </div>
      </div>
    );
  }

  // Calculate unread notifications
  const unreadNotifs = notifications.filter(n => !n.read);

  return (
    <div id="trip-chat-shell" className="relative flex h-screen w-screen overflow-hidden bg-[#050505] font-sans text-slate-100 flex-col md:flex-row">
      
      {/* ----------------- DESKTOP SIDEBAR NAVIGATION ----------------- */}
      <aside className="hidden h-full w-64 flex-shrink-0 border-r border-white/10 bg-[#0a0a0a] md:flex flex-col justify-between py-6 px-4">
        <div className="space-y-8">
          
          {/* Logo Brand */}
          <div className="flex items-center space-x-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-orange-500 to-amber-300 text-xl font-bold shadow-lg shadow-orange-500/10 text-slate-950">
              ✈️
            </div>
            <div>
              <h1 className="text-xl font-black text-white leading-none">Trip<span className="text-orange-500">Chat</span></h1>
              <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Social Mapper</span>
            </div>
          </div>

          {/* Nav List links */}
          <nav className="space-y-1.5">
            <button
              id="sidebar-nav-home"
              onClick={() => setActivePage('home')}
              className={`flex w-full items-center space-x-3.5 rounded-xl px-4 py-3 text-xs font-bold transition-all cursor-pointer ${activePage === 'home' ? 'bg-orange-500 text-slate-950 shadow-md shadow-orange-500/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              <Map className="h-4 w-4" />
              <span>Interactive Map</span>
            </button>

            <button
              id="sidebar-nav-trips"
              onClick={() => setActivePage('trips')}
              className={`flex w-full items-center space-x-3.5 rounded-xl px-4 py-3 text-xs font-bold transition-all cursor-pointer ${activePage === 'trips' ? 'bg-orange-500 text-slate-950 shadow-md shadow-orange-500/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              <Compass className="h-4 w-4" />
              <span>My Trips</span>
            </button>

            <button
              id="sidebar-nav-chats"
              onClick={() => setActivePage('chats')}
              className={`flex w-full items-center space-x-3.5 rounded-xl px-4 py-3 text-xs font-bold transition-all cursor-pointer ${activePage === 'chats' ? 'bg-orange-500 text-slate-950 shadow-md shadow-orange-500/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              <MessageSquare className="h-4 w-4" />
              <span>Chats Hub</span>
            </button>

            <button
              id="sidebar-nav-discover"
              onClick={() => setActivePage('discover')}
              className={`flex w-full items-center space-x-3.5 rounded-xl px-4 py-3 text-xs font-bold transition-all cursor-pointer ${activePage === 'discover' ? 'bg-orange-500 text-slate-950 shadow-md shadow-orange-500/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              <Globe className="h-4 w-4" />
              <span>Discover</span>
            </button>

            <button
              id="sidebar-nav-dashboard"
              onClick={() => setActivePage('dashboard')}
              className={`flex w-full items-center space-x-3.5 rounded-xl px-4 py-3 text-xs font-bold transition-all cursor-pointer ${activePage === 'dashboard' ? 'bg-orange-500 text-slate-950 shadow-md shadow-orange-500/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Dashboard Analytics</span>
            </button>

            <button
              id="sidebar-nav-profile"
              onClick={() => setActivePage('profile')}
              className={`flex w-full items-center space-x-3.5 rounded-xl px-4 py-3 text-xs font-bold transition-all cursor-pointer ${activePage === 'profile' ? 'bg-orange-500 text-slate-950 shadow-md shadow-orange-500/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              <User className="h-4 w-4" />
              <span>My Profile</span>
            </button>
          </nav>
        </div>

        {/* User Mini profile footer */}
        <div className="border-[#ffffff]/10 border-t pt-4">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center space-x-2.5">
              <img src={currentUser.photoURL} className="h-8 w-8 rounded-full border border-orange-500/30 object-cover" />
              <div className="overflow-hidden max-w-[100px]">
                <h5 className="text-[11px] font-black leading-none text-white truncate">{currentUser.displayName}</h5>
                <span className="text-[9px] text-slate-500 font-mono">@{currentUser.username}</span>
              </div>
            </div>

            <button
              id="btn-sidebar-signout"
              onClick={signOutUser}
              title="Sign Out"
              className="rounded-xl bg-white/5 border border-white/10 p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 active:scale-95 transition-all cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* ----------------- MOBILE NAVIGATION HEADER ----------------- */}
      <header className="flex md:hidden items-center justify-between border-b border-white/10 bg-[#0a0a0a] p-4">
        <div className="flex items-center space-x-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-orange-500 to-amber-300 text-sm font-bold text-slate-950">
            ✈️
          </div>
          <h1 className="text-base font-black text-white">Trip<span className="text-orange-500">Chat</span></h1>
        </div>

        {/* Mobile top tools and notifications */}
        <div className="flex items-center space-x-3 relative">
          <button
            id="btn-mobile-notif-toggle"
            onClick={() => setShowNotifications(!showNotifications)}
            className="rounded-lg border border-white/10 bg-[#050505] p-2 text-slate-300 hover:text-white relative cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {unreadNotifs.length > 0 && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse"></span>
            )}
          </button>


        </div>
      </header>

      {/* ----------------- NOTIFICATIONS FLOATING PANEL OVERLAY (DRAWER) ----------------- */}
      {showNotifications || (
        /* Render on desktop absolute absolute top tools bar as well */
        <div className="absolute top-4 right-4 z-[9999] hidden md:block">
          <button
            id="btn-desktop-notif-toggle"
            onClick={() => setShowNotifications(!showNotifications)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-black/40 text-white shadow-xl hover:bg-slate-900/60 backdrop-blur-md relative cursor-pointer"
          >
            <Bell className="h-4 w-4 text-orange-400" />
            {unreadNotifs.length > 0 && (
              <span className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse border border-slate-900"></span>
            )}
          </button>
        </div>
      )}

      {showNotifications && (
        <div className="absolute top-16 right-4 md:top-16 md:right-16 z-[10000] w-72 md:w-80 rounded-2xl border border-white/10 bg-black/80 p-4 shadow-2xl backdrop-blur-xl animate-fade-in font-sans">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
            <h4 className="text-xs font-black uppercase text-orange-500 tracking-wider">Alert Center</h4>
            <button
              id="btn-clear-notif-drawer"
              onClick={() => setShowNotifications(false)}
              className="text-[9px] uppercase tracking-widest font-black text-slate-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>

          {notifications.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-6 font-medium">All travel routes are serene.</p>
          ) : (
            <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
              {notifications.map(notif => (
                <div 
                  key={notif.id}
                  onClick={() => markNotificationRead(notif.id)}
                  className={`p-3 rounded-lg border transition-all text-xs cursor-pointer ${notif.read ? 'bg-white/5 border-white/5 opacity-60' : 'bg-orange-500/10 border-orange-500/20'}`}
                >
                  <div className="flex items-start justify-between">
                     <h5 className="font-bold text-white pr-2 leading-tight">{notif.title}</h5>
                     {!notif.read && <span className="h-1.5 w-1.5 rounded-full bg-orange-500 flex-shrink-0 mt-1"></span>}
                  </div>
                  <p className="text-slate-300 text-[10.5px] mt-1 leading-normal">{notif.message}</p>
                  
                  {notif.type === 'trip_invite' && (
                    <div className="mt-2 flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                      {notif.responseStatus === 'accepted' ? (
                        <span className="text-[10px] font-bold text-emerald-400 font-sans flex items-center space-x-1">
                          <span>✔ Joined Workspace</span>
                        </span>
                      ) : notif.responseStatus === 'declined' ? (
                        <span className="text-[10px] font-bold text-rose-400 font-sans flex items-center space-x-1">
                          <span>✖ Declined</span>
                        </span>
                      ) : (
                        <>
                          <button
                            id={`btn-invite-accept-${notif.id}`}
                            onClick={() => respondToTripInvite(notif.id, 'accept')}
                            className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-2.5 py-1 rounded font-black text-[9px] uppercase tracking-wider transition-colors cursor-pointer"
                          >
                            Accept
                          </button>
                          <button
                            id={`btn-invite-decline-${notif.id}`}
                            onClick={() => respondToTripInvite(notif.id, 'decline')}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded font-black text-[9px] uppercase tracking-wider transition-colors cursor-pointer"
                          >
                            Decline
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  <span className="text-[9px] font-mono text-slate-500 mt-1.5 block">
                    {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ----------------- PRIMARY INTERACTIVE VIEWS HUB AREA ----------------- */}
      <main className="flex-1 relative overflow-hidden h-full w-full bg-[#050505]">
        {activePage === 'home' && (
          <MapView 
            onCreateTripClick={handleMapCreateTripClick} 
            showNotifications={showNotifications}
            setShowNotifications={setShowNotifications}
          />
        )}
        {activePage === 'trips' && <TripsView />}
        {activePage === 'chats' && <ChatsView />}
        {activePage === 'discover' && <DiscoverView onStartChat={handleStartChatFromDiscover} />}
        {activePage === 'dashboard' && <DashboardView />}
        {activePage === 'profile' && <ProfileView />}
      </main>

      {/* ----------------- MOBILE BOTTOM BUTTONS NAVIGATION ----------------- */}
      <nav className="flex md:hidden items-center justify-around border-t border-white/10 bg-[#0a0a0a]/90 px-2 py-3 backdrop-blur-md">
        <button
          id="btn-nav-mobile-home"
          onClick={() => { setActivePage('home'); setShowNotifications(false); }}
          className={`flex flex-col items-center space-y-1 text-slate-400 hover:text-white ${activePage === 'home' ? 'text-orange-500' : ''}`}
        >
          <Map className="h-5 w-5" />
          <span className="text-[9px] font-bold">Map</span>
        </button>

        <button
          id="btn-nav-mobile-trips"
          onClick={() => { setActivePage('trips'); setShowNotifications(false); }}
          className={`flex flex-col items-center space-y-1 text-slate-400 hover:text-white ${activePage === 'trips' ? 'text-orange-500' : ''}`}
        >
          <Compass className="h-5 w-5" />
          <span className="text-[9px] font-bold">Trips</span>
        </button>

        <button
          id="btn-nav-mobile-chats"
          onClick={() => { setActivePage('chats'); setShowNotifications(false); }}
          className={`flex flex-col items-center space-y-1 text-slate-400 hover:text-white ${activePage === 'chats' ? 'text-orange-500' : ''}`}
        >
          <MessageSquare className="h-5 w-5" />
          <span className="text-[9px] font-bold">Chats</span>
        </button>

        <button
          id="btn-nav-mobile-discover"
          onClick={() => { setActivePage('discover'); setShowNotifications(false); }}
          className={`flex flex-col items-center space-y-1 text-slate-400 hover:text-white ${activePage === 'discover' ? 'text-orange-500' : ''}`}
        >
          <Globe className="h-5 w-5" />
          <span className="text-[9px] font-bold">Discover</span>
        </button>

        <button
          id="btn-nav-mobile-dashboard"
          onClick={() => { setActivePage('dashboard'); setShowNotifications(false); }}
          className={`flex flex-col items-center space-y-1 text-slate-400 hover:text-white ${activePage === 'dashboard' ? 'text-orange-500' : ''}`}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span className="text-[9px] font-bold">Stats</span>
        </button>

        <button
          id="btn-nav-mobile-profile"
          onClick={() => { setActivePage('profile'); setShowNotifications(false); }}
          className={`flex flex-col items-center space-y-1 text-slate-400 hover:text-white ${activePage === 'profile' ? 'text-orange-500' : ''}`}
        >
          <User className="h-5 w-5" />
          <span className="text-[9px] font-bold">Profile</span>
        </button>
      </nav>

    </div>
  );
};

export default function App() {
  return (
    <StateProvider>
      <AppContent />
    </StateProvider>
  );
}
