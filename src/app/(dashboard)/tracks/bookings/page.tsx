'use client';

import { useVendorStore, PersistedBooking, PRESET_MERCHANTS } from '@/lib/store'; 
import { getArchetypeConfig } from '@/lib/businessDictionary';
import { getArchetypeFromCategory } from '@/lib/archetypes';
import { 
  Search, Clock, CheckCircle2, ChevronRight, X, Phone, 
  Activity, FileText, Pill, Stethoscope, ChevronDown, User, HeartPulse, ActivitySquare, TestTube2, AlertCircle, FileDigit, MonitorPlay, Zap, ShieldAlert, Flag, Tag,
  Scissors, MapPin, Sparkles, Users as UsersIcon, DollarSign, Car
} from 'lucide-react';
import { useState, useEffect } from 'react';

export default function BookingsPage() {
  const { currentMerchant, bookings, services, staffAccounts, loginRole, currentStaff, checkInBooking, completeBooking, savePrescription, assignStaffToBooking } = useVendorStore();
  const [mounted, setMounted] = useState(false);

  // States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  
  const [matchNotesInput, setMatchNotesInput] = useState('');
  const [cabOtpInput, setCabOtpInput] = useState('');
  const [cabOtpVerifiedMap, setCabOtpVerifiedMap] = useState<Record<string, boolean>>({});
  const [cabDriverName, setCabDriverName] = useState('');
  const [cabDriverPhone, setCabDriverPhone] = useState('');
  const [cabVehicleNumber, setCabVehicleNumber] = useState('');
  const [cabSavingDriver, setCabSavingDriver] = useState(false);
  const [savedCabFleet, setSavedCabFleet] = useState<Array<{ id: string; driverName: string; driverPhone: string; vehicleNumber: string }>>([]);

  useEffect(() => {
    try {
      const key = `bokspot_cab_fleet_${currentMerchant?.id || 'default'}`;
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedCabFleet(parsed);
      }
    } catch {}
  }, [currentMerchant?.id]);
  const [liveBookings, setLiveBookings] = useState<any[]>([]);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [newBookingAlert, setNewBookingAlert] = useState<{ id: string; name: string; type: string } | null>(null);

  // Audio Chime notification helper for new incoming bookings/visits
  const playNotificationSound = () => {
    try {
      if (typeof window !== 'undefined') {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContext) {
          const ctx = new AudioContext();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
          osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
          gain.gain.setValueAtTime(0.2, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.35);
        }
      }
    } catch (e) {}
  };

  const presetMatch = PRESET_MERCHANTS.find(m => m.id === currentMerchant?.id || m.username.toLowerCase() === currentMerchant?.username?.toLowerCase());
  const effectiveBranches = (currentMerchant?.branches && currentMerchant.branches.length > 0)
    ? currentMerchant.branches
    : (presetMatch?.branches && presetMatch.branches.length > 0)
      ? presetMatch.branches
      : [
        {
          id: 'branch-main-1',
          name: currentMerchant?.merchantName || 'Main Branch',
          city: currentMerchant?.city || 'Chennai',
          category: currentMerchant?.category || 'General Service',
          businessType: 'Main Facility',
          address: currentMerchant?.address || 'Chennai Location',
          gstStatus: 'WITH_GST',
          gstNumber: currentMerchant?.gstNumber || '33AAAAA0000A1Z5'
        }
      ];

  const curId = String(currentMerchant?.id || '').trim();
  const curName = (currentMerchant?.merchantName || '').toLowerCase().trim();
  const activeBranch = effectiveBranches.find(b => b.id === (currentMerchant?.activeBranchId || effectiveBranches[0].id)) || effectiveBranches[0];
  const hasYogaServices = (services || []).some((s: any) =>
    (s.category || '').toLowerCase().includes('yoga') ||
    (s.name || '').toLowerCase().includes('yoga') ||
    (s.type || '').toLowerCase().includes('yoga')
  );
  const isTurfBranch = Boolean(activeBranch.category?.toLowerCase().includes('turf') || activeBranch.name?.toLowerCase().includes('turf'));
  const activeBranchCategory = hasYogaServices
    ? 'Yoga'
    : (activeBranch.category || (isTurfBranch ? 'Football Turf' : (currentMerchant?.category || 'Resort Booking')));

  const isDevMode = process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEV_MODE === 'true';
  const isEventOrganizerBooking = (b: any) => {
    const cat = String(b?.category || '').toLowerCase();
    const isEventFestival =
      cat === 'events & festivals' ||
      cat === 'events-festivals' ||
      Boolean(b?.metadata?.gatesOpenTime) ||
      (Array.isArray(b?.metadata?.tiers) && b.metadata.tiers.length > 0);
    const isTheatreShow =
      cat === 'theatre' ||
      cat === 'theatre shows' ||
      Boolean(b?.metadata?.auditoriumName);
    const isConcertShow =
      cat === 'concerts' ||
      cat === 'concert tickets' ||
      Boolean(b?.metadata?.arenaName);
    if (isEventFestival || isTheatreShow || isConcertShow) return false;
    return cat === 'event-organizer' || b.metadata?.eventOrganizerBooking === true || Boolean(b.metadata?.eventType);
  };
  const fmtMoney = (v: number) => `₹${Number(v || 0).toLocaleString()}`;
  const fmtDateTime = (iso: string | undefined) => {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
    } catch { return String(iso); }
  };
  const fmtChargeQty = (c: any) => {
    if (!c) return '';
    const q = Number(c.quantity ?? 1);
    if (c.unit === 'PER_HOUR') return `${q} hr${q !== 1 ? 's' : ''}`;
    if (c.unit === 'PER_DAY') return `${q} day${q !== 1 ? 's' : ''}`;
    if (c.unit === 'PER_GUEST') return `${q} guest${q !== 1 ? 's' : ''}`;
    return '';
  };

  // Single source of truth for payment status from the booking's real saved checkout data.
  // Checkout saves: amount (total), payMode ('FULL_ONLINE'|'PARTIAL_ADVANCE'|'PAY_AT_VENUE'),
  // advancePaid (amount paid online now), balanceAtVenue (remaining), plus split fields.
  const getPaymentStatus = (b: any) => {
    const total = Number(b.amount || 0);
    const payMode = b.payMode || 'FULL_ONLINE';
    const advancePaid = Number(b.advancePaid || 0);
    const balanceAtVenue = Number(b.balanceAtVenue || Math.max(0, total - advancePaid));
    const splitPaid = Number(b.splitPaidMembers || 0);
    const splitCount = Number(b.splitCount || 1);
    const allSplitPaid = b.isSplitEnabled && splitCount > 0 && splitPaid >= splitCount;
    const paidInFull = payMode === 'FULL_ONLINE' || allSplitPaid || advancePaid >= total || balanceAtVenue <= 0;
    const balanceDue = Math.max(0, total - advancePaid);
    return { total, payMode, advancePaid, balanceAtVenue, balanceDue, paidInFull, splitPaid, splitCount };
  };

  const baseConfig = getArchetypeConfig(activeBranchCategory || currentMerchant?.archetype || 'Service');
  const archetypeConfig = { ...baseConfig, ...(currentMerchant?.customDictionary || {}) };

  const isMatch = (b: any) => {
    if (!b) return false;
    const bId = String(b.merchantId || '').trim();
    const bName = (b.merchantName || '').toLowerCase().trim();
    const curLower = curName.toLowerCase();
    
    // Match by ID or Name
    let matchesMerchant = (curId && bId && curId === bId) || 
                          (curName && bName && (curName === bName || bName.includes(curName) || curName.includes(bName)));
    
    if (!matchesMerchant && (curLower.includes('hostel') || curLower.includes('backpackers') || (currentMerchant?.category || '').toLowerCase().includes('hostel'))) {
      if (bName.includes('hostel') || bName.includes('backpackers') || (b.category || '').toLowerCase().includes('hostel') || (b.serviceName || '').toLowerCase().includes('hostel') || bId === '51c6a3b8-2abc-9421-7644-2a2dea05dbc0') {
        matchesMerchant = true;
      }
    }
    
    // Also match if booking has merchantName starting with Sunstone / Arena or matching active branch
    if (!matchesMerchant && (curName.includes('sunstone') && (bName.includes('sunstone') || bName.includes('arena 5')))) {
      matchesMerchant = true;
    }

    if (!matchesMerchant) return false;

    const bCategory = (b.category || '').toLowerCase().trim();
    const bServiceName = (b.serviceName || '').toLowerCase();
    const bArch = getArchetypeFromCategory(bCategory) || '';
    const curArch = getArchetypeFromCategory(activeBranchCategory || currentMerchant?.archetype || currentMerchant?.category || '') || '';

    // Strict Archetype Isolation: Never let resort/hotel accommodation bookings leak into sports/turf, and vice versa
    const isWorkspaceOrStudioBooking = Boolean(b.metadata?.workspaceBooking) || /(cowork|co-working|meeting[\s-]?room|boardroom|conference|training|podcast|studio)/i.test(`${bCategory} ${bServiceName}`);
    if ((curArch === 'RENTAL' || curArch === 'FACILITY_HOURLY' || String(curArch) === 'SPORTS') && !isWorkspaceOrStudioBooking) {
      if (bArch === 'ACCOMMODATION' || bCategory.includes('hotel') || bCategory.includes('resort') || bCategory.includes('villa') || /\b(hotel room|guest room|suite|stay)\b/i.test(bServiceName)) {
        return false;
      }
    }
    if (curArch === 'ACCOMMODATION') {
      if (bArch === 'RENTAL' || bArch === 'FACILITY_HOURLY' || /\b(turf|ground|court|pitch)\b/i.test(`${bCategory} ${bServiceName}`)) {
        return false;
      }
    }

    const isBookingTurf = !b.metadata?.rentalBooking && !bCategory.includes('rental') && !bCategory.includes('bike') && (
      bCategory.includes('turf') || bCategory.includes('football') || bCategory.includes('cricket') || bCategory.includes('pitch') || bCategory.includes('sport') ||
      bServiceName.includes('turf') || bServiceName.includes('football') || bServiceName.includes('pitch')
    );

    // Strict Branch Isolation
    const bBranchId = String(b.branchId || b.metadata?.branchId || '').trim();
    const bBranchName = String(b.branchName || b.metadata?.branchName || '').toLowerCase().trim();
    const actBranchId = String(activeBranch?.id || '').trim();
    const actBranchName = String(activeBranch?.name || '').toLowerCase().trim();

    if (bBranchId && actBranchId && bBranchId !== actBranchId) return false;
    if (bBranchName && actBranchName && !actBranchName.includes(bBranchName) && !bBranchName.includes(actBranchName)) return false;

    if (isTurfBranch) {
      return isBookingTurf;
    } else {
      return !isBookingTurf;
    }
  };

  useEffect(() => {
    setMounted(true);
    if (!currentMerchant) return;

    const fetchSync = async () => {
      try {
        let res = await fetch(`/api/v1/bookings/sync?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) {
          res = await fetch(`http://localhost:9000/api/v1/bookings/sync?t=${Date.now()}`, { cache: 'no-store' });
        }
        if (res.ok) {
          const raw = await res.json();
          const items = Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw) ? raw : []);
          const merchantOnlyLive = items.filter(isMatch);
          
          // Check for brand new incoming booking/visit
          setLiveBookings(prev => {
            if (prev.length > 0 && merchantOnlyLive.length > prev.length) {
              const prevIds = new Set(prev.map(p => p.id || p.ref));
              const newlyAdded = merchantOnlyLive.find((m: any) => !prevIds.has(m.id || m.ref));
              if (newlyAdded) {
                playNotificationSound();
                setNewBookingAlert({
                  id: newlyAdded.id || newlyAdded.ref,
                  name: newlyAdded.customerName || newlyAdded.teamName || 'Guest User',
                  type: newlyAdded.bookingType === 'PROPERTY_VISIT' ? 'Free Property Visit' : (newlyAdded.serviceName || 'Booking')
                });
                setTimeout(() => setNewBookingAlert(null), 6000);
              }
            }
            return merchantOnlyLive;
          });
        }
      } catch (e) {
        try {
          const resDirect = await fetch(`http://localhost:9000/api/v1/bookings/sync?t=${Date.now()}`, { cache: 'no-store' });
          if (resDirect.ok) {
            const rawDirect = await resDirect.json();
            const itemsDirect = Array.isArray(rawDirect?.data) ? rawDirect.data : (Array.isArray(rawDirect) ? rawDirect : []);
            const merchantOnlyDirect = itemsDirect.filter(isMatch);
            setLiveBookings(merchantOnlyDirect);
          }
        } catch (err2) {}
      }
    };
    fetchSync();
    const interval = setInterval(fetchSync, 2000);
    return () => clearInterval(interval);
  }, [currentMerchant, isTurfBranch, curId, curName, activeBranch?.id, activeBranch?.name]);

  const handleAccept = async (b: any) => {
    setAcceptingId(b.id);
    try {
      await fetch('/api/v1/bookings/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...b, status: 'CONFIRMED' }),
      });
      setLiveBookings(prev => prev.map(item => item.id === b.id ? { ...item, status: 'CONFIRMED' } : item));
      useVendorStore.setState(state => ({
        bookings: state.bookings.map(item => item.id === b.id ? { ...item, status: 'CONFIRMED' } : item)
      }));
    } catch (e) {}
    setAcceptingId(null);
  };

  const handleAssignStaff = async (booking: any, staffId: string) => {
    const selected = staffAccounts.find(s => s.id === staffId);
    const staffName = selected?.name || '';
    assignStaffToBooking(booking.id, staffId, staffName);
    
    // Update local liveBookings
    setLiveBookings(prev => prev.map(item => item.id === booking.id ? {
      ...item,
      assignedDoctorId: staffId,
      refereeAssigned: staffName,
      assignedStaffName: staffName
    } : item));

    // Sync to backend so persistence & staff view updates
    try {
      await fetch('/api/v1/bookings/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...booking,
          assignedDoctorId: staffId,
          refereeAssigned: staffName,
          assignedStaffName: staffName
        }),
      });
    } catch (err) {}
  };

  if (!currentMerchant || !mounted) {
    return (
      <div className="flex h-full min-h-[500px] items-center justify-center">
        <div className="h-16 w-16 rounded-full border-4 border-[#ff6325] border-t-transparent animate-spin" />
      </div>
    );
  }

  // Combine bookings: liveBookings from backend take precedence over local cache
  const combinedRaw = [...liveBookings];
  bookings.forEach((b: any) => {
    if (!combinedRaw.some(lb => lb.ref === b.ref || lb.id === b.id)) {
      combinedRaw.push(b);
    }
  });

  const allMergedBookings = combinedRaw.map((b: any) => {
    const splitPaidCount = b?.isSplitEnabled
      ? (Array.isArray(b.splitPayments)
          ? b.splitPayments.filter((s: any) => s.status === 'PAID').length
          : (typeof b.splitPaidMembers === 'number' ? b.splitPaidMembers : 0))
      : 0;
    const isSplitComplete = !b?.isSplitEnabled || splitPaidCount >= (b?.splitCount || 2);
    const rawStatus = b.status || 'PENDING';
    const resolvedStatus = (b?.isSplitEnabled && !isSplitComplete)
      ? 'SPLIT_PENDING'
      : (rawStatus === 'SPLIT_PENDING' && isSplitComplete ? 'CONFIRMED' : rawStatus);

    return {
      ...b,
      splitPaidMembers: splitPaidCount,
      isSplitComplete,
      status: resolvedStatus,
    };
  });

  // Strict Filter logic — ONLY show bookings that explicitly belong to THIS merchant (by ID or exact Merchant Name)
  // and guarantee strict archetype / category isolation so Villa never sees Bus/Train bookings.
  const curArch = getArchetypeFromCategory(currentMerchant.archetype) || getArchetypeFromCategory(currentMerchant.category);

  let merchantBookings = allMergedBookings.filter(isMatch);

  const isStaffView = loginRole === 'staff';
  if (isStaffView && currentStaff) {
    const staffFiltered = merchantBookings.filter((b) => 
      b.assignedDoctorId === currentStaff.id || b.refereeAssigned === currentStaff.name
    );
    merchantBookings = staffFiltered;
  }

  const displayBookings = merchantBookings;

  const filteredBookings = displayBookings.filter((b) => {
    const searchTarget = (b.teamName || b.customerName || '');
    return searchTarget.toLowerCase().includes(searchQuery.toLowerCase()) || 
           (b.ref || '').toLowerCase().includes(searchQuery.toLowerCase());
  }).sort((a, b) => {
    const parseTime = (item: any) => {
      if (item.bookedAt) {
        const d = new Date(item.bookedAt).getTime();
        if (!isNaN(d)) return d;
      }
      if (item.id && !isNaN(Number(item.id)) && Number(item.id) > 1700000000000) {
        return Number(item.id);
      }
      const dateStr = item.date || '2026-01-01';
      const d = new Date(dateStr).getTime();
      return !isNaN(d) ? d : 0;
    };
    return parseTime(b) - parseTime(a);
  });

  const selectedBooking = allMergedBookings.find((b) => b.id === selectedBookingId);
  const selectedStaff = staffAccounts.find(s => s.id === selectedBooking?.assignedDoctorId || s.name === selectedBooking?.refereeAssigned);
  const EmptyIcon = archetypeConfig.emptyStateIcon || User;

  const handleOpenDrawer = (booking: PersistedBooking) => {
    setSelectedBookingId(booking.id);
  };

  return (
    <div className="relative min-h-full pb-12 animate-fade-in font-sans">

      {/* Floating Incoming Notification Toast Banner with Chime */}
      {newBookingAlert && (
        <div className="fixed top-18 right-6 z-[100] max-w-sm p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-[#ff6325] shadow-2xl animate-in slide-in-from-top-4 duration-300 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#ff6325]/15 text-[#ff6325] flex items-center justify-center font-black text-lg shrink-0">
            🔔
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#ff6325]">
                New Incoming Request!
              </span>
              <button
                onClick={() => setNewBookingAlert(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X size={14} />
              </button>
            </div>
            <h4 className="text-xs font-black text-slate-900 dark:text-white mt-0.5 truncate">
              {newBookingAlert.name}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {newBookingAlert.type}
            </p>
          </div>
        </div>
      )}
      
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6 mb-8 border-b border-border-brand/40 pb-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-text-primary tracking-tight flex items-center gap-3">
            {archetypeConfig.bookingHeaderTitle || 'Bookings'}
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#ff6325]/10 text-[#ff6325] border border-[#ff6325]/20">
              {filteredBookings.length} Total
            </span>
          </h1>
          <p className="text-sm text-text-secondary font-medium mt-2 max-w-2xl">
            {archetypeConfig.bookingHeaderDesc || 'Manage your bookings and records.'}
          </p>
          <div className="mt-2 text-xs font-mono text-slate-500 flex items-center gap-2">
            <span>Merchant: <strong className="text-slate-800 dark:text-slate-200">
              {(hasYogaServices && currentMerchant.merchantName?.toLowerCase().includes('gym'))
                ? currentMerchant.merchantName.replace(/Gym Floor & Membership Booking/gi, 'Yoga Shala & Meditation Batches')
                : currentMerchant.merchantName}
            </strong>{isDevMode && ` (${currentMerchant.id?.substring(0, 8)}...)`}</span>
            <span>•</span>
            <span>Live Sync: <strong className="text-emerald-600 font-bold">{liveBookings.length}</strong> items</span>
            {isDevMode && (
              <button 
                onClick={async () => {
                  try {
                    const res = await fetch(`http://localhost:9000/api/v1/bookings/sync?t=${Date.now()}`);
                    const raw = await res.json();
                    const items = Array.isArray(raw?.data) ? raw.data : (Array.isArray(raw) ? raw : []);
                    const merchantOnly = items.filter(isMatch);
                    setLiveBookings(merchantOnly);
                  } catch(e) {}
                }} 
                className="px-2 py-0.5 rounded bg-[#ff6325] text-white font-bold text-[10px] ml-2 hover:opacity-90 active:scale-95"
              >
                Force Sync
              </button>
            )}
          </div>
        </div>
        
        <div className="relative w-full md:w-[350px] shadow-sm">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-text-muted" />
          </div>
          <input 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={archetypeConfig.customerSearchPlaceholder || 'Search...'}
            className="w-full bg-bg-secondary border border-border-brand/60 rounded-2xl py-3 pl-11 pr-4 text-sm font-semibold text-text-primary placeholder-text-muted outline-none focus:border-[#ff6325] focus:ring-1 focus:ring-[#ff6325]/20 transition-all shadow-sm hover:shadow-md" 
          />
        </div>
      </div>

      {/* Modern Robust Data Table / List */}
      <div className="bg-bg-secondary rounded-3xl border border-border-brand/60 shadow-sm overflow-hidden">
        
        {/* Table Header */}
        <div className="hidden md:grid grid-cols-12 gap-4 px-8 py-4 bg-bg-tertiary/40 border-b border-border-brand/40 text-[10px] font-black uppercase tracking-widest text-text-secondary">
          <div className="col-span-3">{archetypeConfig.bookingRefLabel || 'Ref & Name'}</div>
          <div className="col-span-2">Date / Time</div>
          <div className="col-span-2">Service Type</div>
          <div className="col-span-1">Guests</div>
          <div className="col-span-2 text-right">Payment</div>
          <div className="col-span-1">{archetypeConfig.bookingAssignedLabel || 'Assigned Staff'}</div>
          <div className="col-span-1 text-right">Status</div>
        </div>

        {/* Table Body */}
        <div className="divide-y divide-border-brand/30">
          {filteredBookings.map((b) => {
            const staff = staffAccounts.find(s => s.id === b.assignedDoctorId || s.name === b.refereeAssigned);
            const isPending = b.status === 'CONFIRMED' || b.status === 'CHECKED_IN';
            const docMeta = (b as any).metadata?.doctor;
            const primaryName = (docMeta?.patientName || b.teamName || b.customerName || 'Guest Customer');
            
            return (
              <div 
                key={b.id} 
                onClick={() => handleOpenDrawer(b)}
                className={`group grid grid-cols-1 md:grid-cols-12 gap-4 px-6 md:px-8 py-6 items-center hover:bg-bg-tertiary/30 transition-colors cursor-pointer ${selectedBookingId === b.id ? ('bg-bg-tertiary/50') : ''}`}
              >
                {/* Column 1: Patient/Team */}
                <div className="col-span-1 md:col-span-3 flex items-center gap-4">
                  <div className={`h-12 w-12 rounded-2xl flex items-center justify-center font-black text-xl shrink-0 ${isPending ? 'bg-[#ff6325]/15 text-[#ff6325] border border-[#ff6325]/30' : 'bg-[#0a3161]/20 text-[#0a3161] dark:text-[#ff6325] border border-[#0a3161]/30'}`}>
                    {(primaryName || '?').charAt(0)}
                  </div>
                  <div>
                    <h3 className={`text-sm font-black text-text-primary transition-colors group-hover:text-[#ff6325]`}>{primaryName}</h3>
                    <p className="text-[10px] font-bold text-text-secondary flex items-center gap-1 mt-0.5"><FileDigit size={12} /> {b.ref}</p>
                    {(b as any).metadata?.homeService && (
                      <p className="text-[10px] font-bold text-text-muted mt-0.5 truncate max-w-[220px]">
                        {[((b as any).metadata.homeService.contactPhone ? `📞 ${(b as any).metadata.homeService.contactPhone}` : null), (b as any).metadata.homeService.addressLine].filter(Boolean).join(' • ')}
                      </p>
                    )}
                    {docMeta && (
                      <p className="text-[10px] font-bold text-text-muted mt-0.5 truncate max-w-[220px]">
                        {[docMeta.patientAge ? `${docMeta.patientAge}y` : null, docMeta.patientGender, docMeta.patientVisitType === 'RETURNING' ? 'Returning' : docMeta.patientVisitType === 'NEW' ? 'New' : null].filter(Boolean).join(' • ')}
                        {docMeta.symptoms ? ` — ${docMeta.symptoms}` : ''}
                      </p>
                    )}
                    {docMeta?.patientName && b.customerName && docMeta.patientName.toLowerCase().trim() !== b.customerName.toLowerCase().trim() && (
                      <p className="text-[10px] font-bold text-[#0a3161] dark:text-sky-400 mt-0.5">
                        Booked by: {b.customerName}
                      </p>
                    )}
                  </div>
                </div>

                {/* Column 2: DateTime */}
                <div className="col-span-1 md:col-span-2">
                  <p className="text-xs font-black text-text-primary">{b.date}</p>
                  <p className="text-[10px] font-bold text-[#ff6325]">{b.time}</p>
                  <p className="text-[9px] text-text-muted mt-0.5">Booked on {fmtDateTime(b.bookedAt || b.createdAt)}</p>
                </div>

                {/* Column 3: Service */}
                <div className="col-span-1 md:col-span-2">
                  <div className="flex items-center gap-1.5">
                    {(b.bookingType === 'PROPERTY_VISIT' || b.metadata?.isPropertyVisit) && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 shrink-0">
                        Visit Pass
                      </span>
                    )}
                    {(b.metadata?.isYogaBooking || b.metadata?.yogaBooking || b.category?.toLowerCase().includes('yoga') || b.serviceName?.toLowerCase().includes('yoga') || b.serviceName?.toLowerCase().includes('sadhana')) && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-500 border border-amber-500/30 shrink-0">
                        🧘 Mat {b.metadata?.yogaBooking?.matSpot || 'M-01'}
                      </span>
                    )}
                    {(b.metadata?.isDiningBooking || b.metadata?.diningBooking || b.category?.toLowerCase().includes('dining') || b.serviceName?.toLowerCase().includes('table')) && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-orange-500/15 text-[#ff6325] border border-orange-500/30 shrink-0">
                        🍽️ Table
                      </span>
                    )}
                    {(isEventOrganizerBooking(b)) && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-blue-500/15 text-blue-500 border border-blue-500/30 shrink-0">
                        Event Organizer
                      </span>
                    )}
                    {!isEventOrganizerBooking(b) && (
                      <p className="text-xs font-bold text-text-primary line-clamp-1">
                        {b.serviceName || (b as any).metadata?.homeService?.serviceTitle || b.category}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <p className="text-[10px] font-semibold text-text-secondary">{b.category || currentMerchant.category}</p>
                    {b.metadata?.diningBooking && (
                      <span className="text-[10px] font-bold text-[#ff6325]">
                        • {b.metadata.diningBooking.guests || 2} Guests • {b.metadata.diningBooking.zone || 'AC Main Hall'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Column 4: Guests */}
                <div className="col-span-1 md:col-span-1 flex items-center gap-2">
                  <span className="text-[10px] font-bold text-text-secondary flex items-center gap-1">
                    <UsersIcon size={10} />
                    {b.metadata?.guestCount || b.metadata?.devotees || (b.metadata as any)?.diningBooking?.guests || (b.metadata as any)?.playersCount || (Array.isArray((b.metadata as any)?.tiers) && (b.metadata as any).tiers.length > 0 ? (b.metadata as any).tiers.reduce((sum: number, t: any) => sum + Number(t.qty || 0), 0) : '—')}
                  </span>
                </div>

                {/* Column 5: Payment Status */}
                <div className="col-span-1 md:col-span-2 flex justify-end items-center gap-2">
                  {(function () {
                    const p = getPaymentStatus(b);
                    if (p.paidInFull) {
                      return <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-black text-[10px] border border-emerald-500/30">Paid</span>;
                    }
                    if (p.advancePaid > 0) {
                      return <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 font-black text-[10px] border border-amber-500/30">Advance</span>;
                    }
                    return <span className="px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-400 font-black text-[10px] border border-red-500/30">Balance due</span>;
                  })()}
                </div>

                {/* Column 6: Doctor/Staff Assign Selector */}
                <div className="col-span-1 md:col-span-1" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-bg-tertiary border border-border-brand flex items-center justify-center shrink-0">
                      <EmptyIcon size={10} className='text-text-secondary' />
                    </div>
                    <div className="min-w-0 flex-1">
                      <select
                        value={b.assignedDoctorId || ''}
                        onChange={(e) => handleAssignStaff(b, e.target.value)}
                        className="w-full bg-bg-secondary hover:bg-bg-tertiary border border-border-brand/70 rounded-lg px-2 py-1 text-xs font-bold text-text-primary outline-none focus:border-[#ff6325] cursor-pointer transition-colors truncate"
                      >
                        <option value="">{(b.metadata as any)?.doctor?.doctorName || 'Unassigned'}</option>
                        {staffAccounts.map(s => {
                          const role = s.roleTitle || (s as any).role || '';
                          return (
                            <option key={s.id} value={s.id}>
                              {archetypeConfig.staffPrefix || ''}{s.name}{role ? ` (${role})` : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Column 7: Status / Action */}
                <div className="col-span-1 md:col-span-1 flex justify-end items-center gap-2">
                  {b.status === 'SPLIT_PENDING' ? (
                    <div className="px-3.5 py-1.5 rounded-xl flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-wider bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
                      <span>👥 Split ({b.splitPaidMembers || 0}/{b.splitCount || 2})</span>
                    </div>
                  ) : (
                    <div className={`px-4 py-2 rounded-xl flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest border ${
                      b.status === 'COMPLETED' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                      b.status === 'CHECKED_IN' ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' :
                      (b.status === 'CONFIRMED' || b.status === 'PENDING') ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500' :
                      b.status === 'CANCELLED' ? 'bg-red-500/10 border-red-500/30 text-red-400' :
                      'bg-[#ff6325]/10 border-[#ff6325]/30 text-[#ff6325]'
                    }`}>
                      {(b.status === 'COMPLETED' || b.status === 'CONFIRMED' || b.status === 'PENDING') ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                      {(b.status === 'PENDING' ? 'CONFIRMED' : b.status).replace('_', ' ')}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {filteredBookings.length === 0 && (
            <div className="py-24 text-center bg-bg-secondary">
              <Search className="mx-auto h-12 w-12 text-text-muted mb-4 opacity-50" />
              <h3 className="text-lg font-black text-text-primary mb-2">No Records Found</h3>
              <p className="text-sm font-semibold text-text-secondary">No records match your current search parameters.</p>
            </div>
          )}
        </div>
      </div>

      {/* THE ULTIMATE DRAWER (MEDICAL or TURF) */}
      {selectedBooking && (
        <>
          <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedBookingId(null)} />
          <div className="fixed inset-y-0 right-0 z-50 w-full md:w-[700px] lg:w-[800px] bg-bg-secondary border-l border-border-brand/60 shadow-2xl flex flex-col transform transition-transform animate-slide-in">
            
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-border-brand/40 p-6 bg-bg-secondary shrink-0">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full flex items-center justify-center text-white shadow-md bg-[#0a3161] dark:bg-[#ff6325]">
                  <FileText size={20} />
                </div>
                  <div>
                    <h2 className="text-xl font-black text-text-primary">
                      {(selectedBooking.metadata as any)?.arenaName
                        ? 'Concert Pass'
                        : (selectedBooking.metadata as any)?.auditoriumName
                        ? 'Theatre Show Pass'
                        : (selectedBooking.metadata as any)?.eventType
                        ? 'Event / Festival Pass'
                        : (selectedBooking.metadata as any)?.workshopType
                        ? 'Workshop / Class Pass'
                        : (selectedBooking.metadata as any)?.gamingType
                        ? 'Gaming Station Pass'
                        : (selectedBooking.metadata as any)?.exhibitionType
                        ? 'Exhibition / Entry Pass'
                        : isEventOrganizerBooking(selectedBooking)
                        ? 'Booking Details'
                        : archetypeConfig.drawerHeader}
                    </h2>
                  <p className="text-xs font-black tracking-widest uppercase mt-1 flex items-center gap-1.5 text-[#ff6325]">
                    <FileDigit size={12} /> REF ID: {selectedBooking.ref}
                  </p>
                </div>
              </div>
              <button onClick={() => setSelectedBookingId(null)} className="h-10 w-10 flex items-center justify-center rounded-full bg-bg-tertiary border border-border-brand text-text-secondary hover:text-text-primary transition-colors cursor-pointer">
                <X size={18} />
              </button>
            </div>

            {/* Entity Snapshot */}
            <div className="bg-bg-secondary border-b border-border-brand/40 p-6 shrink-0 flex flex-col md:flex-row gap-6 items-start md:items-center">
              <div className="h-16 w-16 md:h-20 md:w-20 rounded-[2rem] bg-gradient-to-br from-[#ff6325] to-[#ff8452] border-2 border-[#ff6325]/40 shadow-lg flex items-center justify-center shrink-0 text-white font-black text-2xl md:text-3xl select-none">
                {(((selectedBooking.metadata as any)?.doctor?.patientName || selectedBooking.teamName || selectedBooking.customerName || 'U').charAt(0)).toUpperCase()}
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-black text-text-primary">{(selectedBooking.metadata as any)?.doctor?.patientName || selectedBooking.teamName || selectedBooking.customerName}</h3>
                <div className="flex flex-wrap items-center gap-4 mt-2 text-xs font-semibold text-text-secondary">
                  <span className="flex items-center gap-1"><User size={14} className="text-text-muted" /> Booker: {selectedBooking.customerName}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1"><Phone size={14} className="text-text-muted" /> {(isEventOrganizerBooking(selectedBooking) ? (
                    <a href={`tel:${selectedBooking.customerPhone}`} className="text-[#ff6325] underline font-bold text-slate-900 dark:text-white">
                      {selectedBooking.customerPhone || (selectedBooking.metadata as any)?.emergencyPhone || 'Not provided'}
                    </a>
                  ) : (
                    selectedBooking.customerPhone || (selectedBooking.metadata as any)?.homeService?.contactPhone || (selectedBooking.metadata as any)?.studioBooking?.contactPhone || 'Not provided'
                  ))}</span>
                  {archetypeConfig.hasHealthVitals && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1"><HeartPulse size={14} className="text-red-400" /> Blood: O+</span>
                      <span>•</span>
                      <span className="flex items-center gap-1"><AlertCircle size={14} className="text-amber-400" /> Allergies: Penicillin</span>
                    </>
                  )}
                </div>
              </div>
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3 shrink-0 text-right min-w-[160px]">
                <p className="text-[9px] font-black uppercase tracking-widest text-emerald-400 mb-1">
                  {(selectedBooking.metadata as any)?.arenaName
                    ? 'Gate / Zone Crew'
                    : (selectedBooking.metadata as any)?.auditoriumName
                    ? 'Hall Usher / Crew'
                    : (selectedBooking.metadata as any)?.eventType
                    ? 'Gate Host / Crew'
                    : (selectedBooking.metadata as any)?.workshopType
                    ? 'Instructor / Host'
                    : (selectedBooking.metadata as any)?.gamingType
                    ? 'Arena Host / Desk'
                    : (selectedBooking.metadata as any)?.exhibitionType
                    ? 'Gate Agent / Host'
                    : archetypeConfig.assignedStaffLabel || 'Assigned Staff'}
                </p>
                <select
                  value={selectedBooking.assignedDoctorId || ''}
                  onChange={(e) => handleAssignStaff(selectedBooking, e.target.value)}
                  className="bg-bg-secondary hover:bg-bg-tertiary border border-border-brand/70 rounded-lg px-2 py-1 text-xs font-bold text-text-primary outline-none focus:border-[#ff6325] cursor-pointer transition-colors max-w-full"
                >
                  <option value="">{(selectedBooking?.metadata as any)?.homeService?.technicianName || (selectedBooking?.metadata as any)?.doctor?.doctorName || 'Unassigned'}</option>
                  {staffAccounts.map(s => {
                    const role = s.roleTitle || (s as any).role || '';
                    return (
                      <option key={s.id} value={s.id}>
                        {archetypeConfig.staffPrefix || ''}{s.name}{role ? ` (${role})` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Dynamic Archetype Operational Controls & Metadata */}
            <div className="flex-1 bg-bg-primary overflow-y-auto p-6 space-y-6">
              {/* Common Booking & Pricing Summary */}
              <div className="p-4 rounded-2xl bg-bg-secondary border border-border-brand/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary">Booking Details</span>
                  <div className="text-right">
                    {(() => {
                      const p = getPaymentStatus(selectedBooking);
                      return (
                        <>
                          <span className="text-base font-black text-[#ff6325] block">
                            ₹{Number(selectedBooking.amount || selectedBooking.price || selectedBooking.totalAmount || 0).toLocaleString()}
                          </span>
                          <span className={`text-[10px] font-bold uppercase tracking-widest ${
                            p.paidInFull ? 'text-emerald-500' : p.payMode === 'PARTIAL_ADVANCE' ? 'text-amber-500' : 'text-[#ff6325]'
                          }`}>
                            {selectedBooking.isSplitEnabled && (selectedBooking.splitPaidMembers || 0) < (selectedBooking.splitCount || 2)
                              ? `Split In Progress (${selectedBooking.splitPaidMembers || 0}/${selectedBooking.splitCount || 2} Paid)`
                              : p.payMode === 'FULL_ONLINE' ? 'Paid Online (100% UPI)'
                              : p.payMode === 'PARTIAL_ADVANCE' ? `Advance Paid ${fmtMoney(p.advancePaid)} / Balance ${fmtMoney(p.balanceDue)} on Event Date`
                              : 'Pay at Venue (Cash / UPI on Arrival)'}
                          </span>
                        </>
                      );
                    })()}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-text-muted text-[10px] block font-semibold">Service Booked</span>
                    <span className="font-bold text-text-primary">{selectedBooking.serviceName || 'Custom Service'}</span>
                  </div>
                  <div>
                    <span className="text-text-muted text-[10px] block font-semibold">Event</span>
                    <span className="font-bold text-text-primary">{selectedBooking.time || selectedBooking.date}</span>
                  </div>
                </div>

                {/* ── Partial Advance & Venue Pay Settlement Card (Only for non-split partial bookings) ── */}
                {selectedBooking.payMode === 'PARTIAL_ADVANCE' && !selectedBooking.isSplitEnabled && (() => {
                  const p = getPaymentStatus(selectedBooking);
                  return (
                    <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
                          <span>💰</span> Payment Mode: Advance + Venue Pay
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          Collect at Venue
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                        <div className="p-2.5 rounded-xl bg-bg-secondary/70 border border-border-brand/40">
                          <span className="text-[10px] text-emerald-400 font-bold block uppercase tracking-wider">Advance Paid Online</span>
                          <span className="text-base font-black text-emerald-400">
                            ₹{p.advancePaid.toLocaleString()}
                          </span>
                          <span className="text-[9px] text-text-muted block mt-0.5">✓ Received via Bokspot</span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-bg-secondary/70 border border-amber-500/30 flex flex-col justify-between">
                          <div>
                            <span className="text-[10px] text-amber-400 font-bold block uppercase tracking-wider">Balance to Collect at Venue</span>
                            <span className="text-base font-black text-amber-400">
                              {selectedBooking.venueBalanceCollected ? '₹0' : `₹${p.balanceAtVenue.toLocaleString()}`}
                            </span>
                            <span className={`text-[9px] block mt-0.5 ${selectedBooking.venueBalanceCollected ? 'text-emerald-400 font-bold' : 'text-amber-300/80'}`}>
                              {selectedBooking.venueBalanceCollected ? '✓ Fully Settled at Venue' : '⚠️ Collect cash/UPI on arrival'}
                            </span>
                          </div>

                        {!selectedBooking.venueBalanceCollected && (
                          <button
                            onClick={async () => {
                              const bId = selectedBooking.id;
                              const updated = {
                                ...selectedBooking,
                                venueBalanceCollected: true,
                                venueBalanceCollectedAt: new Date().toISOString(),
                              };
                              setLiveBookings(prev => prev.map(item => item.id === bId ? updated : item));
                              useVendorStore.setState(state => ({
                                bookings: state.bookings.map(item => item.id === bId ? updated : item)
                              }));
                              try {
                                await fetch('/api/v1/bookings/sync', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify(updated),
                                });
                              } catch (err) {}
                              alert(`Collected ₹${p.balanceAtVenue.toLocaleString()} balance at venue from ${selectedBooking.customerName}! Payment marked fully settled.`);
                            }}
                            className="mt-2 w-full py-1.5 px-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-95 text-white font-black text-[10px] uppercase tracking-wider rounded-lg shadow-sm transition-all cursor-pointer active:scale-95"
                          >
                            ✓ Mark Balance Collected
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ); })()}

                {/* Accept / Status Action Inside Drawer */}
                <div className="pt-3 border-t border-border-brand/40 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-text-muted uppercase">Status:</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                      selectedBooking.status === 'SPLIT_PENDING' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' :
                      selectedBooking.status === 'CONFIRMED' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30' :
                      selectedBooking.status === 'CHECKED_IN' ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' :
                      selectedBooking.status === 'COMPLETED' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40' :
                      selectedBooking.status === 'CANCELLED' ? 'bg-red-500/15 text-red-400 border-red-500/40' :
                      'bg-[#ff6325]/15 text-[#ff6325] border-[#ff6325]/30'
                    }`}>
                      {selectedBooking.status === 'SPLIT_PENDING' 
                        ? `SPLIT (${selectedBooking.splitPaidMembers || 0}/${selectedBooking.splitCount || 2} PAID)` 
                        : (selectedBooking.status === 'PENDING' ? 'CONFIRMED' : (selectedBooking.status || 'CONFIRMED'))}
                    </span>
                  </div>
                </div>

                {/* Group Split Details Card for Merchant */}
                {Boolean(selectedBooking.isSplitEnabled) && (
                  <div className="mt-3 p-3.5 rounded-xl bg-indigo-500/5 border border-indigo-500/20 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-extrabold text-indigo-400 flex items-center gap-1.5">
                        👥 Group Split Booking ({selectedBooking.splitPaidMembers || 0}/{selectedBooking.splitCount || 2} Paid)
                      </span>
                      <span className="font-mono text-[10px] font-bold text-text-muted">
                        Per Head: ₹{(selectedBooking.splitPerPerson || Math.round(selectedBooking.amount / (selectedBooking.splitCount || 2))).toLocaleString()}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {(selectedBooking.splitPayments || [
                        { name: selectedBooking.customerName, role: 'LEADER', status: 'PAID', amount: selectedBooking.amountPaidByLeader || (selectedBooking.amount / (selectedBooking.splitCount || 2)) }
                      ]).map((m: any, idx: number) => {
                        const isMemberPaid = m.status === 'PAID';
                        return (
                          <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-bg-tertiary/40 text-[11px]">
                            <span className="font-bold text-text-primary flex items-center gap-1.5">
                              <span className={`w-1.5 h-1.5 rounded-full ${isMemberPaid ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
                              {m.name} {m.role === 'LEADER' ? '(Initiator)' : ''}
                            </span>
                            {isMemberPaid ? (
                              <span className="text-emerald-400 font-mono font-bold">✓ Paid ₹{m.amount?.toLocaleString()}</span>
                            ) : (
                              <span className="text-amber-400 font-mono font-bold">⏳ Pending ₹{m.amount?.toLocaleString()}</span>
                            )}
                          </div>
                        );
                      })}

                      {(selectedBooking.splitPaidMembers || 0) < (selectedBooking.splitCount || 2) && (
                        <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] flex items-center justify-between text-amber-400">
                          <span className="font-medium">
                            {(selectedBooking.splitCount || 2) - (selectedBooking.splitPaidMembers || 0)} Member(s) Pending
                          </span>
                          <span className="text-[10px] font-bold">Escrow Protected</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 0. HOSTEL & PG SCHEDULED IN-PERSON INSPECTION / LIVE VIDEO TOUR TAB */}
              {(selectedBooking.bookingType === 'PROPERTY_VISIT' || selectedBooking.metadata?.isPropertyVisit || selectedBooking.serviceName?.includes('Inspection') || selectedBooking.serviceName?.includes('Video Tour')) && (
                <div className={`p-5 rounded-2xl border space-y-4 ${
                  (selectedBooking.metadata?.visitMode === 'LIVE_VIDEO' || selectedBooking.serviceName?.includes('Video'))
                    ? 'bg-blue-500/10 border-blue-500/30'
                    : 'bg-emerald-500/10 border-emerald-500/30'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-extrabold text-sm text-text-primary">
                      <span className="text-xl">
                        {(selectedBooking.metadata?.visitMode === 'LIVE_VIDEO' || selectedBooking.serviceName?.includes('Video')) ? '📹' : '🏢'}
                      </span>
                      <span>
                        {(selectedBooking.metadata?.visitMode === 'LIVE_VIDEO' || selectedBooking.serviceName?.includes('Video'))
                          ? 'Scheduled Live Video Tour'
                          : 'Scheduled In-Person Property Visit'}
                      </span>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full font-black text-[10px] border ${
                      (selectedBooking.metadata?.visitMode === 'LIVE_VIDEO' || selectedBooking.serviceName?.includes('Video'))
                        ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                        : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                    }`}>
                      100% Free Inspection Pass
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand/60 space-y-1">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Visitor Contact:</span>
                      <p className="text-text-primary font-black text-sm">{selectedBooking.customerName}</p>
                      <p className="text-[#ff6325] font-bold flex items-center gap-1.5 mt-0.5">
                        <Phone size={12} /> {selectedBooking.customerPhone || 'Phone provided'}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand/60 space-y-1">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Visit Slot & Mode:</span>
                      <p className="text-text-primary font-bold">{selectedBooking.date}</p>
                      <p className="text-text-secondary text-[11px] font-semibold">{selectedBooking.time}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={`tel:${selectedBooking.customerPhone}`}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-[#ff6325] hover:bg-[#e04e13] text-white font-black text-xs uppercase tracking-wider text-center flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
                    >
                      <Phone size={14} /> Call
                    </a>

                    <a
                      href={`https://wa.me/${String(selectedBooking.customerPhone || '').replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${selectedBooking.customerName || 'Guest'}, this is from ${currentMerchant?.merchantName || 'BokSpot PG'}. Confirming your scheduled ${selectedBooking.metadata?.visitMode === 'LIVE_VIDEO' ? 'Live Video Tour' : 'Property Visit'} on ${selectedBooking.date} at ${selectedBooking.time}. Please let us know if you need assistance!`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider text-center flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
                    >
                      <span>💬 WhatsApp</span>
                    </a>

                    {selectedBooking.status !== 'COMPLETED' ? (
                      <button
                        onClick={async () => {
                          completeBooking(selectedBooking.id);
                          const updated = { ...selectedBooking, status: 'COMPLETED' };
                          setLiveBookings(prev => prev.map(item => item.id === selectedBooking.id ? updated : item));
                          try {
                            await fetch('/api/v1/bookings/sync', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(updated),
                            });
                          } catch (e) {}
                          alert(`Visit with ${selectedBooking.customerName} marked as completed!`);
                        }}
                        className="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        ✓ Visited
                      </button>
                    ) : (
                      <span className="py-2.5 px-4 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold text-xs">
                        ✓ Completed
                      </span>
                    )}

                    {selectedBooking.status !== 'CANCELLED' && selectedBooking.status !== 'COMPLETED' && (
                      <button
                        onClick={async () => {
                          if (confirm(`Decline / Cancel scheduled visit for ${selectedBooking.customerName}?`)) {
                            const updated = { ...selectedBooking, status: 'CANCELLED' };
                            setLiveBookings(prev => prev.map(item => item.id === selectedBooking.id ? updated : item));
                            useVendorStore.setState(state => ({
                              bookings: state.bookings.map(item => item.id === selectedBooking.id ? updated : item)
                            }));
                            try {
                              await fetch('/api/v1/bookings/sync', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(updated),
                              });
                            } catch (e) {}
                          }
                        }}
                        className="py-2.5 px-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 font-bold text-xs transition-colors cursor-pointer"
                        title="Decline Visit"
                      >
                        Decline
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 1-A. SALON, SPA & DOORSTEP GROOMING MANAGEMENT */}
              {(selectedBooking.metadata?.isYogaBooking || selectedBooking.metadata?.yogaBooking || selectedBooking.category?.toLowerCase().includes('yoga') || selectedBooking.serviceName?.toLowerCase().includes('yoga')) && (() => {
                const yoga = selectedBooking.metadata?.yogaBooking || {};
                return (
                  <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[#ff6325] font-extrabold text-sm">
                        <span>🧘</span>
                        <span>Yoga Shala Mat & Batch Reservation</span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full font-black text-[10px] border bg-[#ff6325]/15 text-[#ff6325] border-[#ff6325]/30">
                        Reserved Mat {yoga.matSpot || 'M-01'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                        <span className="text-[10px] font-bold text-text-muted uppercase block">Batch & Style:</span>
                        <span className="text-xs font-black text-text-primary block mt-0.5 truncate">
                          {yoga.batchTitle || selectedBooking.serviceName}
                        </span>
                        <span className="text-[10px] text-amber-500 font-semibold block mt-0.5">
                          Timing: {yoga.slotTime || selectedBooking.time}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                        <span className="text-[10px] font-bold text-text-muted uppercase block">Acharya / Guru:</span>
                        <span className="text-xs font-black text-[#ff6325] block mt-0.5">
                          {yoga.guru || 'Senior Shala Acharya'}
                        </span>
                        <span className="text-[10px] text-text-muted block mt-0.5">
                          Duration: {yoga.durationMinutes || 75} Mins
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand sm:col-span-1 col-span-2">
                        <span className="text-[10px] font-bold text-text-muted uppercase block">Studio Perks & Add-on:</span>
                        <span className="text-xs font-black text-emerald-500 block mt-0.5">
                          {yoga.herbalBrew ? '✓ Ayurvedic Brew Included' : '✓ Pre-sanitized Cork Mat'}
                        </span>
                        {yoga.eyePillowAddon && (
                          <span className="text-[10px] text-amber-400 font-bold block mt-0.5">
                            + Lavender Eye Pillow (+₹120)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        onClick={async () => {
                          checkInBooking(selectedBooking.id);
                          const updated = { ...selectedBooking, status: 'CHECKED_IN' };
                          setLiveBookings(prev => prev.map(item => item.id === selectedBooking.id ? updated : item));
                          try {
                            await fetch('/api/v1/bookings/sync', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(updated),
                            });
                          } catch (e) {}
                          alert(`Practitioner ${selectedBooking.customerName || 'Guest'} checked in to Mat ${yoga.matSpot || 'M-01'}!`);
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-[#ff6325] hover:bg-[#e04e13] text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        ✓ Mark Mat Check-In
                      </button>
                      <button
                        onClick={() => alert(`Calling Practitioner ${selectedBooking.customerName || 'Guest'}.`)}
                        className="px-4 py-2.5 rounded-xl bg-bg-secondary hover:bg-bg-tertiary border border-border-brand text-text-primary font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <Phone size={13} /> Call
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* 1-A. SALON, SPA & DOORSTEP GROOMING MANAGEMENT */}
              {(!selectedBooking.metadata?.workspaceBooking && (
                /\b(salon|salons|spa|spas)\b/i.test(currentMerchant.category || '') ||
                /\b(salon|salons|spa|spas)\b/i.test(selectedBooking.category || '') ||
                selectedBooking.metadata?.appointmentBooking?.treatmentDetails ||
                selectedBooking.metadata?.appointmentBooking?.serviceMode
              )) && (() => {
                const appt = selectedBooking.metadata?.appointmentBooking || {};
                const isHomeVisit = appt.serviceMode === 'HOME_VISIT';
                const treatments = Array.isArray(appt.treatmentDetails) ? appt.treatmentDetails : [];
                const practitioner = appt.practitioner || 'Any Available Professional';
                const duration = appt.totalDuration || selectedBooking.duration || 60;

                return (
                  <div className="p-5 rounded-2xl bg-[#ff6325]/10 border border-[#ff6325]/25 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[#ff6325] font-extrabold text-sm">
                        <Scissors size={16} />
                        <span>Salon, Spa & Doorstep Grooming</span>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full font-black text-[10px] border ${
                        isHomeVisit 
                          ? 'bg-purple-500/15 text-purple-400 border-purple-500/30' 
                          : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      }`}>
                        {isHomeVisit ? '🏠 Doorstep Home Visit' : '🏢 In-Salon Chair'}
                      </span>
                    </div>

                    {/* Stylist & Slot Meta */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                        <span className="text-[10px] font-bold text-text-muted uppercase block">Assigned Stylist:</span>
                        <span className="text-xs font-black text-text-primary block mt-0.5 truncate">
                          {practitioner}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-semibold block mt-0.5">
                          ✓ Assigned & Ready
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                        <span className="text-[10px] font-bold text-text-muted uppercase block">Total Duration:</span>
                        <span className="text-xs font-black text-[#ff6325] block mt-0.5">
                          ⏱️ {duration} Mins
                        </span>
                        <span className="text-[10px] text-text-muted block mt-0.5">
                          Slot: {appt.slotTime || selectedBooking.time}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand sm:col-span-1 col-span-2">
                        <span className="text-[10px] font-bold text-text-muted uppercase block">Service Mode:</span>
                        <span className="text-xs font-black text-text-primary block mt-0.5">
                          {isHomeVisit ? 'Doorstep Specialist Visit' : 'In-Store Chair Reservation'}
                        </span>
                        {isHomeVisit && appt.convenienceFee > 0 && (
                          <span className="text-[10px] text-[#ff6325] font-bold block mt-0.5">
                            Doorstep Kit Fee: ₹{appt.convenienceFee}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Doorstep Home Address Details (If Home Visit) */}
                    {isHomeVisit && (appt.homeAddress || selectedBooking.customerAddress) && (
                      <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/25 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider text-purple-400 flex items-center gap-1">
                            <MapPin size={12} />
                            Customer Doorstep Address:
                          </span>
                          {appt.homePhone && (
                            <a 
                              href={`tel:${appt.homePhone}`}
                              className="text-[10px] font-bold text-purple-300 hover:text-white flex items-center gap-1 underline"
                            >
                              <Phone size={10} /> Call {appt.homePhone}
                            </a>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-text-primary">
                          {appt.homeAddress || selectedBooking.customerAddress}
                        </p>
                        {appt.homeLandmark && (
                          <span className="text-[11px] text-text-secondary block">
                            Landmark: <span className="font-semibold text-text-primary">{appt.homeLandmark}</span>
                          </span>
                        )}
                      </div>
                    )}

                    {/* Selected Treatments & Services Manifest */}
                    {treatments.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-bg-secondary border border-border-brand space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-muted flex items-center gap-1">
                            <Sparkles size={12} className="text-[#ff6325]" />
                            Booked Services ({treatments.length}):
                          </span>
                          <span className="text-[11px] font-mono font-black text-[#ff6325]">
                            ₹{treatments.reduce((acc: number, t: any) => acc + (t.price || 0), 0).toLocaleString()}
                          </span>
                        </div>
                        <div className="divide-y divide-border-brand">
                          {treatments.map((item: any, idx: number) => (
                            <div key={idx} className="py-1.5 flex items-center justify-between text-xs">
                              <div className="min-w-0 pr-2">
                                <span className="font-bold text-text-primary block truncate">{item.name}</span>
                                <span className="text-[10px] text-text-muted">⏱️ {item.durationMinutes || 30} mins</span>
                              </div>
                              <span className="font-black text-text-primary shrink-0">₹{item.price}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Service Actions */}
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        onClick={() => {
                          completeBooking(selectedBooking.id);
                          alert('Salon service marked as completed! Payment & invoice updated.');
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#ff6325] to-[#e04e13] hover:from-[#e04e13] hover:to-[#c83f08] text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        ✓ Mark Service Complete
                      </button>
                      <button
                        onClick={() => alert(`Calling Customer ${selectedBooking.customerName} for Salon Appointment Confirmation.`)}
                        className="px-4 py-2.5 rounded-xl bg-bg-secondary hover:bg-bg-tertiary border border-border-brand text-text-primary font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <Phone size={13} />
                        Call Client
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* 1-B. DOCTOR / HEALTHCARE OPD QUEUE & EMR TAB */}
              {(!(selectedBooking.metadata as any)?.doctor && (currentMerchant.category?.toLowerCase().includes('doctor') || currentMerchant.archetype === 'Healthcare' || (selectedBooking.metadata?.appointmentBooking && !selectedBooking.metadata?.appointmentBooking?.treatmentDetails && !selectedBooking.metadata?.appointmentBooking?.serviceMode && !currentMerchant.category?.toLowerCase().includes('salon') && !currentMerchant.category?.toLowerCase().includes('spa')))) && (
                <div className="p-5 rounded-2xl bg-blue-500/5 border border-blue-500/20 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-blue-500 font-extrabold text-sm">
                      <Stethoscope size={16} />
                      <span>Doctor OPD Consultation & Token Queue</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 font-black text-[10px] border border-blue-500/20">
                      Token #{selectedBooking.metadata?.appointmentBooking?.tokenNum || '14'}
                    </span>
                  </div>

                  {selectedBooking.metadata?.appointmentBooking?.patientNotes && (
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand text-xs">
                      <span className="text-[10px] font-bold text-text-muted uppercase block mb-1">Patient Reported Symptoms:</span>
                      <p className="text-text-primary italic">"{selectedBooking.metadata.appointmentBooking.patientNotes}"</p>
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => completeBooking(selectedBooking.id)}
                      className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer"
                    >
                      ✓ Mark Consultation Complete
                    </button>
                    <button
                      onClick={() => alert(`Calling Token #${selectedBooking.metadata?.appointmentBooking?.tokenNum || '14'} to Room 3`)}
                      className="px-4 py-2.5 rounded-xl bg-bg-secondary hover:bg-bg-tertiary border border-border-brand text-text-primary font-bold text-xs transition-all cursor-pointer"
                    >
                      📢 Call Next Token
                    </button>
                  </div>
                </div>
              )}

              {/* 1b. CAREGIVER (ELDER CARE / BABYSITTING) / EVENT ORGANIZER BOOKING DETAILS */}
              {(selectedBooking.metadata?.careSpecializations || selectedBooking.metadata?.ageBrackets || selectedBooking.metadata?.careNotes || selectedBooking.metadata?.emergencyPhone || selectedBooking.metadata?.eventType) && (
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-3 text-xs">
                  {/* Event Organizer variant - merged Event Details + Event Summary */}
                  {isEventOrganizerBooking(selectedBooking) && (
                    <>
                      <div className="text-[10px] font-black uppercase tracking-wider text-[#ff6325]">
                        Event Details
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Event Date</span>
                          <span className="font-bold text-slate-900 dark:text-white block">{selectedBooking.metadata?.eventDate || selectedBooking.date}</span>
                          <span className="text-[10px] text-text-secondary block mt-0.5">{selectedBooking.time}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Event Type</span>
                          <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.eventType || selectedBooking.serviceName}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Guests</span>
                          <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.guestCount || '—'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Venue Type</span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {selectedBooking.metadata.venueMode === 'CLIENT_VENUE' ? 'Client Venue' : 'Our Venue'}
                          </span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Venue Address</span>
                          <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.homeAddress || 'Not provided'}</span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Contact Number</span>
                          <a href={`tel:${selectedBooking.metadata.emergencyPhone || selectedBooking.customerPhone}`} className="text-[#ff6325] underline font-bold text-slate-900 dark:text-white">
                            {selectedBooking.metadata.emergencyPhone || selectedBooking.customerPhone || 'Not provided'}
                          </a>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Theme, Decor &amp; Event Notes</span>
                          <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.careNotes || 'Standard event production'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Status</span>
                          <span className={`font-bold text-slate-900 dark:text-white block capitalize ${selectedBooking.status === 'COMPLETED' ? 'text-emerald-400' : selectedBooking.status === 'CHECKED_IN' ? 'text-blue-400' : 'text-slate-400'}`}>
                            {selectedBooking.status}
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                  {/* Original caregiver variant */}
                  {!isEventOrganizerBooking(selectedBooking) && (
                    <>
                      <div className="text-[10px] font-black uppercase tracking-wider text-[#ff6325]">
                        {selectedBooking.serviceType?.toLowerCase().includes('darshan') || selectedBooking.metadata?.darshanTier
                          ? 'Devotee & Contact Details'
                          : 'Caregiver & Care Instructions'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {selectedBooking.metadata?.darshanTier && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">
                              {selectedBooking.metadata?.poojaType || selectedBooking.metadata?.sankalpamName || selectedBooking.metadata?.nakshatra
                                ? 'Pooja Package'
                                : 'Darshan Tier'}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.darshanTier}</span>
                          </div>
                        )}
                        {selectedBooking.metadata?.devotees && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Devotees</span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.devotees}</span>
                          </div>
                        )}
                        {selectedBooking.metadata?.sankalpamName && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">
                              {selectedBooking.metadata?.faith === 'christian'
                                ? 'Intention For'
                                : selectedBooking.metadata?.faith === 'muslim'
                                ? 'Name for Dua'
                                : 'Sankalpam Name'}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.sankalpamName}</span>
                          </div>
                        )}
                        {selectedBooking.metadata?.nakshatra && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Nakshatra</span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.nakshatra}</span>
                          </div>
                        )}
                        {selectedBooking.metadata?.gotra && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Gotra</span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.gotra}</span>
                          </div>
                        )}
                        {selectedBooking.metadata?.prasadamMode && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Prasadam Delivery</span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.prasadamMode}</span>
                          </div>
                        )}
                        {Array.isArray(selectedBooking.metadata?.addons) && selectedBooking.metadata.addons.length > 0 && (
                          <div className="sm:col-span-2">
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Add-ons</span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {selectedBooking.metadata.addons.map((a: any) => `${a.name} (₹${a.price})`).join(' • ')}
                            </span>
                          </div>
                        )}
                        {(selectedBooking.metadata?.notes || (selectedBooking as any).notes) && (
                          <div className="sm:col-span-2">
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Gotra / Special Notes</span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {selectedBooking.metadata?.notes || (selectedBooking as any).notes}
                            </span>
                          </div>
                        )}
                        {selectedBooking.metadata?.careFor && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Care For</span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.careFor}</span>
                          </div>
                        )}
                        {(selectedBooking.metadata?.seniorAgeRange || selectedBooking.metadata?.ageBrackets) && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Age Group(s)</span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {selectedBooking.metadata.seniorAgeRange || selectedBooking.metadata.ageBrackets}
                            </span>
                          </div>
                        )}
                        {selectedBooking.metadata?.mobilityLevel && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Mobility Level</span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.mobilityLevel}</span>
                          </div>
                        )}
                        {selectedBooking.metadata?.careSpecializations && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Specializations</span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.careSpecializations}</span>
                          </div>
                        )}
                        {selectedBooking.metadata?.preferredGender && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Preferred Gender</span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.preferredGender}</span>
                          </div>
                        )}
                        {selectedBooking.metadata?.emergencyPhone && (
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Emergency Contact</span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.emergencyPhone}</span>
                          </div>
                        )}
                        {selectedBooking.metadata?.homeAddress && (
                          <div className="sm:col-span-2">
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Home Address</span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.homeAddress}</span>
                          </div>
                        )}
                        {selectedBooking.metadata?.careNotes && (
                          <div className="sm:col-span-2">
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Care / Medical Notes</span>
                            <span className="font-bold text-slate-900 dark:text-white">{selectedBooking.metadata.careNotes}</span>
                          </div>
                        )}
                        {Array.isArray(selectedBooking.metadata?.selectedAddons) && selectedBooking.metadata.selectedAddons.length > 0 && (
                          <div className="sm:col-span-2">
                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Selected Add-ons</span>
                            <span className="font-bold text-[#ff6325]">
                              {selectedBooking.metadata.selectedAddons.map((a: any) => `${a.name} (+₹${a.price})`).join(', ')}
                            </span>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* 2A. CAB & TAXI DISPATCH CHECKLIST */}
              {Boolean((selectedBooking.metadata as any)?.cabBooking) && (
                <div className="p-5 rounded-2xl bg-sky-500/5 border border-sky-500/20 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sky-600 font-extrabold text-sm">
                      <Car size={16} />
                      <span>Chauffeur &amp; Cab Trip Dispatch Checklist</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-700 font-black text-[10px] border border-sky-500/20">
                      {(selectedBooking.metadata as any).cabBooking.tripLabel || 'Scheduled Cab'}
                    </span>
                  </div>
                  {/* Assign Chauffeur & Vehicle Number */}
                  {(() => {
                    const cbMeta = (selectedBooking.metadata as any)?.cabBooking || {};
                    const assigned = cbMeta.assignedDriver;
                    const normPlate = (v: string) => v.replace(/\s+/g, '').toUpperCase();
                    const normPhone = (p: string) => p.replace(/\D/g, '').slice(-10);

                    const findActiveConflict = (dPhone: string, vNum: string) => {
                      const targetPlate = normPlate(vNum);
                      const targetPhone = normPhone(dPhone);
                      return allMergedBookings.find((b: any) => {
                        if (!b || b.id === selectedBooking.id) return false;
                        const st = String(b.status || '').toUpperCase();
                        if (st === 'COMPLETED' || st === 'CANCELLED' || st === 'NO_SHOW') return false;
                        const other = b.metadata?.cabBooking?.assignedDriver;
                        if (!other) return false;
                        const samePlate = targetPlate && normPlate(String(other.vehicleNumber || '')) === targetPlate;
                        const samePhone = targetPhone && normPhone(String(other.driverPhone || '')) === targetPhone;
                        return Boolean(samePlate || samePhone);
                      });
                    };

                    const persistFleetRoster = (nextList: Array<{ id: string; driverName: string; driverPhone: string; vehicleNumber: string }>) => {
                      setSavedCabFleet(nextList);
                      try {
                        const key = `bokspot_cab_fleet_${currentMerchant?.id || 'default'}`;
                        window.localStorage.setItem(key, JSON.stringify(nextList));
                      } catch {}
                    };

                    const assignCabDriver = async (dName: string, dPhone: string, vNum: string) => {
                      const conflict = findActiveConflict(dPhone, vNum);
                      if (conflict) {
                        const ref = conflict.bookingRef || String(conflict.id || '').slice(0, 8);
                        alert(
                          `Conflict! ${dName} (${vNum}) is already on an active trip for ${conflict.customerName || 'another passenger'} (#${ref}). Complete or cancel that trip before re-assigning.`
                        );
                        return;
                      }
                      setCabSavingDriver(true);
                      const updatedMeta = {
                        ...(selectedBooking.metadata || {}),
                        cabBooking: {
                          ...cbMeta,
                          assignedDriver: {
                            driverName: dName,
                            driverPhone: dPhone,
                            vehicleNumber: vNum,
                            assignedAt: new Date().toISOString(),
                          },
                        },
                      };
                      const updated = { ...selectedBooking, metadata: updatedMeta };
                      setLiveBookings((prev) => prev.map((item) => (item.id === selectedBooking.id ? updated : item)));
                      useVendorStore.setState((state) => ({
                        bookings: state.bookings.map((item) => (item.id === selectedBooking.id ? updated : item)),
                      }));
                      try {
                        const r = await fetch('/api/v1/bookings/sync', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(updated),
                        });
                        if (!r.ok) {
                          await fetch('http://localhost:9000/api/v1/bookings/sync', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(updated),
                          });
                        }
                      } catch {}
                      // Auto-save to merchant's reusable Fleet & Chauffeur Roster
                      const existsIdx = savedCabFleet.findIndex(
                        (f) => normPlate(f.vehicleNumber) === normPlate(vNum) && normPhone(f.driverPhone) === normPhone(dPhone)
                      );
                      if (existsIdx === -1) {
                        persistFleetRoster([
                          { id: `cab-${Date.now()}`, driverName: dName, driverPhone: dPhone, vehicleNumber: vNum },
                          ...savedCabFleet,
                        ]);
                      }
                      setCabSavingDriver(false);
                      setCabDriverName('');
                      setCabDriverPhone('');
                      setCabVehicleNumber('');
                      alert(`Assigned ${dName} (${vNum})! Passenger can now view driver & cab details on their Track Pass.`);
                    };

                    // Merge saved roster with any previously assigned drivers in bookings so nothing is lost
                    const mergedRosterMap = new Map<string, { id: string; driverName: string; driverPhone: string; vehicleNumber: string }>();
                    savedCabFleet.forEach((f) => {
                      mergedRosterMap.set(`${normPlate(f.vehicleNumber)}-${normPhone(f.driverPhone)}`, f);
                    });
                    allMergedBookings.forEach((b: any) => {
                      const d = b?.metadata?.cabBooking?.assignedDriver;
                      if (d?.driverName && d?.vehicleNumber) {
                        const k = `${normPlate(d.vehicleNumber)}-${normPhone(d.driverPhone || '')}`;
                        if (!mergedRosterMap.has(k)) {
                          mergedRosterMap.set(k, {
                            id: `hist-${k}`,
                            driverName: d.driverName,
                            driverPhone: d.driverPhone || '',
                            vehicleNumber: String(d.vehicleNumber).toUpperCase(),
                          });
                        }
                      }
                    });
                    const rosterList = Array.from(mergedRosterMap.values());

                    return (
                      <div className="rounded-xl border border-sky-500/25 bg-bg-secondary p-3.5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-text-primary">
                            Assign Chauffeur &amp; Cab Vehicle
                          </span>
                          {assigned?.driverName && (
                            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-black text-emerald-700">
                              ✓ {assigned.driverName} • {assigned.driverPhone} • {assigned.vehicleNumber}
                            </span>
                          )}
                        </div>

                        {/* 1-Click Saved Fleet & Chauffeur Roster with Live Trip Conflict Check */}
                        {rosterList.length > 0 && (
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-bold text-text-secondary">
                              Quick-Select Saved Chauffeur &amp; Cab (1-Click):
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {rosterList.map((item) => {
                                const busyBooking = findActiveConflict(item.driverPhone, item.vehicleNumber);
                                const isCurrent =
                                  assigned &&
                                  normPlate(assigned.vehicleNumber || '') === normPlate(item.vehicleNumber) &&
                                  normPhone(assigned.driverPhone || '') === normPhone(item.driverPhone);
                                return (
                                  <div
                                    key={item.id}
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all ${
                                      isCurrent
                                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800'
                                        : busyBooking
                                        ? 'border-rose-300 bg-rose-500/10 text-rose-700 opacity-75'
                                        : 'border-border-brand bg-bg-primary text-text-primary hover:border-[#ff6325]'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      disabled={cabSavingDriver || Boolean(busyBooking)}
                                      onClick={() => assignCabDriver(item.driverName, item.driverPhone, item.vehicleNumber)}
                                      className="inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                                      title={
                                        busyBooking
                                          ? `Busy on active trip for ${busyBooking.customerName || 'passenger'}`
                                          : 'Click to assign immediately'
                                      }
                                    >
                                      <span>{busyBooking ? '🔴' : '🟢'}</span>
                                      <span>{item.driverName}</span>
                                      <span className="text-[10px] opacity-75">• {item.vehicleNumber}</span>
                                      {busyBooking && (
                                        <span className="rounded bg-rose-500/20 px-1 py-0.2 text-[9px] font-black uppercase">
                                          On Trip
                                        </span>
                                      )}
                                      {isCurrent && (
                                        <span className="rounded bg-emerald-500/20 px-1 py-0.2 text-[9px] font-black uppercase">
                                          Assigned
                                        </span>
                                      )}
                                    </button>
                                    {savedCabFleet.some((f) => f.id === item.id) && (
                                      <button
                                        type="button"
                                        onClick={() => persistFleetRoster(savedCabFleet.filter((f) => f.id !== item.id))}
                                        className="ml-0.5 text-text-secondary hover:text-rose-600 cursor-pointer"
                                        title="Remove from saved roster"
                                      >
                                        ×
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={cabDriverName}
                            onChange={(e) => setCabDriverName(e.target.value)}
                            placeholder={assigned?.driverName || 'Driver Name (e.g. Kumar S.)'}
                            className="rounded-lg border border-border-brand bg-bg-primary px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#ff6325]"
                          />
                          <input
                            type="tel"
                            value={cabDriverPhone}
                            onChange={(e) => setCabDriverPhone(e.target.value.replace(/[^\d+\s-]/g, ''))}
                            placeholder={assigned?.driverPhone || 'Driver Mobile (e.g. 9876543210)'}
                            className="rounded-lg border border-border-brand bg-bg-primary px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#ff6325]"
                          />
                          <input
                            type="text"
                            value={cabVehicleNumber}
                            onChange={(e) => setCabVehicleNumber(e.target.value.toUpperCase())}
                            placeholder={assigned?.vehicleNumber || 'Cab No. (e.g. TN 58 AB 1234)'}
                            className="rounded-lg border border-border-brand bg-bg-primary px-2.5 py-1.5 text-xs font-semibold uppercase outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={cabSavingDriver}
                          onClick={async () => {
                            const dName = (cabDriverName || assigned?.driverName || '').trim();
                            const dPhone = (cabDriverPhone || assigned?.driverPhone || '').trim();
                            const vNum = (cabVehicleNumber || assigned?.vehicleNumber || '').trim().toUpperCase();
                            if (!dName || !dPhone || !vNum) {
                              alert('Please enter Driver Name, Driver Mobile, and Cab Vehicle Number.');
                              return;
                            }
                            await assignCabDriver(dName, dPhone, vNum);
                          }}
                          className="rounded-lg bg-[#ff6325] px-3.5 py-1.5 text-xs font-black text-white hover:bg-[#e04e13] disabled:opacity-60 cursor-pointer"
                        >
                          {cabSavingDriver ? 'Assigning...' : assigned?.driverName ? 'Update Assigned Driver & Cab' : 'Assign & Save to Roster'}
                        </button>
                      </div>
                    );
                  })()}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="flex items-center gap-2 p-2.5 rounded-xl bg-bg-secondary border border-border-brand cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded accent-[#ff6325]" />
                      <span className="text-text-primary font-medium">Chauffeur &amp; Cab Plate Assigned</span>
                    </label>
                    <label className="flex items-center gap-2 p-2.5 rounded-xl bg-bg-secondary border border-border-brand cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded accent-[#ff6325]" />
                      <span className="text-text-primary font-medium">Pickup OTP / Start Odometer Logged</span>
                    </label>
                    <label className="flex items-center gap-2 p-2.5 rounded-xl bg-bg-secondary border border-border-brand cursor-pointer">
                      <input type="checkbox" className="rounded accent-[#ff6325]" />
                      <span className="text-text-primary font-medium">Tolls &amp; Extra KM Settled</span>
                    </label>
                    <label className="flex items-center gap-2 p-2.5 rounded-xl bg-bg-secondary border border-border-brand cursor-pointer">
                      <input type="checkbox" className="rounded accent-[#ff6325]" />
                      <span className="text-text-primary font-medium">Trip Completed Safely</span>
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3">
                    <span className="text-xs font-bold text-text-primary">Passenger Ride Start OTP:</span>
                    {cabOtpVerifiedMap[selectedBooking.id] || (selectedBooking.metadata as any)?.cabBooking?.otpVerified ? (
                      <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-black text-emerald-700">
                        ✓ OTP Verified • Trip Started
                      </span>
                    ) : (
                      <>
                        <input
                          type="text"
                          maxLength={4}
                          value={cabOtpInput}
                          onChange={(e) => setCabOtpInput(e.target.value.replace(/\D/g, ''))}
                          placeholder="Enter 4-digit OTP"
                          className="w-36 rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-bold outline-none focus:border-[#ff6325]"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const cbMeta = (selectedBooking.metadata as any)?.cabBooking || {};
                            if (!cbMeta.assignedDriver?.driverName) {
                              alert('Please assign a Chauffeur & Cab Vehicle before starting the trip!');
                              return;
                            }
                            const expected = String(cbMeta.rideOtp || '');
                            if (expected && cabOtpInput.trim() !== expected) {
                              alert('Invalid Ride Start OTP! Ask the passenger for their 4-digit OTP.');
                              return;
                            }
                            setCabOtpVerifiedMap((prev) => ({ ...prev, [selectedBooking.id]: true }));
                            setCabOtpInput('');
                            const updated = {
                              ...selectedBooking,
                              status: 'CHECKED_IN',
                              checkedInAt: new Date().toISOString(),
                              metadata: {
                                ...(selectedBooking.metadata || {}),
                                cabBooking: {
                                  ...cbMeta,
                                  otpVerified: true,
                                  tripStartedAt: new Date().toISOString(),
                                },
                              },
                            };
                            setLiveBookings((prev) => prev.map((item) => (item.id === selectedBooking.id ? updated : item)));
                            useVendorStore.setState((state) => ({
                              bookings: state.bookings.map((item) => (item.id === selectedBooking.id ? updated : item)),
                            }));
                            try {
                              const r = await fetch('/api/v1/bookings/sync', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(updated),
                              });
                              if (!r.ok) {
                                await fetch('http://localhost:9000/api/v1/bookings/sync', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify(updated),
                                });
                              }
                            } catch {}
                          }}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-black text-white hover:bg-[#ff6325] cursor-pointer"
                        >
                          Verify &amp; Start Trip
                        </button>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        completeBooking(selectedBooking.id);
                        const updated = {
                          ...selectedBooking,
                          status: 'COMPLETED',
                          completedAt: new Date().toISOString(),
                        };
                        setLiveBookings((prev) => prev.map((item) => (item.id === selectedBooking.id ? updated : item)));
                        useVendorStore.setState((state) => ({
                          bookings: state.bookings.map((item) => (item.id === selectedBooking.id ? updated : item)),
                        }));
                        try {
                          const r = await fetch('/api/v1/bookings/sync', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(updated),
                          });
                          if (!r.ok) {
                            await fetch('http://localhost:9000/api/v1/bookings/sync', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(updated),
                            });
                          }
                        } catch {}
                        alert('Cab trip completed! Fleet & driver are now released for new bookings.');
                      }}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider cursor-pointer transition-colors"
                    >
                      ✓ COMPLETE CAB TRIP &amp; CLOSE
                    </button>
                    {selectedBooking.status !== 'COMPLETED' && selectedBooking.status !== 'NO_SHOW' && selectedBooking.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm('Mark this cab booking as NO-SHOW / CANCELLED? This will release the assigned driver and cab.')) return;
                          const updated = {
                            ...selectedBooking,
                            status: 'NO_SHOW',
                            noShowAt: new Date().toISOString(),
                          };
                          setLiveBookings((prev) => prev.map((item) => (item.id === selectedBooking.id ? updated : item)));
                          useVendorStore.setState((state) => ({
                            bookings: state.bookings.map((item) => (item.id === selectedBooking.id ? updated : item)),
                          }));
                          try {
                            const r = await fetch('/api/v1/bookings/sync', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(updated),
                            });
                            if (!r.ok) {
                              await fetch('http://localhost:9000/api/v1/bookings/sync', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(updated),
                              });
                            }
                          } catch {}
                        }}
                        className="py-2.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 font-black text-xs uppercase tracking-wider border border-rose-500/30 cursor-pointer transition-colors"
                      >
                        ✕ No-Show
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 2. VEHICLE & ASSET RENTAL HANDOVER & DEPOSIT TAB */}
              {(/\b(rental|bike|bikes|car|cars|vehicle)\b/i.test(currentMerchant.category || '') || selectedBooking.metadata?.rentalBooking) && (() => {
                const rb = (selectedBooking.metadata as any)?.rentalBooking || {};
                const rKind = String(rb.rentalKind || '').toLowerCase();
                const depositAmt = Number(rb.securityDeposit ?? 2000);
                const isEquip = rKind === 'cycle' || rKind === 'camera' || rKind === 'sound-system' || rKind === 'event-equip';
                const isCar = rKind === 'car-rental' || rKind === 'vehicle';
                const check1 = rKind === 'cycle' ? 'ID / Student KYC Verified' : isEquip ? 'Govt ID / KYC Verified' : isCar ? '4W Driving License & Age Verified' : '2W Driving License Verified';
                const check2 = rKind === 'cycle' ? 'Frame & Brakes Inspected' : isEquip ? 'Kit & Accessories Checked' : isCar ? 'Odometer, Fuel & FASTag Logged' : 'Odometer & Fuel Logged';
                const check3 = isEquip ? 'Gear Returned Without Damage' : 'Vehicle Returned Without Damage';
                const check4 = rKind === 'cycle' ? 'Helmet & Kit Handed Back' : isEquip ? 'Cases / Cables / Add-ons Returned' : isCar ? 'Keys, RC & FASTag Returned' : 'Helmet / Accessories Handed Back';
                return (
                <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-amber-500 font-extrabold text-sm">
                      <Zap size={16} />
                      <span>{isEquip ? 'Gear Handover & Refundable Deposit Checklist' : 'Vehicle Handover & Refundable Deposit Checklist'}</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 font-black text-[10px] border border-amber-500/20">
                      Deposit: ₹{depositAmt.toLocaleString()} (Tax-Exempt)
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="flex items-center gap-2 p-2.5 rounded-xl bg-bg-secondary border border-border-brand cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded accent-[#ff6325]" />
                      <span className="text-text-primary font-medium">{check1}</span>
                    </label>
                    <label className="flex items-center gap-2 p-2.5 rounded-xl bg-bg-secondary border border-border-brand cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded accent-[#ff6325]" />
                      <span className="text-text-primary font-medium">{check2}</span>
                    </label>
                    <label className="flex items-center gap-2 p-2.5 rounded-xl bg-bg-secondary border border-border-brand cursor-pointer">
                      <input type="checkbox" className="rounded accent-[#ff6325]" />
                      <span className="text-text-primary font-medium">{check3}</span>
                    </label>
                    <label className="flex items-center gap-2 p-2.5 rounded-xl bg-bg-secondary border border-border-brand cursor-pointer">
                      <input type="checkbox" className="rounded accent-[#ff6325]" />
                      <span className="text-text-primary font-medium">{check4}</span>
                    </label>
                  </div>

                  <button
                    onClick={() => {
                      alert(`Deposit of ₹${depositAmt.toLocaleString()} refunded via original payment mode.`);
                      completeBooking(selectedBooking.id);
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer"
                  >
                    ✓ Release ₹{depositAmt.toLocaleString()}{' '}Deposit &amp; Complete Rental
                  </button>
                </div>
                );
              })()}

              {/* 3. HOME VISITS & FIELD SERVICE OTP COMPLETION */}
              {(currentMerchant.category?.toLowerCase().includes('electrician') || currentMerchant.category?.toLowerCase().includes('plumber') || currentMerchant.category?.toLowerCase().includes('cleaning') || selectedBooking.metadata?.homeCallBooking) && (
                <div className="p-5 rounded-2xl bg-teal-500/5 border border-teal-500/20 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-teal-500 font-extrabold text-sm">
                      <CheckCircle2 size={16} />
                      <span>Doorstep Visit & Job OTP Signoff</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-teal-500/10 text-teal-400 font-black text-[10px] border border-teal-500/20">
                      Booked: ₹{Number(selectedBooking.amount || 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand text-xs space-y-1">
                    <span className="text-[10px] font-bold text-text-muted uppercase block">Service Address:</span>
                    <p className="text-text-primary font-semibold">
                      {(selectedBooking.metadata as any)?.homeService?.addressLine || selectedBooking.metadata?.homeCallBooking?.serviceAddress || selectedBooking.customerAddress || 'Customer Doorstep Location'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      id="hs-signoff-otp"
                      type="text"
                      placeholder="Enter 4-Digit Customer OTP"
                      maxLength={4}
                      className="flex-1 bg-bg-secondary border border-border-brand rounded-xl px-3 py-2 text-xs font-bold text-text-primary outline-none focus:border-[#ff6325]"
                    />
                    <button
                      onClick={() => {
                        const inputEl = document.getElementById('hs-signoff-otp') as HTMLInputElement | null;
                        const entered = (inputEl?.value || '').trim();
                        const expectedOtp = String((selectedBooking.ref || 'BK1000').split('').reduce((a: number, c: string) => a + c.charCodeAt(0), 0) % 9000 + 1000);
                        if (entered !== expectedOtp) {
                          alert(`Invalid OTP! Please ask the customer for their 4-digit Doorstep OTP.`);
                          return;
                        }
                        alert('OTP Verified! Job marked completed.');
                        completeBooking(selectedBooking.id);
                      }}
                      className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-black text-xs uppercase tracking-wider cursor-pointer"
                    >
                      Verify & Sign Off
                    </button>
                  </div>
                </div>
              )}

              {/* 4. TURNSTILE PASS SCANNER (CINEMA SCREENINGS & EVENTS) */}
              {!selectedBooking.metadata?.rentalBooking && !isEventOrganizerBooking(selectedBooking) && !selectedBooking.metadata?.arenaName && !currentMerchant.category?.toLowerCase().includes('concert') && !currentMerchant.category?.toLowerCase().includes('rental') && (currentMerchant.category?.toLowerCase().includes('movie') || currentMerchant.category?.toLowerCase().includes('cinema') || currentMerchant.category?.toLowerCase().includes('event') || selectedBooking.metadata?.isEntertainmentBooking || selectedBooking.metadata?.entertainmentBooking || selectedBooking.metadata?.passBooking) && (
                <div className="p-5 rounded-2xl bg-purple-500/10 border border-purple-500/25 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-purple-400 font-extrabold text-sm">
                      <Tag size={16} />
                      <span>Turnstile Gate Entry Verification & Seat Check</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-black text-[10px] border border-purple-500/30">
                      {selectedBooking.metadata?.screenFormat || selectedBooking.metadata?.entertainmentBooking?.format || 'IMAX 3D'} • {selectedBooking.metadata?.audiScreen || selectedBooking.metadata?.entertainmentBooking?.audiScreen || 'Audi 1'}
                    </span>
                  </div>

                  {/* Seat Allocation & Screening Details Card */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Allocated Seats:</span>
                      <span className="text-sm font-black text-[#ff6325] block mt-0.5">
                        {Array.isArray(selectedBooking.metadata?.seatsSelected) 
                          ? selectedBooking.metadata.seatsSelected.join(', ')
                          : (Array.isArray(selectedBooking.metadata?.entertainmentBooking?.seats) 
                              ? selectedBooking.metadata.entertainmentBooking.seats.join(', ') 
                              : (selectedBooking.metadata?.seats || 'C7, C8'))}
                      </span>
                      <span className="text-[10px] text-text-secondary block mt-0.5">
                        Tier: {selectedBooking.metadata?.seatZone || selectedBooking.metadata?.entertainmentBooking?.seatZone || 'Prime Circle'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Screening Timing:</span>
                      <span className="text-xs font-black text-text-primary block mt-0.5">
                        {selectedBooking.date} • {selectedBooking.time}
                      </span>
                      <span className="text-[10px] text-purple-400 font-bold block mt-0.5">
                        {selectedBooking.metadata?.audiScreen || 'Audi 1 (IMAX)'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand sm:col-span-1 col-span-2">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Turnstile Gate Status:</span>
                      <span className={`text-xs font-black block mt-0.5 ${selectedBooking.status === 'CHECKED_IN' ? 'text-emerald-400' : 'text-blue-400'}`}>
                        {selectedBooking.status === 'CHECKED_IN' ? '✓ Checked In / Turnstile Cleared' : '● QR Valid • Awaiting Punch'}
                      </span>
                      <span className="text-[10px] text-text-muted block mt-0.5">
                        Ref: {selectedBooking.ref}
                      </span>
                    </div>
                  </div>

                  {/* Pre-ordered Gourmet Concessions Delivery Slip */}
                  {(selectedBooking.metadata?.hasPopcorn || selectedBooking.metadata?.hasNachos || selectedBooking.metadata?.hasDrink || selectedBooking.metadata?.entertainmentBooking?.fnbAddons) && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 block">
                        🍿 In-Seat Concessions Order Slip:
                      </span>
                      <div className="flex flex-wrap gap-2 text-xs">
                        {(selectedBooking.metadata?.hasPopcorn || selectedBooking.metadata?.entertainmentBooking?.fnbAddons?.popcorn) && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-bold">1x Tub Popcorn + Coke</span>
                        )}
                        {(selectedBooking.metadata?.hasNachos || selectedBooking.metadata?.entertainmentBooking?.fnbAddons?.nachos) && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-bold">1x Warm Cheesy Nachos</span>
                        )}
                        {(selectedBooking.metadata?.hasDrink || selectedBooking.metadata?.entertainmentBooking?.fnbAddons?.beverage) && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-bold">1x Cold Coffee / Iced Tea</span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <button
                      onClick={async () => {
                        checkInBooking(selectedBooking.id);
                        const updated = { ...selectedBooking, status: 'CHECKED_IN', checkedInAt: new Date().toISOString() };
                        setLiveBookings(prev => prev.map(item => item.id === selectedBooking.id ? updated : item));
                        try {
                          await fetch('/api/v1/bookings/sync', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(updated),
                          });
                        } catch (e) {}
                        alert(`Turnstile QR Verified! Guest admitted to ${selectedBooking.metadata?.audiScreen || 'Audi 1'}. Seats: ${Array.isArray(selectedBooking.metadata?.seatsSelected) ? selectedBooking.metadata.seatsSelected.join(', ') : 'Reserved'}`);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      ⚡ Validate Turnstile QR & Punch Entry Gate
                    </button>
                    {selectedBooking.status === 'CHECKED_IN' && (
                      <span className="px-3 py-2 rounded-xl bg-emerald-500/20 text-emerald-400 font-black text-xs border border-emerald-500/30">
                        ✓ Inside Audi
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 4-A. EVENT ORGANIZER EVENT SUMMARY (merged into Event Details above) */}
              {/* intentionally removed: single block above */}


              {/* 4-B. EVENT ORGANIZER PRICE BREAKDOWN (shared calculation data saved with the booking) */}
              {isEventOrganizerBooking(selectedBooking) && (() => {
                const meta = selectedBooking.metadata || {};
                const bd = meta.eventBreakdown || {};
                if (!bd || Object.keys(bd).length === 0) return null;
                const hasOffer = Boolean(bd.hasOffer && bd.discount > 0);
                const p = getPaymentStatus(selectedBooking);
                return (
                  <div className="p-5 rounded-2xl bg-orange-50/60 border border-orange-500/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-orange-500 font-extrabold text-sm">
                        <DollarSign size={16} />
                        <span>Event Price Breakdown</span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black border bg-orange-500/20 text-orange-500 border-orange-500/30">
                        Total {fmtMoney(bd.grandTotal || 0)}
                      </span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-text-secondary font-medium">Base Package ({bd.baseGuests || 0} Guests)</span>
                        <span className="font-bold text-slate-900 dark:text-white">{fmtMoney(bd.rawBase || 0)}</span>
                      </div>
                      {hasOffer && (
                        <div className="flex justify-between items-center">
                          <span className="text-emerald-700 font-medium">{bd.dealLabel || 'Offer Discount'}</span>
                          <span className="font-bold text-emerald-700">- {fmtMoney(bd.discount || 0)}</span>
                        </div>
                      )}
                      {bd.extraGuestsTotal > 0 && (
                        <div className="flex justify-between items-center">
                          <span className="text-text-secondary font-medium">Extra Guests ({bd.extraGuestsCount} × {fmtMoney(bd.extraFee || 0)})</span>
                          <span className="font-bold text-slate-900 dark:text-white">{fmtMoney(bd.extraGuestsTotal)}</span>
                        </div>
                      )}
                      {Array.isArray(bd.requiredCharges) && bd.requiredCharges.map((rc: any, i: number) => {
                        const qt = fmtChargeQty(rc);
                        return (
                          <div key={i} className="flex justify-between items-center">
                            <span className="text-text-secondary font-medium">{rc.label}{qt ? ` (${qt})` : ''}</span>
                            <span className="font-bold text-slate-900 dark:text-white">{fmtMoney(rc.amount)}</span>
                          </div>
                        );
                      })}
                      {bd.travelTotal > 0 && (
                        <div className="flex justify-between items-center">
                          <span className="text-text-secondary font-medium">{bd.travelLabel || 'Travel / Outstation Charge'}</span>
                          <span className="font-bold text-slate-900 dark:text-white">{fmtMoney(bd.travelTotal)}</span>
                        </div>
                      )}
                      {Array.isArray(bd.optionalCharges) && bd.optionalCharges.map((oc: any, i: number) => {
                        const qt = fmtChargeQty(oc);
                        return (
                          <div key={i} className="flex justify-between items-center">
                            <span className="text-text-secondary font-medium">{oc.label}{qt ? ` (${qt})` : ''}</span>
                            <span className="font-bold text-slate-900 dark:text-white">{fmtMoney(oc.amount)}</span>
                          </div>
                        );
                      })}
                      {Array.isArray(bd.chosenAddons) && bd.chosenAddons.map((a: any, i: number) => (
                        <div key={i} className="flex justify-between items-center">
                          <span className="text-text-secondary font-medium">{a.name}</span>
                          <span className="font-bold text-[#ff6325]">{fmtMoney(a.price || 0)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-orange-500/40 flex justify-between items-center text-sm font-black text-slate-900 dark:text-white">
                      <span>Total</span>
                      <span className="text-[#ff6325]">{fmtMoney(bd.grandTotal || 0)}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/60 space-y-1 text-xs">
                      <div className="flex justify-between font-bold text-amber-900">
                        <span>Advance Paid</span>
                        <span>{fmtMoney(p.advancePaid)}</span>
                      </div>
                      {p.balanceDue > 0 ? (
                        <div className="flex justify-between text-amber-800 dark:text-amber-400">
                          <span>Balance Due on Event Date</span>
                          <span className="font-bold">{fmtMoney(p.balanceDue)}</span>
                        </div>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">Balance Due: ₹0 — Paid in full.</span>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* 5. RESTAURANT TABLE RESERVATION & GUEST SEATING MANAGEMENT (DINING ARCHETYPE) */}
              {(currentMerchant.category?.toLowerCase().includes('dining') || currentMerchant.category?.toLowerCase().includes('restaurant') || selectedBooking.category?.toLowerCase().includes('dining') || selectedBooking.metadata?.isDining || selectedBooking.metadata?.dining || selectedBooking.metadata?.isDiningBooking || selectedBooking.metadata?.diningBooking) && (() => {
                const diningMeta = selectedBooking.metadata?.diningBooking || selectedBooking.metadata?.dining || {};
                const tableName = diningMeta.tableType || selectedBooking.serviceName || 'Standard Table';
                const zone = diningMeta.zone || diningMeta.seatingZone || 'AC Main Hall';
                const guestCount = diningMeta.guests || diningMeta.guestsCount || 2;
                const depositAmount = diningMeta.depositAmount ?? (selectedBooking.amount || 0);
                const preOrderItems = diningMeta.preOrderItems || diningMeta.preOrderDishes || [];
                const appliedDeal = diningMeta.appliedDeal;
                const specialRequest = diningMeta.specialRequest;

                return (
                <div className="p-5 rounded-2xl bg-orange-500/10 border border-orange-500/25 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[#ff6325] font-extrabold text-sm">
                      <Tag size={16} />
                      <span>Table Reservation & Guest Manifest</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-black text-[10px] border border-emerald-500/30">
                      👥 {guestCount} Guests • {diningMeta.time || selectedBooking.time}
                    </span>
                  </div>

                  {/* Table & Seating Specs Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Assigned Table:</span>
                      <span className="text-sm font-black text-[#ff6325] block mt-0.5 truncate">
                        {tableName}
                      </span>
                      <span className="text-[10px] text-text-secondary block mt-0.5">
                        Zone: {zone}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Deposit Status:</span>
                      <span className={`text-sm font-black block mt-0.5 ${depositAmount > 0 ? 'text-emerald-400' : 'text-blue-400'}`}>
                        {depositAmount > 0 ? `₹${depositAmount} Paid Deposit` : '₹0 Free Hold'}
                      </span>
                      <span className="text-[10px] text-text-muted block mt-0.5">
                        {depositAmount > 0 ? 'Adjustable against final bill' : 'Pay full bill at restaurant'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand sm:col-span-1 col-span-2">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Special Requests & Deal:</span>
                      {appliedDeal && (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 font-black text-[10px] border border-emerald-500/30 mb-1">
                          🎉 {appliedDeal.code || appliedDeal}
                        </span>
                      )}
                      <p className="text-xs text-text-primary italic mt-0.5 line-clamp-2">
                        {specialRequest ? `"${specialRequest}"` : 'Standard Table Reservation'}
                      </p>
                    </div>
                  </div>

                  {/* Pre-ordered Kitchen Specialties Slip */}
                  {Array.isArray(preOrderItems) && preOrderItems.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 block flex items-center gap-1">
                          <span>🍳</span> Pre-Ordered Kitchen Dishes:
                        </span>
                        <span className="text-[10px] font-mono font-bold text-text-muted">
                          Total: ₹{diningMeta.preOrderTotal || preOrderItems.reduce((acc: number, d: any) => acc + ((d.price || 0) * (d.qty || 1)), 0)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs pt-1">
                        {preOrderItems.map((dish: any, idx: number) => (
                          <span key={idx} className="px-2.5 py-1 rounded-lg bg-bg-secondary border border-amber-500/30 text-text-primary font-bold flex items-center gap-1">
                            <span className={dish.isVeg ? 'text-emerald-400' : 'text-red-400'}>●</span>
                            <span>{dish.qty}x {dish.name}</span>
                            <span className="text-amber-400 font-semibold">(₹{(dish.price || 0) * (dish.qty || 1)})</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Table Manifest Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {/* Mark Seated */}
                    {selectedBooking.status !== 'CHECKED_IN' && selectedBooking.status !== 'COMPLETED' && selectedBooking.status !== 'NO_SHOW' && (
                      <button
                        onClick={async () => {
                          checkInBooking(selectedBooking.id);
                          const updated = { ...selectedBooking, status: 'CHECKED_IN', checkedInAt: new Date().toISOString() };
                          setLiveBookings(prev => prev.map(item => item.id === selectedBooking.id ? updated : item));
                          try {
                            await fetch('/api/v1/bookings/sync', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(updated),
                            });
                          } catch (e) {}
                          alert(`Guests marked as SEATED at ${tableName}!`);
                        }}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#ff6325] hover:bg-[#e04e13] text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        🍽️ Mark Seated
                      </button>
                    )}

                    {selectedBooking.status === 'CHECKED_IN' && (
                      <span className="py-2.5 px-3 rounded-xl bg-blue-500/20 text-blue-400 font-black text-xs border border-blue-500/30">
                        ✓ Currently Seated
                      </span>
                    )}

                    {/* Mark Completed */}
                    {selectedBooking.status !== 'COMPLETED' && (
                      <button
                        onClick={async () => {
                          completeBooking(selectedBooking.id);
                          const updated = { ...selectedBooking, status: 'COMPLETED', completedAt: new Date().toISOString() };
                          setLiveBookings(prev => prev.map(item => item.id === selectedBooking.id ? updated : item));
                          try {
                            await fetch('/api/v1/bookings/sync', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(updated),
                            });
                          } catch (e) {}
                          alert(`Table reservation with ${selectedBooking.customerName || 'Guest'} marked as COMPLETED!`);
                        }}
                        className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        ✓ Mark Completed
                      </button>
                    )}

                    {selectedBooking.status === 'COMPLETED' && (
                      <span className="py-2.5 px-3 rounded-xl bg-emerald-500/15 text-emerald-400 font-black text-xs border border-emerald-500/30">
                        ✓ Dining Completed
                      </span>
                    )}

                    {/* Mark No Show */}
                    {selectedBooking.status !== 'COMPLETED' && selectedBooking.status !== 'NO_SHOW' && (
                      <button
                        onClick={async () => {
                          if (confirm(`Mark ${selectedBooking.customerName || 'Guest'} as NO SHOW? Table will be released for walk-ins.`)) {
                            const updated = { ...selectedBooking, status: 'NO_SHOW', noShowAt: new Date().toISOString() };
                            setLiveBookings(prev => prev.map(item => item.id === selectedBooking.id ? updated : item));
                            useVendorStore.setState(state => ({
                              bookings: state.bookings.map(item => item.id === selectedBooking.id ? updated : item)
                            }));
                            try {
                              await fetch('/api/v1/bookings/sync', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify(updated),
                              });
                            } catch (e) {}
                          }
                        }}
                        className="py-2.5 px-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 font-black text-xs uppercase tracking-wider border border-red-500/30 transition-all cursor-pointer"
                      >
                        ✕ No Show
                      </button>
                    )}

                    {selectedBooking.status === 'NO_SHOW' && (
                      <span className="py-2.5 px-3 rounded-xl bg-red-500/20 text-red-400 font-black text-xs border border-red-500/30">
                        ✕ Marked No Show
                      </span>
                    )}
                  </div>
                </div>
                );
              })()}

              {/* 6. SALON, SPA & WELLNESS CHAIR DISPATCH & APPOINTMENT CHECK-IN */}
              {(!selectedBooking.metadata?.workspaceBooking && (
                /\b(salon|salons|spa|spas)\b/i.test(currentMerchant.category || '') ||
                /\b(salon|salons|spa|spas)\b/i.test(selectedBooking.category || '') ||
                selectedBooking.metadata?.isWellness ||
                selectedBooking.metadata?.wellness
              )) && (
                <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/25 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-rose-400 font-extrabold text-sm">
                      <Tag size={16} />
                      <span>Salon Chair Allocation & Stylist Specialist Dispatch</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-black text-[10px] border border-rose-500/30">
                      Duration: {selectedBooking.metadata?.wellness?.durationMinutes || selectedBooking.duration || 45} mins
                    </span>
                  </div>

                  {/* Specialist & Appointment Specs Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Assigned Specialist:</span>
                      <span className="text-sm font-black text-rose-400 block mt-0.5">
                        {selectedBooking.metadata?.wellness?.specialistName || selectedBooking.assignedDoctorName || 'Senior Salon Stylist'}
                      </span>
                      <span className="text-[10px] text-text-secondary block mt-0.5">
                        {selectedBooking.metadata?.wellness?.specialistRole || 'Hair & Beauty Artist'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Appointment Slot:</span>
                      <span className="text-xs font-black text-text-primary block mt-0.5">
                        {selectedBooking.date} • {selectedBooking.time}
                      </span>
                      <span className="text-[10px] text-emerald-400 font-bold block mt-0.5">
                        Private Sanitized Suite
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand sm:col-span-1 col-span-2">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Chair Session Status:</span>
                      <span className={`text-xs font-black block mt-0.5 ${selectedBooking.status === 'CHECKED_IN' ? 'text-emerald-400' : 'text-blue-400'}`}>
                        {selectedBooking.status === 'CHECKED_IN' ? '✓ In Progress (Chair Occupied)' : '● Awaiting Guest Arrival'}
                      </span>
                      <span className="text-[10px] text-text-muted block mt-0.5">
                        Ref: {selectedBooking.ref}
                      </span>
                    </div>
                  </div>

                  {/* Treatments List Slip */}
                  {Array.isArray(selectedBooking.metadata?.wellness?.treatments) && selectedBooking.metadata.wellness.treatments.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-bg-secondary border border-rose-500/20 space-y-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-rose-400 block">
                        ✂️ Booked Salon / Spa Treatments:
                      </span>
                      <div className="flex flex-wrap gap-2 text-xs pt-1">
                        {selectedBooking.metadata.wellness.treatments.map((t: any, idx: number) => (
                          <span key={idx} className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-text-primary font-bold">
                            {t.name} <span className="text-rose-400 font-semibold">(₹{t.price} • {t.duration}m)</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Check-in & Chair Occupy Action */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={async () => {
                        checkInBooking(selectedBooking.id);
                        const updated = { ...selectedBooking, status: 'CHECKED_IN', checkedInAt: new Date().toISOString() };
                        setLiveBookings(prev => prev.map(item => item.id === selectedBooking.id ? updated : item));
                        try {
                          await fetch('/api/v1/bookings/sync', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(updated),
                          });
                        } catch (e) {}
                        alert(`Client Admitted! ${selectedBooking.customerName} seated with ${selectedBooking.metadata?.wellness?.specialistName || 'Specialist'}.`);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      💇 Check-In Client & Occupy Styling Chair
                    </button>
                    {selectedBooking.status === 'CHECKED_IN' && (
                      <span className="px-3 py-2 rounded-xl bg-emerald-500/20 text-emerald-400 font-black text-xs border border-emerald-500/30">
                        ✓ In Chair
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* 7. GYM, YOGA & FITNESS TURNSTILE PUNCH & BATCH ADMISSION */}
              {(currentMerchant.category?.toLowerCase().includes('gym') || currentMerchant.category?.toLowerCase().includes('yoga') || currentMerchant.category?.toLowerCase().includes('fitness') || selectedBooking.category?.toLowerCase().includes('gym') || selectedBooking.category?.toLowerCase().includes('yoga') || selectedBooking.metadata?.isFitness || selectedBooking.metadata?.isFitnessBooking || selectedBooking.metadata?.fitness || selectedBooking.metadata?.fitnessBooking) && (() => {
                const fit = selectedBooking.metadata?.fitness || selectedBooking.metadata?.fitnessBooking || {};
                const passTitle = fit.passName || selectedBooking.serviceName || 'Workout Batch';
                const trainer = fit.trainerName || selectedBooking.assignedDoctorName || 'On-Floor Head Coach';
                const trainerRole = fit.trainerRole || 'Certified Fitness & Strength Coach';
                const duration = fit.durationMinutes === 720 ? 'Full Day Access' : `${fit.durationMinutes || 60} Mins`;
                const isCheckedIn = selectedBooking.status === 'CHECKED_IN';

                return (
                <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-400 font-extrabold text-sm">
                      <Tag size={16} />
                      <span>Gym Turnstile Punch & Yoga Mat Check-in</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black text-[10px] border border-emerald-500/30">
                      {passTitle}
                    </span>
                  </div>

                  {/* Fitness Specs Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Workout / Batch:</span>
                      <span className="text-xs font-black text-emerald-400 block mt-0.5 truncate">
                        {passTitle}
                      </span>
                      <span className="text-[10px] text-text-secondary block mt-0.5">
                        Duration: {duration}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Coach / Trainer:</span>
                      <span className="text-xs font-black text-text-primary block mt-0.5 truncate">
                        {trainer}
                      </span>
                      <span className="text-[10px] text-text-secondary block mt-0.5 truncate">
                        {trainerRole}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand col-span-2 sm:col-span-1">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Slot & Add-ons:</span>
                      <span className="text-xs font-black text-text-primary block mt-0.5">
                        {fit.slotDate || selectedBooking.date} • {fit.slotTime || fit.timeSlot || selectedBooking.time}
                      </span>
                      <span className="text-[10px] text-emerald-400 font-bold block mt-0.5">
                        {fit.lockerIncluded ? '🔒 Digital Locker' : '🔒 Locker Included'}
                        {fit.proteinShakeIncluded ? ' • 🥤 Whey Shake' : ''}
                      </span>
                    </div>
                  </div>

                  {/* Digital Turnstile QR / Barcode Card */}
                  <div className="p-3.5 rounded-xl bg-bg-secondary border border-emerald-500/30 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black text-lg">
                        ⚡
                      </div>
                      <div>
                        <span className="text-xs font-black text-text-primary block">
                          Turnstile Gate Pass #{selectedBooking.ref || selectedBooking.id?.slice(-6) || 'PASS-98'}
                        </span>
                        <span className="text-[10px] text-text-muted">
                          Direct NFC / Optical reader barcode admission active
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-black text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/30">
                      SCAN READY
                    </span>
                  </div>

                  {/* Punch In / Turnstile Gate Action */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={async () => {
                        checkInBooking(selectedBooking.id);
                        const updated = { ...selectedBooking, status: 'CHECKED_IN', checkedInAt: new Date().toISOString() };
                        setLiveBookings(prev => prev.map(item => item.id === selectedBooking.id ? updated : item));
                        try {
                          await fetch('/api/v1/bookings/sync', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(updated),
                          });
                        } catch (e) {}
                        alert(`Turnstile Unlocked! ${selectedBooking.customerName} admitted to ${passTitle}.`);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      ⚡ Punch Gym Entry / Mark on Mat
                    </button>
                    {isCheckedIn && (
                      <span className="px-3 py-2 rounded-xl bg-emerald-500/20 text-emerald-400 font-black text-xs border border-emerald-500/30">
                        ✓ Inside Gym
                      </span>
                    )}
                  </div>
                </div>
                );
              })()}

              {/* 7-A. STUDIO FLOOR BOOKING DETAILS */}
              {(selectedBooking.metadata as any)?.studioBooking && (() => {
                const st = (selectedBooking.metadata as any).studioBooking;
                const isPodStudio = Boolean(
                  (selectedBooking.category || '').toLowerCase().includes('podcast') ||
                  (currentMerchant?.category || '').toLowerCase().includes('podcast') ||
                  ['AUDIO_PODCAST', 'VIDEO_PODCAST', 'RECORDING_BOOTH', 'MIXING_SUITE'].includes(st.studioType)
                );
                const modeLabel =
                  st.bookingMode === 'FULL_DAY'
                    ? 'Full-Day Buyout (8h)'
                    : st.bookingMode === 'HALF_DAY'
                      ? 'Half-Day Block (4h)'
                      : st.bookingMode === 'PER_PHOTO'
                        ? `Per-Photo (${st.photoCount || 10} Photos)`
                        : st.bookingMode === 'UNLIMITED_PHOTOS'
                          ? `Unlimited Photos (${st.hours}h)`
                          : `Hourly Slot (${st.hours}h)`;
                const typeText =
                  st.studioType === 'AUDIO_PODCAST' ? 'Audio Podcast Room'
                  : st.studioType === 'VIDEO_PODCAST' ? 'Video Podcast Suite'
                  : st.studioType === 'RECORDING_BOOTH' ? 'Soundproof Recording Booth'
                  : st.studioType === 'MIXING_SUITE' ? 'Mixing & Mastering Suite'
                  : st.studioType === 'DANCE' ? 'Dance Floor'
                  : st.studioType === 'MULTIPURPOSE' ? 'Multipurpose'
                  : isPodStudio ? 'Podcast Studio' : 'Photography Floor';
                const addonsList = Array.isArray(st.addons) && st.addons.length > 0
                  ? st.addons
                  : Array.isArray(selectedBooking.selectedAddons) && selectedBooking.selectedAddons.length > 0
                    ? selectedBooking.selectedAddons
                    : st.addonGear?.name ? [st.addonGear] : [];
                const exhMeta = selectedBooking.metadata as any;
                if (exhMeta?.cabBooking) {
                  const cb = exhMeta.cabBooking;
                  const cAddons: any[] = Array.isArray(exhMeta.addons) ? exhMeta.addons : [];
                  return (
                    <div className="p-5 rounded-2xl bg-sky-500/5 border border-sky-500/20 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-black text-sky-700 block">
                            🚖 Cab Route &amp; Trip Details
                          </span>
                          <span className="text-xs font-bold text-text-primary">
                            {cb.tripLabel} • {cb.cabTier} ({cb.seats} Seats) • Pick-up {cb.pickupTime}
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/15 text-emerald-700">
                          Chauffeur Included • ₹0 Deposit
                        </span>
                      </div>
                      <div className="text-xs text-text-secondary space-y-1">
                        <div><span className="font-bold text-text-primary">Pickup: </span>{cb.pickupAddress}</div>
                        <div><span className="font-bold text-text-primary">Drop: </span>{cb.dropAddress}</div>
                        {cb.flightNumber && <div><span className="font-bold text-text-primary">Flight No: </span>{cb.flightNumber}</div>}
                        {cb.packageLabel && <div><span className="font-bold text-text-primary">Package: </span>{cb.packageLabel}</div>}
                        {cb.assignedDriver?.driverName && (
                          <div className="text-emerald-700 font-bold">
                            🚖 Assigned Chauffeur: {cb.assignedDriver.driverName} ({cb.assignedDriver.driverPhone}) • Cab No: {cb.assignedDriver.vehicleNumber}
                          </div>
                        )}
                      </div>
                      {cAddons.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {cAddons.map((ad: any, idx: number) => (
                            <span key={idx} className="px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700 text-[11px] font-bold">
                              + {ad.name} (₹{ad.price})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }
                if (exhMeta?.rentalBooking) {
                  const rb = exhMeta.rentalBooking;
                  const rAddons: any[] = Array.isArray(exhMeta.addons) ? exhMeta.addons : [];
                  return (
                    <div className="p-5 rounded-2xl bg-sky-500/5 border border-sky-500/20 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-black text-sky-700 block">
                            📦 Rental Gear &amp; Handover Details
                          </span>
                          <span className="text-xs font-bold text-text-primary">
                            {rb.qty || 1} Unit(s) • {rb.durationMode === 'hourly' ? `${rb.hours || 4} Hours` : `${rb.days || 1} Day(s)`}{rb.pickupTime ? ` • Pick-up ${rb.pickupTime}` : ''} • {rb.handoverMode === 'delivery' ? 'Venue Delivery' : 'Hub Pickup'}
                          </span>
                        </div>
                        {Number(rb.securityDeposit) > 0 && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/15 text-emerald-700">
                            Deposit: ₹{rb.securityDeposit} (Refundable)
                          </span>
                        )}
                      </div>
                      {rb.deliveryAddress && (
                        <div className="text-xs text-text-secondary">
                          <span className="font-bold text-text-primary">Delivery Address: </span>
                          {rb.deliveryAddress}
                        </div>
                      )}
                      <div className="text-xs text-amber-700 font-semibold space-y-1">
                        <div>🪪 KYC Required: {rb.kycRequirement === 'driving_license' ? 'Original Driving License + Govt ID' : rb.kycRequirement === 'govt_id_or_student' ? 'Aadhaar / College Student ID' : rb.kycRequirement === 'custom' && rb.customKycText ? rb.customKycText : 'Original Govt ID'}</div>
                        {(rb.kycDocNumber || rb.kycDocFileName) && (
                          <div className="text-emerald-700">
                            ✓ Customer KYC: {rb.kycDocNumber ? `ID #${rb.kycDocNumber}` : ''}{rb.kycDocNumber && rb.kycDocFileName ? ' • ' : ''}{rb.kycDocFileName ? `File: ${rb.kycDocFileName}` : ''}
                          </div>
                        )}
                        {rb.rentalKind === 'cycle' && rb.selectedVariant && (
                          <div className="text-slate-700">
                            Variant: {rb.selectedVariant.cycleType} • {rb.selectedVariant.frameSize} • {rb.selectedVariant.gearCount}
                          </div>
                        )}
                      </div>
                      {rAddons.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {rAddons.map((a: any, i: number) => (
                            <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-700 border border-sky-500/20">
                              + {a.name} (₹{a.price})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }
                if (exhMeta?.arenaName) {
                  const cZones: any[] = Array.isArray(exhMeta.zoneBreakdown) ? exhMeta.zoneBreakdown : [];
                  const cAddons: any[] = Array.isArray(exhMeta.addons) ? exhMeta.addons : [];
                  return (
                    <div className="p-5 rounded-2xl bg-purple-500/5 border border-purple-500/20 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-black text-purple-700 block">
                            🎸 Concert Pass Details
                          </span>
                          <span className="text-xs font-bold text-text-primary">
                            {exhMeta.arenaName}
                            {exhMeta.headliner ? ` • ${exhMeta.headliner}` : ''}
                            {exhMeta.ageLimit ? ` • ${exhMeta.ageLimit}` : ''}
                          </span>
                        </div>
                        {exhMeta.gatesOpenTime && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-purple-500/15 text-purple-800">
                            Gates {exhMeta.gatesOpenTime}
                          </span>
                        )}
                      </div>
                      {cZones.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary block mb-1.5">
                            Arena Zones
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {cZones.map((z: any, i: number) => (
                              <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-500/20">
                                {z.name} × {z.qty} (₹{Number(z.price) * Number(z.qty)})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {cAddons.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary block mb-1.5">
                            Merch &amp; Add-ons
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {cAddons.map((a: any, i: number) => (
                              <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-500/15 text-[#ff6325] border border-orange-500/20">
                                + {a.name} × {a.qty} (₹{Number(a.price) * Number(a.qty)})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                if (exhMeta?.auditoriumName) {
                  const thSeats: string[] = Array.isArray(exhMeta.selectedSeats) ? exhMeta.selectedSeats : [];
                  const thSections: any[] = Array.isArray(exhMeta.sectionBreakdown) ? exhMeta.sectionBreakdown : [];
                  const thAddons: any[] = Array.isArray(exhMeta.addons) ? exhMeta.addons : [];
                  return (
                    <div className="p-5 rounded-2xl bg-orange-500/5 border border-orange-500/20 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-black text-[#ff6325] block">
                            🎭 Theatre Show Pass Details
                          </span>
                          <span className="text-xs font-bold text-text-primary">
                            {exhMeta.auditoriumName}
                            {exhMeta.genre ? ` • ${exhMeta.genre === 'Custom' ? exhMeta.customGenre || 'Play' : exhMeta.genre}` : ''}
                            {exhMeta.language ? ` • ${exhMeta.language}` : ''}
                          </span>
                        </div>
                        {exhMeta.selectedSlot && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-orange-500/15 text-[#ff6325]">
                            {exhMeta.selectedSlot}
                          </span>
                        )}
                      </div>
                      {thSeats.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary block mb-1.5">
                            Reserved Seats ({thSeats.length})
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {thSeats.map((seat: string) => (
                              <span key={seat} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#ff6325]/15 text-[#ff6325] border border-[#ff6325]/25">
                                {seat}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {thSections.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {thSections.map((sec: any, i: number) => (
                            <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-500/20">
                              {sec.name} × {sec.qty} (₹{Number(sec.price) * Number(sec.qty)})
                            </span>
                          ))}
                        </div>
                      )}
                      {thAddons.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary block mb-1.5">
                            Selected Add-ons
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {thAddons.map((a: any, i: number) => (
                              <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-500/15 text-purple-700 border border-purple-500/20">
                                + {a.name} × {a.qty} (₹{Number(a.price) * Number(a.qty)})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                if (exhMeta?.eventType) {
                  const evtTiers: any[] = Array.isArray(exhMeta.tiers) ? exhMeta.tiers : [];
                  const evtAddons: any[] = Array.isArray(exhMeta.addons) ? exhMeta.addons : [];
                  return (
                    <div className="p-5 rounded-2xl bg-purple-500/5 border border-purple-500/20 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-black text-purple-700 block">
                            🎉 Event / Festival Pass Details
                          </span>
                          <span className="text-xs font-bold text-text-primary">
                            {exhMeta.eventType === 'Custom' ? exhMeta.customEventType || 'Event' : exhMeta.eventType}
                            {exhMeta.ageLimit ? ` • ${exhMeta.ageLimit}` : ''}
                          </span>
                        </div>
                        {exhMeta.gatesOpenTime && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-purple-500/15 text-purple-800">
                            Gates {exhMeta.gatesOpenTime}
                          </span>
                        )}
                      </div>
                      {evtTiers.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary block mb-1.5">
                            Pass Tiers
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {evtTiers.map((t: any, i: number) => (
                              <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-500/20">
                                {t.name} × {t.qty} (₹{Number(t.price) * Number(t.qty)})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {evtAddons.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary block mb-1.5">
                            Selected Add-ons
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {evtAddons.map((a: any, i: number) => (
                              <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#ff6325]/10 text-[#ff6325] border border-[#ff6325]/20">
                                + {a.name} × {a.qty} (₹{Number(a.price) * Number(a.qty)})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                if (exhMeta?.workshopType) {
                  const wrkTiers: any[] = Array.isArray(exhMeta.tiers) ? exhMeta.tiers : [];
                  const wrkAddons: any[] = Array.isArray(exhMeta.addons) ? exhMeta.addons : [];
                  return (
                    <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-black text-amber-700 block">
                            🎨 Workshop / Class Pass Details
                          </span>
                          <span className="text-xs font-bold text-text-primary">
                            {exhMeta.workshopType === 'Custom' ? exhMeta.customWorkshopType || 'Workshop' : exhMeta.workshopType}
                            {exhMeta.instructorName ? ` • By ${exhMeta.instructorName}` : ''}
                          </span>
                        </div>
                        {exhMeta.skillLevel && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/15 text-amber-800">
                            {exhMeta.skillLevel}
                          </span>
                        )}
                      </div>
                      {wrkTiers.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary block mb-1.5">
                            Seat Tiers
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {wrkTiers.map((t: any, i: number) => (
                              <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-500/20">
                                {t.name} × {t.qty} (₹{Number(t.price) * Number(t.qty)})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {wrkAddons.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary block mb-1.5">
                            Selected Add-ons
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {wrkAddons.map((a: any, i: number) => (
                              <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#ff6325]/10 text-[#ff6325] border border-[#ff6325]/20">
                                + {a.name} × {a.qty} (₹{Number(a.price) * Number(a.qty)})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                if (exhMeta?.gamingType) {
                  const gamAddons: any[] = Array.isArray(exhMeta.addons) ? exhMeta.addons : [];
                  return (
                    <div className="p-5 rounded-2xl bg-indigo-500/5 border border-indigo-500/20 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-black text-indigo-700 block">
                            🎮 Gaming Arena Pass Details
                          </span>
                          <span className="text-xs font-bold text-text-primary">
                            {exhMeta.gamingType === 'Custom' ? exhMeta.customGamingType || 'Gaming Zone' : exhMeta.gamingType} • {exhMeta.stationsCount || 1} Station(s) • {exhMeta.durationHours || 1} hr(s)
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-indigo-500/15 text-indigo-700">
                          {exhMeta.playersCount || 1} Players
                        </span>
                      </div>
                      {gamAddons.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary block mb-1.5">
                            Selected Add-ons
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {gamAddons.map((a: any, i: number) => (
                              <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#ff6325]/10 text-[#ff6325] border border-[#ff6325]/20">
                                + {a.name} × {a.qty} (₹{Number(a.price) * Number(a.qty)})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                if (exhMeta?.exhibitionType) {
                  const exhTiers: any[] = Array.isArray(exhMeta.tiers) ? exhMeta.tiers : [];
                  const exhAddons: any[] = Array.isArray(exhMeta.addons) ? exhMeta.addons : [];
                  return (
                    <div className="p-5 rounded-2xl bg-orange-500/5 border border-orange-500/20 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-black text-[#ff6325] block">
                            🎟️ Exhibition Pass Details
                          </span>
                          <span className="text-xs font-bold text-text-primary">
                            {exhMeta.exhibitionType === 'Custom' ? exhMeta.customExhibitionType || 'Exhibition' : exhMeta.exhibitionType}
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-orange-500/15 text-[#ff6325]">
                          {exhMeta.entryMode === 'all_day' ? 'All-Day Pass' : 'Time-Slot Entry'}
                        </span>
                      </div>
                      {exhTiers.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary block mb-1.5">
                            Ticket Tiers
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {exhTiers.map((t: any, i: number) => (
                              <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-500/20">
                                {t.name} × {t.qty} (₹{Number(t.price) * Number(t.qty)})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {exhAddons.length > 0 && (
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary block mb-1.5">
                            Selected Add-ons
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {exhAddons.map((a: any, i: number) => (
                              <span key={i} className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#ff6325]/10 text-[#ff6325] border border-[#ff6325]/20">
                                + {a.name} × {a.qty} (₹{Number(a.price) * Number(a.qty)})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                <div className="p-5 rounded-2xl bg-indigo-500/5 border border-indigo-500/20 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-black text-[#0a3161] dark:text-sky-400 block">
                        {isPodStudio ? '🎙️ Podcast & Recording Lease Details' : '📸 Studio Floor Lease Details'}
                      </span>
                      <span className="text-xs font-bold text-text-primary">
                        {st.floorName} ({typeText})
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ff6325]/15 text-[#ff6325] font-black text-[10px]">
                        {modeLabel}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-black text-[10px]">
                        {st.date} • {st.startTime}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand space-y-1">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">
                        {isPodStudio ? 'Speakers, Format & Rate' : 'Crew & Rate'}
                      </span>
                      <p className="font-bold text-text-primary">
                        👥 {st.crewSize} {isPodStudio ? 'Speakers/Guests' : 'people'} • {st.bookingMode === 'HOURLY' || !st.bookingMode ? `₹${st.hourlyRate}/hr × ${st.hours}h` : modeLabel}
                      </p>
                      {(st.recordingFormat || st.technicianMode) && (
                        <p className="text-[11px] text-indigo-600 dark:text-indigo-300 font-semibold">
                          {[st.recordingFormat, st.technicianMode].filter(Boolean).join(' • ')}
                        </p>
                      )}
                      {Number(st.extraCrewFee || 0) > 0 && (
                        <p className="text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                          + Extra Guest / Crew Fee: ₹{Number(st.extraCrewFee).toLocaleString()}
                        </p>
                      )}
                    </div>
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand space-y-1">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">
                        {isPodStudio ? 'Contact & Show / Episode Notes' : 'Contact & Purpose'}
                      </span>
                      <p className="font-bold text-text-primary">
                        {selectedBooking.customerName || 'Client'} {st.contactPhone ? `• 📞 ${st.contactPhone}` : ''}
                      </p>
                      {(st.shootPurpose || selectedBooking.notes) && (
                        <p className="text-[11px] text-text-secondary">
                          {st.shootPurpose || selectedBooking.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  {addonsList.length > 0 && (
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block mb-1.5">
                        {isPodStudio ? 'Selected Gear, Engineer & Editing Add-ons' : 'Selected Add-ons'}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {addonsList.map((ad: any, idx: number) => (
                          <span key={idx} className="px-2.5 py-1 rounded-full bg-[#ff6325]/10 text-[#ff6325] text-[11px] font-bold">
                            + {ad.name} (₹{Number(ad.price || 0).toLocaleString()})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                );
              })()}

              {/* 7-A2. WORKSPACE & MEETING ROOM LEASE DETAILS */}
              {(selectedBooking.metadata as any)?.workspaceBooking && (() => {
                const ws = (selectedBooking.metadata as any).workspaceBooking;
                const isPodWs = /podcast/i.test(`${ws.unitName || ''} ${ws.roomType || ''} ${selectedBooking.serviceCategory || ''} ${selectedBooking.serviceName || ''}`);
                const guestQty = ws.seatsCount || 1;
                return (
                <div className="p-5 rounded-2xl bg-sky-500/5 border border-sky-500/20 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-black text-[#0a3161] dark:text-sky-400 block">
                        {isPodWs ? '🎙️ Podcast & Recording Lease Details' : '🏢 Workspace & Room Lease Details'}
                      </span>
                      <span className="text-xs font-bold text-text-primary">
                        {ws.unitName} ({ws.workspaceMode === 'SEAT_PASS' ? 'Seat / Day Pass' : (isPodWs ? 'Recording Session' : 'Room Lease')})
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 font-black text-[10px]">
                      {ws.date} • {ws.workspaceMode === 'SEAT_PASS' ? (ws.pricingMode === 'MONTHLY' ? 'Monthly Pass' : ws.pricingMode === 'WEEKLY' ? 'Weekly (5-Day) Pass' : 'Day Pass') : `${ws.startTime} (${ws.hours}h)`}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">
                        {isPodWs ? 'Guests & Format' : 'Seats & Layout'}
                      </span>
                      <p className="font-bold text-text-primary mt-0.5">
                        {isPodWs
                          ? `👥 ${guestQty} ${guestQty === 1 ? 'Guest' : 'Guests'}${ws.roomType ? ` • ${ws.roomType}` : ''}${ws.selectedLayout ? ` • ${ws.selectedLayout}` : ''}`
                          : `👥 ${guestQty} Seat(s)${ws.selectedLayout ? ` • Layout: ${ws.selectedLayout}` : ''}`}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">
                        {isPodWs ? 'Contact & Episode Notes' : 'Contact & Company Notes'}
                      </span>
                      <p className="font-bold text-text-primary mt-0.5">
                        {selectedBooking.customerName || 'Client'} • 📞 {ws.contactPhone}
                      </p>
                      {(ws.companyNotes || selectedBooking.notes) ? (
                        <p className="text-[11px] text-text-primary font-medium mt-1 p-2 rounded-lg bg-sky-500/10 border border-sky-500/20">
                          📝 {ws.companyNotes || selectedBooking.notes}
                        </p>
                      ) : (
                        <p className="text-[11px] text-text-muted italic mt-0.5">
                          {isPodWs ? 'No show / episode notes added' : 'No setup / company notes added'}
                        </p>
                      )}
                    </div>
                  </div>
                  {Array.isArray(ws.addons || selectedBooking.selectedAddons) && (ws.addons || selectedBooking.selectedAddons).length > 0 && (
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand text-xs">
                      <span className="text-[10px] font-bold text-text-muted uppercase block mb-1.5">Selected Add-ons</span>
                      <div className="flex flex-wrap gap-1.5">
                        {(ws.addons || selectedBooking.selectedAddons).map((a: any, idx: number) => (
                          <span key={idx} className="px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/25 text-sky-700 dark:text-sky-300 font-bold text-[11px]">
                            + {a.name || a} {a.price ? `(₹${Number(a.price).toLocaleString()})` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                );
              })()}

              {/* 7-A3. PET GROOMING APPOINTMENT DETAILS */}
              {(selectedBooking.metadata as any)?.petGrooming && (() => {
                const pg = (selectedBooking.metadata as any).petGrooming;
                const petQty = Number(pg.petCount || 1);
                return (
                <div className="p-5 rounded-2xl bg-teal-500/5 border border-teal-500/20 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-black text-[#0a3161] dark:text-teal-400 block">
                        Pet Grooming Appointment Details
                      </span>
                      <span className="text-xs font-bold text-text-primary">
                        {pg.packageName || selectedBooking.serviceName} ({pg.visitMode === 'HOME_VISIT' ? 'Doorstep Home Visit' : 'In-Salon Visit'})
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-teal-500/15 text-teal-700 dark:text-teal-300 font-black text-[10px]">
                      {pg.date || selectedBooking.date} • {pg.time || selectedBooking.time}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand space-y-1">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Pet Profile &amp; Size</span>
                      <p className="font-bold text-text-primary">
                        {pg.petType === 'BOTH'
                          ? `${pg.dogCount || 1} ${(pg.dogCount || 1) === 1 ? 'Dog' : 'Dogs'} (${pg.dogSize || 'Small'}) + ${pg.catCount || 1} ${(pg.catCount || 1) === 1 ? 'Cat' : 'Cats'} (${pg.catSize || 'Small'})`
                          : `${pg.petType === 'CAT' ? 'Cat' : 'Dog'} • ${pg.petSize || 'Small'} (${petQty} ${petQty === 1 ? 'Pet' : 'Pets'})`}
                      </p>
                      {(pg.petName || pg.petBreed) && (
                        <p className="text-[11px] text-teal-700 dark:text-teal-300 font-semibold">
                          {[pg.petName, pg.petBreed].filter(Boolean).join(' • ')}
                        </p>
                      )}
                      {pg.vaccinationConfirmed && (
                        <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                          ✓ Vaccination Confirmed
                        </span>
                      )}
                    </div>
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand space-y-1">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">
                        {pg.visitMode === 'HOME_VISIT' ? 'Pet Parent & Home Address' : 'Pet Parent & Coat Notes'}
                      </span>
                      <p className="font-bold text-text-primary">
                        {selectedBooking.customerName || 'Pet Parent'} {pg.contactPhone ? `• ${pg.contactPhone}` : ''}
                      </p>
                      {pg.visitMode === 'HOME_VISIT' && pg.visitAddress && (
                        <p className="text-[11px] text-text-primary font-medium p-2 rounded-lg bg-teal-500/10 border border-teal-500/20">
                          Address: {pg.visitAddress}
                        </p>
                      )}
                      {(pg.coatNotes || selectedBooking.notes) && (
                        <p className="text-[11px] text-text-secondary">
                          Notes: {pg.coatNotes || selectedBooking.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  {Array.isArray(pg.addons || selectedBooking.selectedAddons) && (pg.addons || selectedBooking.selectedAddons).length > 0 && (
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand text-xs">
                      <span className="text-[10px] font-bold text-text-muted uppercase block mb-1.5">Selected Pet Care Add-ons</span>
                      <div className="flex flex-wrap gap-1.5">
                        {(pg.addons || selectedBooking.selectedAddons).map((a: any, idx: number) => (
                          <span key={idx} className="px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/25 text-teal-700 dark:text-teal-300 font-bold text-[11px]">
                            + {a.name || a} {a.price ? `(₹${Number(a.price).toLocaleString()})` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                );
              })()}

              {/* 7-B. HOME SERVICE DISPATCH DETAILS */}
              {(selectedBooking.metadata as any)?.homeService && (() => {
                const hs = (selectedBooking.metadata as any).homeService;
                return (
                <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-black text-[#0a3161] dark:text-amber-400 block">
                        🛠️ Home Service Dispatch Details
                      </span>
                      {hs.serviceTitle && (
                        <span className="text-xs font-bold text-text-primary">
                          Service: {hs.serviceTitle}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {hs.isExpress && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#ff6325] text-white font-black text-[10px]">
                          ⚡ EXPRESS 90-MIN
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-black text-[10px]">
                        {hs.date ? `${hs.date} • ` : ''}{hs.timeSlot}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Service Address</span>
                      <p className="font-bold text-text-primary mt-0.5">
                        {hs.addressLine}
                      </p>
                      {hs.landmark && (
                        <p className="text-[11px] text-text-secondary mt-0.5">
                          Landmark: {hs.landmark}
                        </p>
                      )}
                    </div>
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Customer Contact & Issue</span>
                      <p className="font-bold text-text-primary mt-0.5">
                        {selectedBooking.customerName || 'Customer'} • 📞 {hs.contactPhone}
                      </p>
                      {hs.issueNotes && (
                        <p className="text-[11px] text-text-secondary mt-0.5">
                          {hs.issueNotes}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                );
              })()}

              {/* 8. CLINIC & DOCTOR OPD TOKEN DISPATCH CONSOLE */}
              {(currentMerchant.category?.toLowerCase().includes('doc') || currentMerchant.category?.toLowerCase().includes('clinic') || currentMerchant.category?.toLowerCase().includes('dental') || selectedBooking.category?.toLowerCase().includes('doc') || selectedBooking.metadata?.isDoctor || selectedBooking.metadata?.doctor) && (
                <div className="p-5 rounded-2xl bg-blue-500/10 border border-blue-500/25 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-blue-400 font-extrabold text-sm">
                      <Tag size={16} />
                      <span>Doctor OPD Live Token Dispatch & Patient Consultation</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-black text-[10px] border border-blue-500/30">
                      Token #{selectedBooking.metadata?.doctor?.tokenNumber || selectedBooking.metadata?.appointmentBooking?.tokenNum || '14'}
                    </span>
                  </div>

                  {/* Doctor & Patient Specs Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Consultant Doctor:</span>
                      <span className="text-xs font-black text-blue-400 block mt-0.5 truncate">
                        {selectedBooking.metadata?.doctor?.doctorName || selectedBooking.assignedDoctorName || 'Chief Dental Surgeon'}
                      </span>
                      <span className="text-[10px] text-text-secondary block mt-0.5">
                        {selectedBooking.metadata?.doctor?.opdRoom || 'OPD Room 102'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Patient Details:</span>
                      <span className="text-xs font-black text-text-primary block mt-0.5">
                        {selectedBooking.metadata?.doctor?.patientName || selectedBooking.customerName}
                      </span>
                      <span className="text-[10px] text-text-secondary block mt-0.5">
                        {selectedBooking.metadata?.doctor?.patientAge || 28}y • {selectedBooking.metadata?.doctor?.patientGender || 'Male'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-bg-secondary border border-border-brand">
                      <span className="text-[10px] font-bold text-text-muted uppercase block">Mode & Time Slot:</span>
                      <span className="text-xs font-black text-text-primary block mt-0.5">
                        {selectedBooking.date} • {selectedBooking.time}
                      </span>
                      <span className="text-[10px] text-blue-400 font-bold block mt-0.5">
                        {selectedBooking.metadata?.doctor?.consultationMode === 'IN_CLINIC' ? '🏥 In-Clinic OPD' : '📱 Teleconsultation'}
                      </span>
                    </div>
                  </div>

                  {/* Chief Symptoms Slip */}
                  {selectedBooking.metadata?.doctor?.symptoms && (
                    <div className="p-3.5 rounded-xl bg-bg-secondary border border-blue-500/20 space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-wider text-blue-400 block">
                        🩺 Chief Complaint / Symptoms:
                      </span>
                      <p className="text-xs text-text-primary font-medium">
                        {selectedBooking.metadata.doctor.symptoms}
                      </p>
                    </div>
                  )}

                  {/* Call Token / Admit Patient Action */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={async () => {
                        checkInBooking(selectedBooking.id);
                        const updated = { ...selectedBooking, status: 'CHECKED_IN', checkedInAt: new Date().toISOString() };
                        setLiveBookings(prev => prev.map(item => item.id === selectedBooking.id ? updated : item));
                        try {
                          await fetch('/api/v1/bookings/sync', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(updated),
                          });
                        } catch (e) {}
                        if (selectedBooking.metadata?.doctor?.consultationMode === 'VIDEO_CONSULTATION') {
                          window.open(`https://meet.jit.si/bokspot-${selectedBooking.ref}`, '_blank', 'noopener,noreferrer');
                        } else {
                          alert(`📢 Token #${selectedBooking.metadata?.doctor?.tokenNumber || '14'} Called! ${selectedBooking.metadata?.doctor?.patientName || selectedBooking.customerName} admitted into ${selectedBooking.metadata?.doctor?.opdRoom || 'OPD Room'}.`);
                        }
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      {selectedBooking.metadata?.doctor?.consultationMode === 'VIDEO_CONSULTATION'
                        ? `📹 Start Video Consultation (Token #${selectedBooking.metadata?.doctor?.tokenNumber || '14'})`
                        : `📢 Call Token #${selectedBooking.metadata?.doctor?.tokenNumber || '14'} into Chamber`}
                    </button>
                    {selectedBooking.status === 'CHECKED_IN' && (
                      <span className="px-3 py-2 rounded-xl bg-emerald-500/20 text-emerald-400 font-black text-xs border border-emerald-500/30">
                        ✓ In Consultation
                      </span>
                    )}
                  </div>
                </div>
              )}

            </div>

          </div>
        </>
      )}
    </div>
  );
}
