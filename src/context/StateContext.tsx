import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { 
  UserProfile, FriendRequest, Chat, ChatMessage, Trip, TripEvent, 
  TripExpense, TripNote, Notification, Coords, VisitedPlace, ChecklistItem, Achievement, SavedMarker,
  TripMemberSetting
} from '../types';
import { isFirebaseConfigured, auth, db, handleFirestoreError, OperationType } from '../firebase';
// If Firebase is configured, we can conditionally load those modules
import { 
  onAuthStateChanged, signInWithPopup, GoogleAuthProvider, 
  signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  doc, setDoc, getDoc, updateDoc, collection, onSnapshot, 
  query, where, addDoc, getDocs, deleteDoc, arrayUnion, arrayRemove, limit 
} from 'firebase/firestore';

// ==========================================
// SEED DATA FOR A HIGH-POLISHED DEFAULT STATE
// Helper to recursively strip undefined properties to keep Firestore happy
function cleanUndefined(obj: any): any {
  if (obj === null || obj === undefined) return null;
  if (typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(cleanUndefined);
  }
  const clean: any = {};
  for (const k of Object.keys(obj)) {
    const val = obj[k];
    if (val !== undefined) {
      clean[k] = cleanUndefined(val);
    }
  }
  return clean;
}

// ==========================================
const SEED_USERS: UserProfile[] = [];

const SEED_TRIPS: Trip[] = [];

const SEED_EVENTS: TripEvent[] = [];

const SEED_EXPENSES: TripExpense[] = [];

const SEED_NOTES: TripNote[] = [];

const CHANNELS_MOCK: Chat[] = [];

const MESSAGES_MOCK: ChatMessage[] = [];

const ALL_ACHIEVEMENTS: Achievement[] = [
  { id: 'ach_first_trip', title: 'First Venture', description: 'Begin your travel catalog by creating or joining your very first journey.', badgeIcon: '🧭' },
  { id: 'ach_100km', title: 'Road Master 100', description: 'Log a running travel distance exceeding 100 kilometers total.', badgeIcon: '🚗' },
  { id: 'ach_1000km', title: 'Globetrotter 1000', description: 'Unlock the millenary compass by crossing 1,000 km log records.', badgeIcon: '✈️' },
  { id: 'ach_mountain', title: 'High Altitude Club', description: 'Embark on an expedition containing alpine ridges or deep mountain vistas.', badgeIcon: '🏔️' },
  { id: 'ach_city', title: 'Urban Legend', description: 'Immerse in city centers, skylines, and urban architectures.', badgeIcon: '🌆' },
  { id: 'ach_road_trip', title: 'Tarmac Sovereign', description: 'Manage custom pit events, emergency checkpoints, or heavy petrol tracks.', badgeIcon: '⛽' },
  { id: 'ach_frequent', title: 'Nomadic Ascendant', description: 'Complete three or more distinct mapped itineraries cleanly.', badgeIcon: '🗺️' }
];

// Context Interface
interface StateContextType {
  currentUser: UserProfile | null;
  usersList: UserProfile[];
  trips: Trip[];
  tripEvents: TripEvent[];
  tripExpenses: TripExpense[];
  tripNotes: TripNote[];
  chats: Chat[];
  messages: ChatMessage[];
  notifications: Notification[];
  achievements: Achievement[];
  userLocation: Coords | null;
  friendsLocations: Record<string, Coords & { displayName: string; photoURL: string; lastSeen: string; isLive: boolean }>;
  activeTripId: string | null;
  activeChatId: string | null;
  activePage: string;
  isFirebaseActive: boolean;
  isSyncing: boolean;
  mapPrefill: { name?: string; destination: string; lat: number; lng: number; description?: string } | null;
  setMapPrefill: (prefill: { name?: string; destination: string; lat: number; lng: number; description?: string } | null) => void;

  // New Saved Marker collection
  savedMarkers: SavedMarker[];
  friendRequests: FriendRequest[];

  // Setters/Controls
  setActiveTripId: (id: string | null) => void;
  setActiveChatId: (id: string | null) => void;
  setUserLocation: (coords: Coords | null) => void;
  setActivePage: (page: string) => void;

  // Authentication Actions
  loginWithEmail: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  signupWithEmail: (username: string, display: string, email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  loginWithPhoneOTP: (phone: string, simulatedOtp: string) => Promise<boolean>;
  signInWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  sendForgotPasswordEmail: (email: string) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<boolean>;
  signOutUser: () => void;
  checkUsernameUnique: (username: string, excludeUserId?: string) => Promise<boolean>;

  // Social Connections & Requests
  sendFriendRequest: (targetUserId: string) => void;
  acceptFriendRequest: (requestId: string) => void;
  declineFriendRequest: (requestId: string) => void;
  followToggle: (targetUserId: string) => void;
  getFriendRequests: () => FriendRequest[];

  // Trip operations
  createTripItem: (trip: Omit<Trip, 'id' | 'members'> & { id?: string }, memberIds: string[]) => void;
  updateTrip: (id: string, updates: Partial<Trip>) => void;
  deleteTrip: (id: string, softDelete?: boolean) => void;
  restoreTrip: (id: string) => void;
  completeTripItem: (tripId: string) => void;

  // Event (Route Points) operations
  addEventToTrip: (event: Omit<TripEvent, 'id'>) => void;
  updateEvent: (id: string, updates: Partial<TripEvent>) => void;
  deleteEvent: (id: string, softDelete?: boolean) => void;
  restoreEvent: (id: string) => void;

  // Expense operations
  addExpenseToTrip: (expense: Omit<TripExpense, 'id'>) => void;
  updateExpense: (id: string, updates: Partial<TripExpense>) => void;
  removeExpenseFromTrip: (expenseId: string) => void;
  deleteExpense: (id: string, softDelete?: boolean) => void;
  restoreExpense: (id: string) => void;

  // Note operations
  addNoteToTrip: (note: Omit<TripNote, 'id' | 'createdAt' | 'authorId'>) => void;
  updateNote: (id: string, updates: Partial<TripNote>) => void;
  toggleCheckItemInNote: (noteId: string, itemId: string) => void;
  deleteNote: (id: string, softDelete?: boolean) => void;
  restoreNote: (id: string) => void;

  // Saved Marker operations
  createSavedMarker: (marker: Omit<SavedMarker, 'id' | 'createdAt'>) => void;
  updateSavedMarker: (id: string, updates: Partial<SavedMarker>) => void;
  deleteSavedMarker: (id: string, softDelete?: boolean) => void;
  restoreSavedMarker: (id: string) => void;
  
  // Messaging controls
  sendChatMessage: (chatId: string, type: 'text' | 'image' | 'voice' | 'location', content: string, payload?: any) => void;
  addReactionToMessage: (msgId: string, emoji: string) => void;
  markChatAsRead: (chatId: string) => void;
  createGroupChatRoom: (name: string, pMembers: string[], photoURL?: string, associatedTripId?: string) => string;
  startDirectChat: (targetUserId: string) => Promise<string>;
  updateGroupDetails: (chatId: string, updates: Partial<Chat>) => void;
  leaveGroupChat: (chatId: string) => void;

  // Interface notification
  markNotificationRead: (nId: string) => void;
  respondToTripInvite: (notifId: string, action: 'accept' | 'decline') => void;

  tripMemberSettings: TripMemberSetting[];
  updateTripMemberSettings: (tripId: string, visibleMembers: string[], membersHidden?: boolean) => Promise<void>;
}

const DEFAULT_EXPLORER: UserProfile = {
  id: 'maddy_explorer',
  username: 'maddy_explorer',
  displayName: 'Maddy Kumar',
  email: 'madhankumar18072007@gmail.com',
  photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop',
  coverURL: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&fit=crop',
  bio: 'Adventure awaits! Local Explorer mode active 🧭',
  totalTrips: 3,
  totalDistance: 240,
  totalExpenses: 450,
  followersCount: 15,
  followingCount: 10,
  followers: [],
  following: [],
  achievements: ['ach_first_trip'],
  visitedPlaces: [],
  needsUsernameSet: false,
} as any;

const StateContext = createContext<StateContextType | undefined>(undefined);

export const StateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isFirebaseActive, setIsFirebaseActive] = useState(isFirebaseConfigured);
  const [isSyncing, setIsSyncing] = useState(isFirebaseConfigured);

  // Authentication State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  // General lists
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [tripEvents, setTripEvents] = useState<TripEvent[]>([]);
  const [tripExpenses, setTripExpenses] = useState<TripExpense[]>([]);
  const [tripNotes, setTripNotes] = useState<TripNote[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [savedMarkers, setSavedMarkers] = useState<SavedMarker[]>([]);
  const [tripMemberSettings, setTripMemberSettings] = useState<TripMemberSetting[]>([]);

  // Map & Live Location Coordinates
  const [userLocation, setUserLocationState] = useState<Coords | null>(null);
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<string>('home');
  const [mapPrefill, setMapPrefill] = useState<{ name?: string; destination: string; lat: number; lng: number; description?: string } | null>(null);
  
  // Friends mock active positions around Interlaken/Zurich of Swiss trip
  const [friendsLocations, setFriendsLocations] = useState<Record<string, Coords & { displayName: string; photoURL: string; lastSeen: string; isLive: boolean }>>({});

  const setUserLocation = (coords: Coords | null) => {
    setUserLocationState(coords);
    if (currentUser) {
      if (isFirebaseActive && db && coords) {
        updateDoc(doc(db, 'users', currentUser.id), {
          liveLocation: {
            latitude: coords.lat,
            longitude: coords.lng,
            updatedAt: new Date().toISOString()
          }
        }).catch(err => {
          console.warn("Firestore liveLocation sync issue:", err);
        });
      }
      // simulate capturing local coords
      const updatedVisited = [...currentUser.visitedPlaces];
      // if location maps roughly near a known city, we can add it, otherwise generic coordinate label
      if (coords && updatedVisited.length < 5) {
        const isAlreadyRecorded = updatedVisited.some(p => Math.abs(p.coords.lat - coords.lat) < 0.1 && Math.abs(p.coords.lng - coords.lng) < 0.1);
        if (!isAlreadyRecorded) {
          updatedVisited.push({
            cityName: `GPS Point (${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)})`,
            coords,
            visitedAt: new Date().toISOString()
          });
          setCurrentUser(prev => prev ? { ...prev, visitedPlaces: updatedVisited } : null);
        }
      }
    }
  };

  // Local storage management fallback
  const clearAllState = () => {
    setCurrentUser(null);
    setTrips([]);
    setTripEvents([]);
    setTripExpenses([]);
    setTripNotes([]);
    setSavedMarkers([]);
    setChats([]);
    setMessages([]);
    setNotifications([]);
    setFriendRequests([]);
    setUsersList(SEED_USERS);
    setActiveTripId(null);
  };

  const loadStateFromLocalForce = (): boolean => {
    try {
      const cachedUser = localStorage.getItem('tc_user');
      const cachedTrips = localStorage.getItem('tc_trips');
      const cachedEvents = localStorage.getItem('tc_events');
      const cachedExpenses = localStorage.getItem('tc_expenses');
      const cachedNotes = localStorage.getItem('tc_notes');
      const cachedChats = localStorage.getItem('tc_chats');
      const cachedMsg = localStorage.getItem('tc_messages');
      const cachedNotif = localStorage.getItem('tc_notifications');
      const cachedFR = localStorage.getItem('tc_friend_req');
      const cachedUsersList = localStorage.getItem('tc_users_list');
      const cachedMarkers = localStorage.getItem('tc_markers');
      
      const sessionUser = cachedUser ? JSON.parse(cachedUser) : null;
      
      if (sessionUser) {
        setCurrentUser(sessionUser);
        setTrips(cachedTrips ? JSON.parse(cachedTrips) : []);
        setTripEvents(cachedEvents ? JSON.parse(cachedEvents) : []);
        setTripExpenses(cachedExpenses ? JSON.parse(cachedExpenses) : []);
        setTripNotes(cachedNotes ? JSON.parse(cachedNotes) : []);
        setSavedMarkers(cachedMarkers ? JSON.parse(cachedMarkers) : []);
        setChats(cachedChats ? JSON.parse(cachedChats) : []);
        setMessages(cachedMsg ? JSON.parse(cachedMsg) : []);
        setNotifications(cachedNotif ? JSON.parse(cachedNotif) : []);
        const cachedSettings = localStorage.getItem('tc_member_settings');
        setTripMemberSettings(cachedSettings ? JSON.parse(cachedSettings) : []);
        setFriendRequests(cachedFR ? JSON.parse(cachedFR) : []);
        setUsersList(cachedUsersList ? JSON.parse(cachedUsersList) : [sessionUser]);
        return true;
      } else {
        setUsersList(SEED_USERS);
      }
    } catch (e) {
      console.warn("Offline fallback custom state recovery:", e);
    }
    return false;
  };

  const loadStateFromLocal = () => {
    if (isFirebaseActive) {
      // If Firebase is active, we never load user or demo state from localStorage initially
      return;
    }
    loadStateFromLocalForce();
  };

  // Cache changes to localStorage when simulated offline/local or as fallback for online sync
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('tc_user', JSON.stringify(currentUser));
    }
  }, [currentUser]);

  useEffect(() => {
    if (trips.length > 0) localStorage.setItem('tc_trips', JSON.stringify(trips));
  }, [trips]);
  useEffect(() => {
    if (tripEvents.length > 0) localStorage.setItem('tc_events', JSON.stringify(tripEvents));
  }, [tripEvents]);
  useEffect(() => {
    if (tripExpenses.length > 0) localStorage.setItem('tc_expenses', JSON.stringify(tripExpenses));
  }, [tripExpenses]);
  useEffect(() => {
    if (tripNotes.length > 0) localStorage.setItem('tc_notes', JSON.stringify(tripNotes));
  }, [tripNotes]);
  useEffect(() => {
    if (chats.length > 0) localStorage.setItem('tc_chats', JSON.stringify(chats));
  }, [chats]);
  useEffect(() => {
    if (messages.length > 0) localStorage.setItem('tc_messages', JSON.stringify(messages));
  }, [messages]);
  useEffect(() => {
    if (notifications.length > 0) localStorage.setItem('tc_notifications', JSON.stringify(notifications));
  }, [notifications]);
  useEffect(() => {
    if (friendRequests.length > 0) localStorage.setItem('tc_friend_req', JSON.stringify(friendRequests));
  }, [friendRequests]);
  useEffect(() => {
    if (usersList.length > 0) localStorage.setItem('tc_users_list', JSON.stringify(usersList));
  }, [usersList]);

  useEffect(() => {
    if (savedMarkers.length > 0) localStorage.setItem('tc_markers', JSON.stringify(savedMarkers));
  }, [savedMarkers]);

  useEffect(() => {
    if (tripMemberSettings.length > 0) localStorage.setItem('tc_member_settings', JSON.stringify(tripMemberSettings));
  }, [tripMemberSettings]);

  // Initial Load
  useEffect(() => {
    loadStateFromLocal();
  }, []);

  // Sync state from Firebase if active and configured
  useEffect(() => {
    if (!isFirebaseActive || !auth || !db) return;

    setIsSyncing(true);
    // Subscribe to Firebase Auth
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          // Check if this user exists in Firestore
          const userDoc = await getDoc(doc(db, 'users', fbUser.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data() as UserProfile;
            setCurrentUser(userData);
          } else {
            // Setup fresh profile
            const defaultUsername = fbUser.email?.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '') || `user_${fbUser.uid.slice(0, 5)}`;
            const freshProfile: UserProfile = {
              id: fbUser.uid,
              uid: fbUser.uid,
              username: defaultUsername,
              displayName: fbUser.displayName || 'Travel Pioneer',
              email: fbUser.email || '',
              phoneNumber: fbUser.phoneNumber || '',
              photoURL: fbUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop',
              coverURL: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&fit=crop',
              bio: 'Wanderer exploring with TripChat ! 🧭',
              totalTrips: 0,
              totalDistance: 0,
              totalExpenses: 0,
              followersCount: 0,
              followingCount: 0,
              followers: [],
              following: [],
              achievements: [],
              visitedPlaces: [],
              needsUsernameSet: true,
              createdAt: new Date().toISOString()
            };
            await setDoc(doc(db, 'users', fbUser.uid), cleanUndefined(freshProfile));
            setCurrentUser(freshProfile);
          }
        } catch (err: any) {
          const errMsg = err instanceof Error ? err.message : String(err);
          const isOffline = errMsg.toLowerCase().includes('offline') || 
                            errMsg.toLowerCase().includes('failed to get document') || 
                            errMsg.toLowerCase().includes('network') || 
                            errMsg.toLowerCase().includes('could not reach') ||
                            errMsg.toLowerCase().includes('timeout');
          
          if (isOffline) {
            console.warn("Firestore offline - falling back to cached local storage data.");
            const loadedFromCache = loadStateFromLocalForce();
            
            if (!loadedFromCache) {
              const defaultUsername = fbUser.email?.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '') || `user_${fbUser.uid.slice(0, 5)}`;
              const defaultProfile: UserProfile = {
                id: fbUser.uid,
                uid: fbUser.uid,
                username: defaultUsername,
                displayName: fbUser.displayName || 'Travel Pioneer',
                email: fbUser.email || '',
                phoneNumber: fbUser.phoneNumber || '',
                photoURL: fbUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop',
                coverURL: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&fit=crop',
                bio: 'Logged in offline mode. Wanderer exploring with TripChat ! 🧭',
                totalTrips: 0,
                totalDistance: 0,
                totalExpenses: 0,
                followersCount: 0,
                followingCount: 0,
                followers: [],
                following: [],
                achievements: [],
                visitedPlaces: [],
                needsUsernameSet: false,
                createdAt: new Date().toISOString()
              };
              setCurrentUser(defaultProfile);
              setUsersList([defaultProfile]);
            }
          } else {
            handleFirestoreError(err, OperationType.GET, 'users/' + fbUser.uid);
          }
        }
      } else {
        clearAllState();
      }
      setIsSyncing(false);
    });

    return () => unsubAuth();
  }, [isFirebaseActive]);

  // Handle firestore subscriptions for Collections
  useEffect(() => {
    if (!isFirebaseActive || !currentUser?.id || !db || !auth?.currentUser?.uid) return;
    if (currentUser.id !== auth.currentUser.uid) {
      console.warn("Mismatched currentUser.id and auth.currentUser.uid. Skipping subscription hook.");
      return;
    }

    // Sub to trips
    const tripsQuery = query(collection(db, 'trips'), where('members', 'array-contains', currentUser.id));
    const unsubTrips = onSnapshot(tripsQuery, (snapshot) => {
      const ts: Trip[] = [];
      snapshot.forEach(doc => {
        ts.push({ id: doc.id, ...doc.data() } as Trip);
      });
      setTrips(ts);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'trips');
    });

    // Sub to global chat rooms
    const chatsQuery = query(collection(db, 'chats'), where('members', 'array-contains', currentUser.id));
    const unsubChats = onSnapshot(chatsQuery, (snapshot) => {
      const cs: Chat[] = [];
      snapshot.forEach(doc => {
        cs.push({ id: doc.id, ...doc.data() } as Chat);
      });
      setChats(cs);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'chats');
    });

    // Sub all messages for connected chats
    const unsubMsgs = onSnapshot(collection(db, 'messages'), (snapshot) => {
      const ms: ChatMessage[] = [];
      snapshot.forEach(doc => {
        ms.push({ id: doc.id, ...doc.data() } as ChatMessage);
      });
      setMessages(ms.sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
    });

    // Sub to timeline events
    const unsubEvents = onSnapshot(collection(db, 'tripEvents'), (snapshot) => {
      const evs: TripEvent[] = [];
      snapshot.forEach(doc => {
        evs.push({ id: doc.id, ...doc.data() } as TripEvent);
      });
      setTripEvents(evs);
    });

    // Sub to expenses
    const unsubExpenses = onSnapshot(collection(db, 'tripExpenses'), (snapshot) => {
      const exps: TripExpense[] = [];
      snapshot.forEach(doc => {
        exps.push({ id: doc.id, ...doc.data() } as TripExpense);
      });
      setTripExpenses(exps);
    });

    // Sub to notes
    const unsubNotes = onSnapshot(collection(db, 'tripNotes'), (snapshot) => {
      const nts: TripNote[] = [];
      snapshot.forEach(doc => {
        nts.push({ id: doc.id, ...doc.data() } as TripNote);
      });
      setTripNotes(nts);
    });

    // Sub to savedMarkers
    const unsubMarkers = onSnapshot(collection(db, 'savedMarkers'), (snapshot) => {
      const smks: SavedMarker[] = [];
      snapshot.forEach(doc => {
        smks.push({ id: doc.id, ...doc.data() } as SavedMarker);
      });
      setSavedMarkers(smks);
    });

    // Sub to users collection for followers list mapping & live details updates
    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const ulist: UserProfile[] = [];
      snapshot.forEach(doc => {
        ulist.push({ id: doc.id, ...doc.data() } as UserProfile);
      });

      setUsersList(ulist);
      const me = ulist.find(u => u.id === (currentUser?.id || ''));
      if (me) {
        setCurrentUser(me);
      }
    });

    // Sub to friendRequests (for private account approvals)
    const unsubFriendRequests = onSnapshot(collection(db, 'friendRequests'), (snapshot) => {
      const reqs: FriendRequest[] = [];
      snapshot.forEach(doc => {
        reqs.push({ id: doc.id, ...doc.data() } as FriendRequest);
      });
      setFriendRequests(reqs);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'friendRequests');
    });

    // Sub to notifications
    const unsubNotifs = onSnapshot(query(collection(db, 'notifications'), where('receiverId', '==', currentUser.id)), (snapshot) => {
      const ns: Notification[] = [];
      snapshot.forEach(doc => {
        ns.push({ id: doc.id, ...doc.data() } as any);
      });
      setNotifications(ns.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'notifications');
    });

    // Sub to tripMemberSettings
    const unsubMemberSettings = onSnapshot(query(collection(db, 'tripMemberSettings'), where('userId', '==', currentUser.id)), (snapshot) => {
      const ms: TripMemberSetting[] = [];
      snapshot.forEach(doc => {
        ms.push({ id: doc.id, ...doc.data() } as TripMemberSetting);
      });
      setTripMemberSettings(ms);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'tripMemberSettings');
    });

    return () => {
      unsubTrips();
      unsubChats();
      unsubMsgs();
      unsubEvents();
      unsubExpenses();
      unsubNotes();
      unsubMarkers();
      unsubUsers();
      unsubFriendRequests();
      unsubNotifs();
      unsubMemberSettings();
    };
  }, [isFirebaseActive, currentUser?.id, auth?.currentUser?.uid]);

  // Derive friendsLocations in real time from usersList based on relationships
  useEffect(() => {
    if (!currentUser) {
      setFriendsLocations({});
      return;
    }

    const newFriendsLocations: Record<string, any> = {};

    usersList.forEach(u => {
      if (u.id === currentUser.id) return;
      if (!u.liveLocation || typeof u.liveLocation.latitude !== 'number' || typeof u.liveLocation.longitude !== 'number') return;

      // 1. Friend relationship: Current user follows them
      const followsFriend = currentUser.following && currentUser.following.includes(u.id);
      if (!followsFriend) return;

      // 2. Evaluate target friend's location sharing privacy settings
      const sharingPref = u.locationSharing || 'Everyone'; // default to 'Everyone' if not set
      if (sharingPref === 'Nobody') return;

      const viewerFollowsTarget = u.followers && u.followers.includes(currentUser.id);
      const targetFollowsViewer = u.following && u.following.includes(currentUser.id);

      let permitted = false;
      if (sharingPref === 'Everyone') {
        permitted = true;
      } else if (sharingPref === 'Followers') {
        permitted = !!viewerFollowsTarget;
      } else if (sharingPref === 'Following') {
        permitted = !!targetFollowsViewer;
      } else if (sharingPref === 'Mutual Friends Only') {
        permitted = !!(viewerFollowsTarget && targetFollowsViewer);
      }

      if (permitted) {
        let lastSeenStr = 'Recent';
        if (u.liveLocation.updatedAt) {
          try {
            const diffMs = Date.now() - new Date(u.liveLocation.updatedAt).getTime();
            const diffMins = Math.floor(diffMs / 60000);
            if (diffMins < 1) {
              lastSeenStr = 'Just now';
            } else if (diffMins < 60) {
              lastSeenStr = `${diffMins}m ago`;
            } else {
              const diffHours = Math.floor(diffMins / 60);
              if (diffHours < 24) {
                lastSeenStr = `${diffHours}h ago`;
              } else {
                lastSeenStr = new Date(u.liveLocation.updatedAt).toLocaleDateString();
              }
            }
          } catch (e) {
            lastSeenStr = 'Recently';
          }
        }

        newFriendsLocations[u.id] = {
          lat: u.liveLocation.latitude,
          lng: u.liveLocation.longitude,
          displayName: u.displayName || u.username || 'Traveler',
          photoURL: u.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop',
          lastSeen: lastSeenStr,
          isLive: true
        };
      }
    });

    setFriendsLocations(newFriendsLocations);
  }, [usersList, currentUser, trips]);

  // Real vs Simulated Authentication Routines
  const loginWithEmail = async (emailOrUsername: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    const trimmedInput = emailOrUsername.trim();
    if (!trimmedInput) {
      return { success: false, error: "Please enter your username." };
    }
    if (!pass) {
      return { success: false, error: "Please enter your password." };
    }
    let loginEmail = trimmedInput;

    if (isFirebaseActive && auth && db) {
      try {
        // Enforce Username Login Check
        // If it doesn't look like an email (doesn't contain '@'), look up the username in Firestore
        if (!trimmedInput.includes('@')) {
          const usersRef = collection(db, 'users');
          const q = query(usersRef, where('username', '==', trimmedInput.toLowerCase()));
          const querySnapshot = await getDocs(q);
          if (querySnapshot.empty) {
            return { success: false, error: "User not found." };
          }
          let foundEmail = '';
          querySnapshot.forEach(docSnap => {
            const data = docSnap.data();
            foundEmail = data.email || '';
          });
          if (!foundEmail) {
            return { success: false, error: "User not found." };
          }
          loginEmail = foundEmail;
        } else {
          // Validate email format
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(trimmedInput)) {
            return { success: false, error: "Invalid email address." };
          }
          // If they entered an email, double check if that email exists first, to distinguish user-not-found
          const usersRef = collection(db, 'users');
          const q = query(usersRef, where('email', '==', trimmedInput.toLowerCase()));
          const querySnapshot = await getDocs(q);
          if (querySnapshot.empty) {
            return { success: false, error: "User not found." };
          }
        }

        await signInWithEmailAndPassword(auth, loginEmail, pass);
        return { success: true };
      } catch (err: any) {
        console.error("Auth error", err);
        let msg = "Incorrect password.";
        if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
          msg = "Incorrect password.";
        } else if (err.code === 'auth/user-not-found') {
          msg = "User not found.";
        } else if (err.code === 'auth/invalid-email') {
          msg = "Invalid email address.";
        } else if (err.code === 'auth/network-request-failed') {
          msg = "Network error. Please try again.";
        } else if (err.message) {
          msg = err.message;
        }
        return { success: false, error: msg };
      }
    } else {
      // Direct Local Mode (for development fallback if requested, but users are real for deployment)
      const matched = usersList.find(u => 
        u.email.toLowerCase() === trimmedInput.toLowerCase() || 
        u.username.toLowerCase() === trimmedInput.toLowerCase()
      );
      if (matched) {
        setCurrentUser(matched);
        return { success: true };
      } else {
        return { success: false, error: "User not found." };
      }
    }
  };

  const signupWithEmail = async (username: string, display: string, email: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    const formattedUsername = username.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!formattedUsername) {
      return { success: false, error: "Please enter your username." };
    }
    if (pass.length < 6) {
      return { success: false, error: "Password must contain at least 6 characters." };
    }
    
    if (isFirebaseActive && auth && db) {
      try {
        // Enforce Username already exists validation
        const usernameUnique = await checkUsernameUnique(formattedUsername);
        if (!usernameUnique) {
          return { success: false, error: "Username already taken." };
        }

        // Enforce Email already registered validation
        const emailQuery = query(collection(db, 'users'), where('email', '==', email.toLowerCase().trim()));
        const emailSnapshot = await getDocs(emailQuery);
        if (!emailSnapshot.empty) {
          return { success: false, error: "Email already registered." };
        }

        const credential = await createUserWithEmailAndPassword(auth, email.toLowerCase().trim(), pass);
        const freshProfile: UserProfile = {
          id: credential.user.uid,
          uid: credential.user.uid,
          username: formattedUsername || `pilgrim_${credential.user.uid.slice(0, 4)}`,
          displayName: display || formattedUsername,
          email: email.toLowerCase().trim(),
          photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop',
          coverURL: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&fit=crop',
          bio: 'Adventures awaits on my horizon!',
          totalTrips: 0,
          totalDistance: 0,
          totalExpenses: 0,
          followersCount: 0,
          followingCount: 0,
          followers: [],
          following: [],
          achievements: [],
          visitedPlaces: [],
          needsUsernameSet: false,
          createdAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'users', credential.user.uid), cleanUndefined(freshProfile));
        setCurrentUser(freshProfile);
        return { success: true };
      } catch (err: any) {
        console.error("Sign up failure", err);
        let msg = err.message || "Registration failed";
        if (err.code === 'auth/email-already-in-use') {
          msg = "Email already registered.";
        } else if (err.code === 'auth/weak-password') {
          msg = "Password must contain at least 6 characters.";
        }
        return { success: false, error: msg };
      }
    } else {
      // Simulated SignUp
      if (usersList.some(u => u.username === formattedUsername)) {
        return { success: false, error: "Username already taken." };
      }
      if (usersList.some(u => u.email.toLowerCase() === email.toLowerCase().trim())) {
        return { success: false, error: "Email already registered." };
      }
      const newU: UserProfile = {
        id: `usr_${Date.now()}`,
        username: formattedUsername,
        displayName: display || formattedUsername,
        email,
        photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop',
        coverURL: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&fit=crop',
        bio: 'Fresh TripChat traveler! Let us organize roadtrips.',
        totalTrips: 0,
        totalDistance: 0,
        totalExpenses: 0,
        followersCount: 0,
        followingCount: 0,
        followers: [],
        following: [],
        achievements: [],
        visitedPlaces: [],
        needsUsernameSet: false,
        createdAt: new Date().toISOString()
      };
      setUsersList(prev => [newU, ...prev]);
      setCurrentUser(newU);
      return { success: true };
    }
  };

  const loginWithPhoneOTP = async (phone: string, simulatedOtp: string): Promise<boolean> => {
    // Satisfies Phone login with simulated dynamic OTP
    const cleanPhone = phone.trim();
    if (!cleanPhone) {
      alert("Please provide a valid phone number!");
      return false;
    }
    const safeNick = "PhoneUser_" + cleanPhone.slice(-4);
    const newU: UserProfile = {
      id: `usr_phone_${Date.now()}`,
      username: safeNick.toLowerCase(),
      displayName: "Nomad " + cleanPhone.slice(-4),
      email: `${safeNick.toLowerCase()}@tripchat.io`,
      phoneNumber: cleanPhone,
      photoURL: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop',
      coverURL: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&fit=crop',
      bio: 'Logged in securely with Phone OTP Verification.',
      totalTrips: 1,
      totalDistance: 120,
      totalExpenses: 60,
      followersCount: 0,
      followingCount: 3,
      followers: [],
      following: ['user_alice'],
      achievements: ['ach_first_trip'],
      visitedPlaces: []
    };
    setUsersList(prev => [newU, ...prev]);
    setCurrentUser(newU);
    return true;
  };

  const checkUsernameUnique = async (username: string, excludeUserId?: string): Promise<boolean> => {
    const formatted = username.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!formatted) return false;
    if (isFirebaseActive && db) {
      try {
        const q = query(collection(db, 'users'), where('username', '==', formatted));
        const snapshot = await getDocs(q);
        let unique = true;
        snapshot.forEach(doc => {
          if (doc.id !== excludeUserId) {
            unique = false;
          }
        });
        return unique;
      } catch (err) {
        console.warn("Firestore unique check fallback:", err);
      }
    }
    return !usersList.some(u => u.username === formatted && u.id !== excludeUserId);
  };

  const signInWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    if (isFirebaseActive && auth && db) {
      try {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({
          prompt: 'select_account'
        });
        const result = await signInWithPopup(auth, provider);
        const fbUser = result.user;
        
        const userDoc = await getDoc(doc(db, 'users', fbUser.uid));
        if (userDoc.exists()) {
          setCurrentUser(userDoc.data() as UserProfile);
        } else {
          const defaultUsername = `google_${Math.floor(1000 + Math.random() * 9000)}`;
          const freshProfile: UserProfile = {
            id: fbUser.uid,
            uid: fbUser.uid,
            username: defaultUsername,
            displayName: fbUser.displayName || 'Explorer',
            email: fbUser.email || '',
            photoURL: fbUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop',
            coverURL: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&fit=crop',
            bio: 'Adventures await! Chosen handle is temporary.',
            totalTrips: 0,
            totalDistance: 0,
            totalExpenses: 0,
            followersCount: 0,
            followingCount: 0,
            followers: [],
            following: [],
            achievements: [],
            visitedPlaces: [],
            needsUsernameSet: true,
            createdAt: new Date().toISOString()
          };
          await setDoc(doc(db, 'users', fbUser.uid), cleanUndefined(freshProfile));
          setCurrentUser(freshProfile);
        }
        return { success: true };
      } catch (err: any) {
        console.error("Google sign in failure", err);
        let userMessage = "An error occurred during Google sign-in. Please try again.";
        if (err.code === 'auth/popup-blocked') {
          userMessage = "Please allow popups for Google Sign In.";
        } else if (err.code === 'auth/unauthorized-domain') {
          userMessage = `Unauthorized Domain: Please add "${window.location.hostname}" and "tripchat-delta.vercel.app" to your Authorized Domains in the Firebase Console (Authentication > Settings > Authorized Domains).`;
        } else if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
          userMessage = "Google Sign In cancelled.";
        } else if (err.code === 'auth/network-request-failed') {
          userMessage = "A network error occurred. Please check your internet connection and retry.";
        } else if (err.message) {
          userMessage = err.message;
        }
        return { success: false, error: userMessage };
      }
    } else {
      return { success: false, error: "Firebase Authentication is not active." };
    }
  };

  const sendForgotPasswordEmail = async (email: string): Promise<{ success: boolean; error?: string }> => {
    if (isFirebaseActive && auth) {
      try {
        await sendPasswordResetEmail(auth, email.trim());
        return { success: true };
      } catch (err: any) {
        console.error("Forgot password failure", err);
        let msg = "Failed to send reset email. Please check your network or try again.";
        if (err.code === 'auth/user-not-found') {
          msg = "User not found with this email.";
        } else if (err.code === 'auth/invalid-email') {
          msg = "Invalid email address.";
        }
        return { success: false, error: msg };
      }
    } else {
      return { success: true };
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>): Promise<boolean> => {
    if (!currentUser) return false;
    const merge = { ...currentUser, ...updates };
    setCurrentUser(merge);

    // Sync back to general users list
    setUsersList(prev => prev.map(u => u.id === currentUser.id ? merge : u));

    if (isFirebaseActive && auth && db) {
      try {
        await updateDoc(doc(db, 'users', currentUser.id), cleanUndefined(updates));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.id}`);
      }
    }
    return true;
  };

  const signOutUser = () => {
    if (isFirebaseActive && auth) {
      signOut(auth).catch(err => console.error("Firebase signOut error", err));
    }
    clearAllState();
    localStorage.removeItem('tc_user');
  };

  // EVALUATE ACHIEVEMENTS DYNAMICALLY
  const evaluateAchievements = (user: UserProfile, currentTrips: Trip[], currentExpenses: TripExpense[]): string[] => {
    const list = [...user.achievements];
    
    // First Venture
    if (currentTrips.length > 0 && !list.includes('ach_first_trip')) {
      list.push('ach_first_trip');
    }
    // 100km
    if (user.totalDistance >= 100 && !list.includes('ach_100km')) {
      list.push('ach_100km');
    }
    // 1000km
    if (user.totalDistance >= 1000 && !list.includes('ach_1000km')) {
      list.push('ach_1000km');
    }
    // Deep mountain peaks
    const hasMountainTrip = currentTrips.some(t => 
      t.destination.toLowerCase().includes('swiss') || 
      t.destination.toLowerCase().includes('mountain') || 
      t.destination.toLowerCase().includes('alp') || 
      t.destination.toLowerCase().includes('himalaya')
    );
    if (hasMountainTrip && !list.includes('ach_mountain')) {
      list.push('ach_mountain');
    }
    // City explorer
    const hasCityTrip = currentTrips.some(t => 
      t.destination.toLowerCase().includes('york') || 
      t.destination.toLowerCase().includes('london') || 
      t.destination.toLowerCase().includes('tokyo') || 
      t.destination.toLowerCase().includes('paris')
    );
    if (hasCityTrip && !list.includes('ach_city')) {
      list.push('ach_city');
    }
    // Road Trip tarmac sovereign
    const roadTripTotal = currentTrips.some(t => t.name.toLowerCase().includes('road') || t.name.toLowerCase().includes('explorer'));
    if (roadTripTotal && !list.includes('ach_road_trip')) {
      list.push('ach_road_trip');
    }
    // Nomadic Ascendant frequent complete
    const completedCount = currentTrips.filter(t => t.status === 'completed').length;
    if (completedCount >= 2 && !list.includes('ach_frequent')) {
      list.push('ach_frequent');
    }

    return list;
  };

  // Friend Request system
  const sendFriendRequest = (targetUserId: string) => {
    if (!currentUser) return;
    const newReq: FriendRequest = {
      id: `freq_${Date.now()}`,
      senderId: currentUser.id,
      receiverId: targetUserId,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    setFriendRequests(prev => [newReq, ...prev]);

    if (isFirebaseActive && db) {
      setDoc(doc(db, 'friendRequests', newReq.id), newReq).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, `friendRequests/${newReq.id}`);
      });
    }

    // Create a system notification on the target side
    const targetUser = usersList.find(u => u.id === targetUserId);
    if (targetUser) {
      const freshNotification: Notification = {
        id: `notif_${Date.now()}`,
        type: 'friend_request',
        title: 'New Friend Request',
        message: `${currentUser.displayName} is requesting to follow your trips.`,
        senderId: currentUser.id,
        read: false,
        createdAt: new Date().toISOString()
      };
      setNotifications(prev => [freshNotification, ...prev]);
    }
  };

  const acceptFriendRequest = (requestId: string) => {
    const req = friendRequests.find(r => r.id === requestId);
    if (!req || !currentUser) return;

    // update state
    setFriendRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'accepted' } : r));

    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'friendRequests', requestId), { status: 'accepted' }).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `friendRequests/${requestId}`);
      });
    }

    // make each other follow
    const updatedUser = {
      ...currentUser,
      followersCount: currentUser.followersCount + 1,
      followers: Array.from(new Set([...currentUser.followers, req.senderId])),
      followingCount: currentUser.followingCount + 1,
      following: Array.from(new Set([...currentUser.following, req.senderId]))
    };
    setCurrentUser(updatedUser);

    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'users', currentUser.id), {
        followersCount: updatedUser.followersCount,
        followers: updatedUser.followers,
        followingCount: updatedUser.followingCount,
        following: updatedUser.following
      }).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.id}`);
      });
    }

    // update targeted user as well
    setUsersList(prev => prev.map(u => {
      if (u.id === req.senderId) {
        const updatedTarget = {
          ...u,
          followersCount: u.followersCount + 1,
          followers: Array.from(new Set([...u.followers, currentUser.id])),
          followingCount: u.followingCount + 1,
          following: Array.from(new Set([...u.following, currentUser.id]))
        };
        if (isFirebaseActive && db) {
          updateDoc(doc(db, 'users', req.senderId), {
            followersCount: updatedTarget.followersCount,
            followers: updatedTarget.followers,
            followingCount: updatedTarget.followingCount,
            following: updatedTarget.following
          }).catch(err => {
            handleFirestoreError(err, OperationType.UPDATE, `users/${req.senderId}`);
          });
        }
        return updatedTarget;
      }
      if (u.id === currentUser.id) return updatedUser;
      return u;
    }));

    // send success alert notification
    const finishedNotification: Notification = {
      id: `notif_${Date.now()}`,
      type: 'location_alert',
      title: 'Friend Request Accepted!',
      message: `You are now connected with ${usersList.find(u => u.id === req.senderId)?.displayName || 'your friend'}. Check out their live status on maps!`,
      senderId: req.senderId,
      read: false,
      createdAt: new Date().toISOString()
    };
    setNotifications(prev => [finishedNotification, ...prev]);
  };

  const declineFriendRequest = (requestId: string) => {
    setFriendRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'declined' } : r));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'friendRequests', requestId), { status: 'declined' }).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `friendRequests/${requestId}`);
      });
    }
  };

  const followToggle = (targetUserId: string) => {
    if (!currentUser) return;
    const isFollowing = currentUser.following.includes(targetUserId);

    // Private profile check
    const targetUser = usersList.find(u => u.id === targetUserId);
    if (!isFollowing && targetUser?.isPrivate) {
      // Check if a pending request already exists
      const existingReq = friendRequests.find(r => r.senderId === currentUser.id && r.receiverId === targetUserId && r.status === 'pending');
      if (!existingReq) {
        sendFriendRequest(targetUserId);
        alert(`Follow request sent to ${targetUser.displayName} because their profile is private!`);
      } else {
        alert(`You have already requested to follow ${targetUser.displayName}.`);
      }
      return;
    }

    let updatedFollowing = [...currentUser.following];
    if (isFollowing) {
      updatedFollowing = updatedFollowing.filter(id => id !== targetUserId);
    } else {
      updatedFollowing.push(targetUserId);
    }

    const nextUser = {
      ...currentUser,
      followingCount: updatedFollowing.length,
      following: updatedFollowing
    };
    
    setCurrentUser(nextUser);
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'users', currentUser.id), {
        followingCount: nextUser.followingCount,
        following: nextUser.following
      }).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.id}`);
      });
    }

    setUsersList(prev => prev.map(u => {
      if (u.id === currentUser.id) return nextUser;
      if (u.id === targetUserId) {
        let flrs = [...u.followers];
        if (isFollowing) {
          flrs = flrs.filter(id => id !== currentUser.id);
        } else {
          flrs.push(currentUser.id);
        }
        const updatedTarget = {
          ...u,
          followersCount: flrs.length,
          followers: flrs
        };
        if (isFirebaseActive && db) {
          updateDoc(doc(db, 'users', targetUserId), {
            followersCount: updatedTarget.followersCount,
            followers: updatedTarget.followers
          }).catch(err => {
            handleFirestoreError(err, OperationType.UPDATE, `users/${targetUserId}`);
          });
        }
        return updatedTarget;
      }
      return u;
    }));
  };

  const getFriendRequests = () => {
    if (!currentUser) return [];
    return friendRequests.filter(r => r.receiverId === currentUser.id && r.status === 'pending');
  };

  const sendRealtimeNotification = async (notifData: Omit<Notification, 'id' | 'createdAt' | 'read' | 'notificationId'> & { receiverId: string, notificationId?: string }) => {
    const safeMsgSuffix = notifData.message.substring(0, 30).slice(0, 30).replace(/[^a-zA-Z0-9]/g, '_');
    const notificationId = notifData.notificationId || `notif_${notifData.type}_${notifData.senderId}_${notifData.receiverId}_${notifData.tripId || ''}_${safeMsgSuffix}`;
    
    const duplicateExists = notifications.some(n => n.id === notificationId || n.notificationId === notificationId);
    if (duplicateExists) {
      console.log('Central deduplicator blocked dispatch for existing notification:', notificationId);
      return;
    }

    const notif = {
      ...notifData,
      id: notificationId,
      notificationId,
      read: false,
      createdAt: new Date().toISOString()
    };

    if (isFirebaseActive && db) {
      await setDoc(doc(db, 'notifications', notif.id), cleanUndefined(notif)).catch(e => {
        handleFirestoreError(e, OperationType.CREATE, `notifications/${notif.id}`);
      });
    } else {
      setNotifications(prev => {
        if (prev.some(n => n.id === notif.id || n.notificationId === notif.id)) {
          return prev;
        }
        return [notif as any, ...prev];
      });
    }
  };

  const respondToTripInvite = async (notifId: string, action: 'accept' | 'decline') => {
    if (!currentUser) return;
    const notif = notifications.find(n => n.id === notifId);
    if (!notif || !notif.tripId) return;

    if (action === 'accept') {
      if (isFirebaseActive && db) {
        try {
          const tripRef = doc(db, 'trips', notif.tripId);
          const tripSnap = await getDoc(tripRef);
          if (tripSnap.exists()) {
            const tripData = tripSnap.data();
            const currentMembers = tripData.members || [];
            if (!currentMembers.includes(currentUser.id)) {
              const updatedMembers = [...currentMembers, currentUser.id];
              await updateDoc(tripRef, { members: updatedMembers });
            }
          }

          // Fetch associated chats and update members
          const chatsRef = collection(db, 'chats');
          const q = query(chatsRef, where('tripId', '==', notif.tripId));
          const chatsSnap = await getDocs(q);
          for (const cDoc of chatsSnap.docs) {
            const chatData = cDoc.data();
            const currentChatMembers = chatData.members || [];
            if (!currentChatMembers.includes(currentUser.id)) {
              const updatedChatMembers = [...currentChatMembers, currentUser.id];
              await updateDoc(doc(db, 'chats', cDoc.id), { members: updatedChatMembers });
            }
          }

          await updateDoc(doc(db, 'notifications', notifId), { read: true, responseStatus: 'accepted' });
        } catch (e) {
          console.error("Error joining trip via invitation:", e);
        }
      } else {
        setTrips(prev => prev.map(t => {
          if (t.id === notif.tripId) {
            const m = t.members || [];
            return { ...t, members: Array.from(new Set([...m, currentUser.id])) };
          }
          return t;
        }));

        setChats(prev => prev.map(c => {
          if (c.tripId === notif.tripId) {
            const m = c.members || [];
            return { ...c, members: Array.from(new Set([...m, currentUser.id])) };
          }
          return c;
        }));

        setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, read: true, responseStatus: 'accepted' } : n));
      }

      // Activate workspace of the joined trip and switch to map page
      setActiveTripId(notif.tripId);
      setActivePage('home');
    } else {
      if (isFirebaseActive && db) {
        await updateDoc(doc(db, 'notifications', notifId), { read: true, responseStatus: 'declined' });
      } else {
        setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, read: true, responseStatus: 'declined' } : n));
      }
    }
  };

  // TRIP MANAGEMENT
  const createTripItem = (tripData: Omit<Trip, 'id' | 'members'> & { id?: string }, memberIds: string[]) => {
    if (!currentUser) return;
    const generatedTripId = tripData.id || `trip_${Date.now()}`;
    const patchedPlaces = tripData.places ? tripData.places.map(p => ({ ...p, tripId: generatedTripId })) : [];
    const newTrip: Trip = {
      ...tripData,
      id: generatedTripId,
      places: patchedPlaces,
      members: [currentUser.id], // Only starting creator is a member, others join upon accepting the invite!
      status: 'active'
    };

    setTrips(prev => [newTrip, ...prev]);
    setActiveTripId(newTrip.id);

    // Adjust user parameters
    const nextUser = {
      ...currentUser,
      totalTrips: currentUser.totalTrips + 1,
      totalDistance: currentUser.totalDistance + 240 // append simulated 240km travel segment
    };
    const finalAch = evaluateAchievements(nextUser, [newTrip, ...trips], tripExpenses);
    setCurrentUser({ ...nextUser, achievements: finalAch });

    if (isFirebaseActive && db) {
      setDoc(doc(db, 'trips', newTrip.id), cleanUndefined(newTrip)).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, `trips/${newTrip.id}`);
      });
      updateDoc(doc(db, 'users', currentUser.id), cleanUndefined({
        totalTrips: nextUser.totalTrips,
        totalDistance: nextUser.totalDistance,
        achievements: finalAch
      })).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.id}`);
      });
    }

    // Send invitations notification and write to tripInvites collection
    memberIds.forEach(mid => {
      // 1. Write structured invite request document to Firestore if online
      const inviteId = `invite_${Date.now()}_${mid}`;
      const inviteDoc = {
        id: inviteId,
        tripId: newTrip.id,
        tripName: newTrip.name,
        inviterId: currentUser.id,
        inviterName: currentUser.displayName,
        inviteeId: mid,
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      if (isFirebaseActive && db) {
        setDoc(doc(db, 'tripInvites', inviteId), cleanUndefined(inviteDoc)).catch(err => {
          handleFirestoreError(err, OperationType.CREATE, `tripInvites/${inviteId}`);
        });
      }

      // 2. Dispatch real-time Alert Center notification to trigger responsive overlay buttons
      sendRealtimeNotification({
        type: 'trip_invite',
        title: 'New Trip Invitation',
        message: `${currentUser.displayName} invited you to join the journey: "${newTrip.name}".`,
        senderId: currentUser.id,
        receiverId: mid,
        tripId: newTrip.id
      });
    });

    // Automatically create a specific channels thread for this trip with the active creator!
    createGroupChatRoom(`${newTrip.name} 🗺️`, [currentUser.id], undefined, newTrip.id);
  };

  const completeTripItem = (tripId: string) => {
    setTrips(prev => prev.map(t => t.id === tripId ? { ...t, status: 'completed' } : t));
    if (currentUser) {
      const nextUser = {
        ...currentUser,
        totalTrips: currentUser.totalTrips,
        totalDistance: currentUser.totalDistance + 150
      };
      const finalAch = evaluateAchievements(nextUser, trips.map(t => t.id === tripId ? { ...t, status: 'completed' as const } : t), tripExpenses);
      setCurrentUser({ ...nextUser, achievements: finalAch });

      if (isFirebaseActive && db) {
        updateDoc(doc(db, 'trips', tripId), { status: 'completed' }).catch(err => {
          handleFirestoreError(err, OperationType.UPDATE, `trips/${tripId}`);
        });
        updateDoc(doc(db, 'users', currentUser.id), cleanUndefined({
          totalDistance: nextUser.totalDistance,
          achievements: finalAch
        })).catch(err => {
          handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.id}`);
        });
      }
    }
  };

  const addEventToTrip = (eventData: Omit<TripEvent, 'id'>) => {
    const newEv: TripEvent = {
      ...eventData,
      id: `ev_${Date.now()}`
    };
    setTripEvents(prev => [...prev, newEv]);

    if (isFirebaseActive && db) {
      setDoc(doc(db, 'tripEvents', newEv.id), cleanUndefined(newEv)).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, `tripEvents/${newEv.id}`);
      });
    }

    // Send chat room update about trip event!
    const relatedChat = chats.find(c => c.tripId === eventData.tripId);
    if (relatedChat && currentUser) {
      sendChatMessage(
        relatedChat.id, 
        'text', 
        `📌 Timeline Check-In: **${eventData.title}** (${eventData.type.toUpperCase()})`
      );
    }
  };

  const addExpenseToTrip = (expenseData: Omit<TripExpense, 'id'>) => {
    const newExp: TripExpense = {
      ...expenseData,
      id: `exp_${Date.now()}`
    };
    setTripExpenses(prev => [...prev, newExp]);

    if (isFirebaseActive && db) {
      setDoc(doc(db, 'tripExpenses', newExp.id), cleanUndefined(newExp)).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, `tripExpenses/${newExp.id}`);
      });
    }

    // calculate user total expenses
    if (currentUser) {
      const myExpensesTotal = [...tripExpenses, newExp]
        .filter(e => e.payerId === currentUser.id)
        .reduce((sum, current) => sum + current.amount, 0);

      setCurrentUser(prev => prev ? {
        ...prev,
        totalExpenses: 440 + myExpensesTotal
      } : null);
    }

    // notify members in chat about active receipt/expense
    const relatedChat = chats.find(c => c.tripId === expenseData.tripId);
    if (relatedChat && currentUser) {
      sendChatMessage(
        relatedChat.id, 
        'text', 
        `💸 Shared Expense: **${expenseData.title}** of **$${expenseData.amount}** for *${expenseData.category}*. Paid by ${currentUser.displayName}.`
      );
    }
  };

  const removeExpenseFromTrip = (expenseId: string) => {
    setTripExpenses(prev => prev.filter(e => e.id !== expenseId));
  };

  const addNoteToTrip = (noteData: Omit<TripNote, 'id' | 'createdAt' | 'authorId'>) => {
    if (!currentUser) return;
    const newNote: TripNote = {
      ...noteData,
      id: `note_${Date.now()}`,
      authorId: currentUser.id,
      createdAt: new Date().toISOString()
    };
    setTripNotes(prev => [newNote, ...prev]);

    if (isFirebaseActive && db) {
      setDoc(doc(db, 'tripNotes', newNote.id), cleanUndefined(newNote)).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, `tripNotes/${newNote.id}`);
      });
    }
  };

  const toggleCheckItemInNote = (noteId: string, itemId: string) => {
    setTripNotes(prev => prev.map(n => {
      if (n.id === noteId && n.items) {
        return {
          ...n,
          items: n.items.map(item => item.id === itemId ? { ...item, completed: !item.completed } : item)
        };
      }
      return n;
    }));
  };

  // ADVANCED EDIT/DELETE/RESTORE CRUDS
  const updateTrip = (id: string, updates: Partial<Trip>) => {
    setTrips(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'trips', id), cleanUndefined(updates)).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `trips/${id}`);
      });
    }
  };

  const deleteTrip = (id: string, softDelete: boolean = true) => {
    if (softDelete) {
      setTrips(prev => prev.map(t => t.id === id ? { ...t, isDeleted: true, deletedAt: new Date().toISOString() } : t));
      if (isFirebaseActive && db) {
        updateDoc(doc(db, 'trips', id), { isDeleted: true, deletedAt: new Date().toISOString() }).catch(err => {
          handleFirestoreError(err, OperationType.UPDATE, `trips/${id}`);
        });
      }
    } else {
      setTrips(prev => prev.filter(t => t.id !== id));
      if (isFirebaseActive && db) {
        deleteDoc(doc(db, 'trips', id)).catch(err => {
          handleFirestoreError(err, OperationType.DELETE, `trips/${id}`);
        });
      }
    }
  };

  const restoreTrip = (id: string) => {
    setTrips(prev => prev.map(t => t.id === id ? { ...t, isDeleted: false, deletedAt: undefined } : t));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'trips', id), { isDeleted: false, deletedAt: null }).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `trips/${id}`);
      });
    }
  };

  const updateEvent = (id: string, updates: Partial<TripEvent>) => {
    setTripEvents(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'tripEvents', id), cleanUndefined(updates)).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `tripEvents/${id}`);
      });
    }
  };

  const deleteEvent = (id: string, softDelete: boolean = true) => {
    if (softDelete) {
      setTripEvents(prev => prev.map(e => e.id === id ? { ...e, isDeleted: true, deletedAt: new Date().toISOString() } : e));
      if (isFirebaseActive && db) {
        updateDoc(doc(db, 'tripEvents', id), { isDeleted: true, deletedAt: new Date().toISOString() }).catch(err => {
          handleFirestoreError(err, OperationType.UPDATE, `tripEvents/${id}`);
        });
      }
    } else {
      setTripEvents(prev => prev.filter(e => e.id !== id));
      if (isFirebaseActive && db) {
        deleteDoc(doc(db, 'tripEvents', id)).catch(err => {
          handleFirestoreError(err, OperationType.DELETE, `tripEvents/${id}`);
        });
      }
    }
  };

  const restoreEvent = (id: string) => {
    setTripEvents(prev => prev.map(e => e.id === id ? { ...e, isDeleted: false, deletedAt: undefined } : e));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'tripEvents', id), { isDeleted: false, deletedAt: null }).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `tripEvents/${id}`);
      });
    }
  };

  const updateExpense = (id: string, updates: Partial<TripExpense>) => {
    setTripExpenses(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'tripExpenses', id), cleanUndefined(updates)).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `tripExpenses/${id}`);
      });
    }
  };

  const deleteExpense = (id: string, softDelete: boolean = true) => {
    if (softDelete) {
      setTripExpenses(prev => prev.map(e => e.id === id ? { ...e, isDeleted: true, deletedAt: new Date().toISOString() } : e));
      if (isFirebaseActive && db) {
        updateDoc(doc(db, 'tripExpenses', id), { isDeleted: true, deletedAt: new Date().toISOString() }).catch(err => {
          handleFirestoreError(err, OperationType.UPDATE, `tripExpenses/${id}`);
        });
      }
    } else {
      setTripExpenses(prev => prev.filter(e => e.id !== id));
      if (isFirebaseActive && db) {
        deleteDoc(doc(db, 'tripExpenses', id)).catch(err => {
          handleFirestoreError(err, OperationType.DELETE, `tripExpenses/${id}`);
        });
      }
    }
  };

  const restoreExpense = (id: string) => {
    setTripExpenses(prev => prev.map(e => e.id === id ? { ...e, isDeleted: false, deletedAt: undefined } : e));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'tripExpenses', id), { isDeleted: false, deletedAt: null }).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `tripExpenses/${id}`);
      });
    }
  };

  const updateNote = (id: string, updates: Partial<TripNote>) => {
    setTripNotes(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'tripNotes', id), cleanUndefined(updates)).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `tripNotes/${id}`);
      });
    }
  };

  const deleteNote = (id: string, softDelete: boolean = true) => {
    if (softDelete) {
      setTripNotes(prev => prev.map(n => n.id === id ? { ...n, isDeleted: true, deletedAt: new Date().toISOString() } : n));
      if (isFirebaseActive && db) {
        updateDoc(doc(db, 'tripNotes', id), { isDeleted: true, deletedAt: new Date().toISOString() }).catch(err => {
          handleFirestoreError(err, OperationType.UPDATE, `tripNotes/${id}`);
        });
      }
    } else {
      setTripNotes(prev => prev.filter(n => n.id !== id));
      if (isFirebaseActive && db) {
        deleteDoc(doc(db, 'tripNotes', id)).catch(err => {
          handleFirestoreError(err, OperationType.DELETE, `tripNotes/${id}`);
        });
      }
    }
  };

  const restoreNote = (id: string) => {
    setTripNotes(prev => prev.map(n => n.id === id ? { ...n, isDeleted: false, deletedAt: undefined } : n));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'tripNotes', id), { isDeleted: false, deletedAt: null }).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `tripNotes/${id}`);
      });
    }
  };

  const createSavedMarker = (markerData: Omit<SavedMarker, 'id' | 'createdAt'>) => {
    const titleVal = (markerData as any).title || markerData.name || 'Saved Mark';
    const newMarker: SavedMarker = {
      ...markerData,
      name: titleVal,
      title: titleVal,
      id: `marker_${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    setSavedMarkers(prev => [...prev, newMarker]);
    if (isFirebaseActive && db) {
      setDoc(doc(db, 'savedMarkers', newMarker.id), cleanUndefined(newMarker)).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, `savedMarkers/${newMarker.id}`);
      });
    }
  };

  const updateSavedMarker = (id: string, updates: Partial<SavedMarker>) => {
    setSavedMarkers(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'savedMarkers', id), cleanUndefined(updates)).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `savedMarkers/${id}`);
      });
    }
  };

  const deleteSavedMarker = (id: string, softDelete: boolean = true) => {
    if (softDelete) {
      setSavedMarkers(prev => prev.map(m => m.id === id ? { ...m, isDeleted: true, deletedAt: new Date().toISOString() } : m));
      if (isFirebaseActive && db) {
        updateDoc(doc(db, 'savedMarkers', id), { isDeleted: true, deletedAt: new Date().toISOString() }).catch(err => {
          handleFirestoreError(err, OperationType.UPDATE, `savedMarkers/${id}`);
        });
      }
    } else {
      setSavedMarkers(prev => prev.filter(m => m.id !== id));
      if (isFirebaseActive && db) {
        deleteDoc(doc(db, 'savedMarkers', id)).catch(err => {
          handleFirestoreError(err, OperationType.DELETE, `savedMarkers/${id}`);
        });
      }
    }
  };

  const restoreSavedMarker = (id: string) => {
    setSavedMarkers(prev => prev.map(m => m.id === id ? { ...m, isDeleted: false, deletedAt: undefined } : m));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'savedMarkers', id), { isDeleted: false, deletedAt: null }).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `savedMarkers/${id}`);
      });
    }
  };

  // CHAT INTERACTION MESSAGING
  const sendChatMessage = (
    chatId: string, 
    type: 'text' | 'image' | 'voice' | 'location', 
    content: string, 
    payload?: any
  ) => {
    if (!currentUser) return;
    const msgId = `msg_${Date.now()}`;
    const newMsg: ChatMessage = {
      id: msgId,
      chatId,
      senderId: currentUser.id,
      senderName: currentUser.displayName,
      senderPhoto: currentUser.photoURL,
      content,
      type,
      payload: payload !== undefined ? payload : null,
      reactions: [],
      readBy: [currentUser.id],
      createdAt: new Date().toISOString()
    };

    setMessages(prev => [...prev, newMsg]);

    // Update last message in the chat channel
    setChats(prev => prev.map(c => {
      if (c.id === chatId) {
        return {
          ...c,
          lastMessage: type === 'text' ? content : `[Sent a ${type}]`,
          lastMessageSenderId: currentUser.id,
          lastMessageTime: 'Just now'
        };
      }
      return c;
    }));

    if (isFirebaseActive && db) {
      setDoc(doc(db, 'messages', msgId), cleanUndefined(newMsg)).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, `messages/${msgId}`);
      });
      updateDoc(doc(db, 'chats', chatId), {
        lastMessage: type === 'text' ? content : `[Sent a ${type}]`,
        lastMessageSenderId: currentUser.id,
        lastMessageTime: 'Just now'
      }).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `chats/${chatId}`);
      });
    }

    // Send real-time chat notifications to other chat room members
    const room = chats.find(c => c.id === chatId);
    if (room && room.members) {
      room.members.forEach(mId => {
        if (mId !== currentUser.id) {
          sendRealtimeNotification({
            type: 'chat_message',
            title: room.isGroup ? `💬 ${room.name}` : `💬 ${currentUser.displayName}`,
            message: type === 'text' ? content : `[Sent a ${type}]`,
            senderId: currentUser.id,
            receiverId: mId
          });
        }
      });
    }

    // Simulated auto-reply from Alice/Bob if in one-to-one room after 2 seconds!
    if (chatId === 'chat_alice') {
      setTimeout(() => {
        const autoMsg: ChatMessage = {
          id: `msg_auto_${Date.now()}`,
          chatId: 'chat_alice',
          senderId: 'user_alice',
          senderName: 'Alice Rover',
          senderPhoto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
          content: "Awesome! I hear you loud and clear. Let's make sure the timeline is fully updated so others can check in 🏔️🏞️.",
          type: 'text',
          reactions: [],
          readBy: [currentUser.id, 'user_alice'],
          createdAt: new Date().toISOString()
        };
        setMessages(prev => [...prev, autoMsg]);
        setChats(prev => prev.map(c => c.id === 'chat_alice' ? {
          ...c,
          lastMessage: "Awesome! I hear you loud and clear. Let's make sure the timeline...",
          lastMessageSenderId: 'user_alice',
          lastMessageTime: 'Just now'
        } : c));

        if (isFirebaseActive && db) {
          setDoc(doc(db, 'messages', autoMsg.id), cleanUndefined(autoMsg)).catch(err => {
            handleFirestoreError(err, OperationType.CREATE, `messages/${autoMsg.id}`);
          });
          updateDoc(doc(db, 'chats', 'chat_alice'), {
            lastMessage: "Awesome! I hear you loud and clear. Let's make sure the timeline...",
            lastMessageSenderId: 'user_alice',
            lastMessageTime: 'Just now'
          }).catch(err => {
            handleFirestoreError(err, OperationType.UPDATE, `chats/chat_alice`);
          });
        }

        // Add user alert notification if current active page is not chat
        sendRealtimeNotification({
          type: 'chat_message',
          title: '💬 Alice Rover',
          message: "Awesome! I hear you loud and clear. Let's make sure the timeline is fully updated...",
          senderId: 'user_alice',
          receiverId: currentUser.id
        });
      }, 3000);
    }
  };

  const addReactionToMessage = (msgId: string, emoji: string) => {
    if (!currentUser) return;
    let nextReactions: any[] = [];
    setMessages(prev => prev.map(m => {
      if (m.id === msgId) {
        const exists = m.reactions.some(r => r.userId === currentUser.id && r.emoji === emoji);
        nextReactions = [...m.reactions];
        if (exists) {
          nextReactions = nextReactions.filter(r => !(r.userId === currentUser.id && r.emoji === emoji));
        } else {
          nextReactions.push({ userId: currentUser.id, emoji });
        }
        return { ...m, reactions: nextReactions };
      }
      return m;
    }));

    if (isFirebaseActive && db) {
      setTimeout(() => {
        updateDoc(doc(db, 'messages', msgId), { reactions: nextReactions }).catch(err => {
          handleFirestoreError(err, OperationType.UPDATE, `messages/${msgId}`);
        });
      }, 100);
    }
  };

  const markChatAsRead = (chatId: string) => {
    if (!currentUser) return;
    setMessages(prev => prev.map(m => {
      if (m.chatId === chatId && !m.readBy.includes(currentUser.id)) {
        const updatedReadBy = [...m.readBy, currentUser.id];
        if (isFirebaseActive && db) {
          updateDoc(doc(db, 'messages', m.id), { readBy: updatedReadBy }).catch(err => {
            handleFirestoreError(err, OperationType.UPDATE, `messages/${m.id}`);
          });
        }
        return { ...m, readBy: updatedReadBy };
      }
      return m;
    }));
  };

  const createGroupChatRoom = (name: string, pMembers: string[], photoURL?: string, associatedTripId?: string): string => {
    if (!currentUser) return '';
    const cid = `chat_grp_${Date.now()}`;
    const newChat: Chat = {
      id: cid,
      name,
      isGroup: true,
      members: Array.from(new Set([currentUser.id, ...pMembers])),
      photoURL: photoURL || 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?w=100&h=100&fit=crop',
      lastMessage: 'Group discussion created.',
      lastMessageSenderId: currentUser.id,
      lastMessageTime: 'Just now',
      adminIds: [currentUser.id],
      creatorId: currentUser.id
    };
    
    if (associatedTripId) {
      newChat.tripId = associatedTripId;
    }

    setChats(prev => [newChat, ...prev]);

    // Send a system message
    const seedMsg: ChatMessage = {
      id: `msg_sys_${Date.now()}`,
      chatId: cid,
      senderId: currentUser.id,
      senderName: currentUser.displayName,
      senderPhoto: currentUser.photoURL,
      content: '⛺ TripChat Room active! Track maps, share location cards, divide bills and plan itineraries.',
      type: 'text',
      reactions: [],
      readBy: [currentUser.id],
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, seedMsg]);

    if (isFirebaseActive && db) {
      setDoc(doc(db, 'chats', cid), newChat).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, `chats/${cid}`);
      });
      setDoc(doc(db, 'messages', seedMsg.id), seedMsg).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, `messages/${seedMsg.id}`);
      });
    }

    return cid;
  };

  const updateGroupDetails = (chatId: string, updates: Partial<Chat>) => {
    setChats(prev => prev.map(c => c.id === chatId ? { ...c, ...updates } : c));
    if (isFirebaseActive && db) {
      updateDoc(doc(db, 'chats', chatId), updates).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, `chats/${chatId}`);
      });
    }
  };

  const leaveGroupChat = (chatId: string) => {
    if (!currentUser) return;
    setChats(prev => prev.filter(c => c.id !== chatId));
    
    // Opt-out from members array on firestore
    const targetChat = chats.find(c => c.id === chatId);
    if (targetChat) {
      const nextMembers = targetChat.members.filter(m => m !== currentUser.id);
      
      if (isFirebaseActive && db) {
        if (nextMembers.length === 0) {
          deleteDoc(doc(db, 'chats', chatId)).catch(err => {
            handleFirestoreError(err, OperationType.DELETE, `chats/${chatId}`);
          });
        } else {
          // If we were admin, assign another admin if no admins left
          let nextAdmins = targetChat.adminIds ? targetChat.adminIds.filter(a => a !== currentUser.id) : [];
          if (nextAdmins.length === 0 && nextMembers.length > 0) {
            nextAdmins = [nextMembers[0]];
          }
          updateDoc(doc(db, 'chats', chatId), {
            members: nextMembers,
            adminIds: nextAdmins
          }).catch(err => {
            handleFirestoreError(err, OperationType.UPDATE, `chats/${chatId}`);
          });
        }
      }
    }
  };

  const startDirectChat = async (targetUserId: string): Promise<string> => {
    if (!currentUser) return '';
    
    // Check if direct chat already exists
    const existing = chats.find(c => !c.isGroup && c.members.includes(currentUser.id) && c.members.includes(targetUserId));
    if (existing) {
      return existing.id;
    }

    const cid = `chat_dm_${Date.now()}`;
    const companion = usersList.find(u => u.id === targetUserId);
    const companionName = companion ? companion.displayName : 'Private Traveler';

    const newChat: Chat = {
      id: cid,
      name: companionName,
      isGroup: false,
      members: [currentUser.id, targetUserId],
      photoURL: companion?.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100',
      lastMessage: 'Direct conversation started.',
      lastMessageSenderId: currentUser.id,
      lastMessageTime: 'Just now'
    };

    setChats(prev => [newChat, ...prev]);

    const seedMsg: ChatMessage = {
      id: `msg_sys_${Date.now()}`,
      chatId: cid,
      senderId: currentUser.id,
      senderName: currentUser.displayName,
      senderPhoto: currentUser.photoURL,
      content: '🗺️ Direct chat initiated. You can now coordinate, plan and travel together!',
      type: 'text',
      reactions: [],
      readBy: [currentUser.id],
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, seedMsg]);

    if (isFirebaseActive && db) {
      try {
        await setDoc(doc(db, 'chats', cid), newChat);
        await setDoc(doc(db, 'messages', seedMsg.id), seedMsg);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `chats/${cid}`);
      }
    }

    return cid;
  };

  const markNotificationRead = (nId: string) => {
    setNotifications(prev => prev.map(n => n.id === nId ? { ...n, read: true } : n));
  };

  const updateTripMemberSettings = async (tripId: string, visibleMembers: string[], membersHidden?: boolean) => {
    if (!currentUser?.id) return;
    const settingId = `${tripId}_${currentUser.id}`;
    const uniqueIds = Array.from(new Set(visibleMembers));

    const existing = tripMemberSettings.find(s => s.id === settingId);

    const settingDoc: TripMemberSetting = {
      id: settingId,
      tripId,
      userId: currentUser.id,
      visibleMembers: uniqueIds,
      membersHidden: membersHidden !== undefined ? membersHidden : (existing ? existing.membersHidden : false)
    };

    if (isFirebaseActive && db) {
      try {
        await setDoc(doc(db, 'tripMemberSettings', settingId), cleanUndefined(settingDoc));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `tripMemberSettings/${settingId}`);
      }
    } else {
      setTripMemberSettings(prev => {
        const idx = prev.findIndex(s => s.id === settingId);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = settingDoc;
          return updated;
        } else {
          return [...prev, settingDoc];
        }
      });
    }
  };

  return (
    <StateContext.Provider value={{
      currentUser,
      usersList,
      trips,
      tripEvents,
      tripExpenses,
      tripNotes,
      chats,
      messages,
      notifications,
      achievements: ALL_ACHIEVEMENTS,
      userLocation,
      friendsLocations,
      activeTripId,
      activeChatId,
      activePage,
      isFirebaseActive,
      isSyncing,
      tripMemberSettings,
      updateTripMemberSettings,
      savedMarkers,
      friendRequests,
      mapPrefill,
      
      setActiveTripId,
      setActiveChatId,
      setUserLocation,
      setActivePage,
      setMapPrefill,

      loginWithEmail,
      signupWithEmail,
      loginWithPhoneOTP,
      signInWithGoogle,
      sendForgotPasswordEmail,
      updateProfile,
      signOutUser,
      checkUsernameUnique,

      sendFriendRequest,
      acceptFriendRequest,
      declineFriendRequest,
      followToggle,
      getFriendRequests,

      createTripItem,
      updateTrip,
      deleteTrip,
      restoreTrip,
      completeTripItem,

      addEventToTrip,
      updateEvent,
      deleteEvent,
      restoreEvent,

      addExpenseToTrip,
      updateExpense,
      removeExpenseFromTrip,
      deleteExpense,
      restoreExpense,

      addNoteToTrip,
      updateNote,
      toggleCheckItemInNote,
      deleteNote,
      restoreNote,

      createSavedMarker,
      updateSavedMarker,
      deleteSavedMarker,
      restoreSavedMarker,

      sendChatMessage,
      addReactionToMessage,
      markChatAsRead,
      createGroupChatRoom,
      startDirectChat,
      updateGroupDetails,
      leaveGroupChat,

      markNotificationRead,
      respondToTripInvite
    }}>
      {children}
    </StateContext.Provider>
  );
};

export const useAppState = () => {
  const context = useContext(StateContext);
  if (!context) {
    throw new Error('useAppState must be used within StateProvider');
  }
  return context;
};
