export interface Coords {
  lat: number;
  lng: number;
}

export interface VisitedPlace {
  cityName: string;
  coords: Coords;
  visitedAt: string;
}

export interface TripPlace {
  id: string;
  tripId: string;
  title: string;
  description?: string;
  coords: Coords;
  status: 'planned' | 'visited' | 'active';
  visitedAt?: string;
}

export interface Trip {
  id: string;
  name: string;
  destination: string;
  destinationCoords: Coords;
  startDate: string;
  endDate: string;
  description: string;
  budget: number;
  coverImage: string;
  status: 'active' | 'completed';
  members: string[]; // userIds
  createdAt: string;
  isDeleted?: boolean;
  deletedAt?: string;
  places?: TripPlace[];
}

export interface UserProfile {
  id: string;
  uid?: string;
  username: string;
  displayName: string;
  email: string;
  phoneNumber?: string;
  photoURL: string;
  coverURL: string;
  bio: string;
  totalTrips: number;
  totalDistance: number; // in km
  totalExpenses: number;
  followersCount: number;
  followingCount: number;
  followers: string[]; // userIds
  following: string[]; // userIds
  achievements: string[]; // achievementIds
  visitedPlaces: VisitedPlace[];
  needsUsernameSet?: boolean;
  isPrivate?: boolean;
  requireMutualFollow?: boolean; // Settings option for DM filter rules
  locationSharing?: 'Everyone' | 'Followers' | 'Following' | 'Mutual Friends Only' | 'Nobody';
  createdAt?: string;
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'declined';

export interface FriendRequest {
  id: string;
  senderId: string;
  receiverId: string;
  status: FriendRequestStatus;
  createdAt: string;
}

export type MessageType = 'text' | 'image' | 'voice' | 'location';

export interface MessageReaction {
  userId: string;
  emoji: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderPhoto: string;
  content: string;
  type: MessageType;
  mediaUrl?: string;
  payload?: any; // e.g. Coords for location messages
  reactions: MessageReaction[];
  readBy: string[]; // userIds
  createdAt: string;
}

export interface Chat {
  id: string;
  name: string;
  isGroup: boolean;
  members: string[]; // userIds
  photoURL?: string;
  lastMessage?: string;
  lastMessageSenderId?: string;
  lastMessageTime?: string;
  tripId?: string; // Links to a specific Trip
  adminIds?: string[]; // userIds of admins in a group chat
  creatorId?: string; // Creator of the group chat room
}

export type TripEventCategory =
  | 'start_journey'
  | 'petrol'
  | 'food'
  | 'break'
  | 'stay'
  | 'hotel'
  | 'sightseeing'
  | 'emergency'
  | 'custom';

export interface TripEvent {
  id: string;
  tripId: string;
  title: string;
  type: TripEventCategory;
  timestamp: string;
  notes?: string;
  coords?: Coords;
  isDeleted?: boolean;
  deletedAt?: string;
}

export type ExpenseCategory =
  | 'petrol'
  | 'food'
  | 'toll'
  | 'hotel'
  | 'parking'
  | 'shopping'
  | 'miscellaneous';

export interface TripExpense {
  id: string;
  tripId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  payerId: string;
  splitBetween: string[]; // User IDs involved in split
  receiptUrl?: string; // Mock or real base64 receipt
  createdAt: string;
  isDeleted?: boolean;
  deletedAt?: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface TripNote {
  id: string;
  tripId: string;
  title: string;
  content: string; // rich text or md content
  items?: ChecklistItem[]; // for checklist types
  type: 'note' | 'checklist' | 'packing_list';
  isShared: boolean;
  authorId: string;
  createdAt: string;
  isDeleted?: boolean;
  deletedAt?: string;
}

export interface SavedMarker {
  id: string;
  name: string;
  title?: string;
  description?: string;
  lat: number;
  lng: number;
  tripId?: string; // Optional linking to a trip
  noteId?: string; // Optional linking to a note
  createdAt: string;
  category?: string; // hotel, restaurant, etc.
  address?: string; // Reverse geocoded name
  isDeleted?: boolean;
  deletedAt?: string;
  markerType?: 'place' | 'food' | 'petrol' | 'hotel' | 'attraction' | 'note' | 'favorite' | 'emergency' | 'custom';
  isVisited?: boolean;
  photo?: string;
}

export interface Notification {
  id: string;
  type: 'friend_request' | 'chat_message' | 'trip_invite' | 'expense_update' | 'location_alert';
  title: string;
  message: string;
  senderId: string;
  tripId?: string;
  read: boolean;
  createdAt: string;
  notificationId?: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  badgeIcon: string;
  unlockedAt?: string;
}

export interface TripMemberSetting {
  id: string; // `${tripId}_${userId}`
  tripId: string;
  userId: string;
  visibleMembers: string[];
  membersHidden?: boolean;
}

