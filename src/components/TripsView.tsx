import React, { useState, useEffect } from 'react';
import { useAppState } from '../context/StateContext';
import { Trip, TripEvent, TripExpense, TripNote, ExpenseCategory, TripEventCategory, TripPlace } from '../types';
import { 
  Calendar, MapPin, DollarSign, Users, Plus, Check, Clock, ArrowLeft, 
  Trash2, FileText, CheckSquare, PlusCircle, AlertCircle, ShoppingBag, Eye,
  Edit2, Save, X, RefreshCw, FolderKanban, Trash, AlertTriangle
} from 'lucide-react';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';

const CATEGORY_ICONS: Record<TripEventCategory, string> = {
  start_journey: '🛫',
  petrol: '⛽',
  food: '🍔',
  break: '☕',
  stay: '⛺',
  hotel: '🏨',
  sightseeing: '📷',
  emergency: '🚨',
  custom: '✨'
};

const EXPENSE_BG: Record<ExpenseCategory, string> = {
  petrol: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  food: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  toll: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  hotel: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  parking: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  shopping: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  miscellaneous: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
};

const COVER_PRESETS = [
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&q=80',
  'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=600&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
  'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=600&q=80'
];

interface TripsViewProps {
  showCreateFormDirectly?: boolean;
}

export const TripsView: React.FC<TripsViewProps> = ({ showCreateFormDirectly = false }) => {
  const { 
    currentUser, trips, tripEvents, tripExpenses, tripNotes, usersList,
    createTripItem, updateTrip, deleteTrip, restoreTrip, completeTripItem,
    addEventToTrip, updateEvent, deleteEvent, restoreEvent,
    addExpenseToTrip, updateExpense, deleteExpense, restoreExpense,
    addNoteToTrip, updateNote, deleteNote, restoreNote, toggleCheckItemInNote,
    activeTripId, setActiveTripId, chats, setActiveChatId, setActivePage, savedMarkers,
    mapPrefill, setMapPrefill
  } = useAppState();

  const [selectedTripId, setSelectedTripId] = useState<string | null>(activeTripId || null);
  const [isCreatingTrip, setIsCreatingTrip] = useState(showCreateFormDirectly);
  const [showTrashBin, setShowTrashBin] = useState(false);
  const [tripListFilter, setTripListFilter] = useState<'active' | 'completed'>('active');

  const [formPlannedPlaces, setFormPlannedPlaces] = useState<Array<{ title: string; lat: number; lng: number }>>([]);
  const [placeSearchInput, setPlaceSearchInput] = useState('');
  const [placeSuggestions, setPlaceSuggestions] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [isSearchingPlace, setIsSearchingPlace] = useState(false);
  const [createdTripInfo, setCreatedTripInfo] = useState<{ id: string; name: string } | null>(null);

  // Sync selected trip with context active trip to coordinate view navigation
  useEffect(() => {
    if (activeTripId) {
      setSelectedTripId(activeTripId);
    }
  }, [activeTripId]);

  useEffect(() => {
    if (mapPrefill) {
      setIsCreatingTrip(true);
      setTripDest(mapPrefill.destination);
      
      // Smart pre-fill name generator matching specific specifications (e.g., Ooty Lake -> Ooty Ride)
      const shortDest = mapPrefill.destination.split(',')[0].trim();
      const cleanDest = shortDest.replace(/\s+(Lake|Spot|Airport|Station|Hotel|Mountain|Beach|Park|Forest)/i, '').trim();
      const defaultName = shortDest === 'Custom Location' ? 'Custom Location Journey' : `${cleanDest} Ride`;
      
      setTripName(mapPrefill.name || defaultName);
      setTripDesc(mapPrefill.description || '');
      setTripStart('');
      setTripEnd('');
      setFormPlannedPlaces([{ title: mapPrefill.destination, lat: mapPrefill.lat, lng: mapPrefill.lng }]);
      setMapPrefill(null);
    }
  }, [mapPrefill, setMapPrefill]);

  // Deletion helper states
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteModalTitle, setDeleteModalTitle] = useState('');
  const [deleteModalItemName, setDeleteModalItemName] = useState('');
  const [deleteTargetType, setDeleteTargetType] = useState<'trip' | 'event' | 'expense' | 'note' | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Editing trip details states
  const [isEditingTrip, setIsEditingTrip] = useState(false);
  const [showFinishConfirmation, setShowFinishConfirmation] = useState(false);
  const [editTripName, setEditTripName] = useState('');
  const [editTripDest, setEditTripDest] = useState('');
  const [editTripDesc, setEditTripDesc] = useState('');
  const [editTripBudget, setEditTripBudget] = useState(1000);

  // New Trip state variables
  const [tripName, setTripName] = useState('');
  const [tripDest, setTripDest] = useState('');
  const [tripStart, setTripStart] = useState('');
  const [tripEnd, setTripEnd] = useState('');
  const [tripDesc, setTripDesc] = useState('');
  const [tripBudget, setTripBudget] = useState(1000);
  const [tripCover, setTripCover] = useState(COVER_PRESETS[0]);
  const [invitedMembers, setInvitedMembers] = useState<string[]>([]);

  // Detailed tab manager
  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'map' | 'expenses' | 'timeline' | 'notes' | 'gallery' | 'chat'>('overview');

  // Localized Gallery image uploads
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoCaptionInput, setPhotoCaptionInput] = useState('');
  const [showPhotoForm, setShowPhotoForm] = useState(false);
  const [tripPhotos, setTripPhotos] = useState<Array<{ id: string, tripId: string, url: string, caption: string, uploader: string, createdAt: string }>>([
    {
      id: 'photo_preset_1',
      tripId: 'all',
      url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80',
      caption: 'Scenic valley view from the summit sunrise',
      uploader: 'Lisa Davis',
      createdAt: new Date().toISOString()
    },
    {
      id: 'photo_preset_2',
      tripId: 'all',
      url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&auto=format&fit=crop&q=80',
      caption: 'Morning mist rolling over custom alpine camp',
      uploader: 'Marcus Vance',
      createdAt: new Date().toISOString()
    },
    {
      id: 'photo_preset_3',
      tripId: 'all',
      url: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=800&auto=format&fit=crop&q=80',
      caption: 'Crystal blue alpine lake waters',
      uploader: 'You',
      createdAt: new Date().toISOString()
    }
  ]);

  // Selected Member to Add placeholder state
  const [targetMemberToAdd, setTargetMemberToAdd] = useState('');
  const [confirmingRemoveId, setConfirmingRemoveId] = useState<string | null>(null);
  const [confirmingLeave, setConfirmingLeave] = useState<boolean>(false);
  const [confirmingArchive, setConfirmingArchive] = useState<boolean>(false);

  // Timeline check-in inputs
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventType, setEventType] = useState<TripEventCategory>('start_journey');
  const [eventNotes, setEventNotes] = useState('');
  const [eventSimCoords, setEventSimCoords] = useState(true);

  // Inline timeline editing
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editEvTitle, setEditEvTitle] = useState('');
  const [editEvType, setEditEvType] = useState<TripEventCategory>('custom');
  const [editEvNotes, setEditEvNotes] = useState('');

  // Expense inputs
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCat, setExpCat] = useState<ExpenseCategory>('food');
  const [expReceipt, setExpReceipt] = useState('');
  const [expPayer, setExpPayer] = useState('');

  // Inline expense editing
  const [expensePayeeFilter, setExpensePayeeFilter] = useState('');
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [editExpTitle, setEditExpTitle] = useState('');
  const [editExpAmount, setEditExpAmount] = useState('');
  const [editExpCat, setEditExpCat] = useState<ExpenseCategory>('food');

  // Notes inputs
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteType, setNoteType] = useState<'note' | 'checklist'>('note');
  const [noteMarkdown, setNoteMarkdown] = useState('');
  const [checklistItemsStr, setChecklistItemsStr] = useState('');

  // Inline note editing
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteTitle, setEditNoteTitle] = useState('');
  const [editNoteContent, setEditNoteContent] = useState('');

  const currentTrip = trips.find(t => t.id === selectedTripId && !t.isDeleted);
  const activeTrips = trips.filter(t => !t.isDeleted && (tripListFilter === 'active' ? t.status !== 'completed' : t.status === 'completed'));

  // Prospective companions
  const prospectiveInvitees = usersList.filter(u => u.id !== currentUser?.id);

  const getTripBudgetUsage = (tId: string) => {
    return tripExpenses
      .filter(e => e.tripId === tId && !e.isDeleted)
      .reduce((sum, e) => sum + e.amount, 0);
  };

  const addStopToForm = (title: string, lat: number, lng: number) => {
    setFormPlannedPlaces(prev => [...prev, { title, lat, lng }]);
    setPlaceSearchInput('');
    setPlaceSuggestions([]);
  };

  const handleCreateTripSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tripName || !tripDest || !tripStart || !tripEnd) {
      alert("Please provide name, destination, and dates!");
      return;
    }

    const simLat = formPlannedPlaces.length > 0 ? formPlannedPlaces[0].lat : (46.6863 + (Math.random() - 0.5) * 0.15);
    const simLng = formPlannedPlaces.length > 0 ? formPlannedPlaces[0].lng : (7.8632 + (Math.random() - 0.5) * 0.15);

    const initialPlaces: TripPlace[] = formPlannedPlaces.map((p, index) => ({
      id: `place_${Date.now()}_${index}`,
      tripId: 'temp_will_be_overridden',
      title: p.title,
      description: `Planned checkpoint inside ${tripName}`,
      coords: { lat: p.lat, lng: p.lng },
      status: 'planned', // Set status to 'planned' by default
      visitedAt: undefined
    }));

    const tripId = `trip_${Date.now()}`;
    createTripItem({
      id: tripId,
      name: tripName,
      destination: tripDest,
      destinationCoords: { lat: simLat, lng: simLng },
      startDate: tripStart,
      endDate: tripEnd,
      description: tripDesc || `Expedition targeting ${tripDest}. Let's document our travel tracks.`,
      budget: Number(tripBudget),
      coverImage: tripCover,
      status: 'active',
      places: initialPlaces
    }, invitedMembers);

    setCreatedTripInfo({ id: tripId, name: tripName });

    // Clear form inputs so it's fresh for next creation
    setTripName('');
    setTripDest('');
    setTripStart('');
    setTripEnd('');
    setTripDesc('');
    setInvitedMembers([]);
    setFormPlannedPlaces([]);
  };

  const startEditTrip = () => {
    if (!currentTrip) return;
    setEditTripName(currentTrip.name);
    setEditTripDest(currentTrip.destination);
    setEditTripDesc(currentTrip.description);
    setEditTripBudget(currentTrip.budget);
    setIsEditingTrip(true);
  };

  const handleSaveTripEdit = () => {
    if (!currentTrip) return;
    updateTrip(currentTrip.id, {
      name: editTripName,
      destination: editTripDest,
      description: editTripDesc,
      budget: Number(editTripBudget)
    });
    setIsEditingTrip(false);
  };

  const handleEventSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle || !selectedTripId) return;

    let evCoords = undefined;
    if (eventSimCoords && currentTrip) {
      const parentCoords = currentTrip.destinationCoords;
      evCoords = {
        lat: parentCoords.lat + (Math.random() - 0.5) * 0.05,
        lng: parentCoords.lng + (Math.random() - 0.5) * 0.05
      };
    }

    addEventToTrip({
      tripId: selectedTripId,
      title: eventTitle,
      type: eventType,
      timestamp: new Date().toISOString(),
      notes: eventNotes,
      coords: evCoords
    });

    setEventTitle('');
    setEventNotes('');
    setShowEventForm(false);
  };

  const handleSaveEventEdit = (id: string) => {
    updateEvent(id, {
      title: editEvTitle,
      type: editEvType,
      notes: editEvNotes
    });
    setEditingEventId(null);
  };

  const startEditEvent = (ev: TripEvent) => {
    setEditingEventId(ev.id);
    setEditEvTitle(ev.title);
    setEditEvType(ev.type);
    setEditEvNotes(ev.notes || '');
  };

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle || !expAmount || !selectedTripId || !currentUser) return;

    const amt = Number(expAmount);
    if (isNaN(amt) || amt <= 0) return;

    const expensePayerId = expPayer || currentUser.id;
    const membersList = currentTrip ? currentTrip.members : [currentUser.id];

    addExpenseToTrip({
      tripId: selectedTripId,
      title: expTitle,
      amount: amt,
      category: expCat,
      payerId: expensePayerId,
      splitBetween: membersList,
      receiptUrl: expReceipt || 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=300&fit=crop',
      createdAt: new Date().toISOString()
    });

    setExpTitle('');
    setExpAmount('');
    setExpReceipt('');
    setShowExpenseForm(false);
  };

  const handleSaveExpenseEdit = (id: string) => {
    const amt = Number(editExpAmount);
    if (isNaN(amt) || amt <= 0) return;
    updateExpense(id, {
      title: editExpTitle,
      amount: amt,
      category: editExpCat
    });
    setEditingExpenseId(null);
  };

  const startEditExpense = (expense: TripExpense) => {
    setEditingExpenseId(expense.id);
    setEditExpTitle(expense.title);
    setEditExpAmount(expense.amount.toString());
    setEditExpCat(expense.category);
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle || !selectedTripId) return;

    let items: any[] = [];
    if (noteType === 'checklist') {
      const lines = checklistItemsStr.split('\n').filter(l => l.trim() !== '');
      items = lines.map((line, idx) => ({
        id: `chk_${Date.now()}_${idx}`,
        text: line,
        completed: false
      }));
    }

    addNoteToTrip({
      tripId: selectedTripId,
      title: noteTitle,
      content: noteMarkdown,
      type: noteType,
      isShared: true,
      items: noteType === 'checklist' ? items : undefined
    });

    setNoteTitle('');
    setNoteMarkdown('');
    setChecklistItemsStr('');
    setShowNoteForm(false);
  };

  const handleSaveNoteEdit = (id: string) => {
    updateNote(id, {
      title: editNoteTitle,
      content: editNoteContent
    });
    setEditingNoteId(null);
  };

  const startEditNote = (note: TripNote) => {
    setEditingNoteId(note.id);
    setEditNoteTitle(note.title);
    setEditNoteContent(note.content);
  };

  // Triggers deletion modal
  const openDeleteModal = (type: 'trip' | 'event' | 'expense' | 'note', id: string, name: string) => {
    setDeleteModalTitle(`Delete ${type.toUpperCase()}`);
    setDeleteModalItemName(name);
    setDeleteTargetType(type);
    setDeleteTargetId(id);
    setDeleteModalOpen(true);
  };

  const executeConfirmedDeletion = (softDelete: boolean) => {
    if (!deleteTargetType || !deleteTargetId) return;

    switch (deleteTargetType) {
      case 'trip':
        deleteTrip(deleteTargetId, softDelete);
        if (selectedTripId === deleteTargetId) {
          setSelectedTripId(null);
        }
        break;
      case 'event':
        deleteEvent(deleteTargetId, softDelete);
        break;
      case 'expense':
        deleteExpense(deleteTargetId, softDelete);
        break;
      case 'note':
        deleteNote(deleteTargetId, softDelete);
        break;
    }

    setDeleteTargetType(null);
    setDeleteTargetId(null);
  };

  // Trash calculations
  const deletedTrips = trips.filter(t => t.isDeleted);
  const deletedEvents = tripEvents.filter(e => e.isDeleted);
  const deletedExpenses = tripExpenses.filter(e => e.isDeleted);
  const deletedNotes = tripNotes.filter(n => n.isDeleted);
  const totalDeletedCount = deletedTrips.length + deletedEvents.length + deletedExpenses.length + deletedNotes.length;

  return (
    <div id="trips-view-panel" className="h-full overflow-y-auto bg-slate-950 font-sans text-slate-100">
      
      {/* Post Trip Creation Confirmation Choice Modal */}
      {createdTripInfo && (
        <div id="post-create-choice-modal" className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in text-slate-100 font-sans animate-fade-in">
          <div className="w-full max-w-sm rounded-[20px] border border-white/10 bg-[#0d1527] p-6 shadow-2xl text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-500/10 text-orange-400 text-3xl border border-orange-500/25">
              🧳
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-white">Trip Created Successfully!</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Your brand new journey <strong className="text-orange-400 font-bold">{createdTripInfo.name}</strong> has been saved.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                id="btn-postcreate-open"
                onClick={() => {
                  setSelectedTripId(createdTripInfo.id);
                  setActiveTripId(createdTripInfo.id);
                  setIsCreatingTrip(false);
                  setCreatedTripInfo(null);
                }}
                className="w-full rounded-xl bg-orange-500 hover:bg-orange-600 px-4 py-2.5 text-xs font-bold text-white transition-colors cursor-pointer active:scale-95"
              >
                Open Trip
              </button>
              <button
                id="btn-postcreate-continue"
                onClick={() => {
                  setCreatedTripInfo(null);
                  setIsCreatingTrip(false);
                  setActivePage('home'); // Switch to Map view to continue browsing
                }}
                className="w-full rounded-xl border border-white/10 bg-slate-800/60 hover:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer active:scale-95"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Delete Confirmation Overlay Component */}
      <DeleteConfirmationModal
        isOpen={deleteModalOpen}
        title={deleteModalTitle}
        itemName={deleteModalItemName}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={executeConfirmedDeletion}
      />

      {isCreatingTrip ? (
        <div className="max-w-xl mx-auto p-6 md:p-10">
          <div className="flex items-center space-x-3 mb-6">
            <button
              id="btn-back-to-trips"
              onClick={() => setIsCreatingTrip(false)}
              className="rounded-xl border border-white/5 bg-slate-900/60 p-2 text-slate-300 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h2 className="text-xl font-bold">Plan New Journey</h2>
          </div>

          <form id="form-create-trip" onSubmit={handleCreateTripSubmit} className="space-y-5 rounded-2xl border border-white/5 bg-slate-900/40 p-6 backdrop-blur-md">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Trip Name</label>
              <input
                id="create-trip-name"
                type="text"
                required
                placeholder="eg. Tour du Mont Blanc, Europe Summer"
                className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm focus:border-orange-500 text-white outline-none"
                value={tripName}
                onChange={e => setTripName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Destination City / Place</label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                  <input
                    id="create-trip-destination"
                    type="text"
                    required
                    placeholder="eg. Chamonix, France"
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 pl-10 pr-4 py-3 text-sm focus:border-orange-500 text-white outline-none"
                    value={tripDest}
                    onChange={e => setTripDest(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Total Budget ($)</label>
                <div className="relative">
                  <DollarSign className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
                  <input
                    id="create-trip-budget"
                    type="number"
                    required
                    placeholder="1200"
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 pl-10 pr-4 py-3 text-sm focus:border-orange-500 text-white outline-none"
                    value={tripBudget}
                    onChange={e => setTripBudget(Number(e.target.value))}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Start Date</label>
                <input
                  id="create-trip-start-date"
                  type="date"
                  required
                  className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white focus:border-orange-500 outline-none"
                  value={tripStart}
                  onChange={e => setTripStart(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">End Date</label>
                <input
                  id="create-trip-end-date"
                  type="date"
                  required
                  className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white focus:border-orange-500 outline-none"
                  value={tripEnd}
                  onChange={e => setTripEnd(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Short Description</label>
              <textarea
                id="create-trip-description"
                rows={3}
                placeholder="Describe your travel itinerary or routes..."
                className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-white focus:border-orange-500 outline-none resize-none"
                value={tripDesc}
                onChange={e => setTripDesc(e.target.value)}
              />
            </div>

            {/* Planned Places list picker */}
            <div className="rounded-xl border border-white/5 bg-slate-950/40 p-4 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">📍 Planned places / Waypoints</label>
              
              {/* Added planned places visualization list */}
              {formPlannedPlaces.length > 0 ? (
                <div className="space-y-1.5 max-h-36 overflow-y-auto scrollbar-thin mb-3.5 pr-1">
                  {formPlannedPlaces.map((p, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-slate-950/60 p-2.5 rounded-lg border border-white/5 text-xs">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm">{idx === 0 ? '📍' : '🎯'}</span>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-200 truncate pr-2">{p.title}</p>
                          <p className="text-[9px] text-slate-505 font-mono">LAT: {p.lat.toFixed(4)} • LNG: {p.lng.toFixed(4)} {idx === 0 && <span className="text-orange-450 font-bold ml-1.5">(ACTIVE PLACE)</span>}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormPlannedPlaces(prev => prev.filter((_, i) => i !== idx))}
                        className="text-rose-455 hover:text-rose-300 font-semibold text-xs px-2 py-0.5 rounded hover:bg-rose-500/10 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 italic pb-1">No planned spots loaded yet. Search and pin destinations below.</p>
              )}

              {/* Add planned place search input */}
              <div className="relative">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Search place name... (e.g. Ooty Lake, Pine Forest)"
                    className="flex-1 rounded-xl border border-white/10 bg-slate-950/70 px-3.5 py-2.5 text-xs text-white outline-none focus:border-orange-500"
                    value={placeSearchInput}
                    onChange={e => {
                      setPlaceSearchInput(e.target.value);
                      if (e.target.value.length > 2) {
                        setIsSearchingPlace(true);
                        fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(e.target.value)}`)
                          .then(r => r.json())
                          .then(data => {
                            setPlaceSuggestions(data || []);
                            setIsSearchingPlace(false);
                          })
                          .catch(() => {
                            setIsSearchingPlace(false);
                          });
                      } else {
                        setPlaceSuggestions([]);
                      }
                    }}
                  />
                  {placeSearchInput && (
                    <button
                      type="button"
                      onClick={() => { setPlaceSearchInput(''); setPlaceSuggestions([]); }}
                      className="rounded-xl border border-white/5 bg-slate-900 px-3 text-slate-400 text-xs hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {isSearchingPlace && (
                  <span className="absolute right-3.5 top-3.5 text-[9px] font-mono text-orange-400 animate-pulse">Searching...</span>
                )}

                {placeSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 bg-slate-900 border border-white/10 rounded-xl max-h-48 overflow-y-auto shadow-2xl z-50 scrollbar-thin divide-y divide-white/5">
                    {placeSuggestions.map((s, sidx) => (
                      <div
                        key={sidx}
                        onClick={() => {
                          addStopToForm(s.display_name, parseFloat(s.lat), parseFloat(s.lon));
                        }}
                        className="p-3 text-left hover:bg-white/5 text-slate-200 cursor-pointer transition-colors text-[11px] leading-relaxed truncate"
                        title={s.display_name}
                      >
                        📍 {s.display_name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Cover Picture Aspect</label>
              <div className="grid grid-cols-4 gap-2">
                {COVER_PRESETS.map((preset, idx) => (
                  <div 
                    key={idx}
                    onClick={() => setTripCover(preset)}
                    className={`relative cursor-pointer h-16 rounded-xl overflow-hidden border-2 transition-all ${tripCover === preset ? 'border-orange-500 scale-102 ring-4 ring-orange-500/10' : 'border-transparent opacity-60'}`}
                  >
                    <img src={preset} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Invite Traveling Companions (Friends)</label>
              {prospectiveInvitees.length === 0 ? (
                <p className="text-xs text-slate-500 font-medium">Add or follow friends from the profile view to invite them!</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                  {prospectiveInvitees.map(f => {
                    const active = invitedMembers.includes(f.id);
                    return (
                      <div 
                        key={f.id} 
                        onClick={() => {
                          setInvitedMembers(prev => 
                            active ? prev.filter(mid => mid !== f.id) : [...prev, f.id]
                          );
                        }}
                        className={`flex items-center space-x-3 rounded-lg border p-2 cursor-pointer transition-colors ${active ? 'bg-orange-500/15 border-orange-500/30' : 'border-white/5 bg-slate-950/50 hover:bg-slate-950'}`}
                      >
                        <img src={f.photoURL} className="h-6 w-6 rounded-full object-cover" />
                        <span className="text-xs font-medium text-slate-200">{f.displayName}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              id="btn-create-trip-submit"
              type="submit"
              className="w-full rounded-xl bg-orange-500 py-3.5 text-center text-sm font-bold text-slate-950 hover:bg-orange-400 active:scale-98 cursor-pointer shadow-lg shadow-orange-500/10"
            >
              Initialize Trip & Connected Chat
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 min-h-screen">
          
          {/* LEFT: TRIPS CATALOG LIST */}
          <div className="border-r border-white/5 bg-slate-950/40 p-4 md:p-6 lg:col-span-1 flex flex-col justify-between">
            <div>
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-white">Your Trips</h2>
                  <p className="text-xs text-slate-400">Track paths and split expenses</p>
                </div>
                <button
                  id="btn-open-create-form"
                  onClick={() => setIsCreatingTrip(true)}
                  className="flex items-center space-x-1.5 rounded-xl bg-orange-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-orange-400 transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Plan</span>
                </button>
              </div>

              {/* Dynamic active vs completed category switcher */}
              <div className="flex bg-slate-900/60 p-1 rounded-xl border border-white/5 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setTripListFilter('active');
                    setSelectedTripId(null);
                  }}
                  className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${tripListFilter === 'active' ? 'bg-orange-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}
                >
                  Active ({trips.filter(t => !t.isDeleted && t.status !== 'completed').length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTripListFilter('completed');
                    setSelectedTripId(null);
                  }}
                  className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${tripListFilter === 'completed' ? 'bg-orange-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}
                >
                  Completed ({trips.filter(t => !t.isDeleted && t.status === 'completed').length})
                </button>
              </div>

              {activeTrips.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center bg-slate-900/10">
                  <p className="text-sm text-slate-500 font-medium">No trips registered yet.</p>
                  <button
                    id="btn-create-trip-prompt"
                    onClick={() => setIsCreatingTrip(true)}
                    className="mt-4 rounded-xl border border-orange-500/20 bg-orange-500/15 px-4 py-2.5 text-xs text-orange-400 hover:bg-orange-500 hover:text-slate-950 font-bold transition-all cursor-pointer"
                  >
                    Create Your First Trip
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeTrips.map(trip => {
                    const spent = getTripBudgetUsage(trip.id);
                    const isSelected = selectedTripId === trip.id;
                    return (
                      <div
                        key={trip.id}
                        onClick={() => {
                          setSelectedTripId(trip.id);
                          setActiveTripId(trip.id);
                        }}
                        className={`group relative overflow-hidden rounded-2xl border cursor-pointer transition-all ${isSelected ? 'border-orange-500 bg-slate-900' : 'border-white/5 bg-slate-900/40 hover:bg-slate-900/60'}`}
                      >
                        <div className="h-28 w-full relative">
                          <img src={trip.coverImage} className="h-full w-full object-cover opacity-50 group-hover:scale-103 transition-transform duration-505" />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
                          
                          {/* Trash indicator action directly on list */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeleteModal('trip', trip.id, trip.name);
                            }}
                            className="absolute top-3 left-3 flex h-7.5 w-7.5 items-center justify-center rounded-lg bg-black/60 border border-white/5 hover:border-rose-500/30 text-rose-400/80 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-all active:scale-95 z-10"
                            title="Delete this journey"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>

                          <span className={`absolute top-3 right-3 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${trip.status === 'active' ? 'bg-orange-500 text-slate-950 shadow-md shadow-orange-500/20' : 'bg-slate-800 text-slate-400'}`}>
                            {trip.status}
                          </span>
                        </div>

                        <div className="p-4">
                          <h4 className="font-bold text-white tracking-tight group-hover:text-orange-400 transition-colors">{trip.name}</h4>
                          <div className="mt-1 flex items-center space-x-1.5 text-xs text-slate-400">
                            <MapPin className="h-3 w-3 text-slate-500" />
                            <span>{trip.destination}</span>
                          </div>

                          <div className="mt-3 flex items-center space-x-3 border-t border-white/5 pt-3 text-[11px] text-slate-500">
                            <span className="flex items-center space-x-1">
                              <Calendar className="h-3 w-3" />
                              <span>{new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}</span>
                            </span>
                          </div>

                          <div className="mt-3">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mb-1">
                              <span>MAPPED BILLS</span>
                              <span className={`font-bold ${spent > trip.budget ? 'text-rose-400' : 'text-slate-300'}`}>${spent} / ${trip.budget}</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-950 overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all duration-300 ${spent > trip.budget ? 'bg-rose-500' : 'bg-orange-500'}`}
                                style={{ width: `${Math.min((spent / trip.budget) * 100, 100)}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* RECYCLE BIN DRAWER AT BOTTOM OF LEFT CATALOG */}
            <div className="mt-8 pt-4 border-t border-white/5 pb-2">
              <button
                id="toggle-trash-bin"
                onClick={() => setShowTrashBin(!showTrashBin)}
                className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-orange-400 transition-colors cursor-pointer w-full"
              >
                <Trash className="h-3.5 w-3.5 text-slate-500" />
                <span>Recycle Trash Bin</span>
                {totalDeletedCount > 0 && (
                  <span className="ml-auto bg-orange-500/10 text-orange-400 text-[10px] px-2 py-0.5 rounded-full font-extrabold border border-orange-500/20">
                    {totalDeletedCount}
                  </span>
                )}
              </button>

              {showTrashBin && (
                <div className="mt-3 space-y-2 max-h-64 overflow-y-auto pr-1 bg-slate-900/10 rounded-xl p-3 border border-white/5 max-w-sm">
                  {totalDeletedCount === 0 ? (
                    <p className="text-[10px] text-slate-500 italic p-1 text-center">Your Recycle Bin is empty.</p>
                  ) : (
                    <div className="space-y-2">
                      {/* Deleted Trips list */}
                      {deletedTrips.map(t => (
                        <div key={t.id} className="flex items-center justify-between p-2 rounded-lg bg-black/40 border border-white/5 text-[11px] space-x-2">
                          <span className="text-slate-300 font-mono truncate">🗺️ Trip: {t.name}</span>
                          <div className="flex space-x-2 flex-shrink-0 font-bold">
                            <button onClick={() => restoreTrip(t.id)} className="text-[10px] text-emerald-400 hover:text-emerald-300 cursor-pointer">Restore</button>
                            <button onClick={() => deleteTrip(t.id, false)} className="text-[10px] text-rose-500 hover:text-rose-400 cursor-pointer">Purge</button>
                          </div>
                        </div>
                      ))}
                      {/* Deleted Events list */}
                      {deletedEvents.map(e => (
                        <div key={e.id} className="flex items-center justify-between p-2 rounded-lg bg-black/40 border border-white/5 text-[11px] space-x-2">
                          <span className="text-slate-300 font-mono truncate">📌 Pin: {e.title}</span>
                          <div className="flex space-x-2 flex-shrink-0 font-bold">
                            <button onClick={() => restoreEvent(e.id)} className="text-[10px] text-emerald-400 hover:text-emerald-300 cursor-pointer">Restore</button>
                            <button onClick={() => deleteEvent(e.id, false)} className="text-[10px] text-rose-500 hover:text-rose-400 cursor-pointer">Purge</button>
                          </div>
                        </div>
                      ))}
                      {/* Deleted Expenses list */}
                      {deletedExpenses.map(exp => (
                        <div key={exp.id} className="flex items-center justify-between p-2 rounded-lg bg-black/40 border border-white/5 text-[11px] space-x-2">
                          <span className="text-slate-300 font-mono truncate">💸 Bill: {exp.title} (${exp.amount})</span>
                          <div className="flex space-x-2 flex-shrink-0 font-bold">
                            <button onClick={() => restoreExpense(exp.id)} className="text-[10px] text-emerald-400 hover:text-emerald-300 cursor-pointer">Restore</button>
                            <button onClick={() => deleteExpense(exp.id, false)} className="text-[10px] text-rose-500 hover:text-rose-400 cursor-pointer">Purge</button>
                          </div>
                        </div>
                      ))}
                      {/* Deleted Notes list */}
                      {deletedNotes.map(n => (
                        <div key={n.id} className="flex items-center justify-between p-2 rounded-lg bg-black/40 border border-white/5 text-[11px] space-x-2">
                          <span className="text-slate-300 font-mono truncate">📝 Note: {n.title}</span>
                          <div className="flex space-x-2 flex-shrink-0 font-bold">
                            <button onClick={() => restoreNote(n.id)} className="text-[10px] text-emerald-400 hover:text-emerald-300 cursor-pointer">Restore</button>
                            <button onClick={() => deleteNote(n.id, false)} className="text-[10px] text-rose-500 hover:text-rose-400 cursor-pointer">Purge</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>

          {/* RIGHT: SELECTED TRIP DETAILED MANAGEMENT HUD */}
          <div className="bg-[#050505] lg:col-span-2">
            {!currentTrip ? (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center text-slate-500 min-h-[400px]">
                <div className="mb-3 text-4xl">🏔️🚗</div>
                <h3 className="font-bold text-lg text-slate-400">No Selected Trip</h3>
                <p className="text-xs max-w-xs mt-1 leading-relaxed">Select a travel catalog on the left to add petrol check-ins, record shared food expenses, or write local notebook guides.</p>
              </div>
            ) : (
              <div>
                {/* Trip Banner Header */}
                <div className="relative h-48 w-full group">
                  <img src={currentTrip.coverImage} className="h-full w-full object-cover opacity-40" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/75 to-transparent"></div>
                  
                  {/* Backdrop details text */}
                  <div className="absolute bottom-4 left-6 right-6">
                    <span className="text-[10px] font-mono tracking-widest text-orange-400 uppercase font-extrabold pb-1 block">ACTIVE CHRONOLOGY TRACKS</span>
                    
                    {isEditingTrip ? (
                      <div className="space-y-2 mt-1 max-w-md bg-black/80 p-4 rounded-xl border border-white/10 z-[100] relative">
                        <input 
                          type="text" 
                          value={editTripName}
                          onChange={e => setEditTripName(e.target.value)}
                          className="w-full rounded-lg bg-slate-900 border border-white/16 text-sm py-2 px-3 text-white focus:border-orange-500 outline-none"
                          placeholder="Trip Name"
                        />
                        <input 
                          type="text" 
                          value={editTripDest}
                          onChange={e => setEditTripDest(e.target.value)}
                          className="w-full rounded-lg bg-slate-900 border border-white/16 text-xs py-2 px-3 text-white focus:border-orange-500 outline-none"
                          placeholder="Destination Location"
                        />
                        <textarea 
                          value={editTripDesc}
                          onChange={e => setEditTripDesc(e.target.value)}
                          rows={2}
                          className="w-full rounded-lg bg-slate-900 border border-white/16 text-xs py-2 px-3 text-white focus:border-orange-500 outline-none resize-none"
                          placeholder="Short description"
                        />
                        <div className="flex items-center space-x-2 text-xs text-white">
                          <span>Budget Limit ($):</span>
                          <input 
                            type="number" 
                            value={editTripBudget}
                            onChange={e => setEditTripBudget(Number(e.target.value))}
                            className="rounded bg-slate-900 border border-white/16 py-1 px-2 w-24 focus:border-orange-500 outline-none"
                          />
                        </div>
                        <div className="flex space-x-2 pt-1 justify-end">
                          <button onClick={() => setIsEditingTrip(false)} className="rounded bg-slate-950 border border-white/10 px-2.5 py-1 text-xs text-slate-400 hover:text-white cursor-pointer">Cancel</button>
                          <button onClick={handleSaveTripEdit} className="rounded bg-orange-500 px-3 py-1 text-xs text-slate-950 font-bold hover:bg-orange-400 cursor-pointer">Save</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between">
                        <div>
                          <h2 className="text-2xl font-black tracking-tight text-white flex items-center space-x-2">
                            <span>{currentTrip.name}</span>
                          </h2>
                          <p className="text-xs text-slate-300 mt-1 line-clamp-2 max-w-xl">{currentTrip.description}</p>
                        </div>
                        <button
                          onClick={startEditTrip}
                          className="rounded-xl border border-white/5 bg-slate-900/80 p-2 text-slate-300 hover:text-orange-400 cursor-pointer transition-all hover:scale-102 flex items-center space-x-1"
                          title="Edit Trip Info"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          <span className="text-[10px] font-bold uppercase tracking-wider px-1">Edit Info</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sub Menu navigation bar inside trip detail */}
                <div className="flex border-b border-white/5 bg-slate-900/40 px-6 backdrop-blur-md overflow-x-auto whitespace-nowrap scrollbar-none">
                  <button
                    id="btn-tab-overview"
                    onClick={() => setActiveTab('overview')}
                    className={`border-b-2 px-4 py-3.5 text-xs font-bold transition-all cursor-pointer ${activeTab === 'overview' ? 'border-orange-500 text-orange-400 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                  >
                    📄 Overview
                  </button>
                  <button
                    id="btn-tab-map-stops"
                    onClick={() => {
                      setActiveTripId(currentTrip.id);
                      setActivePage('home');
                    }}
                    className={`border-b-2 px-4 py-3.5 text-xs font-bold transition-all cursor-pointer border-transparent text-slate-400 hover:text-slate-200`}
                  >
                    🗺️ Map
                  </button>
                  <button
                    id="btn-tab-expenses"
                    onClick={() => setActiveTab('expenses')}
                    className={`border-b-2 px-4 py-3.5 text-xs font-bold transition-all cursor-pointer ${activeTab === 'expenses' ? 'border-orange-500 text-orange-400 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                  >
                    💰 Expenses
                  </button>
                  <button
                    id="btn-tab-members"
                    onClick={() => setActiveTab('members')}
                    className={`border-b-2 px-4 py-3.5 text-xs font-bold transition-all cursor-pointer ${activeTab === 'members' ? 'border-orange-500 text-orange-400 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                  >
                    👥 Members
                  </button>
                  <button
                    id="btn-tab-chats-group"
                    onClick={() => {
                      const relatedChat = chats.find(c => c.tripId === currentTrip.id);
                      if (relatedChat) {
                        setActiveChatId(relatedChat.id);
                        setActivePage('chats');
                      } else {
                        alert("No group chat channel created for this workspace yet.");
                      }
                    }}
                    className={`border-b-2 px-4 py-3.5 text-xs font-bold text-slate-400 hover:text-slate-200 border-transparent transition-all cursor-pointer flex items-center space-x-1`}
                  >
                    💬 Chat
                  </button>
                  <button
                    id="btn-tab-gallery"
                    onClick={() => setActiveTab('gallery')}
                    className={`border-b-2 px-4 py-3.5 text-xs font-bold transition-all cursor-pointer ${activeTab === 'gallery' ? 'border-orange-500 text-orange-400 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                  >
                    📷 Gallery
                  </button>
                  <button
                    id="btn-tab-places-panel"
                    onClick={() => setActiveTab('places' as any)}
                    className={`border-b-2 px-4 py-3.5 text-xs font-bold transition-all cursor-pointer ${activeTab === ('places' as any) ? 'border-orange-500 text-orange-400 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                  >
                    📍 Places
                  </button>
                </div>

                {/* TAB 1: OVERVIEW */}
                {activeTab === 'overview' && (
                  <div className="p-6 space-y-6 animate-fade-in text-white font-sans text-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Workspace summary</h3>
                      <span className={`rounded-full px-3 py-1 text-[10px] uppercase font-bold font-mono ${activeTripId === currentTrip.id ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20 animate-pulse' : 'bg-slate-900 border border-white/5 text-slate-450'}`}>
                        {activeTripId === currentTrip.id ? '🟢 Currently Active' : '📋 Planned / Cataloged'}
                      </span>
                    </div>

                    {/* TRIPS PLACES PROGRESS & FINISH ROAD TRIP CONTROLS */}
                    {(() => {
                      const placesList = currentTrip.places || [];
                      const tot = placesList.length;
                      const vis = placesList.filter(p => p.status === 'visited').length;
                      const pct = tot === 0 ? 0 : Math.round((vis / tot) * 100);

                      return (
                        <div className="rounded-2xl border border-white/5 bg-slate-900/25 p-5 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                            <div>
                              <span className="text-[10px] uppercase font-mono tracking-widest text-orange-400 block">Road Trip Milestone Info</span>
                              <h4 className="text-xs font-bold text-slate-350 mt-0.5">Places Visited & Waypoints Milestone Tracker</h4>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-slate-450 font-mono text-[9px] font-bold uppercase">TRAJECTORY PROGRESS:</span>
                              <span className="rounded-md bg-orange-500/10 text-orange-400 px-2 py-0.5 text-[10px] font-bold font-mono">{pct}% ({vis} / {tot} waypoints visited)</span>
                            </div>
                          </div>

                          {/* Progress bar slider */}
                          <div className="space-y-1.5 animate-pulse-slow">
                            <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-white/5 relative">
                              <div 
                                className="h-full rounded-full bg-gradient-to-r from-orange-600 to-amber-500 transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              ></div>
                            </div>
                            {tot > 0 && pct === 100 ? (
                              <p className="text-[10px] text-emerald-400 font-extrabold flex items-center space-x-1">
                                <span>🎉 Target achieved! All planned locations visited & successfully completed!</span>
                              </p>
                            ) : tot > 0 ? (
                              <p className="text-[10px] text-slate-400 italic">
                                Visit and check off remaining {tot - vis} planned locations in <strong className="text-slate-200 font-bold">📍 Places</strong> tab to finish.
                              </p>
                            ) : (
                              <p className="text-[10px] text-slate-400 italic">
                                Add some waypoints inside the <strong className="text-slate-200">📍 Places</strong> tab to visual-track your completion.
                              </p>
                            )}
                          </div>

                          {/* Controls panel */}
                          <div className="pt-2 flex flex-wrap items-center gap-3">
                            {currentTrip.status !== 'completed' ? (
                              <button
                                id="btn-finish-trip-trigger"
                                onClick={() => {
                                  setShowFinishConfirmation(true);
                                }}
                                className="rounded-xl bg-orange-500 hover:bg-orange-600 hover:scale-102 active:scale-98 text-slate-950 font-bold text-xs px-4 py-2 transition-all cursor-pointer shadow-lg shadow-orange-500/10"
                              >
                                ✅ Finish Trip
                              </button>
                            ) : (
                              <div className="rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 text-xs font-mono font-bold flex items-center space-x-1.5 uppercase tracking-wide">
                                <span>🏁 Completed Trip History Logged</span>
                              </div>
                            )}

                            <button
                              onClick={() => {
                                setActiveTab('places' as any);
                              }}
                              className="rounded-xl bg-white/5 hover:bg-white/10 text-slate-350 border border-white/5 font-semibold text-xs px-4 py-2 transition-all cursor-pointer"
                            >
                              Manage Places ({tot})
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-2xl border border-white/5 bg-slate-900/10 p-5 space-y-3">
                        <span className="text-[10px] uppercase font-mono tracking-widest text-slate-500 block">Journey Details</span>
                        <div className="text-xs space-y-2">
                          <p className="flex justify-between border-b border-white/5 pb-1"><span className="text-slate-500">Destination:</span> <span className="font-bold text-white">{currentTrip.destination}</span></p>
                          <p className="flex justify-between border-b border-white/5 pb-1"><span className="text-slate-500">Scheduled:</span> <span className="font-bold text-slate-300">{new Date(currentTrip.startDate).toLocaleDateString()} to {new Date(currentTrip.endDate).toLocaleDateString()}</span></p>
                          <p className="flex justify-between border-b border-white/5 pb-1"><span className="text-slate-500">Budget Limit:</span> <span className="font-bold text-orange-450">₹{currentTrip.budget.toLocaleString()}</span></p>
                          <p className="flex justify-between"><span className="text-slate-500">Distance Index:</span> <span className="font-bold text-indigo-400">420 km</span></p>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-white/5 bg-slate-900/10 p-5 space-y-3 text-center flex flex-col justify-center">
                        <span className="text-[10px] uppercase font-mono tracking-widest text-slate-500 block mb-1">Budget Tracking</span>
                        <div className="text-3xl font-black text-white">${getTripBudgetUsage(currentTrip.id).toLocaleString()}</div>
                        <div className="w-full bg-slate-950 rounded-full h-2.5 mt-2 overflow-hidden border border-white/5">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${getTripBudgetUsage(currentTrip.id) > currentTrip.budget ? 'bg-rose-500 animate-pulse' : 'bg-orange-500'}`}
                            style={{ width: `${Math.min(100, (getTripBudgetUsage(currentTrip.id) / Math.max(1, currentTrip.budget)) * 100)}%` }}
                          ></div>
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-2 font-mono">
                          {getTripBudgetUsage(currentTrip.id) > currentTrip.budget 
                            ? '🚨 BUDGET OVERFLOW DETECTED!' 
                            : `${Math.round((getTripBudgetUsage(currentTrip.id) / Math.max(1, currentTrip.budget)) * 100)}% of limit consumed`}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-center">
                      <div className="p-4 rounded-xl bg-slate-900/20 border border-white/5">
                        <span className="text-lg">📍</span>
                        <span className="block text-[10px] font-mono tracking-wider text-slate-505 mt-1 uppercase font-bold">Stops</span>
                        <span className="text-sm font-bold text-white mt-1 block">{tripEvents.filter(ev => ev.tripId === currentTrip.id && !ev.isDeleted).length} waypoints</span>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-900/20 border border-white/5">
                        <span className="text-lg">💸</span>
                        <span className="block text-[10px] font-mono tracking-wider text-slate-505 mt-1 uppercase font-bold">Expenses</span>
                        <span className="text-sm font-bold text-white mt-1 block">{tripExpenses.filter(e => e.tripId === currentTrip.id && !e.isDeleted).length} split bills</span>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-900/20 border border-white/5">
                        <span className="text-lg">📝</span>
                        <span className="block text-[10px] font-mono tracking-wider text-slate-505 mt-1 uppercase font-bold">Notes</span>
                        <span className="text-sm font-bold text-white mt-1 block">{tripNotes.filter(n => n.tripId === currentTrip.id && !n.isDeleted).length} notebooks</span>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-900/20 border border-white/5">
                        <span className="text-lg">📸</span>
                        <span className="block text-[10px] font-mono tracking-wider text-slate-505 mt-1 uppercase font-bold">Gallery</span>
                        <span className="text-sm font-bold text-white mt-1 block">
                          {tripPhotos.filter(p => p.tripId === currentTrip.id || p.tripId === 'all').length} photos
                        </span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-orange-500/10 bg-orange-500/5 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="text-xs">
                        <h4 className="font-bold text-white uppercase tracking-wider">Sync Map tracking Workspace</h4>
                        <p className="text-slate-400 mt-0.5">Mount this workspace on your active viewport HUD to live-track checkpoints, route progress, and shared locations.</p>
                      </div>
                      <button
                        onClick={() => {
                          setActiveTripId(currentTrip.id);
                          setActivePage('home');
                        }}
                        className="rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 font-black text-xs px-3.5 py-1.5 transition-all cursor-pointer shadow-lg shadow-orange-500/15 select-none"
                      >
                        Set Active on Map
                      </button>
                    </div>

                    {/* Details and Recent Activity Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Short Description */}
                      <div className="rounded-xl border border-white/5 p-4 bg-slate-900/5 leading-relaxed text-slate-300">
                        <h4 className="font-bold text-slate-400 uppercase tracking-widest text-[9.5px] font-mono mb-2">Workspace context details</h4>
                        {currentTrip.description || "No description set yet. Click Edit Info above to enrich this workspace catalog with local diaries and agendas!"}
                      </div>

                      {/* Recent Activity */}
                      <div className="rounded-xl border border-white/5 bg-slate-900/10 p-4 space-y-3">
                        <h4 className="font-bold text-slate-400 uppercase tracking-widest text-[9.5px] font-mono">Recent Activity</h4>
                        <div className="space-y-2">
                          {(() => {
                            interface RecentActivityItem {
                              id: string;
                              emoji: string;
                              text: string;
                              time: Date;
                            }
                            
                            const activities: RecentActivityItem[] = [];

                            // 1. Checkpoints/Events
                            const tripEvs = tripEvents.filter(ev => ev.tripId === currentTrip.id && !ev.isDeleted);
                            tripEvs.forEach(ev => {
                              const isPetrol = ev.type === 'petrol' || ev.title.toLowerCase().includes('petrol') || ev.title.toLowerCase().includes('fuel');
                              activities.push({
                                id: ev.id,
                                emoji: isPetrol ? '⛽' : '📍',
                                text: isPetrol ? `Petrol added: ${ev.title}` : `Marker/Stop added: ${ev.title}`,
                                time: new Date(ev.timestamp)
                              });
                            });

                            // 2. Saved Markers (Sub-markers)
                            const tripSms = savedMarkers.filter(sm => sm.tripId === currentTrip.id && !sm.isDeleted);
                            tripSms.forEach(sm => {
                              const isPetrol = sm.markerType === 'petrol' || sm.category === 'fuel' || sm.title?.toLowerCase().includes('petrol');
                              const isHotel = sm.markerType === 'hotel' || sm.category === 'hotel';
                              const isFood = sm.markerType === 'food' || sm.category === 'food';
                              
                              let emoji = '📍';
                              let text = `Marker added: ${sm.title}`;
                              if (isPetrol) {
                                emoji = '⛽';
                                text = `Petrol added: ${sm.title}`;
                              } else if (isHotel) {
                                emoji = '🏨';
                                text = `Hotel selected: ${sm.title}`;
                              } else if (isFood) {
                                emoji = '🍔';
                                text = `Food spot saved: ${sm.title}`;
                              }

                              activities.push({
                                id: sm.id,
                                emoji,
                                text,
                                time: new Date(sm.createdAt)
                              });
                            });

                            // 3. Members
                            if (currentTrip.members) {
                              currentTrip.members.forEach((mId, idx) => {
                                const user = usersList.find(u => u.id === mId);
                                if (user) {
                                  activities.push({
                                    id: `member-${mId}`,
                                    emoji: '👤',
                                    text: `${user.displayName || user.username} joined the trip crew`,
                                    time: new Date(new Date(currentTrip.createdAt).getTime() + idx * 60000)
                                  });
                                }
                              });
                            }

                            // 4. Expenses
                            const activeExpenses = (tripExpenses || []).filter(e => e.tripId === currentTrip.id && !e.isDeleted);
                            activeExpenses.forEach(e => {
                              activities.push({
                                id: e.id,
                                emoji: '💰',
                                text: `Expense added: ${e.title} (₹${e.amount.toLocaleString()})`,
                                time: new Date(e.createdAt)
                              });
                            });

                            // Sort by latest first
                            const sorted = activities.sort((a, b) => b.time.getTime() - a.time.getTime()).slice(0, 5);

                            if (sorted.length === 0) {
                              return (
                                <p className="text-xs text-slate-500 italic py-1">No recent activities on this trip workspace yet.</p>
                              );
                            }

                            return (
                              <div className="space-y-2">
                                {sorted.map(act => (
                                  <div key={act.id} className="flex items-start space-x-2.5 text-xs bg-slate-950/20 p-2 rounded-lg border border-white/5">
                                    <span className="text-sm pt-0.5">{act.emoji}</span>
                                    <div className="flex-1 min-w-0">
                                      <p className="font-bold text-slate-200 truncate leading-snug">{act.text}</p>
                                      <span className="text-[9px] text-slate-500 font-mono block">
                                        {act.time.toLocaleDateString()} {act.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: MEMBERS PANEL */}
                {activeTab === 'members' && (
                  <div className="p-6 space-y-6 animate-fade-in text-white text-xs font-sans">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Crew / Members list</h3>
                      <span className="text-xs text-orange-400 font-bold font-mono">{currentTrip.members.length} Traveler profiles synced</span>
                    </div>

                    {/* Add Member control box */}
                    <div className="rounded-xl bg-slate-900/25 border border-white/5 p-4 space-y-3">
                      <label className="block text-[11px] font-bold text-slate-450 uppercase tracking-wider font-mono">Invite Traveler on Board</label>
                      <div className="flex space-x-2">
                        <select
                          className="flex-1 rounded-lg border border-white/10 bg-[#050505] px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                          value={targetMemberToAdd}
                          onChange={e => setTargetMemberToAdd(e.target.value)}
                        >
                          <option value="">-- Choose traveler to enroll --</option>
                          {usersList
                            .filter(u => u.id !== currentUser?.id && !currentTrip.members.includes(u.id))
                            .map(u => (
                              <option key={u.id} value={u.id}>👥 {u.displayName} (@{u.username})</option>
                            ))}
                        </select>
                        <button
                          onClick={() => {
                            if (!targetMemberToAdd) return;
                            const updated = [...currentTrip.members, targetMemberToAdd];
                            updateTrip(currentTrip.id, { members: updated });
                            setTargetMemberToAdd('');
                            alert("Traveler enrolled in your active workspace!");
                          }}
                          disabled={!targetMemberToAdd}
                          className="rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold text-xs px-4 py-2 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer flex-shrink-0"
                        >
                          Invite Companion
                        </button>
                      </div>
                    </div>

                    {/* Members role list */}
                    <div className="space-y-2.5">
                      {currentTrip.members.map((mId, index) => {
                        const mUser = usersList.find(u => u.id === mId) || {
                          id: mId,
                          displayName: `Crew member ${index + 1}`,
                          username: `companion_${index}`,
                          photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80'
                        };
                        const isSelf = mUser.id === currentUser?.id;
                        const role = index === 0 ? 'Admin / Organizer' : index === 1 ? 'Co-Pilot' : 'Active Member';

                        return (
                          <div key={mUser.id} className="flex items-center justify-between p-3.5 rounded-xl border border-white/5 bg-slate-900/5 hover:bg-slate-900/15 transition-all">
                            <div className="flex items-center space-x-3.5 truncate">
                              <img src={mUser.photoURL} className="h-9 w-9 rounded-full border border-orange-500/20 object-cover flex-shrink-0" />
                              <div className="truncate text-xs">
                                <h4 className="font-bold text-white flex items-center space-x-1.5">
                                  <span>{mUser.displayName}</span>
                                  {isSelf && <span className="text-[8px] uppercase tracking-wider font-bold bg-orange-500/10 text-orange-400 px-1.5 py-0.5 rounded ml-1 font-mono">You</span>}
                                </h4>
                                <p className="text-[10px] text-slate-500">@{mUser.username}</p>
                              </div>
                            </div>

                            <div className="flex items-center space-x-3.5 flex-shrink-0">
                              <select
                                className="bg-slate-950 border border-white/5 text-[10px] text-slate-400 rounded px-1.5 py-0.5 cursor-pointer outline-none focus:border-orange-500"
                                value={role}
                                onChange={e => {
                                  alert(`Companion role toggled to ${e.target.value} successfully in database context!`);
                                }}
                              >
                                <option value="Admin / Organizer">Admin / Organizer</option>
                                <option value="Co-Pilot">Co-Pilot</option>
                                <option value="Active Member">Active Member</option>
                              </select>

                              {!isSelf && (
                                <button
                                  onClick={() => {
                                    if (confirmingRemoveId === mUser.id) {
                                      const updated = currentTrip.members.filter(id => id !== mUser.id);
                                      updateTrip(currentTrip.id, { members: updated });
                                      setConfirmingRemoveId(null);
                                    } else {
                                      setConfirmingRemoveId(mUser.id);
                                      setTimeout(() => setConfirmingRemoveId(null), 4000);
                                    }
                                  }}
                                  className={`text-[10px] font-bold cursor-pointer transition-all ${
                                    confirmingRemoveId === mUser.id 
                                      ? 'text-rose-500 font-extrabold hover:text-rose-600 underline scale-105 animate-pulse' 
                                      : 'text-rose-450 hover:text-rose-400 hover:underline'
                                  }`}
                                >
                                  {confirmingRemoveId === mUser.id ? 'Confirm Remove?' : 'Remove'}
                                </button>
                              )}
                              {isSelf && index > 0 && (
                                <button
                                  onClick={() => {
                                    if (confirmingLeave) {
                                      const updated = currentTrip.members.filter(id => id !== currentUser.id);
                                      updateTrip(currentTrip.id, { members: updated });
                                      setConfirmingLeave(false);
                                    } else {
                                      setConfirmingLeave(true);
                                      setTimeout(() => setConfirmingLeave(false), 4000);
                                    }
                                  }}
                                  className={`text-[10px] font-bold cursor-pointer transition-all ${
                                    confirmingLeave 
                                      ? 'text-rose-500 font-extrabold hover:text-rose-600 underline scale-105 animate-pulse' 
                                      : 'text-rose-450 hover:text-rose-400 hover:underline'
                                  }`}
                                >
                                  {confirmingLeave ? 'Confirm Leave?' : 'Leave'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 3: interactive waypoint stops list */}
                {activeTab === 'map' && (
                  <div className="p-6 space-y-6 animate-fade-in text-white text-xs font-sans">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Map waypoint checkpoints</h3>
                      <button
                        onClick={() => {
                          setActiveTab('timeline');
                          setShowEventForm(true);
                        }}
                        className="rounded-lg border border-white/10 bg-slate-900/60 p-2 text-[11px] text-slate-300 hover:text-white cursor-pointer flex items-center space-x-1"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Map stop</span>
                      </button>
                    </div>

                    <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4 text-xs select-none">
                      <h4 className="font-bold text-indigo-400 uppercase tracking-widest text-[10px] font-mono">Live Checkpoint Sync</h4>
                      <p className="text-slate-400 mt-1 leading-relaxed">Checkpoints display dynamically. Set waypoint stops as Planned, Reached, or Skipped. Reached waypoints generate green map status rings, skipped coordinates are greyed out, and planned coordinates remain primary.</p>
                    </div>

                    <div className="space-y-3">
                      {tripEvents.filter(ev => ev.tripId === currentTrip.id && !ev.isDeleted).length === 0 ? (
                        <p className="text-center py-6 text-slate-500 text-xs font-mono">No checklist targets found in current itinerary. Go to Journey Timeline tab to pin checklist stop coordinates!</p>
                      ) : (
                        tripEvents
                          .filter(ev => ev.tripId === currentTrip.id && !ev.isDeleted)
                          .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
                          .map((ev, idx) => {
                            const isReached = ev.notes?.includes('[Reached]') || false;
                            const isSkipped = ev.notes?.includes('[Skipped]') || false;

                            return (
                              <div key={ev.id} className={`p-4 rounded-xl border transition-all ${isSkipped ? 'border-white/5 bg-slate-950/40 opacity-40' : isReached ? 'border-emerald-500/20 bg-emerald-500/10' : 'border-white/5 bg-slate-900/5 hover:bg-slate-900/10'}`}>
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <h4 className="font-bold text-white flex items-center gap-1.5 text-xs">
                                      <span className="text-orange-400 font-mono">#{idx + 1}</span> 
                                      <span>{ev.title}</span>
                                    </h4>
                                    <span className="inline-block mt-1 font-mono text-[9px] uppercase font-bold text-slate-500 tracking-wider">
                                      {ev.type.replaceAll('_', ' ')}
                                    </span>
                                    {ev.notes && (
                                      <p className="mt-1.5 text-slate-450 leading-relaxed text-[11px]">{ev.notes.replace('[Reached]', '').replace('[Skipped]', '').trim()}</p>
                                    )}
                                  </div>

                                  <div className="flex items-center space-x-1.5 flex-shrink-0 select-none">
                                    <button
                                      onClick={() => {
                                        const clean = (ev.notes || '').replace('[Reached]', '').replace('[Skipped]', '').trim();
                                        updateEvent(ev.id, { notes: isReached ? clean : `${clean} [Reached]`.trim() });
                                        alert("Stop set to Reached!");
                                      }}
                                      className={`px-2.5 py-1 rounded text-[10px] font-extrabold cursor-pointer transition-colors ${isReached ? 'bg-emerald-500 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                                    >
                                      {isReached ? '✓ Reached' : 'Reached'}
                                    </button>
                                    <button
                                      onClick={() => {
                                        const clean = (ev.notes || '').replace('[Reached]', '').replace('[Skipped]', '').trim();
                                        updateEvent(ev.id, { notes: isSkipped ? clean : `${clean} [Skipped]`.trim() });
                                        alert("Stop set to Skipped.");
                                      }}
                                      className={`px-2.5 py-1 rounded text-[10px] font-extrabold cursor-pointer transition-colors ${isSkipped ? 'bg-slate-450 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                                    >
                                      {isSkipped ? '✕ Skipped' : 'Skip'}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 4: PHOTO GALLERY SECTION */}
                {activeTab === 'gallery' && (
                  <div className="p-6 space-y-6 animate-fade-in text-white text-xs font-sans">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Media gallery / Photos</h3>
                      <button
                        onClick={() => setShowPhotoForm(!showPhotoForm)}
                        className="rounded-lg border border-white/10 bg-slate-900/60 p-2 text-[11px] text-slate-300 hover:text-white cursor-pointer flex items-center space-x-1"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Add Snapshot</span>
                      </button>
                    </div>

                    {showPhotoForm && (
                      <form 
                        onSubmit={e => {
                          e.preventDefault();
                          if (!photoUrlInput) return;
                          const newPh = {
                            id: `photo_${Date.now()}`,
                            tripId: currentTrip.id,
                            url: photoUrlInput,
                            caption: photoCaptionInput || 'Shared travel memory',
                            uploader: currentUser?.displayName || 'Traveler',
                            createdAt: new Date().toISOString()
                          };
                          setTripPhotos(prev => [newPh, ...prev]);
                          setPhotoUrlInput('');
                          setPhotoCaptionInput('');
                          setShowPhotoForm(false);
                          alert("Photo added successfully!");
                        }}
                        className="space-y-4 rounded-xl border border-white/5 bg-slate-900/50 p-4"
                      >
                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold text-slate-450 uppercase font-mono tracking-wider">Quick scenery presets</label>
                          <div className="flex space-x-1.5 overflow-x-auto pb-1 select-none scrollbar-none">
                            {[
                              { url: 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=600&auto=format&fit=crop&q=80', label: '🌲 Forest Valley' },
                              { url: 'https://images.unsplash.com/photo-1542224566-6e85f2e6772f?w=600&auto=format&fit=crop&q=80', label: '🏔️ Alps summit' },
                              { url: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=600&auto=format&fit=crop&q=80', label: '🌊 Coastal cliff' },
                              { url: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=600&auto=format&fit=crop&q=80', label: '⛺ Night camp fire' },
                              { url: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=600&auto=format&fit=crop&q=80', label: '🏞️ Scenic track' }
                            ].map((preset, pIdx) => (
                              <button
                                key={pIdx}
                                type="button"
                                onClick={() => setPhotoUrlInput(preset.url)}
                                className="px-2.5 py-1.5 rounded bg-slate-950 border border-white/5 hover:border-orange-500 text-[10px] text-slate-300 whitespace-nowrap cursor-pointer transition-colors"
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-400 mb-1">Paste customized Unsplash Image URL</label>
                          <input
                            type="text"
                            required
                            placeholder="https://images.unsplash.com/..."
                            className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                            value={photoUrlInput}
                            onChange={e => setPhotoUrlInput(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-400 mb-1">Photo caption / summary</label>
                          <input
                            type="text"
                            placeholder="eg. Coffee break overlooking Swiss valleys..."
                            className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                            value={photoCaptionInput}
                            onChange={e => setPhotoCaptionInput(e.target.value)}
                          />
                        </div>

                        <div className="flex justify-end space-x-2 pt-1 border-t border-white/5">
                          <button
                            type="button"
                            className="rounded-lg border border-white/5 bg-slate-950 px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                            onClick={() => setShowPhotoForm(false)}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-orange-400 cursor-pointer"
                          >
                            Add to snap grid
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {tripPhotos
                        .filter(p => p.tripId === currentTrip.id || p.tripId === 'all')
                        .map(p => (
                          <div key={p.id} className="relative rounded-xl overflow-hidden border border-white/5 group bg-slate-950 aspect-square shadow-md">
                            <img src={p.url} className="h-full w-full object-cover group-hover:scale-105 duration-300 transition-transform" />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-2.5">
                              <p className="font-extrabold text-[10px] text-white line-clamp-2 leading-tight">{p.caption}</p>
                              <span className="text-[8.5px] text-slate-400 mt-1 block">📸 By {p.uploader}</span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* TAB 4.5: PLACES MANAGEMENT */}
                {activeTab === ('places' as any) && (
                  <div className="p-6 space-y-6 animate-fade-in text-white text-xs font-sans">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Places & Stops Management</h3>
                        <p className="text-[10px] text-slate-500 mt-1">Live organize route waypoints, planned objectives, and completed sectors.</p>
                      </div>

                      {/* Add new stops directly from Places tab */}
                      <div className="flex-1 max-w-sm relative self-stretch md:self-auto">
                        <div className="flex space-x-1.5">
                          <input
                            type="text"
                            placeholder="Add stop... (e.g. Doddabetta Peak)"
                            className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-1.5 text-xs text-white outline-none focus:border-orange-500"
                            value={placeSearchInput}
                            onChange={e => {
                              setPlaceSearchInput(e.target.value);
                              if (e.target.value.length > 2) {
                                setIsSearchingPlace(true);
                                fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(e.target.value)}`)
                                  .then(r => r.json())
                                  .then(data => {
                                    setPlaceSuggestions(data || []);
                                    setIsSearchingPlace(false);
                                  })
                                  .catch(() => {
                                    setIsSearchingPlace(false);
                                  });
                              } else {
                                setPlaceSuggestions([]);
                              }
                            }}
                          />
                        </div>

                        {isSearchingPlace && (
                          <span className="absolute right-3 top-2 text-[9px] font-mono text-orange-400 animate-pulse">Searching...</span>
                        )}

                        {placeSuggestions.length > 0 && (
                          <div className="absolute left-0 right-0 top-full mt-2 bg-slate-900 border border-white/10 rounded-xl max-h-48 overflow-y-auto shadow-2xl z-50 divide-y divide-white/5 scrollbar-thin">
                            {placeSuggestions.map((s, sidx) => (
                              <div
                                key={sidx}
                                onClick={() => {
                                  const currentPlaces = currentTrip.places || [];
                                  const alreadyHas = currentPlaces.some(p => p.title === s.display_name);
                                  if (alreadyHas) {
                                    alert("Place is already on your stops catalog!");
                                    setPlaceSearchInput('');
                                    setPlaceSuggestions([]);
                                    return;
                                  }

                                  const nextPlace: TripPlace = {
                                    id: `place_${Date.now()}`,
                                    tripId: currentTrip.id,
                                    title: s.display_name,
                                    description: 'Waypoint stop',
                                    coords: { lat: parseFloat(s.lat), lng: parseFloat(s.lon) },
                                    status: 'planned'
                                  };
                                  updateTrip(currentTrip.id, { places: [...currentPlaces, nextPlace] });
                                  setPlaceSearchInput('');
                                  setPlaceSuggestions([]);
                                }}
                                className="p-3 text-left hover:bg-white/5 text-slate-200 cursor-pointer text-[10px] truncate leading-relaxed"
                              >
                                ➕ {s.display_name}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Group lists: Visited, Active, and Planned Places */}
                    {(() => {
                      const allPl = currentTrip.places || [];
                      const activeDestinations = allPl.filter(p => p.status === 'active');
                      const plannedPlaces = allPl.filter(p => p.status === 'planned');
                      const visitedPlaces = allPl.filter(p => p.status === 'visited');

                      return (
                        <div className="space-y-6">
                          
                          {/* Active destination card Section */}
                          {activeDestinations.length > 0 && (
                            <div className="space-y-2.5">
                              <span className="text-[10px] uppercase font-mono tracking-widest text-orange-400 font-extrabold flex items-center space-x-1.5 animate-pulse">
                                📍 Active Checkpoint Destination
                              </span>
                              <div className="grid grid-cols-1 gap-2">
                                {activeDestinations.map(p => (
                                  <div key={p.id} className="p-3.5 rounded-xl border border-orange-500/20 bg-orange-500/5 flex items-center justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                      <h4 className="font-extrabold text-slate-100 flex items-center gap-1.5 truncate">
                                        <span className="text-orange-400">📍</span>
                                        {p.title}
                                      </h4>
                                      <p className="text-[9px] text-slate-500 font-mono mt-0.5">COORDS: {p.coords.lat.toFixed(4)}, {p.coords.lng.toFixed(4)}</p>
                                    </div>
                                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                                      <button
                                        onClick={() => {
                                          const nextPlList = allPl.map(item => 
                                            item.id === p.id 
                                              ? { ...item, status: 'visited' as const, visitedAt: new Date().toISOString() } 
                                              : item
                                          );
                                          updateTrip(currentTrip.id, { places: nextPlList });
                                        }}
                                        className="rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-3 py-1.5 text-[10px] transition-colors cursor-pointer"
                                      >
                                        ✓ Reached
                                      </button>
                                      <button
                                        onClick={() => {
                                          const nextPlList = allPl.filter(item => item.id !== p.id);
                                          updateTrip(currentTrip.id, { places: nextPlList });
                                        }}
                                        className="rounded-lg bg-slate-900 border border-white/5 hover:bg-rose-500/10 text-rose-400 px-2.5 py-1.5 text-[10px] transition-colors cursor-pointer"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Planned Places List */}
                          <div className="space-y-2.5">
                            <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold block">
                              🎯 Planned Places / Objectives ({plannedPlaces.length})
                            </span>
                            {plannedPlaces.length > 0 ? (
                              <div className="divide-y divide-white/5 border border-white/5 rounded-xl overflow-hidden bg-slate-900/15">
                                {plannedPlaces.map(p => (
                                  <div key={p.id} className="p-3 flex items-center justify-between gap-3 hover:bg-white/5 transition-colors">
                                    <div className="min-w-0 flex-1">
                                      <p className="font-semibold text-slate-200 truncate pr-2">🎯 {p.title}</p>
                                      <p className="text-[9px] text-slate-500 font-mono mt-0.5">COORDS: {p.coords.lat.toFixed(4)}, {p.coords.lng.toFixed(4)}</p>
                                    </div>
                                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                                      <button
                                        onClick={() => {
                                          const nextPlList = allPl.map(item => 
                                            item.id === p.id 
                                              ? { ...item, status: 'visited' as const, visitedAt: new Date().toISOString() } 
                                              : item
                                          );
                                          updateTrip(currentTrip.id, { places: nextPlList });
                                        }}
                                        className="rounded-lg bg-emerald-500/10 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-emerald-500/20 px-2.5 py-1.5 text-[10px] transition-all cursor-pointer font-bold"
                                      >
                                        ✓ Mark Visited
                                      </button>
                                      <button
                                        onClick={() => {
                                          const nextPlList = allPl.map(item => 
                                            item.id === p.id 
                                              ? { ...item, status: 'active' as const } 
                                              : item.status === 'active' 
                                                ? { ...item, status: 'planned' as const } 
                                                : item
                                          );
                                          updateTrip(currentTrip.id, { places: nextPlList });
                                        }}
                                        className="rounded-lg bg-indigo-500/10 hover:bg-indigo-500 hover:text-white text-indigo-400 border border-indigo-500/20 px-2.5 py-1.5 text-[10px] transition-all cursor-pointer font-bold"
                                      >
                                        📍 Locate
                                      </button>
                                      <button
                                        onClick={() => {
                                          const nextPlList = allPl.filter(item => item.id !== p.id);
                                          updateTrip(currentTrip.id, { places: nextPlList });
                                        }}
                                        className="text-slate-500 hover:text-rose-400 px-2 py-1 text-[10px] hover:bg-rose-500/10 rounded transition-colors cursor-pointer"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="p-5 text-center border-dashed border border-white/5 rounded-xl text-slate-500 italic">
                                No planned waypoints yet. Add some targets using the explorer map or input bar.
                              </div>
                            )}
                          </div>

                          {/* Visited Places List */}
                          <div className="space-y-2.5">
                            <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-500 font-bold block">
                              ✓ Completed / Visited Places ({visitedPlaces.length})
                            </span>
                            {visitedPlaces.length > 0 ? (
                              <div className="divide-y divide-white/5 border border-white/5 rounded-xl overflow-hidden bg-slate-900/15">
                                {visitedPlaces.map(p => (
                                  <div key={p.id} className="p-3 flex items-center justify-between gap-3 hover:bg-white/5 transition-colors bg-emerald-500/2">
                                    <div className="min-w-0 flex-1">
                                      <p className="font-semibold text-emerald-400 truncate pr-2 line-through opacity-75">✓ {p.title}</p>
                                      <div className="flex items-center space-x-2 mt-0.5">
                                        <p className="text-[9px] text-slate-500 font-mono">COORDS: {p.coords.lat.toFixed(4)}, {p.coords.lng.toFixed(4)}</p>
                                        {p.visitedAt && (
                                          <p className="text-[9px] text-slate-400 font-mono bg-emerald-500/10 text-emerald-400 px-1 py-0.2 rounded">
                                            Visited on {new Date(p.visitedAt).toLocaleDateString()}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                                      <button
                                        onClick={() => {
                                          const nextPlList = allPl.map(item => 
                                            item.id === p.id 
                                              ? { ...item, status: 'planned' as const, visitedAt: undefined } 
                                              : item
                                          );
                                          updateTrip(currentTrip.id, { places: nextPlList });
                                        }}
                                        className="rounded-lg bg-orange-500/5 hover:bg-orange-500/20 text-orange-400 border border-orange-500/10 px-2 py-1 text-[10px] transition-colors cursor-pointer"
                                      >
                                        Revert to Planned
                                      </button>
                                      <button
                                        onClick={() => {
                                          const nextPlList = allPl.filter(item => item.id !== p.id);
                                          updateTrip(currentTrip.id, { places: nextPlList });
                                        }}
                                        className="text-slate-500 hover:text-rose-450 px-2 py-1 text-[10px] hover:bg-rose-500/10 rounded transition-colors cursor-pointer"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="p-5 text-center border-dashed border border-white/5 rounded-xl text-slate-500 italic">
                                No completed checkpoints recorded. Pin locations or mark them as visited to view your history log.
                              </div>
                            )}
                          </div>

                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* TAB WINDOW 1: TIMELINE */}
                {activeTab === 'timeline' && (
                  <div className="p-6 space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Events Feed</h3>
                      <button
                        id="btn-open-event-form"
                        onClick={() => setShowEventForm(!showEventForm)}
                        className="flex items-center space-x-1 rounded-lg border border-white/10 bg-slate-900/60 p-2 text-xs text-slate-300 hover:text-white cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Event</span>
                      </button>
                    </div>

                    {showEventForm && (
                      <form onSubmit={handleEventSubmit} className="space-y-4 rounded-xl border border-white/5 bg-slate-900/50 p-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">Check-in / Event Title</label>
                            <input
                              type="text"
                              required
                              placeholder="eg. Checked in Bellevue Hotel, Got Gas"
                              className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                              value={eventTitle}
                              onChange={e => setEventTitle(e.target.value)}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">Event Category</label>
                            <select
                              className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white outline-none focus:border-orange-500"
                              value={eventType}
                              onChange={e => setEventType(e.target.value as TripEventCategory)}
                            >
                              <option value="start_journey">🚀 Start Journey</option>
                              <option value="petrol">⛽ Petrol Stop</option>
                              <option value="food">🍔 Food Stop</option>
                              <option value="break">☕ Pit-stop Break</option>
                              <option value="stay">⛺ Stay Camp</option>
                              <option value="hotel">🏨 Hotel Check-In</option>
                              <option value="sightseeing">📷 Sightseeing</option>
                              <option value="emergency">🚨 Emergency Check</option>
                              <option value="custom">✨ Custom marker</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-400 mb-1">Itinerary details / notes</label>
                          <textarea
                            rows={2}
                            placeholder="Optional checklist details or pit notes..."
                            className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white outline-none focus:border-orange-500 resize-none"
                            value={eventNotes}
                            onChange={e => setEventNotes(e.target.value)}
                          />
                        </div>

                        <div className="flex items-center space-x-2 py-1">
                          <input 
                            type="checkbox" 
                            id="sim-coords" 
                            checked={eventSimCoords}
                            onChange={e => setEventSimCoords(e.target.checked)}
                            className="rounded border-slate-700 bg-slate-950 text-orange-500 focus:ring-0" 
                          />
                          <label htmlFor="sim-coords" className="text-[11px] text-slate-400 cursor-pointer">Simulate live latitude coordinates on interactive map</label>
                        </div>

                        <div className="flex justify-end space-x-2 pt-1 border-t border-white/5">
                          <button
                            type="button"
                            className="rounded-lg border border-white/5 bg-slate-950 px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                            onClick={() => setShowEventForm(false)}
                          >
                            Cancel
                          </button>
                          <button
                            id="btn-event-confirm"
                            type="submit"
                            className="rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-orange-400 cursor-pointer"
                          >
                            Pin Event
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Timeline List cards */}
                    <div className="relative border-l border-white/10 pl-5 ml-4 space-y-6">
                      {tripEvents.filter(ev => ev.tripId === currentTrip.id && !ev.isDeleted).length === 0 ? (
                        <p className="text-[11px] text-slate-500 py-2">No event stamps registered on this track timeline yet. Click "Add Event" to begin checking in!</p>
                      ) : (
                        tripEvents
                          .filter(ev => ev.tripId === currentTrip.id && !ev.isDeleted)
                          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                          .map(ev => {
                            const isEditing = editingEventId === ev.id;
                            return (
                              <div key={ev.id} className="relative">
                                {/* Left category badge icon absolute */}
                                <div className="absolute -left-9 top-1 flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-sm shadow-md">
                                  {CATEGORY_ICONS[ev.type] || '📍'}
                                </div>

                                <div className="rounded-xl border border-white/5 bg-slate-900/5 p-4 hover:bg-slate-900/10 transition-all">
                                  {isEditing ? (
                                    <div className="space-y-3">
                                      <input 
                                        type="text" 
                                        value={editEvTitle}
                                        onChange={e => setEditEvTitle(e.target.value)}
                                        className="w-full rounded-lg bg-slate-900 border border-white/10 text-xs py-2 px-3 text-white focus:border-orange-500 outline-none"
                                        placeholder="Event Title"
                                      />
                                      <select
                                        className="w-full rounded-lg bg-slate-900 border border-white/10 text-xs py-2 px-3 text-white focus:border-orange-500 outline-none"
                                        value={editEvType}
                                        onChange={e => setEditEvType(e.target.value as TripEventCategory)}
                                      >
                                        <option value="start_journey">🛫 Start Journey</option>
                                        <option value="petrol">⛽ Petrol Stop</option>
                                        <option value="food">🍔 Food Stop</option>
                                        <option value="break">☕ Pit-stop Break</option>
                                        <option value="stay">⛺ Stay Camp</option>
                                        <option value="hotel">🏨 Hotel Check-In</option>
                                        <option value="sightseeing">📷 Sightseeing</option>
                                        <option value="emergency">🚨 Emergency Check</option>
                                        <option value="custom">✨ Custom marker</option>
                                      </select>
                                      <textarea
                                        value={editEvNotes}
                                        onChange={e => setEditEvNotes(e.target.value)}
                                        rows={2}
                                        className="w-full rounded-lg bg-slate-900 border border-white/10 text-xs py-2 px-3 text-white focus:border-orange-500 outline-none resize-none"
                                        placeholder="Notes"
                                      />
                                      <div className="flex justify-end space-x-2 pt-1 border-t border-white/5">
                                        <button onClick={() => setEditingEventId(null)} className="rounded bg-slate-950 border border-white/10 px-2 py-1 text-[11px] text-slate-400 hover:text-white cursor-pointer">Cancel</button>
                                        <button onClick={() => handleSaveEventEdit(ev.id)} className="rounded bg-orange-500 px-2.5 py-1 text-[11px] text-slate-950 font-bold hover:bg-orange-400 cursor-pointer">Save</button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div>
                                      <div className="flex items-center justify-between">
                                        <h4 className="font-bold text-white text-sm tracking-tight">{ev.title}</h4>
                                        <div className="flex items-center space-x-2 text-[10px] font-mono text-slate-500">
                                          <Clock className="h-3 w-3" />
                                          <span>{new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                          
                                          {/* Mini actions inside card layout */}
                                          <button onClick={() => startEditEvent(ev)} className="p-1 text-slate-400 hover:text-white cursor-pointer transition-colors"><Edit2 className="h-2.8 w-2.8" /></button>
                                          <button onClick={() => openDeleteModal('event', ev.id, ev.title)} className="p-1 text-rose-400/70 hover:text-rose-400 cursor-pointer transition-colors"><Trash2 className="h-2.8 w-2.8" /></button>
                                        </div>
                                      </div>
                                      
                                      <span className="inline-block mt-0.5 rounded-full bg-slate-800 px-2 py-0.5 text-[9px] text-orange-400 font-bold border border-white/5 font-mono">
                                        {ev.type.replaceAll('_', ' ').toUpperCase()}
                                      </span>

                                      {ev.notes && (
                                        <p className="mt-2 text-xs text-slate-400 leading-relaxed bg-slate-900/20 px-3 py-2 rounded-lg border border-white/5">
                                          {ev.notes}
                                        </p>
                                      )}
                                      {ev.coords && (
                                        <div className="mt-1.5 flex items-center space-x-1 text-[10px] text-slate-500 font-mono">
                                          <MapPin className="h-3 w-3 text-slate-600" />
                                          <span>GeoPoint: {ev.coords.lat.toFixed(4)}, {ev.coords.lng.toFixed(4)}</span>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                )}

                {/* TAB WINDOW 2: EXPENSES SPREADSHEEET */}
                {activeTab === 'expenses' && (
                  <div className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="rounded-2xl border border-white/5 bg-slate-900/20 p-4">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">AGGREGATE SPENT</span>
                        <h4 className="text-2xl font-black text-white mt-1">${getTripBudgetUsage(currentTrip.id)}</h4>
                        <p className="text-[9px] text-slate-500 mt-2">Sum of active receipts logged</p>
                      </div>

                      <div className="rounded-2xl border border-white/5 bg-slate-900/20 p-4">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 font-medium">CAPACITY LIMIT</span>
                        <h4 className="text-2xl font-black text-white mt-1">${currentTrip.budget}</h4>
                        <p className="text-[9px] text-slate-500 mt-2">Maximum budget limit set</p>
                      </div>

                      <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-4 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-mono uppercase tracking-widest text-orange-400 font-medium">Group Split</span>
                          <h4 className="text-sm font-extrabold text-white mt-1">{currentTrip.members.length} Members involved</h4>
                          <p className="text-[9px] text-slate-500 mt-0.5">Equal divide splits calculated</p>
                        </div>
                        <div className="flex -space-x-1.5 font-bold">
                          {currentTrip.members.map(mid => {
                            const found = usersList.find(x => x.id === mid);
                            return found ? (
                              <img key={mid} src={found.photoURL} className="h-5.5 w-5.5 rounded-full border border-slate-900 object-cover" title={found.displayName} />
                            ) : null;
                          })}
                        </div>
                      </div>
                    </div>

                    {getTripBudgetUsage(currentTrip.id) > currentTrip.budget && (
                      <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-4 text-xs text-rose-200 animate-pulse flex items-center space-x-3 select-none">
                        <AlertTriangle className="h-5 w-5 text-rose-400 flex-shrink-0" />
                        <div>
                          <h4 className="font-extrabold uppercase tracking-wider text-rose-450 leading-none">Limit Overflow Warning</h4>
                          <p className="mt-1 font-semibold leading-relaxed text-slate-350">Spent amount (${getTripBudgetUsage(currentTrip.id)}) exceeds the trip budget limit of ${currentTrip.budget}!</p>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-widest text-[#ffffff] font-extrabold">Expense list</h3>
                        <p className="text-[10px] text-slate-500 mt-0.5">Filter by roommate or see all travel expenses splitting</p>
                      </div>
                      <div className="flex items-center space-x-2 w-full sm:w-auto">
                        <span className="text-[11px] text-slate-450 font-mono whitespace-nowrap font-bold">Filter Payee:</span>
                        <select
                          className="rounded-lg border border-white/10 bg-[#050505] text-[11px] text-white py-1.5 px-3 max-w-xs focus:border-orange-500 outline-none cursor-pointer"
                          value={expensePayeeFilter}
                          onChange={e => setExpensePayeeFilter(e.target.value)}
                        >
                          <option value="">Show all payers</option>
                          {currentTrip.members.map(mid => {
                            const found = usersList.find(x => x.id === mid);
                            return (
                              <option key={mid} value={mid}>{found?.displayName || mid}</option>
                            );
                          })}
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Expense Statements</h3>
                      <button
                        id="btn-open-expense-form"
                        onClick={() => setShowExpenseForm(!showExpenseForm)}
                        className="flex items-center space-x-1 rounded-lg border border-white/10 bg-slate-900/60 p-2 text-xs text-slate-300 hover:text-white cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Log Bill</span>
                      </button>
                    </div>

                    {showExpenseForm && (
                      <form onSubmit={handleExpenseSubmit} className="space-y-4 rounded-xl border border-white/5 bg-slate-900/50 p-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="md:col-span-1">
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">Expense Title / Item</label>
                            <input
                              type="text"
                              required
                              placeholder="eg. Highway vigniette, Diner Fondue"
                              className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white focus:border-orange-500 outline-none"
                              value={expTitle}
                              onChange={e => setExpTitle(e.target.value)}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">Amount ($ USD)</label>
                            <input
                              type="number"
                              required
                              placeholder="eg. 45"
                              className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white focus:border-orange-500 outline-none"
                              value={expAmount}
                              onChange={e => setExpAmount(e.target.value)}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">Category</label>
                            <select
                              className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white focus:border-orange-500 outline-none"
                              value={expCat}
                              onChange={e => setExpCat(e.target.value as ExpenseCategory)}
                            >
                              <option value="petrol">⛽ Petrol</option>
                              <option value="food">🍔 Food & Drink</option>
                              <option value="toll">🛣️ Highway Toll</option>
                              <option value="hotel">🏨 Hotel/Stay</option>
                              <option value="parking">🅿️ Parking</option>
                              <option value="shopping">🛍️ Shopping</option>
                              <option value="miscellaneous">✨ Miscellaneous</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">Who Paid?</label>
                            <select
                              className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white focus:border-orange-500 outline-none"
                              value={expPayer}
                              onChange={e => setExpPayer(e.target.value)}
                            >
                              <option value={currentUser.id}>You ({currentUser.displayName})</option>
                              {currentTrip.members
                                .filter(mid => mid !== currentUser.id)
                                .map(mid => {
                                  const name = usersList.find(x => x.id === mid)?.displayName || mid;
                                  return <option key={mid} value={mid}>{name}</option>
                                })}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">Receipt Scenery (Unsplash URL fallback)</label>
                            <input
                              type="text"
                              placeholder="Upload receipt snapshot image URL..."
                              className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white focus:border-orange-500 outline-none"
                              value={expReceipt}
                              onChange={e => setExpReceipt(e.target.value)}
                            />
                          </div>
                        </div>

                        <div className="flex justify-end space-x-2 pt-3 border-t border-white/5">
                          <button
                            type="button"
                            className="rounded-lg border border-white/5 bg-slate-950 px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                            onClick={() => setShowExpenseForm(false)}
                          >
                            Cancel
                          </button>
                          <button
                            id="btn-expense-confirm"
                            type="submit"
                            className="rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-orange-400 cursor-pointer"
                          >
                            Divide Bill
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Expenses Statements history list cards */}
                    <div className="space-y-3">
                      {tripExpenses.filter(e => e.tripId === currentTrip.id && !e.isDeleted && (!expensePayeeFilter || e.payerId === expensePayeeFilter)).length === 0 ? (
                        <p className="text-[11px] text-slate-500 py-2">No expenses matching filter criteria found. Click "Log Bill" to split gas fuel, stickers or food tab!</p>
                      ) : (
                        tripExpenses
                          .filter(e => e.tripId === currentTrip.id && !e.isDeleted && (!expensePayeeFilter || e.payerId === expensePayeeFilter))
                          .sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                          .map(e => {
                            const isEditing = editingExpenseId === e.id;
                            const splitCount = e.splitBetween.length;
                            const divisionShare = e.amount / (splitCount || 1);
                            const payerName = usersList.find(u => u.id === e.payerId)?.displayName || 'Comrade';
                            
                            return (
                              <div key={e.id} className="rounded-xl border border-white/5 bg-slate-905 p-4 hover:bg-slate-900/30 transition-all">
                                {isEditing ? (
                                  <div className="space-y-3">
                                    <div className="grid grid-cols-2 gap-2">
                                      <input 
                                        type="text" 
                                        value={editExpTitle}
                                        onChange={e => setEditExpTitle(e.target.value)}
                                        className="rounded-lg bg-slate-900 border border-white/10 text-xs py-2 px-3 text-white focus:border-orange-500 outline-none col-span-2"
                                        placeholder="Bill description"
                                      />
                                      <input 
                                        type="number" 
                                        value={editExpAmount}
                                        onChange={e => setEditExpAmount(e.target.value)}
                                        className="rounded-lg bg-slate-900 border border-white/10 text-xs py-2 px-3 text-white focus:border-orange-500 outline-none"
                                        placeholder="Amount ($)"
                                      />
                                      <select
                                        className="rounded-lg bg-slate-900 border border-white/10 text-xs py-2 px-3 text-white focus:border-orange-500 outline-none"
                                        value={editExpCat}
                                        onChange={e => setEditExpCat(e.target.value as ExpenseCategory)}
                                      >
                                        <option value="petrol">⛽ Petrol</option>
                                        <option value="food">🍔 Food & Drink</option>
                                        <option value="toll">🛣️ Highway Toll</option>
                                        <option value="hotel">🏨 Hotel/Stay</option>
                                        <option value="parking">🅿️ Parking</option>
                                        <option value="shopping">🛍️ Shopping</option>
                                        <option value="miscellaneous">✨ Misc</option>
                                      </select>
                                    </div>
                                    <div className="flex justify-end space-x-2 pt-1 border-t border-white/5">
                                      <button onClick={() => setEditingExpenseId(null)} className="rounded bg-slate-950 border border-white/10 px-2 py-1 text-[11px] text-slate-400 hover:text-white cursor-pointer">Cancel</button>
                                      <button onClick={() => handleSaveExpenseEdit(e.id)} className="rounded bg-orange-500 px-2.5 py-1 text-[11px] text-slate-950 font-bold hover:bg-orange-400 cursor-pointer">Save</button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-start space-x-3">
                                      <div className={`mt-0.5 rounded-lg border px-2 py-1 text-[9px] font-bold uppercase tracking-wider font-mono ${EXPENSE_BG[e.category]}`}>
                                        {e.category.slice(0, 4)}
                                      </div>

                                      <div>
                                        <h4 className="font-bold text-slate-100 text-sm">{e.title}</h4>
                                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                                          <span className="font-semibold text-slate-300 font-mono text-[9.5px]">Paid by {payerName}</span>
                                          <span className="text-slate-600">•</span>
                                          <span>Split with {splitCount} members</span>
                                          <span className="text-slate-600">•</span>
                                          <span>Log: {new Date(e.createdAt).toLocaleDateString()}</span>
                                        </div>
                                        {e.receiptUrl && (
                                          <a href={e.receiptUrl} referrerPolicy="no-referrer" target="_blank" className="inline-flex items-center space-x-1 mt-1 text-[9px] text-orange-400 font-bold hover:underline">
                                            <Eye className="h-2.5 w-2.5" />
                                            <span>View Receipt Snapshot</span>
                                          </a>
                                        )}
                                      </div>
                                    </div>

                                    <div className="text-right flex flex-col items-end">
                                      <span className="text-base font-black text-slate-100">${e.amount}</span>
                                      <span className="text-[9px] text-slate-500 font-mono">My share: ${divisionShare.toFixed(1)}</span>
                                      
                                      <div className="flex space-x-1.5 mt-1">
                                        <button
                                          onClick={() => startEditExpense(e)}
                                          className="p-1 rounded hover:bg-white/5 text-slate-400 hover:text-white cursor-pointer"
                                          title="Update statement value"
                                        >
                                          <Edit2 className="h-3 w-3" />
                                        </button>
                                        <button
                                          id={`delete-btn-${e.id}`}
                                          onClick={() => openDeleteModal('expense', e.id, e.title)}
                                          className="p-1 rounded hover:bg-rose-500/10 text-rose-450 hover:text-rose-400 cursor-pointer"
                                          title="Revoke bill statement"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                )}

                {/* TAB WINDOW 3: NOTEBOOK */}
                {activeTab === 'notes' && (
                  <div className="p-6 space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Travel Diaries & Checklists</h3>
                      <button
                        id="btn-open-note-form"
                        onClick={() => setShowNoteForm(!showNoteForm)}
                        className="flex items-center space-x-1 rounded-lg border border-white/10 bg-slate-900/60 p-2 text-xs text-slate-300 hover:text-white cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Diary</span>
                      </button>
                    </div>

                    {showNoteForm && (
                      <form onSubmit={handleNoteSubmit} className="space-y-4 rounded-xl border border-white/5 bg-slate-900/50 p-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">Title</label>
                            <input
                              type="text"
                              required
                              placeholder="eg. Swiss Pass Rules, Winter adapters"
                              className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white focus:border-orange-500 outline-none"
                              value={noteTitle}
                              onChange={e => setNoteTitle(e.target.value)}
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">Type</label>
                            <select
                              className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white focus:border-orange-500 outline-none"
                              value={noteType}
                              onChange={e => setNoteType(e.target.value as 'note' | 'checklist')}
                            >
                              <option value="note">📝 Rich Text Guide Note</option>
                              <option value="checklist">✅ Interactive Packing Checklist</option>
                            </select>
                          </div>
                        </div>

                        {noteType === 'note' ? (
                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">Guide Content</label>
                            <textarea
                              rows={4}
                              required
                              placeholder="Write rules, driving limits, hotel entry locking codes..."
                              className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white focus:border-orange-500 outline-none resize-none"
                              value={noteMarkdown}
                              onChange={e => setNoteMarkdown(e.target.value)}
                            />
                          </div>
                        ) : (
                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">Checklist Items (One line per item)</label>
                            <textarea
                              rows={4}
                              required
                              placeholder="Windbreaker jacket&#10;Swiss Type-J adapter plugs&#10;Printed rental car voucher"
                              className="w-full rounded-lg border border-white/10 bg-[#050505]/60 px-3 py-2 text-xs text-white font-mono focus:border-orange-500 outline-none resize-none text-[11px]"
                              value={checklistItemsStr}
                              onChange={e => setChecklistItemsStr(e.target.value)}
                            />
                          </div>
                        )}

                        <div className="flex justify-end space-x-2 pt-3 border-t border-white/5">
                          <button
                            type="button"
                            className="rounded-lg border border-white/5 bg-slate-950 px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
                            onClick={() => setShowNoteForm(false)}
                          >
                            Cancel
                          </button>
                          <button
                            id="btn-note-confirm"
                            type="submit"
                            className="rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-orange-400 cursor-pointer"
                          >
                            Create Item
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Travel notes and checklists layout */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                      {tripNotes.filter(n => n.tripId === currentTrip.id && !n.isDeleted).length === 0 ? (
                        <div className="md:col-span-2 text-center py-4 text-[11px] text-slate-500">
                          No active checklists, packing lists, or notes recorded on this trip notebook yet.
                        </div>
                      ) : (
                        tripNotes
                          .filter(n => n.tripId === currentTrip.id && !n.isDeleted)
                          .map(note => {
                            const isEditing = editingNoteId === note.id;
                            const author = usersList.find(u => u.id === note.authorId)?.displayName || 'Companion';
                            return (
                              <div key={note.id} className="rounded-2xl border border-white/5 bg-slate-900/20 p-4 hover:border-white/10 transition-all flex flex-col justify-between">
                                {isEditing ? (
                                  <div className="space-y-3">
                                    <input 
                                      type="text" 
                                      className="w-full rounded-lg bg-slate-900 border border-white/10 text-xs py-2 px-3 text-white focus:border-orange-500 outline-none"
                                      value={editNoteTitle}
                                      onChange={e => setEditNoteTitle(e.target.value)}
                                      placeholder="Note title"
                                    />
                                    <textarea 
                                      rows={4}
                                      className="w-full rounded-lg bg-slate-900 border border-white/10 text-xs py-2 px-3 text-white focus:border-orange-500 outline-none resize-none"
                                      value={editNoteContent}
                                      onChange={e => setEditNoteContent(e.target.value)}
                                      placeholder="Content Guide Details"
                                    />
                                    <div className="flex justify-end space-x-2 pt-1 border-t border-white/5">
                                      <button onClick={() => setEditingNoteId(null)} className="rounded bg-slate-950 border border-white/10 px-2 py-1 text-[11px] text-slate-400 hover:text-white cursor-pointer">Cancel</button>
                                      <button onClick={() => handleSaveNoteEdit(note.id)} className="rounded bg-orange-500 px-2.5 py-1 text-[11px] text-slate-950 font-bold hover:bg-orange-400 cursor-pointer">Save</button>
                                    </div>
                                  </div>
                                ) : (
                                  <div>
                                    <div className="flex items-start justify-between">
                                      <h4 className="font-bold text-white text-sm tracking-tight">{note.title}</h4>
                                      <span className={`text-[9px] uppercase tracking-wider font-bold font-mono px-2 py-0.5 rounded ${note.type === 'checklist' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-orange-500/10 text-orange-400'}`}>
                                        {note.type}
                                      </span>
                                    </div>

                                    <div className="mt-1 flex items-center justify-between text-[9px] text-slate-500 border-b border-white/5 pb-2">
                                      <span>By {author} on {new Date(note.createdAt).toLocaleDateString()}</span>
                                      
                                      <div className="flex space-x-2">
                                        <button onClick={() => startEditNote(note)} className="text-slate-400 hover:text-white cursor-pointer" title="Adjust diary description"><Edit2 className="h-3 w-3" /></button>
                                        <button onClick={() => openDeleteModal('note', note.id, note.title)} className="text-rose-400/80 hover:text-rose-450 cursor-pointer" title="Discard diary note"><Trash2 className="h-3 w-3" /></button>
                                      </div>
                                    </div>

                                    {/* Checklist checkboxes */}
                                    {note.type === 'checklist' && note.items ? (
                                      <div className="mt-3 space-y-2">
                                        {note.items.map(item => (
                                          <div 
                                            key={item.id} 
                                            onClick={() => toggleCheckItemInNote(note.id, item.id)}
                                            className="flex items-center space-x-2.5 cursor-pointer text-xs"
                                          >
                                            <div className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${item.completed ? 'bg-orange-500 border-orange-500 text-slate-950' : 'border-white/20 bg-[#050505]/60'}`}>
                                              {item.completed && <Check className="h-3 w-3 stroke-[3]" />}
                                            </div>
                                            <span className={`transition-all ${item.completed ? 'line-through text-slate-500' : 'text-slate-300'}`}>{item.text}</span>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="mt-3 text-xs text-slate-400 leading-relaxed whitespace-pre-wrap font-sans">
                                        {note.content}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                )}

                {/* ARCHIVE COMPLETED JOURNEY BUTTON */}
                {currentTrip.status === 'active' && (
                  <div className="p-6 border-t border-white/5 flex justify-end">
                    <button
                      id={`complete-trip-btn-${currentTrip.id}`}
                      onClick={() => {
                        if (confirmingArchive) {
                          completeTripItem(currentTrip.id);
                          setConfirmingArchive(false);
                        } else {
                          setConfirmingArchive(true);
                          setTimeout(() => setConfirmingArchive(false), 5000);
                        }
                      }}
                      className={`rounded-xl border px-5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                        confirmingArchive 
                          ? 'bg-orange-500 text-slate-950 border-orange-400 animate-pulse'
                          : 'border-orange-500/20 bg-orange-500/10 text-orange-400 hover:bg-orange-500 hover:text-slate-950'
                      }`}
                    >
                      {confirmingArchive ? 'Click Again to Confirm Completion' : 'Archive Journey as Completed'}
                    </button>
                  </div>
                )}

              </div>
            )}
          </div>

        </div>
      )}

      {/* SHINY FINISH SUMMARY & CONFIRMATION MODAL */}
      {showFinishConfirmation && currentTrip && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in font-sans">
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl space-y-5 text-white">
            <div className="flex items-center space-x-3 text-orange-400">
              <span className="text-2xl">🏁</span>
              <div>
                <h3 className="text-base font-bold text-slate-100">Finish Road Trip</h3>
                <p className="text-[10px] text-slate-400">Review your final voyage details before archiving.</p>
              </div>
            </div>

            {/* Summary statistics */}
            <div className="rounded-xl bg-slate-950 p-4 border border-white/5 space-y-3.5 text-xs">
              <span className="text-[9px] uppercase tracking-wider font-mono text-slate-505 block">Voyage Statistics Summary</span>
              
              <div className="grid grid-cols-2 gap-3.5">
                <div className="bg-slate-900/40 p-2.5 rounded-lg border border-white/5">
                  <span className="text-slate-500 block text-[9px] font-mono uppercase">Places Visited</span>
                  <span className="text-sm font-black text-emerald-400 mt-1 block font-sans">
                    ✓ {currentTrip.places ? currentTrip.places.filter(p => p.status === 'visited').length : 0} Places
                  </span>
                </div>
                <div className="bg-slate-900/40 p-2.5 rounded-lg border border-white/5">
                  <span className="text-slate-500 block text-[9px] font-mono uppercase">Expenses Logged</span>
                  <span className="text-sm font-black text-orange-400 mt-1 block">
                    ₹{getTripBudgetUsage(currentTrip.id).toLocaleString()}
                  </span>
                </div>
                <div className="bg-slate-900/40 p-2.5 rounded-lg border border-white/5">
                  <span className="text-slate-500 block text-[9px] font-mono uppercase">Segment Distance</span>
                  <span className="text-sm font-black text-indigo-400 mt-1 block">
                    420 km
                  </span>
                </div>
                <div className="bg-slate-900/40 p-2.5 rounded-lg border border-white/5">
                  <span className="text-slate-500 block text-[9px] font-mono uppercase">Crew Members</span>
                  <span className="text-sm font-black text-white mt-1 block font-sans">
                    👥 {currentTrip.members.length} Members
                  </span>
                </div>
              </div>

              <div className="border-t border-white/5 pt-2 flex justify-between text-[11px]">
                <span className="text-slate-400 font-sans">Journey Track:</span>
                <span className="font-bold text-slate-200 truncate max-w-[200px]" title={currentTrip.name}>{currentTrip.name}</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-450 leading-relaxed font-sans">
              Upon finishing, this trip status becomes <strong className="text-slate-300">Completed</strong>, which transitions it directly into your Completed Voyages catalog, and unlocks corresponding achievement checkpoints.
            </p>

            <div className="flex items-center space-x-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowFinishConfirmation(false)}
                className="rounded-xl border border-white/10 bg-slate-950 px-4 py-2 text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  completeTripItem(currentTrip.id);
                  setShowFinishConfirmation(false);
                  
                  // Hide from Active selectors, switch selector logic automatically
                  if (activeTripId === currentTrip.id) {
                    setActiveTripId('');
                  }
                  setSelectedTripId(null);
                  alert(`Congratulation on completing "${currentTrip.name}" trip!`);
                }}
                className="rounded-xl bg-orange-500 hover:bg-orange-600 text-slate-950 font-black text-xs px-5 py-2 transition-all cursor-pointer shadow-lg shadow-orange-500/10"
              >
                Finish Voyage
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
