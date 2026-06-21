import React, { useState, useRef, useEffect } from 'react';
import { useAppState } from '../context/StateContext';
import { Chat, ChatMessage, MessageType, UserProfile, FriendRequest } from '../types';
import { 
  Send, Image as ImageIcon, MapPin, Mic, Smile, Users, User, ArrowLeft, 
  Check, CheckCheck, Play, Pause, Volume2, PlusCircle, Compass,
  Search, Lock, Globe, MessageSquare, Plus, CheckSquare, XCircle, Settings,
  LogOut, Shield, Info, MoreVertical, Trash2, Camera
} from 'lucide-react';
import { InstagramProfileView } from './InstagramProfileView';

const REACTION_PRESETS = ['❤️', '👍', '🔥', '😆', '👏', '😮'];

// Preset scenery options for WhatsApp step 3 Group Avatar choice
const TRAVEL_AVATARS = [
  { url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=150&h=150&fit=crop', name: 'Swiss Alps' },
  { url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=150&h=150&fit=crop', name: 'Sunny Beach' },
  { url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=150&h=150&fit=crop', name: 'Green Hills' },
  { url: 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?w=150&h=150&fit=crop', name: 'Campfire' }
];

export const ChatsView: React.FC = () => {
  const { 
    currentUser, chats, messages, usersList, sendChatMessage, 
    addReactionToMessage, markChatAsRead, createGroupChatRoom, userLocation,
    friendRequests, followToggle, startDirectChat, updateProfile,
    activeChatId, setActiveChatId, updateGroupDetails, leaveGroupChat
  } = useAppState();

  const [inputText, setInputText] = useState('');
  
  // Contacts Sidebar navigation layout controller
  // 'chats' | 'new_chat' | 'new_group_s1' | 'new_group_s2' | 'new_group_s3' | 'new_group_s4'
  const [sidebarPanel, setSidebarPanel] = useState<'chats' | 'new_chat' | 'new_group_s1' | 'new_group_s2' | 'new_group_s3' | 'new_group_s4'>('chats');

  // WhatsApp filter chips
  const [filterChip, setFilterChip] = useState<'all' | 'groups' | 'unread'>('all');

  // New Chat Search fields
  const [contactsQuery, setContactsQuery] = useState('');
  const [showContactsSuggestions, setShowContactsSuggestions] = useState(false);

  // Group creation wizard progress state
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupPhoto, setNewGroupPhoto] = useState(TRAVEL_AVATARS[0].url);
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);
  const [customPhotoInput, setCustomPhotoInput] = useState('');

  // Dropdown / Popovers
  const [showImagePresets, setShowImagePresets] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  // Group Details display
  const [showGroupSettings, setShowGroupSettings] = useState(false);
  const [isConfirmingLeave, setIsConfirmingLeave] = useState(false);
  
  // Instagram profile popup drilldown
  const [selectedExplorerProfile, setSelectedExplorerProfile] = useState<UserProfile | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Active Room Calculations
  const activeChat = chats.find(c => c.id === activeChatId);
  const threadMessages = messages.filter(m => m.chatId === activeChatId);

  // Mark messages in active chat as read
  useEffect(() => {
    if (activeChatId) {
      markChatAsRead(activeChatId);
    }
  }, [activeChatId, threadMessages.length]);

  // Bottom scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length, activeChatId]);

  // Audio simulation ticker
  useEffect(() => {
    let t: any;
    if (isRecording) {
      t = setInterval(() => {
        setRecordingSeconds(prev => prev + 1);
      }, 1000);
    } else {
      setRecordingSeconds(0);
    }
    return () => clearInterval(t);
  }, [isRecording]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeChatId) return;

    sendChatMessage(activeChatId, 'text', inputText.trim());
    setInputText('');
  };

  const handleShareLocation = () => {
    if (!activeChatId) return;
    const locCoords = userLocation || { lat: 46.6863, lng: 7.8632 };
    sendChatMessage(
      activeChatId, 
      'location', 
      'Shared a Live Map Location Card 📍', 
      { lat: locCoords.lat, lng: locCoords.lng, label: 'Current GPS Coordinates' }
    );
  };

  const handleShareImage = (url: string) => {
    if (!activeChatId) return;
    sendChatMessage(activeChatId, 'image', url);
    setShowImagePresets(false);
  };

  const handleTriggerVoiceRecord = () => {
    if (!activeChatId) return;
    if (!isRecording) {
      setIsRecording(true);
    } else {
      setIsRecording(false);
      sendChatMessage(
        activeChatId, 
        'voice', 
        `Voice Note length ${recordingSeconds}s 🎤`, 
        { duration: recordingSeconds }
      );
      setShowVoiceRecorder(false);
    }
  };

  // WhatsApp-style Wizard creation triggers
  const handleCompleteGroupBirth = () => {
    if (!newGroupName.trim() || selectedGroupMembers.length === 0) return;
    
    const finalPhoto = customPhotoInput.trim() || newGroupPhoto;
    const cid = createGroupChatRoom(newGroupName, selectedGroupMembers, finalPhoto);
    if (cid) {
      setActiveChatId(cid);
    }
    
    // Reset state & exit wizard
    setNewGroupName('');
    setSelectedGroupMembers([]);
    setCustomPhotoInput('');
    setSidebarPanel('chats');
  };

  // Helper messaging allowance rules check
  const checkCanMessage = (targetUser: UserProfile) => {
    if (!currentUser) return false;
    
    const iFollowThem = currentUser.following.includes(targetUser.id);
    const theyFollowMe = userListIncludesFollower(targetUser, currentUser.id);
    
    const isMutual = iFollowThem && theyFollowMe;
    const isAnyFollow = iFollowThem || theyFollowMe;
    
    if (currentUser.requireMutualFollow || targetUser.requireMutualFollow) {
      return isMutual;
    }
    return isAnyFollow;
  };

  const userListIncludesFollower = (target: UserProfile, searchId: string) => {
    return target.followers.includes(searchId);
  };

  // Follow utility toggles
  const handleFollowToggle = (uid: string) => {
    followToggle(uid);
  };

  // Start DM from New Chat selection
  const handleInitiateChatWith = async (targetUser: UserProfile) => {
    if (!checkCanMessage(targetUser)) {
      alert(`Cannot send message because messaging preferences require a follow relationship! Follow them first or adjust Mutual Follow Rules.`);
      return;
    }

    const cid = await startDirectChat(targetUser.id);
    if (cid) {
      setActiveChatId(cid);
    }
    setSidebarPanel('chats');
  };

  // Active Chats filtered list computed
  const displayedRooms = chats.filter(room => {
    // 1. WhatsApp Filter Chip Rules
    if (filterChip === 'groups' && !room.isGroup) return false;
    if (filterChip === 'unread') {
      const roomMsgs = messages.filter(m => m.chatId === room.id);
      const isUnread = roomMsgs.some(m => !m.readBy.includes(currentUser?.id || ''));
      if (!isUnread) return false;
    }

    return true;
  });

  // Contacts search computation
  const filteredSearchUsers = contactsQuery.trim() === ''
    ? []
    : usersList.filter(u => {
        if (u.id === currentUser?.id) return false;
        return (
          u.username.toLowerCase().includes(contactsQuery.toLowerCase()) ||
          u.displayName.toLowerCase().includes(contactsQuery.toLowerCase())
        );
      });

  // Get unread count for raw chats
  const getRoomUnreadCount = (chatId: string) => {
    const roomMsgs = messages.filter(m => m.chatId === chatId);
    return roomMsgs.filter(m => {
      // Unread count belongs ONLY to the receiver (and not the sender)
      if (m.senderId === currentUser?.id) return false;
      return !m.readBy.includes(currentUser?.id || '');
    }).length;
  };

  // Group Details settings computations
  const currentIsAdminOfGroup = activeChat?.adminIds?.includes(currentUser?.id || '') || activeChat?.creatorId === currentUser?.id;

  const handleApplyAddMember = (mId: string) => {
    if (!activeChat) return;
    const nextMembers = Array.from(new Set([...activeChat.members, mId]));
    updateGroupDetails(activeChat.id, { members: nextMembers });
  };

  const handleApplyRemoveMember = (mId: string) => {
    if (!activeChat) return;
    const nextMembers = activeChat.members.filter(id => id !== mId);
    let nextAdmins = activeChat.adminIds ? activeChat.adminIds.filter(id => id !== mId) : [];
    updateGroupDetails(activeChat.id, { 
      members: nextMembers,
      adminIds: nextAdmins
    });
  };

  const handleApplyLeaveGroup = () => {
    if (!activeChat) return;
    if (isConfirmingLeave) {
      leaveGroupChat(activeChat.id);
      setActiveChatId(null);
      setShowGroupSettings(false);
      setIsConfirmingLeave(false);
    } else {
      setIsConfirmingLeave(true);
      // Auto-reset after 4 seconds
      setTimeout(() => {
        setIsConfirmingLeave(false);
      }, 4000);
    }
  };

  return (
    <div id="chats-and-channels-root" className="h-full bg-[#050505] font-sans text-slate-100 flex overflow-hidden w-full select-none relative">
      
      {/* -------------------- LEFT CONTACTS & WIZARDS SIDEBAR -------------------- */}
      <div className={`w-full md:w-85 flex-shrink-0 border-r border-white/5 bg-[#050505] flex flex-col relative h-full ${activeChatId ? 'hidden md:flex' : 'flex'}`}>
        
        {/* PANEL: DEFAULT CHATS LIST */}
        {sidebarPanel === 'chats' && (
          <div className="flex flex-col h-full">
            {/* Header with WhatsApp Style buttons */}
            <div className="p-4 md:p-6 border-b border-white/5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black text-white m-0">Chats</h2>
                  <span className="text-[9px] text-[#555] font-bold uppercase tracking-widest font-mono select-none">Existing Channels Only</span>
                </div>

                {/* Top Right Action buttons */}
                <div className="flex items-center space-x-1.5">
                  <button
                    id="btn-trigger-new-chat"
                    onClick={() => {
                      setContactsQuery('');
                      setSidebarPanel('new_chat');
                    }}
                    className="flex items-center space-x-1 bg-orange-500 hover:bg-orange-400 text-slate-950 font-black uppercase text-[10px] tracking-wider px-3 py-2 rounded-xl transition-all cursor-pointer"
                    title="Find user and start a conversation"
                  >
                    <Plus className="h-3 w-3 shrink-0" />
                    <span>Chat</span>
                  </button>

                  <button
                    id="btn-trigger-new-group"
                    onClick={() => {
                      setSelectedGroupMembers([]);
                      setSidebarPanel('new_group_s1');
                    }}
                    className="flex items-center space-x-1 bg-slate-900 border border-white/10 hover:bg-slate-800 text-slate-200 font-extrabold uppercase text-[10px] tracking-wider px-3 py-2 rounded-xl transition-colors cursor-pointer"
                    title="Setup collaborative group room"
                  >
                    <Users className="h-3 w-3 shrink-0" />
                    <span>Group</span>
                  </button>
                </div>
              </div>

              {/* Messaging Rules Settings Block */}
              {currentUser && (
                <div className="p-3 rounded-2xl bg-slate-900/20 border border-white/5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-[11px] font-black text-rose-400 leading-tight flex items-center space-x-1">
                        <Shield className="h-3.5 w-3.5 shrink-0" />
                        <span>Require Mutual Follow</span>
                      </h4>
                      <p className="text-[9px] text-slate-500 leading-none mt-1">Checked blocks random DMs</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={!!currentUser.requireMutualFollow}
                        onChange={() => {
                          updateProfile({ requireMutualFollow: !currentUser.requireMutualFollow });
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-slate-400 after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-orange-500 peer-checked:after:bg-black"></div>
                    </label>
                  </div>
                </div>
              )}

              {/* WhatsApp Filters chips */}
              <div className="flex space-x-1.5 overflow-x-auto select-none pt-1">
                <button
                  onClick={() => setFilterChip('all')}
                  className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all font-mono ${filterChip === 'all' ? 'bg-orange-500 text-slate-950 px-4' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
                >
                  All
                </button>
                <button
                  onClick={() => setFilterChip('groups')}
                  className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all font-mono ${filterChip === 'groups' ? 'bg-orange-500 text-slate-950 px-4' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
                >
                  Groups
                </button>
                <button
                  onClick={() => setFilterChip('unread')}
                  className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all font-mono ${filterChip === 'unread' ? 'bg-orange-500 text-slate-950 px-4' : 'bg-slate-900 text-slate-400 hover:text-white'}`}
                >
                  Unread
                </button>
              </div>
            </div>

            {/* Channels Scroll feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {displayedRooms.length === 0 ? (
                <div className="text-center py-12 text-slate-600 flex flex-col items-center justify-center p-4">
                  <MessageSquare className="h-8 w-8 text-slate-700 mb-2" />
                  <p className="text-xs font-semibold">No active channels listed.</p>
                  <p className="text-[10px] text-slate-500 mt-1 max-w-[180px]">DMs & Groups started by you will appear here instantly.</p>
                </div>
              ) : (
                displayedRooms.map(room => {
                  const isSelected = activeChatId === room.id;
                  const unreadCount = getRoomUnreadCount(room.id);
                  
                  let photo = room.photoURL;
                  let displayName = room.name;
                  if (!room.isGroup && currentUser) {
                    const compId = room.members.find(id => id !== currentUser.id);
                    const compUser = usersList.find(x => x.id === compId);
                    if (compUser) {
                      photo = compUser.photoURL;
                      displayName = compUser.displayName;
                    }
                  }

                  return (
                    <div
                      key={room.id}
                      onClick={() => setActiveChatId(room.id)}
                      className={`flex items-center space-x-3 rounded-2xl p-3 cursor-pointer transition-all border ${
                        isSelected 
                          ? 'bg-orange-500/10 border-orange-500/20' 
                          : 'bg-slate-900/10 border-transparent hover:bg-slate-900/30'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <img 
                          src={photo || 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?w=100&h=100'} 
                          className="h-11 w-11 rounded-full object-cover border border-white/5" 
                          alt={displayName}
                        />
                        {room.tripId && (
                          <span className="absolute -bottom-1 -right-1 h-5 w-5 bg-slate-900 rounded-full flex items-center justify-center text-[10px] border border-orange-500/30">
                            🗺️
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-extrabold text-xs text-white truncate leading-tight">{displayName}</h4>
                          <span className="text-[9px] text-slate-500 font-mono shrink-0">{room.lastMessageTime || 'Just now'}</span>
                        </div>
                        <div className="flex items-center justify-between mt-1 gap-2">
                          <p className="text-[11px] text-slate-400 truncate leading-none flex-1">
                            {room.lastMessage || 'Active travel discussions.'}
                          </p>
                          {unreadCount > 0 && (
                            <span className="h-5 min-w-5 px-1.5 rounded-full bg-orange-500 text-slate-950 font-black text-[9px] flex items-center justify-center font-mono shrink-0 leading-none">
                              {unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* PANEL: NEW CHAT (WHATSAPP STYLE SEARCH & FOLLOW CONTROLLERS) */}
        {sidebarPanel === 'new_chat' && (
          <div className="flex flex-col h-full bg-[#050505]">
            <div className="p-4 border-b border-white/5 flex items-center space-x-3.5 bg-slate-900/10">
              <button 
                onClick={() => setSidebarPanel('chats')}
                className="p-1 px-1.5 rounded-xl border border-white/10 hover:bg-slate-900 text-slate-400 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h3 className="text-sm font-black text-white m-0">New Chat</h3>
                <p className="text-[9px] text-[#555] font-bold uppercase tracking-wider leading-none">Search user tags</p>
              </div>
            </div>

            {/* Search inputs */}
            <div className="p-4 space-y-3 border-b border-white/5">
              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search by username or display name..."
                  className="w-full rounded-xl border border-white/10 bg-[#0a0a0a] pl-9.5 pr-4 py-2 text-xs text-white placeholder-slate-650 outline-none focus:border-orange-500"
                  value={contactsQuery}
                  onFocus={() => setShowContactsSuggestions(true)}
                  onBlur={() => {
                    setTimeout(() => setShowContactsSuggestions(false), 200);
                  }}
                  onChange={e => {
                    setContactsQuery(e.target.value);
                    setShowContactsSuggestions(true);
                  }}
                />

                {showContactsSuggestions && contactsQuery.trim().length > 0 && filteredSearchUsers.length > 0 && (
                  <div className="absolute left-0 right-0 z-50 mt-2 rounded-2xl border border-white/10 bg-[#0f0f0f]/95 backdrop-blur-xl shadow-2xl overflow-hidden py-1 divide-y divide-white/5 max-h-60 overflow-y-auto">
                    <div className="px-4 py-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-black/20 font-mono">
                      Related Names
                    </div>
                    {filteredSearchUsers.slice(0, 5).map(buddy => (
                      <button
                        key={buddy.id}
                        type="button"
                        onMouseDown={() => {
                          setContactsQuery(buddy.displayName);
                          setShowContactsSuggestions(false);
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
            </div>

            {/* Contacts list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {contactsQuery.trim() === '' ? (
                <div className="text-center py-8 text-slate-600 font-mono text-[9px] uppercase tracking-widest">
                  Type user keywords to query traveler catalogs.
                </div>
              ) : filteredSearchUsers.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs italic">
                  No travelers matching query.
                </div>
              ) : (
                filteredSearchUsers.map(user => {
                  const iFollowThem = currentUser?.following.includes(user.id);
                  return (
                    <div 
                      key={user.id}
                      className="p-3 rounded-2xl bg-slate-900/20 border border-white/5 space-y-3"
                    >
                      <div className="flex items-center space-x-3">
                        <img 
                          src={user.photoURL} 
                          className="h-9 w-9 rounded-full object-cover border border-white/5" 
                          alt="Avatar"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-xs text-white truncate leading-none">{user.displayName}</h4>
                          <p className="text-[9.5px] text-orange-400 font-mono mt-1">@{user.username}</p>
                        </div>
                      </div>

                      {/* Action buttons list */}
                      <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-white/5 text-[9.5px]">
                        
                        {/* FOLLOW BUTTON: Only if not already following */}
                        {!iFollowThem ? (
                          <button
                            onClick={() => handleFollowToggle(user.id)}
                            className="py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 font-black uppercase tracking-wider"
                          >
                            Follow
                          </button>
                        ) : (
                          <span className="py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold block text-center leading-normal">
                            Following
                          </span>
                        )}

                        <button
                          onClick={() => handleInitiateChatWith(user)}
                          className="py-1.5 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-slate-200 font-bold uppercase"
                        >
                          Message
                        </button>

                        <button
                          onClick={() => setSelectedExplorerProfile(user)}
                          className="py-1.5 rounded-lg bg-slate-950 text-slate-400 hover:text-white font-bold uppercase"
                        >
                          Profile
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* GROUP WIZARD STEP 1: SELECT MEMBERS */}
        {sidebarPanel === 'new_group_s1' && (
          <div className="flex flex-col h-full bg-[#050505]">
            <div className="p-4 border-b border-white/5 bg-slate-900/10 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <button 
                  onClick={() => setSidebarPanel('chats')}
                  className="p-1 px-1.5 rounded-xl border border-white/10 hover:bg-slate-900 text-slate-400"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div>
                  <h3 className="text-xs font-black uppercase text-orange-400 tracking-wider">Group: Step 1</h3>
                  <p className="text-[10px] text-white font-bold">Choose Group Members</p>
                </div>
              </div>

              <button
                disabled={selectedGroupMembers.length === 0}
                onClick={() => setSidebarPanel('new_group_s2')}
                className="px-3.5 py-1.5 rounded-xl bg-orange-500 disabled:opacity-40 text-slate-950 text-[10px] font-black uppercase tracking-wider"
              >
                Next
              </button>
            </div>

            {/* List eligible followed members with checkboxes */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              <label className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block mb-2">Companions you Follow</label>
              
              {usersList.filter(u => u.id !== currentUser?.id && currentUser?.following.includes(u.id)).length === 0 ? (
                <div className="text-center py-8 text-slate-500 italic text-xs">
                  Follow some guides first to include them in groups!
                </div>
              ) : (
                usersList
                  .filter(u => u.id !== currentUser?.id && currentUser?.following.includes(u.id))
                  .map(user => {
                    const active = selectedGroupMembers.includes(user.id);
                    return (
                      <div
                        key={user.id}
                        onClick={() => {
                          setSelectedGroupMembers(prev => 
                            active ? prev.filter(id => id !== user.id) : [...prev, user.id]
                          );
                        }}
                        className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all ${active ? 'bg-orange-500/10 border-orange-500/25' : 'bg-slate-900/10 border-transparent hover:bg-slate-900/30'}`}
                      >
                        <div className="flex items-center space-x-3">
                          <img src={user.photoURL} className="h-8 w-8 rounded-full object-cover" />
                          <div>
                            <h4 className="font-bold text-xs text-white leading-tight">{user.displayName}</h4>
                            <p className="text-[9.5px] text-slate-505 font-mono">@{user.username}</p>
                          </div>
                        </div>

                        <div className={`h-4.5 w-4.5 rounded-lg border flex items-center justify-center shrink-0 ${active ? 'bg-orange-500 border-orange-500' : 'border-slate-750'}`}>
                          {active && <Check className="h-3 w-3 text-slate-950" />}
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        )}

        {/* GROUP WIZARD STEP 2: ENTER GROUP NAME */}
        {sidebarPanel === 'new_group_s2' && (
          <div className="flex flex-col h-full bg-[#050505] p-5 space-y-5">
            <div className="flex items-center space-x-3 border-b border-white/5 pb-4">
              <button 
                onClick={() => setSidebarPanel('new_group_s1')}
                className="p-1 px-1.5 rounded-xl border border-white/10 text-slate-400"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h3 className="text-xs font-black uppercase text-orange-400 tracking-wider">Group: Step 2</h3>
                <p className="text-xs text-white font-extrabold">Name your expedition channel</p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Group Chat Title</label>
              <input
                type="text"
                required
                placeholder="Swiss Ridge Refills, Interlaken pass... etc."
                className="w-full rounded-xl border border-white/10 bg-[#0a0a0a] px-4 py-3 text-xs text-white focus:border-orange-500 outline-none"
                value={newGroupName}
                onChange={e => setNewGroupName(e.target.value)}
              />
            </div>

            <button
              disabled={!newGroupName.trim()}
              onClick={() => setSidebarPanel('new_group_s3')}
              className="w-full py-3 rounded-xl bg-orange-500 disabled:opacity-40 text-slate-950 text-xs font-black uppercase tracking-wider mt-auto cursor-pointer"
            >
              Continue to avatar selection
            </button>
          </div>
        )}

        {/* GROUP WIZARD STEP 3: CHOOSE GROUP PHOTO */}
        {sidebarPanel === 'new_group_s3' && (
          <div className="flex flex-col h-full bg-[#050505] p-5 space-y-5">
            <div className="flex items-center space-x-3 border-b border-white/5 pb-4">
              <button 
                onClick={() => setSidebarPanel('new_group_s2')}
                className="p-1 px-1.5 rounded-xl border border-white/10 text-slate-400"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h3 className="text-xs font-black uppercase text-orange-400 tracking-wider">Group: Step 3</h3>
                <p className="text-xs text-white font-extrabold">Assign channel cover photo</p>
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Option A: Scenery Presets</label>
              <div className="grid grid-cols-4 gap-2.5">
                {TRAVEL_AVATARS.map((preset, pi) => {
                  const active = newGroupPhoto === preset.url && !customPhotoInput;
                  return (
                    <div 
                      key={pi}
                      onClick={() => {
                        setNewGroupPhoto(preset.url);
                        setCustomPhotoInput('');
                      }}
                      className={`relative cursor-pointer h-14 rounded-xl overflow-hidden border transition-all ${active ? 'border-orange-500 scale-103 shadow-lg shadow-orange-500/10' : 'border-transparent'}`}
                    >
                      <img src={preset.url} className="h-full w-full object-cover" alt="Preset choice" />
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Option B: Custom Image URL</label>
                <input
                  type="text"
                  placeholder="Paste direct HTTPS photographic image link..."
                  className="w-full rounded-xl border border-white/10 bg-[#0a0a0a] px-4 py-2.5 text-xs text-white focus:border-orange-500 outline-none"
                  value={customPhotoInput}
                  onChange={e => setCustomPhotoInput(e.target.value)}
                />
              </div>
            </div>

            <button
              onClick={() => setSidebarPanel('new_group_s4')}
              className="w-full py-3 rounded-xl bg-orange-500 text-slate-950 text-xs font-black uppercase tracking-wider mt-auto cursor-pointer"
            >
              Examine setup brief
            </button>
          </div>
        )}

        {/* GROUP WIZARD STEP 4: REVIEW & CREATE */}
        {sidebarPanel === 'new_group_s4' && (
          <div className="flex flex-col h-full bg-[#050505] p-5 space-y-6">
            <div className="flex items-center space-x-3 border-b border-white/5 pb-4">
              <button 
                onClick={() => setSidebarPanel('new_group_s3')}
                className="p-1 px-1.5 rounded-xl border border-white/10 text-slate-400"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h3 className="text-xs font-black uppercase text-orange-400 tracking-wider">Group: Step 4</h3>
                <p className="text-xs text-white font-extrabold font-sans">Verification Briefing</p>
              </div>
            </div>

            <div className="space-y-4 text-center">
              <img 
                src={customPhotoInput.trim() || newGroupPhoto} 
                className="h-24 w-24 rounded-full object-cover mx-auto border-2 border-orange-500/40 shadow-xl bg-slate-900" 
                alt="Channel cover preview"
              />
              <div>
                <h4 className="text-base font-black text-white leading-normal">{newGroupName}</h4>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">COLLABORATIVE ROAD TRIP CHAT ROOM</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900/40 border border-white/5 text-left text-xs text-slate-400 space-y-1">
                <span className="block text-[9px] uppercase tracking-widest font-bold text-slate-500">Group Members ({selectedGroupMembers.length + 1})</span>
                <p className="italic">You (Group Admin) + {selectedGroupMembers.length} connected traveler companions.</p>
              </div>
            </div>

            <button
              onClick={handleCompleteGroupBirth}
              className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg shadow-orange-500/10 cursor-pointer"
            >
              Launch Collaborative Group Room
            </button>
          </div>
        )}

      </div>

      {/* -------------------- RIGHT ACTIVE CONVERSATION MESSAGES CANVAS -------------------- */}
      <div className={`flex-1 flex flex-col bg-[#050505] relative ${activeChatId ? 'flex' : 'hidden md:flex'}`}>
        {!activeChat ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-slate-500 p-4">
            <Volume2 className="h-8 w-8 text-slate-700 mb-2 animate-bounce" />
            <h3 className="font-extrabold text-sm text-slate-405">Zero threads engaged</h3>
            <p className="text-[10px] text-slate-500 mt-1 max-w-[200px]">Select any companion thread or configure groups to engage live GPS-sharing chat.</p>
          </div>
        ) : (
          <div className="h-full flex flex-col relative justify-between overflow-hidden">
            
            {/* active thread header */}
            <div className="p-4 md:px-6 md:py-4 border-b border-white/5 bg-slate-900/30 flex items-center justify-between backdrop-blur-md shrink-0">
              <div className="flex items-center space-x-3.5 min-w-0">
                <button
                  onClick={() => setActiveChatId(null)}
                  className="md:hidden rounded-lg p-2 hover:bg-slate-900 text-slate-400 hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                
                {/* Resolve photo */}
                {(() => {
                  let photo = activeChat.photoURL;
                  if (!activeChat.isGroup && currentUser) {
                    const compId = activeChat.members.find(id => id !== currentUser.id);
                    const compUser = usersList.find(x => x.id === compId);
                    if (compUser) photo = compUser.photoURL;
                  }
                  return (
                    <img 
                      src={photo || 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?w=100'} 
                      className="h-10 w-10 rounded-full object-cover border border-white/5 shrink-0" 
                      alt="Avatar"
                    />
                  );
                })()}

                <div className="min-w-0">
                  <h3 className="text-sm font-black text-white truncate leading-tight">{activeChat.name}</h3>
                  <span className="inline-flex items-center space-x-1 mt-0.5 text-[8.5px] text-orange-400 font-bold uppercase tracking-widest bg-orange-500/10 px-1.5 py-0.5 rounded border border-orange-500/10 scale-95 origin-left leading-none">
                    <span className="h-1 w-1 rounded-full bg-orange-400 animate-pulse"></span>
                    <span>ONLINE CHAT STREAM</span>
                  </span>
                </div>
              </div>

              {/* Group Settings / Info clicker */}
              <div className="flex items-center space-x-1 shrink-0">
                {activeChat.isGroup && (
                  <button
                    onClick={() => setShowGroupSettings(!showGroupSettings)}
                    className={`rounded-xl border p-2.5 transition-colors cursor-pointer ${showGroupSettings ? 'bg-orange-500 text-slate-950 border-orange-500/20' : 'bg-slate-900/60 text-slate-350 border-white/10 hover:text-white'}`}
                    title="Engage Group configuration details"
                  >
                    <Info className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Conversation list area */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-slate-950/15 min-h-0">
              {threadMessages.length === 0 ? (
                <div className="text-center text-xs text-slate-600 py-12">⛺ Plan roadmaps or check-ins here!</div>
              ) : (
                threadMessages.map(msg => {
                  const isSelf = msg.senderId === currentUser?.id;
                  return (
                    <div 
                      key={msg.id} 
                      className={`flex flex-col max-w-[280px] sm:max-w-xs ${isSelf ? 'ml-auto items-end animate-fade-in' : 'mr-auto items-start'}`}
                    >
                      {/* Show publisher tag if group */}
                      {!isSelf && activeChat.isGroup && (
                        <span className="text-[9px] text-[#555] font-black uppercase tracking-wider mb-1 px-1">{msg.senderName}</span>
                      )}

                      <div className={`group relative rounded-2xl p-3.5 border transition-all ${isSelf ? 'bg-orange-500 text-slate-950 border-orange-500/20 shadow-md shadow-orange-500/5 rounded-tr-none' : 'bg-slate-900 text-slate-100 border-white/5 rounded-tl-none'}`}>
                        
                        {/* Type Text */}
                        {msg.type === 'text' && (
                          <p className="text-xs leading-relaxed font-sans font-semibold whitespace-pre-wrap">{msg.content}</p>
                        )}

                        {/* Image type */}
                        {msg.type === 'image' && (
                          <div className="rounded-lg overflow-hidden border border-black/10">
                            <a href={msg.content} referrerPolicy="no-referrer" target="_blank" rel="noopener noreferrer">
                              <img src={msg.content} className="max-w-[200px] max-h-[200px] object-cover hover:opacity-90 rounded-lg bg-slate-950" alt="Snaps shared" />
                            </a>
                            <span className="block mt-1 text-[8.5px] opacity-75 font-mono text-center">Tap image to maximize</span>
                          </div>
                        )}

                        {/* Location map geocard */}
                        {msg.type === 'location' && msg.payload && (
                          <div className="rounded-xl bg-slate-960 border border-white/10 p-3.5 flex flex-col space-y-2.5 max-w-[200px] select-none">
                            <div className="flex items-start space-x-2">
                              <div className="rounded-lg bg-orange-500/10 p-1.5 text-orange-400">
                                <Compass className="h-4 w-4" />
                              </div>
                              <div>
                                <span className="block text-[8px] font-mono text-orange-400 uppercase font-black tracking-widest">MAP GEOCARD</span>
                                <h5 className="font-bold text-[10.5px] text-white truncate leading-tight">{msg.payload.label || 'Waypoint Coords'}</h5>
                              </div>
                            </div>
                            <span className="block text-[10px] font-mono text-slate-500">[{msg.payload.lat.toFixed(4)}, {msg.payload.lng.toFixed(4)}]</span>
                          </div>
                        )}

                        {/* Voice note message */}
                        {msg.type === 'voice' && (
                          <div className="flex items-center space-x-3 text-xs w-[180px] py-1 select-none">
                            <button className="h-7 w-7 rounded-full bg-slate-950 border border-white/10 flex items-center justify-center text-white shrink-0">
                              <Play className="h-3.5 w-3.5 fill-white shrink-0" />
                            </button>
                            <div className="flex-1 flex flex-col min-w-0">
                              <div className="flex items-end justify-center space-x-0.5 h-3.5 mb-1 text-[#555]">
                                <div className="h-2 w-0.5 bg-current rounded"></div>
                                <div className="h-3 w-0.5 bg-current rounded animate-pulse"></div>
                                <div className="h-1.5 w-0.5 bg-current rounded"></div>
                                <div className="h-4 w-0.5 bg-current rounded animate-pulse"></div>
                                <div className="h-2.5 w-0.5 bg-current rounded"></div>
                              </div>
                              <span className="text-[8.5px] font-mono opacity-85">Playback ({msg.payload?.duration || 4}s)</span>
                            </div>
                          </div>
                        )}

                        {/* Reactions wrapper */}
                        {msg.reactions.length > 0 && (
                          <div className="absolute -bottom-2 right-2 flex items-center space-x-0.5 rounded-full bg-slate-900 border border-white/10 px-1.5 py-0.5 text-xs shadow-md">
                            {msg.reactions.map((r, ri) => (
                              <span key={ri} title={`${r.userId} reacted`} className="scale-90">{r.emoji}</span>
                            ))}
                          </div>
                        )}

                        {/* Microreaction shortcut bar */}
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 h-8 translate-x-full opacity-0 group-hover:opacity-100 flex items-center space-x-0.5 px-1.5 py-0.5 rounded-lg bg-slate-950/95 border border-white/15 backdrop-blur-sm z-30 pointer-events-none group-hover:pointer-events-auto transition-all">
                          {REACTION_PRESETS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => addReactionToMessage(msg.id, emoji)}
                              className="text-xs hover:scale-120 hover:rotate-6 active:scale-90 transition-all font-sans cursor-pointer"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Tick Receipts */}
                      <div className="flex items-center space-x-1 py-1 px-1 text-[9px] text-slate-500 font-mono select-none">
                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {isSelf && (
                          <span className="text-orange-400">
                            {msg.readBy.length > 1 ? (
                              <CheckCheck className="h-3.5 w-3.5" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Accessory attachments dropdowns & Form area */}
            <div className="p-4 border-t border-white/10 bg-slate-900/30 backdrop-blur-md shrink-0">
              {showImagePresets && (
                <div className="mb-3.5 p-3 rounded-2xl border border-white/5 bg-slate-950/90 backdrop-blur-xl animate-fade-in">
                  <h5 className="text-[10px] font-black uppercase text-orange-400 tracking-wider mb-2 font-mono">Select scenic imagery cards</h5>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=400', name: 'Alps Pass' },
                      { url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400', name: 'Beachfront' },
                      { url: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=400', name: 'Forest Road' },
                      { url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=400', name: 'Camp Peaks' }
                    ].map((img, idx) => (
                      <div 
                        key={idx}
                        onClick={() => handleShareImage(img.url)}
                        className="relative cursor-pointer h-14 rounded-xl overflow-hidden border border-white/5 hover:border-orange-500 hover:scale-103 transition-all"
                      >
                        <img src={img.url} className="h-full w-full object-cover" alt="Accessory scenic snapshot" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showVoiceRecorder && (
                <div className="mb-3 p-3.5 rounded-2xl border border-white/5 bg-slate-950/95 backdrop-blur-xl flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-3 text-rose-400">
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                    </span>
                    <span className="font-mono font-bold">Voice Recorder: {recordingSeconds}s</span>
                  </div>
                  <button
                    onClick={handleTriggerVoiceRecord}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-[10px] uppercase tracking-wider font-mono cursor-pointer"
                  >
                    {!isRecording ? 'Start mic' : 'Dispatch Wave'}
                  </button>
                </div>
              )}

              {/* Chat Input form */}
              <form onSubmit={handleSendMessage} className="flex items-center space-x-1.5">
                
                <button
                  type="button"
                  onClick={() => setShowImagePresets(!showImagePresets)}
                  className="p-2.5 rounded-xl border border-white/5 bg-slate-955 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title="Share travel image card"
                >
                  <ImageIcon className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleShareLocation}
                  className="p-2.5 rounded-xl border border-white/5 bg-slate-955 text-orange-400 hover:text-orange-300 transition-colors cursor-pointer"
                  title="Forward GPS checkpoint card"
                >
                  <MapPin className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowVoiceRecorder(!showVoiceRecorder);
                    setIsRecording(false);
                  }}
                  className="p-2.5 rounded-xl border border-white/5 bg-slate-955 text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                  title="Publish Mic audio card"
                >
                  <Mic className="h-4 w-4" />
                </button>

                <input
                  type="text"
                  placeholder="Draft roadtrip coordinate detail or instructions..."
                  className="flex-1 min-w-0 rounded-xl border border-white/5 bg-[#0a0a0a] px-4 py-3 text-xs text-white placeholder-slate-650 outline-none focus:border-orange-500/40"
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                />

                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="p-3 bg-orange-500 text-slate-950 font-bold rounded-xl hover:bg-orange-400 disabled:opacity-45 cursor-pointer shrinkage-0"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>

          </div>
        )}

        {/* ACTIVE ROOM SIDEBAR DRAWERS: GROUP SETTINGS PANEL */}
        {activeChat && activeChat.isGroup && showGroupSettings && (
          <div className="absolute inset-y-0 right-0 w-80 bg-slate-950 border-l border-white/10 z-40 flex flex-col p-5 space-y-6 overflow-y-auto animate-slide-in select-none">
            
            <div className="flex items-center justify-between border-b border-white/5 pb-3.5 shrink-0">
              <div className="flex items-center space-x-2">
                <Users className="h-4.5 w-4.5 text-orange-400" />
                <h3 className="font-extrabold text-xs uppercase text-white tracking-wider">Group Settings</h3>
              </div>
              <button 
                onClick={() => setShowGroupSettings(false)}
                className="p-1 px-1.5 text-slate-500 hover:text-white rounded border border-white/5 bg-slate-900"
              >
                Close
              </button>
            </div>

            {/* Profile Brief header section */}
            <div className="text-center space-y-3 p-3.5 rounded-2xl bg-slate-900/40 border border-white/5 relative">
              <img 
                src={activeChat.photoURL || 'https://images.unsplash.com/photo-1539650116574-8efeb43e2750?w=100&h=100'} 
                className="h-16 w-16 rounded-full object-cover mx-auto border border-white/10" 
                alt="Room Avatar"
              />
              <h4 className="font-bold text-sm text-white leading-tight">{activeChat.name}</h4>
              <p className="text-[9px] text-[#555] font-mono leading-none">Creator Admin ID: {activeChat.creatorId?.slice(0, 8) || 'Not log'}</p>
            </div>

            {/* EDIT PARAMETERS: Only if Admin */}
            {currentIsAdminOfGroup ? (
              <div className="space-y-4 pt-2 border-t border-white/5">
                <span className="block text-[10px] uppercase font-black text-orange-400 tracking-widest font-mono">Administration Tools</span>
                
                {/* 1. Change name */}
                <div className="space-y-1.5 text-xs">
                  <label className="text-[9px] uppercase font-bold text-slate-500 block">Change Group Title</label>
                  <input
                    type="text"
                    className="w-full rounded-xl border border-white/10 bg-[#0a0a0a] px-3.5 py-2 text-xs text-white placeholder-slate-600 outline-none focus:border-orange-500/30"
                    placeholder="New channel title name..."
                    defaultValue={activeChat.name}
                    onBlur={(e) => {
                      if (e.target.value.trim() && e.target.value !== activeChat.name) {
                        updateGroupDetails(activeChat.id, { name: e.target.value.trim() });
                      }
                    }}
                  />
                </div>

                {/* 2. Change Cover Photo */}
                <div className="space-y-1.5 text-xs">
                  <label className="text-[9px] uppercase font-bold text-slate-500 block">Change Avatar URL</label>
                  <input
                    type="text"
                    className="w-full rounded-xl border border-white/10 bg-[#0a0a0a] px-3.5 py-2 text-xs text-white placeholder-slate-650 outline-none focus:border-orange-500/30"
                    placeholder="Paste direct HTTPS photo url..."
                    defaultValue={activeChat.photoURL}
                    onBlur={(e) => {
                      if (e.target.value.trim()) {
                        updateGroupDetails(activeChat.id, { photoURL: e.target.value.trim() });
                      }
                    }}
                  />
                </div>

                {/* 3. Add Members from followed guide lines */}
                <div className="space-y-2 border-t border-white/5 pt-4">
                  <label className="text-[9.5px] uppercase font-black text-slate-500 block">Add Members</label>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {usersList
                      .filter(user => currentUser?.following.includes(user.id) && !activeChat.members.includes(user.id))
                      .map(u => (
                        <div key={u.id} className="flex justify-between items-center bg-slate-900/60 p-2 rounded-xl border border-white/5">
                          <span className="text-[11px] truncate">{u.displayName}</span>
                          <button
                            onClick={() => handleApplyAddMember(u.id)}
                            className="p-1 px-2 rounded-lg bg-emerald-500 font-extrabold text-[9px] text-slate-950 uppercase"
                          >
                            Add
                          </button>
                        </div>
                      ))}
                    {usersList.filter(user => currentUser?.following.includes(user.id) && !activeChat.members.includes(user.id)).length === 0 && (
                      <span className="block text-[10px] text-slate-600 italic">No alternative followed friends to invite right now.</span>
                    )}
                  </div>
                </div>

                {/* 4. Remove Members */}
                <div className="space-y-2 border-t border-white/5 pt-4">
                  <label className="text-[9.5px] uppercase font-black text-slate-500 block">Manage Members</label>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {activeChat.members
                      .filter(mId => mId !== currentUser?.id)
                      .map(mId => {
                        const companion = usersList.find(x => x.id === mId);
                        return (
                          <div key={mId} className="flex justify-between items-center bg-slate-900/60 p-2 rounded-xl border border-white/5">
                            <span className="text-[11.5px] truncate">{companion?.displayName || mId.slice(0,6)}</span>
                            <button
                              onClick={() => handleApplyRemoveMember(mId)}
                              className="p-1 px-2 rounded-lg bg-rose-500 text-[9px] font-bold text-white uppercase"
                            >
                              Kick
                            </button>
                          </div>
                        );
                      })}
                  </div>
                </div>

              </div>
            ) : (
              // Non-Admin: view members list
              <div className="space-y-3.5 text-xs pt-1 border-t border-white/5">
                <span className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Participant Members</span>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {activeChat.members.map(mId => {
                    const comp = usersList.find(x => x.id === mId);
                    return (
                      <div key={mId} className="flex items-center space-x-2 bg-slate-90/50 p-2 rounded-xl border border-white/5">
                        <img src={comp?.photoURL} className="h-5.5 w-5.5 rounded-full object-cover shrink-0" alt="Avatar" />
                        <span className="text-[11px] text-white font-bold max-w-[140px] truncate">{comp?.displayName || mId}</span>
                        {activeChat.adminIds?.includes(mId) && (
                          <span className="text-[8px] bg-orange-500/10 border border-orange-500/20 text-orange-400 font-extrabold px-1 py-0.5 rounded ml-auto shrink-0 font-mono">ADMIN</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Leave Group Action (ANY MEMBER can leave) */}
            <div className="pt-4 border-t border-white/5 mt-auto">
              <button
                onClick={handleApplyLeaveGroup}
                className={`w-full py-2.5 rounded-xl border text-xs font-black uppercase tracking-wider text-center cursor-pointer flex items-center justify-center space-x-1 transition-all ${
                  isConfirmingLeave 
                    ? 'bg-rose-600 text-white border-rose-500 animate-pulse font-extrabold' 
                    : 'bg-rose-500/15 border border-rose-500/35 hover:bg-rose-500/25 text-rose-400'
                }`}
              >
                <Trash2 className="h-4.5 w-4.5 shrink-0" />
                <span>{isConfirmingLeave ? 'Click again to CONFIRM EXIT' : 'Leave Group Chat'}</span>
              </button>
            </div>

          </div>
        )}

      </div>

      {/* FULL INSTAGRAM VIEW PROFILE POPUP */}
      {selectedExplorerProfile && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 md:p-6 backdrop-blur-xl animate-fade-in select-none">
          <div className="relative w-full max-w-lg h-full max-h-[620px]">
            <InstagramProfileView 
              user={selectedExplorerProfile} 
              onClose={() => setSelectedExplorerProfile(null)} 
              onMessage={(userId) => {
                setSelectedExplorerProfile(null);
                handleInitiateChatWith(selectedExplorerProfile);
              }}
            />
          </div>
        </div>
      )}

    </div>
  );
};
