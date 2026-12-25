'use client';

import { useVendorStore, PRESET_MERCHANTS } from '@/lib/store';
import { getArchetypeConfig } from '@/lib/businessDictionary';
import { getArchetypeFromCategory } from '@/lib/archetypes';
import { isShuttleCategory } from '@/lib/shuttleApi';
import {
  Users, User, Activity, CheckCircle2, ChevronRight, Phone,
  Stethoscope, FileText, IndianRupee, Clock,
  ArrowUpRight, TrendingUp, Calendar, MapPin, Zap,
  Check, AlertCircle, Sparkles, Plus, QrCode, Building2, Star
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
  const router = useRouter();
  const { currentMerchant, staffAccounts, bookings, services, loginRole, currentStaff, checkInBooking, completeBooking, switchVertical } = useVendorStore();

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState('This Week');
  const [liveBookings, setLiveBookings] = useState<any[]>([]);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  // Slot matrix is derived dynamically from real catalog services and live bookings below


  // ── Optimized Live Bookings Poller (Throttled & Non-Blocking) ───────────────
  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      // Skip polling when page is hidden or background tab
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2500);
        let res = await fetch(`/api/v1/bookings/sync?t=${Date.now()}`, { 
          cache: 'no-store', 
          signal: controller.signal 
        });
        clearTimeout(timeoutId);
        if (!res.ok) {
          res = await fetch(`http://localhost:9000/api/v1/bookings/sync?t=${Date.now()}`, { cache: 'no-store' });
        }
        if (res.ok) {
          const all: any = await res.json();
          const dataArr = all?.data || all;
          if (!cancelled && Array.isArray(dataArr)) {
            setLiveBookings(dataArr);
          }
        }
      } catch {
        try {
          const resDirect = await fetch(`http://localhost:9000/api/v1/bookings/sync?t=${Date.now()}`, { cache: 'no-store' });
          if (resDirect.ok) {
            const allDirect: any = await resDirect.json();
            const dataArrDirect = allDirect?.data || allDirect;
            if (!cancelled && Array.isArray(dataArrDirect)) {
              setLiveBookings(dataArrDirect);
            }
          }
        } catch {}
      }
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  useEffect(() => { setMounted(true); }, []);

  if (!currentMerchant) {
    return (
      <div className="flex h-full min-h-[500px] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 rounded-full border-2 border-[#ff6325] border-t-transparent animate-spin" />
        </div>
      </div>
    );
  }

  // Active Branch Resolution
  const activeMerchant = currentMerchant || PRESET_MERCHANTS[0];
  const presetMatch = PRESET_MERCHANTS.find(m => m.id === activeMerchant?.id || m.username.toLowerCase() === activeMerchant?.username?.toLowerCase());
  const effectiveBranches = (activeMerchant?.branches && activeMerchant.branches.length > 0)
    ? activeMerchant.branches
    : (presetMatch?.branches && presetMatch.branches.length > 0)
      ? presetMatch.branches
      : [
        {
          id: 'branch-main-1',
          name: activeMerchant?.merchantName || 'Main Branch',
          city: activeMerchant?.city || 'Chennai',
          category: activeMerchant?.category || 'General Service',
          businessType: 'Main Facility',
          address: activeMerchant?.address || 'Chennai Location',
          gstStatus: 'WITH_GST',
          gstNumber: activeMerchant?.gstNumber || '33AAAAA0000A1Z5'
        }
      ];

  const activeBranch = effectiveBranches.find(b => b.id === (activeMerchant?.activeBranchId || effectiveBranches[0].id)) || effectiveBranches[0];

  const branchMatchText = [
    activeBranch.category || '',
    activeBranch.name || '',
    activeBranch.businessType || '',
    currentMerchant.category || '',
    currentMerchant.merchantName || '',
  ].join(' ').toLowerCase();
  const mArchLower = (currentMerchant.archetype || '').toLowerCase();

  const isWorkspaceBranch = /(cowork|co-working|meeting[\s-]?room|conference|\btraining\b|office[\s-]?space|hot[\s-]?desk)/i.test(branchMatchText);
  const isStudioBranch = !isWorkspaceBranch && /(studio|podcast|jam[\s-]?room|photography|recording)/i.test(branchMatchText);
  const isHealthcareBranch = /(doctor|clinic|dental|hospital|healthcare|opd|medical|physician)/i.test(branchMatchText) || mArchLower === 'healthcare';
  const isHomeCallBranch = /(electrician|plumber|cleaning|ac-service|ac-repair|technician|appliance|pest|carpenter|painting|babysitting|elder-care|home-service)/i.test(branchMatchText) || mArchLower === 'homecall' || mArchLower === 'home_call' || mArchLower === 'careservices' || mArchLower === 'trade';
  const isDiningBranch = /(restaurant|dining|cafe|restobar|bistro|fine-dining)/i.test(branchMatchText) || mArchLower === 'dining';
  const isCabBranch = !/rental/i.test(branchMatchText) && /\b(cab|cabs|taxi)\b/i.test(branchMatchText);
  const isAssetRentalBranch = /(\brental\b|car[\s-]?rental|bike[\s-]?rental|sports[\s-]?bike|cycle[\s-]?rental|camera[\s-]?rental|sound[\s-]?system|event[\s-]?equip|self[\s-]?drive)/i.test(branchMatchText) || mArchLower === 'assetrental' || mArchLower === 'asset_rental' || mArchLower === 'rentals';
  const isEventsBranch = !isAssetRentalBranch && (/(movie|cinema|theatre|concert|event|exhibition|workshop|darshan|pooja|comedy|nightlife|screening)/i.test(branchMatchText) || mArchLower === 'passentry' || mArchLower === 'pass_entry' || mArchLower === 'events');
  const isHostelBranch = /(hostel|dorm|bunk|\bpg\b)/i.test(branchMatchText) || mArchLower === 'hostel';
  const isCampingBranch = /(camp|tent|glamp)/i.test(branchMatchText) || mArchLower === 'camping';

  const isYogaBranch = (() => {
    const hasYogaService = (services || []).some((s: any) => {
      const sCat = (s.category || '').toLowerCase();
      const sName = (s.name || '').toLowerCase();
      return sCat.includes('yoga') || sCat.includes('meditation') || sCat.includes('shala') ||
             sName.includes('yoga') || sName.includes('meditation') || sName.includes('shala');
    });
    return hasYogaService || /(yoga|meditation|shala)/i.test(branchMatchText);
  })();

  const isGymBranch = !isYogaBranch && /(gym|fitness|workout|crossfit)/i.test(branchMatchText);

  const isPetGroomingBranch = /(pet[\s-]?groom|pet[\s-]?spa|dog[\s-]?groom|cat[\s-]?groom)/i.test(branchMatchText) ||
    (services || []).some((s: any) => /pet[\s-]?groom/i.test(`${s.category || ''} ${s.name || ''}`));

  const isSalonBranch = (() => {
    if (isWorkspaceBranch || isStudioBranch || isHealthcareBranch || isHomeCallBranch || isDiningBranch || isEventsBranch || isAssetRentalBranch || isPetGroomingBranch) return false;
    const salonRegex = /\b(salon|spa|beauty|wellness|grooming)\b/i;
    const hasSalonSvc = (services || []).some((s: any) =>
      salonRegex.test(s.category || '') || salonRegex.test(s.name || '')
    );
    return salonRegex.test(branchMatchText) || hasSalonSvc;
  })();

  // Comprehensive check for Sports / Turf across active branch and merchant profile (only when not a specialized non-turf vertical)
  const isTurfBranch = (() => {
    if (isWorkspaceBranch || isStudioBranch || isHealthcareBranch || isHomeCallBranch || isDiningBranch || isEventsBranch || isAssetRentalBranch || isHostelBranch || isCampingBranch || isYogaBranch || isGymBranch || isSalonBranch || isPetGroomingBranch) {
      return false;
    }
    const sportsKeywords = ['turf', 'pitch', 'court', 'ground', 'arena', 'football', 'cricket', 'badminton', 'tennis', 'basketball', 'swimming', 'play-arena', 'sport'];
    return sportsKeywords.some(kw => branchMatchText.includes(kw)) ||
      (mArchLower === 'sports' || mArchLower === 'sportsfacility' || mArchLower === 'facilityhourly' || mArchLower === 'resourcebooking');
  })();

  // Display Branch Name cleaned of legacy Gym mismatch if this branch hosts Yoga services
  const branchDisplayName = (() => {
    const rawName = activeBranch.name || currentMerchant.merchantName || 'Merchant Dashboard';
    if (isYogaBranch && /gym/i.test(rawName)) {
      return rawName.replace(/gym floor & membership booking/i, 'Yoga Shala & Meditation Batches')
                    .replace(/gym/i, 'Yoga Shala');
    }
    return rawName;
  })();

  // Active Category & Archetype aligned with active branch
  const activeBranchCategory = activeBranch.category || (isTurfBranch ? 'Football Turf' : isYogaBranch ? 'Yoga Shala & Meditation Batches' : isGymBranch ? 'Gym Floor & Membership Booking' : (currentMerchant.category || 'Resort Booking'));
  const isShuttleBranch = isShuttleCategory(activeBranchCategory || currentMerchant?.category);
  const curArch = isTurfBranch ? 'RENTAL' : (getArchetypeFromCategory(activeBranchCategory) || 'ACCOMMODATION');

  const baseConfig = getArchetypeConfig(isTurfBranch ? 'FacilityHourly' : isYogaBranch ? 'Yoga' : isGymBranch ? 'Gym' : (activeBranchCategory || currentMerchant?.archetype || 'Service'));
  const archetypeConfig = { ...baseConfig, ...(currentMerchant?.customDictionary || {}) };

  const dashLabels = (() => {
    if (isShuttleBranch) return {
      unitType: 'Shuttle Route', kpiBookings: 'SEATS BOOKED', kpiCustomers: 'PASSENGERS',
      queueTitle: 'Live Departures & Shuttle Bookings', queueCol2: 'Route & Boarding Stop',
      invTitle: 'Active Shuttle Routes & Timelines', invSubtitle: 'Fixed Departures & Seat Capacity',
      emptyTitle: 'No shuttle routes published yet', emptyDesc: 'Add your intercity carpool paths and fixed shuttle timelines in Routes & Timelines', emptyBtn: '+ Add Route & Timeline',
      walkInDesc: 'Monitor live boarding, verify passenger Boarding OTPs, or manage fixed-timeline departures.',
      walkInBtn: 'Open Live Trips & Boarding', scanBtn: 'Passenger Manifest & OTP Verify', editBtn: 'Manage Routes & Fixed Timelines',
    };
    if (isTurfBranch) return {
      unitType: 'Pitch', kpiBookings: 'MATCHES', kpiCustomers: 'PLAYERS',
      queueTitle: 'Live Queue & Incoming Slots', queueCol2: 'Slot & Facility',
      invTitle: 'Live Slot & Pitch Grid', invSubtitle: 'Pitches & Court Availability',
      emptyTitle: 'No active pitch or court units yet', emptyDesc: 'Add your court units or pitch slots in My Services', emptyBtn: '+ Add Pitch / Court Unit',
      walkInDesc: 'Instant offline booking assignment for walk-in players, teams, or pitch checks.',
      walkInBtn: 'Book Walk-in Slot', scanBtn: 'Scan QR / Verify Ticket', editBtn: 'Edit Pitch & Turf Pricing',
    };
    if (isYogaBranch) return {
      unitType: 'Batch', kpiBookings: 'BATCHES', kpiCustomers: 'PRACTITIONERS',
      queueTitle: 'Live Queue & Upcoming Batches', queueCol2: 'Batch & Shala',
      invTitle: 'Shala Floor & Mat Grid', invSubtitle: 'Shala Mat Spots & Batches',
      emptyTitle: 'No active yoga batches configured yet', emptyDesc: 'Add your daily batches and memberships in My Services', emptyBtn: '+ Add Yoga Batch',
      walkInDesc: 'Instant offline admission for walk-in practitioners, trial sessions, or shala pass check-ins.',
      walkInBtn: 'Admit Walk-in Practitioner', scanBtn: 'Scan Turnstile / Pass QR', editBtn: 'Edit Yoga Batches & Passes',
    };
    if (isGymBranch) return {
      unitType: 'Plan', kpiBookings: 'ADMISSIONS', kpiCustomers: 'MEMBERS',
      queueTitle: 'Live Queue & Member Check-ins', queueCol2: 'Plan & Floor Access',
      invTitle: 'Live Gym Floor & Locker Grid', invSubtitle: 'Floor & Equipment Capacity',
      emptyTitle: 'No active gym plans or floor shifts yet', emptyDesc: 'Add your floor shifts and memberships in My Services', emptyBtn: '+ Add Gym Plan',
      walkInDesc: 'Instant offline admission for walk-in gym members, day passes, or PT trials.',
      walkInBtn: 'Admit Walk-in Member', scanBtn: 'Scan Turnstile / Pass QR', editBtn: 'Edit Gym Membership Plans',
    };
    if (isWorkspaceBranch) return {
      unitType: 'Space / Room', kpiBookings: 'PASSES & BOOKINGS', kpiCustomers: 'MEMBERS & TEAMS',
      queueTitle: 'Live Queue & Desk / Room Bookings', queueCol2: 'Space / Meeting Room',
      invTitle: 'Live Desk & Room Inventory', invSubtitle: 'Hot Desks & Meeting Rooms Availability',
      emptyTitle: 'No active desks or rooms configured yet', emptyDesc: 'Add your hot desks, cabins, and meeting rooms in My Services', emptyBtn: '+ Add Space / Room',
      walkInDesc: 'Instant offline booking for walk-in members, day passes, or meeting room check-ins.',
      walkInBtn: 'Book Walk-in Pass / Room', scanBtn: 'Scan Desk Pass / Room QR', editBtn: 'Edit Spaces & Room Rates',
    };
    if (isStudioBranch) return {
      unitType: 'Studio Floor', kpiBookings: 'STUDIO SESSIONS', kpiCustomers: 'CREATORS & CLIENTS',
      queueTitle: 'Live Queue & Studio Sessions', queueCol2: 'Studio Floor / Gear',
      invTitle: 'Live Studio Floor & Gear Grid', invSubtitle: 'Floors, Sound Stages & Podcast Rooms',
      emptyTitle: 'No active studio floors configured yet', emptyDesc: 'Add your studio floors, podcast rooms, and gear packages in My Services', emptyBtn: '+ Add Studio Floor',
      walkInDesc: 'Instant offline booking for walk-in creators, shoot schedules, or podcast sessions.',
      walkInBtn: 'Book Walk-in Session', scanBtn: 'Scan Studio Pass QR', editBtn: 'Edit Studio Floors & Packages',
    };
    if (isHealthcareBranch) return {
      unitType: 'Consultation', kpiBookings: 'APPOINTMENTS', kpiCustomers: 'PATIENTS',
      queueTitle: 'Live Queue & Patient OPD', queueCol2: 'Consultation & Doctor',
      invTitle: 'Live OPD & Doctor Slots', invSubtitle: 'Consultations & Clinic Availability',
      emptyTitle: 'No active doctor shifts or treatments yet', emptyDesc: 'Add your doctors, consultations, and OPD shifts in My Services', emptyBtn: '+ Add Consultation Shift',
      walkInDesc: 'Instant offline token & OPD registration for walk-in patients or emergency consults.',
      walkInBtn: 'Register Walk-in Patient', scanBtn: 'Scan Patient Token', editBtn: 'Edit OPD & Consultation Fees',
    };
    if (isHomeCallBranch) return {
      unitType: 'Service', kpiBookings: 'WORK ORDERS', kpiCustomers: 'CLIENTS',
      queueTitle: 'Live Queue & Work Orders', queueCol2: 'Service & Technician',
      invTitle: 'Live Service Catalogue', invSubtitle: 'Doorstep Packages & Field Slots',
      emptyTitle: 'No active doorstep services yet', emptyDesc: 'Add your service packages and technician slots in My Services', emptyBtn: '+ Add Service Package',
      walkInDesc: 'Instant offline work order dispatch for phone requests or doorstep technician visits.',
      walkInBtn: 'Create Work Order', scanBtn: 'Verify Job OTP', editBtn: 'Edit Service Rates',
    };
    if (isCabBranch) return {
      unitType: 'Cab / Fleet', kpiBookings: 'CAB BOOKINGS', kpiCustomers: 'PASSENGERS',
      queueTitle: 'Live Queue & Cab Dispatches', queueCol2: 'Cab / Trip Route',
      invTitle: 'Live Fleet & Chauffeur Board', invSubtitle: 'Sedans, SUVs & Outstation Cabs Availability',
      emptyTitle: 'No active cab packages yet', emptyDesc: 'Add your cab tiers, local hourly & airport packages in My Services', emptyBtn: '+ Add Cab',
      walkInDesc: 'Instant offline cab & chauffeur dispatch for phone bookings or walk-in passengers.',
      walkInBtn: 'Dispatch Walk-in Cab', scanBtn: 'Verify Cab Trip QR', editBtn: 'Edit Fleet & Fare Tariffs',
    };
    if (isAssetRentalBranch) return {
      unitType: 'Vehicle / Gear', kpiBookings: 'RENTAL ORDERS', kpiCustomers: 'RENTERS',
      queueTitle: 'Live Queue & Gear Dispatches', queueCol2: 'Vehicle / Equipment',
      invTitle: 'Live Fleet & Gear Depot', invSubtitle: 'Vehicles, Cameras & Gear Availability',
      emptyTitle: 'No active fleet or gear assets yet', emptyDesc: 'Add your vehicles, cameras, or rental gear in My Services', emptyBtn: '+ Add Fleet Asset',
      walkInDesc: 'Instant offline key handover and rental agreement dispatch for walk-in renters.',
      walkInBtn: 'Dispatch Walk-in Rental', scanBtn: 'Scan Vehicle / Gear Tag', editBtn: 'Edit Fleet & Tariff Rates',
    };
    const catLower = `${currentMerchant?.category || ''} ${activeBranch?.category || ''}`.toLowerCase();
    const isGamingBranch = ['gaming', 'esports', 'vr', 'snooker', 'bowling'].some((k) => catLower.includes(k));
    const isWorkshopBranch = ['workshop', 'class', 'masterclass', 'pottery'].some((k) => catLower.includes(k));
    const isEventFestivalBranch = ['event', 'festival', 'carnival', 'flea', 'mela'].some((k) => catLower.includes(k));
    const isExhibitionBranch = ['exhibition', 'expo', 'museum', 'theme', 'water'].some((k) => catLower.includes(k));
    if (isEventFestivalBranch) return {
      unitType: 'Event / Pass', kpiBookings: 'PASSES SOLD', kpiCustomers: 'ATTENDEES',
      queueTitle: 'Live Queue & Event Passes', queueCol2: 'Event & Pass Zone',
      invTitle: 'Live Events & Festivals', invSubtitle: 'Passes, Gates & Capacity',
      emptyTitle: 'No active events yet', emptyDesc: 'Add your events or festivals in My Services', emptyBtn: '+ Add Event / Festival',
      walkInDesc: 'Instant counter pass issuance for walk-in attendees.',
      walkInBtn: 'Issue Walk-in Pass', scanBtn: 'Verify Event QR', editBtn: 'Edit Events & Passes',
    };
    if (isWorkshopBranch) return {
      unitType: 'Workshop / Batch', kpiBookings: 'SEATS BOOKED', kpiCustomers: 'LEARNERS',
      queueTitle: 'Live Queue & Workshop Batches', queueCol2: 'Workshop & Instructor',
      invTitle: 'Live Workshop Batches', invSubtitle: 'Hands-on Sessions & Classes',
      emptyTitle: 'No active workshops yet', emptyDesc: 'Add your workshops or classes in My Services', emptyBtn: '+ Add Workshop',
      walkInDesc: 'Instant counter seat booking for walk-in learners.',
      walkInBtn: 'Book Walk-in Seat', scanBtn: 'Verify Seat QR', editBtn: 'Edit Workshops & Batches',
    };
    if (isGamingBranch) return {
      unitType: 'Station / Pod', kpiBookings: 'SLOT BOOKINGS', kpiCustomers: 'PLAYERS',
      queueTitle: 'Live Queue & Station Bookings', queueCol2: 'Station & Zone',
      invTitle: 'Live Station & Pod Map', invSubtitle: 'Consoles, PC Rigs & VR Zones',
      emptyTitle: 'No active gaming stations yet', emptyDesc: 'Add your PS5 pods, PC rigs, or VR zones in My Services', emptyBtn: '+ Add Gaming Station',
      walkInDesc: 'Instant offline station allocation for walk-in players or squad sessions.',
      walkInBtn: 'Check-in Walk-in Player', scanBtn: 'Verify Gaming Pass', editBtn: 'Edit Stations & Pods',
    };
    if (isExhibitionBranch) return {
      unitType: 'Pass / Entry', kpiBookings: 'PASSES ISSUED', kpiCustomers: 'VISITORS',
      queueTitle: 'Live Queue & Entry Passes', queueCol2: 'Exhibition / Park Pass',
      invTitle: 'Live Entry Passes & Capacity', invSubtitle: 'Time-Slot & All-Day Passes',
      emptyTitle: 'No active passes yet', emptyDesc: 'Add your exhibition or park passes in My Services', emptyBtn: '+ Add Entry Pass',
      walkInDesc: 'Instant counter ticket issuance for walk-in visitors and group entries.',
      walkInBtn: 'Issue Walk-in Pass', scanBtn: 'Verify Entry QR', editBtn: 'Edit Passes & Timings',
    };
    if (isDiningBranch) return {
      unitType: 'Table / Zone', kpiBookings: 'RESERVATIONS', kpiCustomers: 'DINERS',
      queueTitle: 'Live Queue & Table Reservations', queueCol2: 'Table & Dining Zone',
      invTitle: 'Live Table & Floor Map', invSubtitle: 'Indoor, Rooftop & Private Dining',
      emptyTitle: 'No active dining zones or tables yet', emptyDesc: 'Add your dining zones and table capacities in My Services', emptyBtn: '+ Add Table / Zone',
      walkInDesc: 'Instant offline table allocation for walk-in diners, waitlist parties, or VIP covers.',
      walkInBtn: 'Seat Walk-in Diner', scanBtn: 'Verify Table Pass', editBtn: 'Edit Tables & Dining Zones',
    };
    if (isEventsBranch) return {
      unitType: 'Show / Pass', kpiBookings: 'TICKETS ISSUED', kpiCustomers: 'ATTENDEES',
      queueTitle: 'Live Queue & Event Passes', queueCol2: 'Event / Pass Tier',
      invTitle: 'Live Shows & Pass Inventory', invSubtitle: 'Sessions, Shows & Gate Capacity',
      emptyTitle: 'No active shows or event passes yet', emptyDesc: 'Add your shows, workshops, or entry passes in My Services', emptyBtn: '+ Add Show / Pass',
      walkInDesc: 'Instant box-office ticket issue for walk-in attendees or gate pass verification.',
      walkInBtn: 'Issue Walk-in Pass', scanBtn: 'Scan Ticket QR / Barcode', editBtn: 'Edit Shows & Pass Tiers',
    };
    if (isCabBranch) return {
      unitType: 'Cab / Fleet', kpiBookings: 'CAB BOOKINGS', kpiCustomers: 'PASSENGERS',
      queueTitle: 'Live Queue & Cab Dispatches', queueCol2: 'Cab / Trip Route',
      invTitle: 'Live Fleet & Chauffeur Board', invSubtitle: 'Sedans, SUVs & Outstation Cabs Availability',
      emptyTitle: 'No active cab packages yet', emptyDesc: 'Add your cab tiers, local hourly & airport packages in My Services', emptyBtn: '+ Add Cab',
      walkInDesc: 'Instant offline cab & chauffeur dispatch for phone bookings or walk-in passengers.',
      walkInBtn: 'Dispatch Walk-in Cab', scanBtn: 'Verify Cab Trip QR', editBtn: 'Edit Fleet & Fare Tariffs',
    };
    if (isAssetRentalBranch) return {
      unitType: 'Vehicle / Gear', kpiBookings: 'RENTAL ORDERS', kpiCustomers: 'RENTERS',
      queueTitle: 'Live Queue & Gear Dispatches', queueCol2: 'Vehicle / Equipment',
      invTitle: 'Live Fleet & Gear Depot', invSubtitle: 'Vehicles, Cameras & Gear Availability',
      emptyTitle: 'No active fleet or gear assets yet', emptyDesc: 'Add your vehicles, cameras, or rental gear in My Services', emptyBtn: '+ Add Fleet Asset',
      walkInDesc: 'Instant offline key handover and rental agreement dispatch for walk-in renters.',
      walkInBtn: 'Dispatch Walk-in Rental', scanBtn: 'Scan Vehicle / Gear Tag', editBtn: 'Edit Fleet & Tariff Rates',
    };
    if (isHostelBranch) return {
      unitType: 'Dorm / Bed', kpiBookings: 'HOSTELLERS', kpiCustomers: 'RESIDENTS',
      queueTitle: 'Live Queue & Dorm Check-ins', queueCol2: 'Bed & Dorm',
      invTitle: 'Live Dorm & Bed Grid', invSubtitle: 'Dorms, Bunks & Private Beds Availability',
      emptyTitle: 'No active dorms or bed plans yet', emptyDesc: 'Add your dormitories and bunk tariffs in My Services', emptyBtn: '+ Add Dorm / Bed Type',
      walkInDesc: 'Instant offline bunk allocation for walk-in travellers, hostellers, or bed check-ins.',
      walkInBtn: 'Check-in Walk-in Guest', scanBtn: 'Scan Student / Guest Pass', editBtn: 'Edit Dorm & Bed Tariffs',
    };
    if (isCampingBranch) return {
      unitType: 'Tent / Pitch', kpiBookings: 'CAMPERS', kpiCustomers: 'GUESTS',
      queueTitle: 'Live Queue & Camp Arrivals', queueCol2: 'Tent & Campsite',
      invTitle: 'Live Tent & Pitch Grid', invSubtitle: 'Tents, Glamping Domes & Campsites',
      emptyTitle: 'No active tents or campsites yet', emptyDesc: 'Add your tents, domes, and campsite pitches in My Services', emptyBtn: '+ Add Tent / Campsite',
      walkInDesc: 'Instant offline pitch assignment for walk-in campers, trekkers, or bonfire bookings.',
      walkInBtn: 'Check-in Walk-in Camper', scanBtn: 'Scan Camper Pass', editBtn: 'Edit Tent & Camp Tariffs',
    };
    if (isPetGroomingBranch) return {
      unitType: 'Grooming Package', kpiBookings: 'GROOMING SESSIONS', kpiCustomers: 'PET PARENTS',
      queueTitle: 'Live Queue & Pet Appointments', queueCol2: 'Package & Pet Info',
      invTitle: 'Live Grooming Bay & Package Grid', invSubtitle: 'In-Salon Bays & Doorstep Pet Visits',
      emptyTitle: 'No active pet grooming packages yet', emptyDesc: 'Add your dog & cat grooming packages and slots in My Services', emptyBtn: '+ Add Grooming Package',
      walkInDesc: 'Instant offline appointment for walk-in pet parents, bath sessions, or home visits.',
      walkInBtn: 'Book Walk-in Pet Session', scanBtn: 'Verify Pet Pass QR', editBtn: 'Edit Grooming Packages',
    };
    if (isSalonBranch) return {
      unitType: 'Treatment', kpiBookings: 'APPOINTMENTS', kpiCustomers: 'CLIENTS',
      queueTitle: 'Live Queue & Upcoming Appointments', queueCol2: 'Treatment & Stylist',
      invTitle: 'Live Salon & Spa Menu', invSubtitle: 'Treatments & Therapy Slots',
      emptyTitle: 'No active salon or spa treatments yet', emptyDesc: 'Add your catalog services or therapy packages in My Services', emptyBtn: '+ Add First Treatment',
      walkInDesc: 'Instant offline appointment booking for walk-in clients and therapy sessions.',
      walkInBtn: 'Book Walk-in Client', scanBtn: 'Scan QR / Verify Ticket', editBtn: 'Edit Salon & Spa Menu',
    };
    return {
      unitType: curArch === 'ACCOMMODATION' ? 'Room / Villa' : 'Unit',
      kpiBookings: 'RESERVATIONS', kpiCustomers: 'GUESTS',
      queueTitle: 'Live Queue & Upcoming Reservations', queueCol2: 'Suite & Accommodation',
      invTitle: 'Live Suite & Room Inventory', invSubtitle: 'Suites & Cottages Availability',
      emptyTitle: 'No active inventory units yet', emptyDesc: 'Add your catalog services or room units in My Services', emptyBtn: '+ Add First Service / Unit',
      walkInDesc: 'Instant offline reservation for walk-in guests, banquet events, or room check-ins.',
      walkInBtn: 'Book Walk-in Guest', scanBtn: 'Scan QR / Verify Ticket', editBtn: 'Edit Suite & Villa Tariff',
    };
  })();

  const isValidForMerchant = (b: any) => {
    const bCategory = (b.category || '').toLowerCase().trim();
    const bServiceName = (b.serviceName || '').toLowerCase();
    const bArch = getArchetypeFromCategory(bCategory);

    // Branch Isolation Check: Match booking to active branch
    const bBranchId = String(b.branchId || b.metadata?.branchId || '').trim();
    const bBranchName = String(b.branchName || b.metadata?.branchName || '').toLowerCase().trim();
    const actBranchId = String(activeBranch?.id || '').trim();
    const actBranchName = String(activeBranch?.name || '').toLowerCase().trim();

    if (bBranchId && actBranchId && bBranchId !== actBranchId) return false;
    if (bBranchName && actBranchName && !actBranchName.includes(bBranchName) && !bBranchName.includes(actBranchName)) return false;

    if (b.metadata?.workspaceBooking) return !isTurfBranch;

    if (isTurfBranch) {
      if (bCategory.includes('room') || bCategory.includes('hotel') || bCategory.includes('resort') || bCategory.includes('suite')) return false;
      if (/\b(suite|deluxe|villa|cottage|hotel room)\b/i.test(bServiceName)) return false;
    } else {
      if (bCategory.includes('turf') || bCategory.includes('football') || bCategory.includes('cricket') || bCategory.includes('pitch')) return false;
      if (/\b(turf|pitch|cricket ground|football ground|badminton court|tennis court)\b/i.test(bServiceName)) return false;
    }
    if (curArch === 'ACCOMMODATION' && (bArch === 'RENTAL' || bArch === 'FACILITY_HOURLY' || bArch === 'TRANSPORT')) return false;
    if ((curArch === 'RENTAL' || curArch === 'FACILITY_HOURLY') && (bArch === 'ACCOMMODATION' || bArch === 'TRANSPORT')) return false;
    return true;
  };

  let merchantBookings = bookings.filter(
    b => b.merchantName.toLowerCase() === currentMerchant.merchantName.toLowerCase() && isValidForMerchant(b)
  );
  const staffList = staffAccounts.filter(s => s.merchantId === currentMerchant.id);
  const isStaffView = loginRole === 'staff';

  if (isStaffView && currentStaff) {
    merchantBookings = merchantBookings.filter(b =>
      b.assignedDoctorId === currentStaff.id || b.refereeAssigned === currentStaff.name
    );
  }

  // Merge live bookings (from backend) with local bookings for this merchant
  const curMerchantName = (currentMerchant.merchantName || '').toLowerCase().trim();
  const curMerchantId = String(currentMerchant.id || '').trim();
  const curUsername = String(currentMerchant.username || '').toLowerCase().trim();

  const isMatchingMerchant = (b: any) => {
    const bId = String(b.merchantId || '').trim();
    const bName = (b.merchantName || '').toLowerCase().trim();
    const bUser = String(b.username || '').toLowerCase().trim();
    const curLower = curMerchantName.toLowerCase();

    const matchesIdOrName = (curMerchantId && bId && curMerchantId === bId) ||
      (curMerchantName && bName && (curMerchantName === bName || bName.includes(curMerchantName) || curMerchantName.includes(bName))) ||
      (curUsername && bUser && curUsername === bUser) ||
      ((curLower.includes('hostel') || curLower.includes('backpackers') || (currentMerchant.category || '').toLowerCase().includes('hostel')) &&
       (bName.includes('hostel') || bName.includes('backpackers') || (b.category || '').toLowerCase().includes('hostel') || (b.serviceName || '').toLowerCase().includes('hostel') || bId === '51c6a3b8-2abc-9421-7644-2a2dea05dbc0'));

    return matchesIdOrName && isValidForMerchant(b);
  };

  const liveForMerchant = (Array.isArray(liveBookings) ? liveBookings : []).filter(b =>
    isMatchingMerchant(b) &&
    (b.status === 'PENDING' || b.status === 'CONFIRMED' || b.status === 'CHECKED_IN' || b.status === 'SPLIT_PENDING' || b.status === 'CANCELLED' || b.status === 'COMPLETED')
  );

  const localActive = merchantBookings.filter(b =>
    (b.status === 'PENDING' || b.status === 'CONFIRMED' || b.status === 'CHECKED_IN' || b.status === 'CANCELLED' || b.status === 'COMPLETED') &&
    !liveForMerchant.find((lb: any) => lb.ref === b.ref)
  );
  const activeBookings = [...liveForMerchant, ...localActive].filter(b => b.status !== 'COMPLETED' && b.status !== 'CANCELLED');
  const allMerchantBookings = [...liveForMerchant, ...localActive];

  const completedBookings = allMerchantBookings.filter(b => b.status === 'COMPLETED');
  const totalRevenue = allMerchantBookings.reduce((sum, b) => 
    (b.status === 'COMPLETED' || b.status === 'CONFIRMED' || b.status === 'CHECKED_IN') ? sum + (Number(b.amount) || 0) : sum, 0
  );

  const uniqueCustomers = new Set(allMerchantBookings.filter(b => b.status !== 'CANCELLED').map(b => b.customerPhone || b.customerName)).size;
  const occupancy = uniqueCustomers;

  const activeStaffIds = new Set(allMerchantBookings.map(b => b.assignedDoctorId).filter(Boolean));
  const merchantStaffCount = staffList.length;
  const metric3 = merchantStaffCount > 0 ? merchantStaffCount : (activeStaffIds.size > 0 ? activeStaffIds.size : 0);

  // Trend calculation
  const daysMap = [0, 0, 0, 0, 0, 0, 0];
  liveForMerchant.forEach(b => {
    const d = new Date(b.bookedAt || b.date);
    if (!isNaN(d.getTime())) {
      const day = d.getDay();
      const adjustedDay = day === 0 ? 6 : day - 1;
      daysMap[adjustedDay]++;
    }
  });
  const weeklyData = daysMap;
  const maxWeekly = Math.max(...weeklyData, 1);

  // Business verticals for multi-business owner derived dynamically
  const verticals = (currentMerchant.verticals && currentMerchant.verticals.length > 0)
    ? currentMerchant.verticals
    : (effectiveBranches.length > 1
        ? effectiveBranches.map(b => ({
            id: b.id,
            name: b.name,
            category: b.category,
            archetype: getArchetypeFromCategory(b.category || '') || 'Accommodation',
            badge: b.category || 'Facility'
          }))
        : []);

  const activeVertical = verticals.find(v => v.id === currentMerchant.activeVerticalId || v.category === currentMerchant.category) || verticals[0];

  // ── DYNAMIC INVENTORY & RESOURCE SLOTS (Derived from Active Services & Bookings) ──
  const activeMerchantServices = (services || []).filter((s: any) => {
    const sMerchant = (s.merchant || s.metadata?.merchantName || '').toLowerCase().trim();
    const curName = (currentMerchant.merchantName || '').toLowerCase().trim();
    const sMerchantId = String(s.merchantId || s.metadata?.merchantId || '').trim();
    const curId = String(currentMerchant.id || '').trim();
    
    const matchesMerchant = (curId && sMerchantId && curId === sMerchantId) ||
      (sMerchant && curName && (sMerchant === curName || curName.includes(sMerchant) || sMerchant.includes(curName)));

    return s.active !== false && matchesMerchant;
  });

  // ── DYNAMIC VENUE IMAGE FROM VENUE PROFILE & SERVICES ──────────────
  const dynamicVenueImage = 
    (currentMerchant.gallery && currentMerchant.gallery.length > 0 && currentMerchant.gallery[0]) ||
    currentMerchant.logoUrl ||
    (currentMerchant as any)?.imageUrl ||
    (currentMerchant as any)?.image ||
    (activeMerchantServices.find((s: any) => s.imageUrl || s.metadata?.imageUrl || (s.listings && s.listings[0]?.imageUrl))?.imageUrl) ||
    (activeMerchantServices.find((s: any) => s.metadata?.imageUrl)?.metadata?.imageUrl) ||
    (activeMerchantServices.find((s: any) => s.listings && s.listings[0]?.imageUrl)?.listings?.[0]?.imageUrl) ||
    (activeMerchantServices.find((s: any) => s.metadata?.listings && s.metadata.listings[0]?.imageUrl)?.metadata?.listings?.[0]?.imageUrl) ||
    (isTurfBranch
      ? 'https://images.unsplash.com/photo-1529900245584-8e6bbcac885a?w=600&q=80'
      : (curArch === 'ACCOMMODATION'
          ? 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80'
          : 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80'));

  // Extract real inventory units / listings
  const derivedUnits: Array<{ id: string; name: string; type: string; price: number; category: string }> = [];
  activeMerchantServices.forEach((srv: any) => {
    const srvListings = (Array.isArray(srv.listings) && srv.listings.length > 0)
      ? srv.listings
      : (Array.isArray(srv.metadata?.listings) && srv.metadata.listings.length > 0)
      ? srv.metadata.listings
      : null;
    if (srvListings) {
      srvListings.forEach((listing: any) => {
        derivedUnits.push({
          id: listing.id || String(Math.random()),
          name: listing.name,
          type: dashLabels.unitType,
          price: listing.price || srv.price || 0,
          category: srv.category || activeBranchCategory
        });
      });
    } else {
      derivedUnits.push({
        id: srv.id,
        name: srv.name,
        type: dashLabels.unitType,
        price: srv.price || 0,
        category: srv.category || activeBranchCategory
      });
    }
  });

  // Cross-reference with live activeBookings to compute status dynamically
  const dynamicResourceSlots = derivedUnits.map(unit => {
    const uName = (unit.name || '').toLowerCase().trim();
    const matchingBooking = activeBookings.find(b => {
      if (unit.id && b.serviceId && b.serviceId === unit.id) return true;
      const bSvc = (b.serviceName || '').toLowerCase().trim();
      return Boolean(uName && bSvc && (bSvc.includes(uName) || uName.includes(bSvc)));
    });

    if (matchingBooking) {
      const isOccupied = matchingBooking.status === 'CHECKED_IN';
      return {
        id: unit.id,
        name: unit.name,
        type: unit.type,
        status: (isOccupied ? 'Occupied' : 'Hold') as 'Available' | 'Occupied' | 'Hold',
        currentSlot: matchingBooking.time ? `${matchingBooking.date || 'Today'} • ${matchingBooking.time}` : (isOccupied ? 'In Session' : 'Reserved'),
        customer: matchingBooking.customerName || matchingBooking.teamName || 'Booked'
      };
    }

    return {
      id: unit.id,
      name: unit.name,
      type: unit.type,
      status: 'Available' as 'Available' | 'Occupied' | 'Hold',
      currentSlot: 'Ready for Booking'
    };
  });

  // ── DYNAMIC MULTI-VERTICAL BREAKDOWN ──────────────────────────────────────────
  const verticalBreakdown = (verticals || []).map(v => {
    const vBookings = allMerchantBookings.filter(b => {
      const bCat = (b.category || '').toLowerCase();
      const vCat = (v.category || '').toLowerCase();
      return bCat.includes(vCat) || vCat.includes(bCat) || (b.serviceName || '').toLowerCase().includes(v.name.toLowerCase());
    });
    const rev = vBookings.reduce((sum, b) => 
      (b.status === 'COMPLETED' || b.status === 'CONFIRMED' || b.status === 'CHECKED_IN') ? sum + (Number(b.amount) || 0) : sum, 0
    );
    const pct = totalRevenue > 0 ? Math.round((rev / totalRevenue) * 100) : (100 / Math.max(verticals.length, 1));
    return {
      ...v,
      revenue: rev,
      percentage: pct,
      bookingCount: vBookings.length
    };
  });

  const getBookingType = (serviceName: string, fallback?: string) => {
    if (isCabBranch) return 'Cab Trip';
    if (isAssetRentalBranch) return 'Rental Gear';
    const name = `${serviceName || ''} ${fallback || ''}`.toLowerCase();
    if (name.includes('babysit') || name.includes('sitter') || name.includes('nanny') || name.includes('childcare') || name.includes('infant') || name.includes('toddler')) return 'Babysitting Care';
    if (name.includes('elder')) return 'Elder Care';
    if (name.includes('room') || name.includes('hotel') || name.includes('suite') || name.includes('villa') || name.includes('resort') || name.includes('cottage') || name.includes('stay')) return 'Resort Stay';
    if (name.includes('festival') || name.includes('carnival') || name.includes('flea') || name.includes('event')) return 'Event Pass';
    if (name.includes('workshop') || name.includes('class') || name.includes('pottery') || name.includes('masterclass')) return 'Workshop Seat';
    if (name.includes('ps5') || name.includes('xbox') || name.includes('gaming') || name.includes('vr') || name.includes('snooker') || name.includes('bowling')) return 'Gaming Slot';
    if (name.includes('expo') || name.includes('exhibition') || name.includes('museum') || name.includes('theme') || name.includes('water')) return 'Entry Pass';
    if (name.includes('football') || name.includes('turf') || name.includes('pitch') || name.includes('court') || name.includes('arena')) return 'Turf Slot';
    if (name.includes('cricket')) return 'Cricket Ground';
    if (isHomeCallBranch) return fallback || 'Home Care';
    return isTurfBranch ? 'Turf Slot' : (fallback || 'Resort Stay');
  };

  const handleAccept = async (booking: any) => {
    setAcceptingId(booking.id);
    try {
      await fetch('/api/v1/bookings/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...booking, status: 'CONFIRMED' }),
      });
      setLiveBookings(prev => prev.map(b => b.id === booking.id ? { ...b, status: 'CONFIRMED' } : b));
    } catch {}
    setAcceptingId(null);
  };

  // ── STAFF VIEW ──────────────────────────────────────────────────────────────
  if (isStaffView) {
    return (
      <div className="space-y-8 animate-fade-in pb-12 font-sans max-w-5xl mx-auto">
        <div className="bg-white dark:bg-[#0f1624] rounded-3xl p-8 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
          <div className="flex items-center gap-6 relative z-10">
            <div className="h-24 w-24 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-1 shadow-lg shadow-blue-600/30 shrink-0">
              <div className="h-full w-full rounded-2xl bg-white dark:bg-[#162033] flex items-center justify-center font-black text-4xl text-blue-600 dark:text-blue-400 uppercase select-none">
                {(currentStaff?.name || 'A').trim().charAt(0).toUpperCase()}
              </div>
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{`${archetypeConfig.staffPrefix || ''} ${currentStaff?.name || ''}`}</h1>
              <p className="text-sm text-blue-600 dark:text-blue-400 font-bold uppercase tracking-widest mt-1">{currentStaff?.roleTitle}</p>
              <div className="flex items-center gap-3 mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400"><CheckCircle2 size={14} /> Active Shift</span>
              </div>
            </div>
          </div>
          <div className="relative z-10 flex gap-4">
            <div className="bg-slate-50 dark:bg-[#162033] rounded-2xl p-4 border border-slate-200 dark:border-white/10 text-center min-w-[120px]">
              <h3 className="text-3xl font-black text-slate-900 dark:text-white">{activeBookings.length}</h3>
              <p className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mt-1">Pending</p>
            </div>
            <div className="bg-blue-50 dark:bg-blue-950/40 rounded-2xl p-4 border border-blue-100 dark:border-blue-900/40 text-center min-w-[120px]">
              <h3 className="text-3xl font-black text-blue-700 dark:text-blue-300">{completedBookings.length}</h3>
              <p className="text-[9px] font-bold text-blue-500 dark:text-blue-400 uppercase tracking-widest mt-1">Completed</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {activeBookings.map((booking) => (
            <div key={booking.id} className="bg-white dark:bg-[#0f1624] rounded-2xl p-5 border border-slate-200 dark:border-white/10 shadow-sm flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">{booking.teamName || booking.customerName}</h3>
                <p className="text-xs text-slate-500">{booking.serviceName} • {booking.time} • {booking.customerPhone}</p>
              </div>
              {booking.status === 'CONFIRMED' && (
                <button onClick={() => checkInBooking(booking.id)} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold uppercase tracking-wider">
                  Check-in
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── OWNER EXECUTIVE COMMAND CENTER ──────────────────────────────────────────
  return (
    <div className="space-y-5 pb-8 font-sans animate-fade-in w-full">

      {/* 1. Executive Top Banner with Venue Photo Thumbnail & Modern Clean Badges */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0f1624] border border-slate-200/80 dark:border-white/10 shadow-xs relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          
          {/* Left: Venue Image + Title + Status Badges */}
          <div className="flex items-center gap-4 min-w-0">
            {/* Venue Photo Thumbnail (Rounded 2xl) */}
            <div className="h-16 w-24 sm:h-18 sm:w-28 rounded-2xl overflow-hidden bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 shrink-0 shadow-xs relative">
              <img
                src={dynamicVenueImage}
                alt={currentMerchant.merchantName || 'Venue'}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = isTurfBranch
                    ? 'https://images.unsplash.com/photo-1529900245584-8e6bbcac885a?w=400&q=80'
                    : 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400&q=80';
                }}
              />
            </div>

            {/* Venue Info & Subtitle */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#0a3161] dark:text-white truncate">
                  {branchDisplayName}
                </h1>

                {/* GST Badge */}
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 border border-cyan-200/60 shrink-0">
                  GST: {activeBranch.gstNumber || currentMerchant.gstNumber || '33AAAAA0000A1Z5'}
                </span>
              </div>
              
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> All Systems Operational
                </span>
                <span className="text-slate-300 dark:text-slate-600">|</span>
                <span>Executive Multi-Vertical Console</span>
                <span className="text-slate-300 dark:text-slate-600">|</span>
                <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1">
                  <span>↻</span> Auto-sync live at 3s intervals
                </span>
              </p>
            </div>
          </div>

          {/* Right: Distinct Merchant ID Island Card matching screenshot */}
          <div className="flex items-center gap-3 bg-white dark:bg-[#121926] px-4 py-2.5 rounded-2xl border border-slate-200/90 dark:border-white/10 shrink-0 shadow-md shadow-slate-100 dark:shadow-none self-start lg:self-center hover:border-slate-300 transition-all cursor-default">
            <div className="h-10 w-10 rounded-xl bg-[#0a3161] dark:bg-[#ff6325] text-white flex items-center justify-center shadow-sm shrink-0">
              <Building2 size={18} />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
                <span>MERCHANT ID</span>
                <ChevronRight size={11} className="text-slate-400" />
              </div>
              <span className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5 mt-0.5">
                <span>{currentMerchant.username || 'H103'}</span>
                <span className="text-[11px] font-bold text-slate-400">({currentMerchant.vendorId || currentMerchant.id?.slice(0, 8) || '20260002'})</span>
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* 2. Primary 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* LEFT COLUMN: Main KPIs, Analytics & Booking Queue (~65-70%) */}
        <div className="lg:col-span-8 space-y-6">

          {/* 4 KPI Cards Matching Exact Clicks Business Design with Dual Mountain Wave */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            
            {/* Card 1: Today's Revenue (Green) */}
            <div className="relative bg-white dark:bg-[#0f1624] rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-white/10 shadow-xs hover:shadow-sm transition-all overflow-hidden flex flex-col justify-between min-h-[96px]">
              {/* Dual Wave Graphic matching screenshot */}
              <div className="absolute inset-x-0 bottom-0 h-10 pointer-events-none overflow-hidden">
                <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="w-full h-full">
                  <defs>
                    <linearGradient id="greenWaveBack" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                    </linearGradient>
                    <linearGradient id="greenWaveFront" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0.05" />
                    </linearGradient>
                  </defs>
                  <path d="M0,90 Q90,95 180,75 T320,40 Q360,25 400,20 L400,100 L0,100 Z" fill="url(#greenWaveBack)" />
                  <path d="M0,95 Q100,90 200,80 T300,50 Q360,30 400,25 L400,100 L0,100 Z" fill="url(#greenWaveFront)" />
                </svg>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#00b074] text-white flex items-center justify-center shadow-sm shadow-emerald-500/25 shrink-0">
                    <IndianRupee size={15} strokeWidth={2.5} />
                  </div>
                  <div>
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block leading-none">
                      TODAY'S REVENUE
                    </span>
                    <h3 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1 leading-none">
                      ₹{totalRevenue.toLocaleString()}
                    </h3>
                  </div>
                </div>

                <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200/60 shrink-0 self-start">
                  +14%
                </span>
              </div>
            </div>

            {/* Card 2: Total Reservations (Blue) */}
            <div className="relative bg-white dark:bg-[#0f1624] rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-white/10 shadow-xs hover:shadow-sm transition-all overflow-hidden flex flex-col justify-between min-h-[96px]">
              {/* Dual Wave Graphic matching screenshot */}
              <div className="absolute inset-x-0 bottom-0 h-10 pointer-events-none overflow-hidden">
                <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="w-full h-full">
                  <defs>
                    <linearGradient id="blueWaveBack" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#0080ff" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#0080ff" stopOpacity="0.02" />
                    </linearGradient>
                    <linearGradient id="blueWaveFront" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#0080ff" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#0080ff" stopOpacity="0.05" />
                    </linearGradient>
                  </defs>
                  <path d="M0,90 Q90,95 180,75 T320,40 Q360,25 400,20 L400,100 L0,100 Z" fill="url(#blueWaveBack)" />
                  <path d="M0,95 Q100,90 200,80 T300,50 Q360,30 400,25 L400,100 L0,100 Z" fill="url(#blueWaveFront)" />
                </svg>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#0080ff] text-white flex items-center justify-center shadow-sm shadow-blue-500/25 shrink-0">
                    <Calendar size={15} strokeWidth={2.3} />
                  </div>
                  <div>
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block leading-none">
                      {dashLabels.kpiBookings}
                    </span>
                    <h3 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1 leading-none">
                      {allMerchantBookings.length}
                    </h3>
                  </div>
                </div>

                <span className="text-[9px] font-black text-blue-600 bg-blue-50 dark:bg-blue-950/50 px-2 py-0.5 rounded-full border border-blue-200/60 shrink-0 self-start">
                  Active
                </span>
              </div>
            </div>

            {/* Card 3: Guests & Visitors (Orange) */}
            <div className="relative bg-white dark:bg-[#0f1624] rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-white/10 shadow-xs hover:shadow-sm transition-all overflow-hidden flex flex-col justify-between min-h-[96px]">
              {/* Dual Wave Graphic matching screenshot */}
              <div className="absolute inset-x-0 bottom-0 h-10 pointer-events-none overflow-hidden">
                <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="w-full h-full">
                  <defs>
                    <linearGradient id="orangeWaveBack" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#ff5500" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#ff5500" stopOpacity="0.02" />
                    </linearGradient>
                    <linearGradient id="orangeWaveFront" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#ff5500" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#ff5500" stopOpacity="0.05" />
                    </linearGradient>
                  </defs>
                  <path d="M0,90 Q90,95 180,75 T320,40 Q360,25 400,20 L400,100 L0,100 Z" fill="url(#orangeWaveBack)" />
                  <path d="M0,95 Q100,90 200,80 T300,50 Q360,30 400,25 L400,100 L0,100 Z" fill="url(#orangeWaveFront)" />
                </svg>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#ff5500] text-white flex items-center justify-center shadow-sm shadow-[#ff5500]/25 shrink-0">
                    <Users size={15} strokeWidth={2.3} />
                  </div>
                  <div>
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block leading-none">
                      {dashLabels.kpiCustomers}
                    </span>
                    <h3 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1 leading-none">
                      {occupancy}
                    </h3>
                  </div>
                </div>

                <span className="text-[9px] font-black text-[#ff5500] bg-orange-50 dark:bg-orange-950/50 px-2 py-0.5 rounded-full border border-orange-200/60 shrink-0 self-start">
                  Verified
                </span>
              </div>
            </div>

            {/* Card 4: Staff on Duty (Purple) */}
            <div className="relative bg-white dark:bg-[#0f1624] rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-white/10 shadow-xs hover:shadow-sm transition-all overflow-hidden flex flex-col justify-between min-h-[96px]">
              {/* Dual Wave Graphic matching screenshot */}
              <div className="absolute inset-x-0 bottom-0 h-10 pointer-events-none overflow-hidden">
                <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="w-full h-full">
                  <defs>
                    <linearGradient id="purpleWaveBack" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#8040f5" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#8040f5" stopOpacity="0.02" />
                    </linearGradient>
                    <linearGradient id="purpleWaveFront" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#8040f5" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#8040f5" stopOpacity="0.05" />
                    </linearGradient>
                  </defs>
                  <path d="M0,90 Q90,95 180,75 T320,40 Q360,25 400,20 L400,100 L0,100 Z" fill="url(#purpleWaveBack)" />
                  <path d="M0,95 Q100,90 200,80 T300,50 Q360,30 400,25 L400,100 L0,100 Z" fill="url(#purpleWaveFront)" />
                </svg>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#8040f5] text-white flex items-center justify-center shadow-sm shadow-purple-500/25 shrink-0">
                    <Star size={15} strokeWidth={2.3} />
                  </div>
                  <div>
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block leading-none">
                      STAFF ON DUTY
                    </span>
                    <h3 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1 leading-none">
                      {metric3}
                    </h3>
                  </div>
                </div>

                <span className="text-[9px] font-black text-[#8040f5] bg-purple-50 dark:bg-purple-950/50 px-2 py-0.5 rounded-full border border-purple-200/60 shrink-0 self-start">
                  Peak
                </span>
              </div>
            </div>

          </div>

          {/* Interactive Trends Graph */}
          <div className="bg-white dark:bg-[#0f1624] rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 dark:border-white/5 px-6 py-4 bg-slate-50/50 dark:bg-white/[0.02]">
              <div>
                <h2 className="text-base font-black text-[#0a3161] dark:text-white flex items-center gap-2">
                  <TrendingUp size={16} className="text-[#ff6325]" />
                  {isTurfBranch ? 'Weekly Revenue Velocity & Footfall' : 'Weekly Occupancy & Revenue Trend'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isTurfBranch ? 'Peak traffic distribution across 7 days' : 'Guest check-ins & booking distribution across 7 days'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 mt-2 sm:mt-0 p-1 rounded-xl bg-slate-100 dark:bg-white/5">
                {['Today', 'This Week', 'This Month'].map(tab => (
                  <button key={tab} onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      activeTab === tab 
                        ? 'bg-[#ff6325] text-white shadow-sm font-black' 
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}>
                    {tab}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="p-6">
              <div className="h-56 flex items-end justify-between gap-3 px-2">
                {weeklyData.map((val, idx) => {
                  const hp = (val / maxWeekly) * 100;
                  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                  return (
                    <div key={idx} className="h-full flex flex-col items-center gap-2 flex-1 group">
                      <div className="w-full relative flex justify-center items-end h-full">
                        <div className="w-full max-w-[48px] bg-slate-100 dark:bg-white/5 rounded-t-xl relative group-hover:bg-[#ff6325]/20 transition-colors" style={{ height: `${hp}%` }}>
                          <div className="absolute bottom-0 w-full bg-gradient-to-t from-[#0a3161] to-[#ff6325] rounded-t-xl transition-all shadow-[0_0_12px_rgba(255,99,37,0.3)]" style={{ height: `${Math.max(hp * 0.7, 12)}%` }} />
                        </div>
                        <div className="absolute -top-9 bg-[#0a3161] text-white shadow-xl text-[10px] font-bold px-2.5 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10 border border-[#ff6325]/30">
                          {val} {isTurfBranch ? 'Bookings' : 'Reservations'}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500 group-hover:text-[#ff6325] transition-colors">{days[idx]}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Booking Queue with Real Actions */}
          <div className="bg-white dark:bg-[#0f1624] rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 px-6 py-4 bg-slate-50/50 dark:bg-white/[0.02]">
              <div className="flex items-center gap-2">
                <FileText size={17} className="text-[#ff6325]" />
                <h2 className="text-base font-black text-[#0a3161] dark:text-white">
                  {dashLabels.queueTitle}
                </h2>
                {liveForMerchant.filter(b => b.status === 'PENDING').length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#ff6325]/15 text-[#ff6325] border border-[#ff6325]/30 text-[10px] font-black animate-pulse">
                    {liveForMerchant.filter(b => b.status === 'PENDING').length} Pending
                  </span>
                )}
              </div>
              <button onClick={() => router.push(isShuttleBranch ? '/shuttle/trips' : isCabBranch ? '/cabs/dispatch' : '/tracks/bookings')} className="text-xs font-bold text-[#ff6325] hover:opacity-80 flex items-center gap-1 transition-colors">
                View All <ChevronRight size={14} />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 dark:bg-white/[0.02] border-b border-slate-100 dark:border-white/5">
                    <th className="py-3 px-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Customer</th>
                    <th className="py-3 px-6 text-[10px] font-black uppercase tracking-widest text-slate-400">
                      {dashLabels.queueCol2}
                    </th>
                    <th className="py-3 px-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Schedule</th>
                    <th className="py-3 px-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Status / Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {activeBookings.length > 0 ? (
                    activeBookings.slice(0, 6).map(booking => {
                      const isPending = booking.status === 'PENDING';
                      return (
                        <tr key={booking.id} className={`hover:bg-slate-50/60 dark:hover:bg-white/[0.02] transition-colors ${isPending ? 'bg-orange-50/30 dark:bg-[#ff6325]/10' : ''}`}>
                          <td className="py-3.5 px-6">
                            <div className="flex items-center gap-3">
                              <div className={`h-9 w-9 rounded-xl flex items-center justify-center font-black text-xs ${isPending ? 'bg-[#ff6325]/15 text-[#ff6325] border border-[#ff6325]/30' : 'bg-[#0a3161]/10 text-[#0a3161] dark:text-[#ff6325]'}`}>
                                {(booking.teamName || booking.customerName || '?').charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white text-xs">{booking.teamName || booking.customerName}</p>
                                <p className="text-[11px] text-slate-400 font-medium">{booking.customerPhone || 'Verified Booking'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-6">
                            <p className="text-[10px] font-black uppercase tracking-wider text-[#ff6325]">
                              {getBookingType(booking.serviceName, currentMerchant.category)}
                            </p>
                            <p className="font-bold text-slate-900 dark:text-white text-xs">{booking.serviceName}</p>
                          </td>
                          <td className="py-3.5 px-6">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{booking.date}</p>
                            <p className="text-[11px] font-bold text-[#ff6325]">{booking.time}</p>
                          </td>
                          <td className="py-3.5 px-6 text-right">
                            {isPending ? (
                              <button
                                disabled={acceptingId === booking.id}
                                onClick={() => handleAccept(booking)}
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                              >
                                {acceptingId === booking.id ? 'Accepting...' : '✓ Confirm'}
                              </button>
                            ) : booking.status === 'CHECKED_IN' ? (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                In Session
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                                Confirmed
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400 text-xs">
                        No active queue right now. All scheduled slots are clear.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Live Facility / Pitch Slot Matrix & Quick Executive Console (~30-35%) */}
        <div className="lg:col-span-4 space-y-6">

          {/* Real-time Pitch & Room Availability Matrix */}
          <div className="bg-white dark:bg-[#0f1624] rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-sm p-6 relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border border-emerald-200/60">
                  <Activity size={16} />
                </span>
                <div>
                  <h3 className="text-sm font-black text-[#0a3161] dark:text-white">
                    {dashLabels.invTitle}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {dashLabels.invSubtitle}
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-black">
                Live
              </span>
            </div>

            {/* Matrix Slots List Filtered by Active Branch */}
            <div className="space-y-3">
              {dynamicResourceSlots.length > 0 ? dynamicResourceSlots.map((res) => (
                <div
                  key={res.id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/60 dark:border-white/5 flex items-center justify-between transition-all hover:border-slate-300 dark:hover:border-white/10"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full shrink-0 ${
                      res.status === 'Available' ? 'bg-emerald-500 ring-4 ring-emerald-500/20' :
                      res.status === 'Occupied' ? 'bg-[#ff6325] ring-4 ring-[#ff6325]/20' :
                      'bg-amber-400 ring-4 ring-amber-400/20'
                    }`} />
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white">{res.name}</h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Clock size={11} className="text-slate-400" />
                        <span>{res.currentSlot}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      res.status === 'Available' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' :
                      res.status === 'Occupied' ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300' :
                      'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}>
                      {res.status}
                    </span>
                    {res.customer && (
                      <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate max-w-[85px] mt-0.5">
                        {res.customer}
                      </span>
                    )}
                  </div>
                </div>
              )) : (
                <div className="p-6 text-center rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-dashed border-slate-200 dark:border-white/10">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    {dashLabels.emptyTitle}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {dashLabels.emptyDesc}
                  </p>
                  <button onClick={() => router.push(isShuttleBranch ? '/shuttle/routes' : isCabBranch ? '/cabs/fleet' : '/workspace/my-services')} className="mt-3 px-3 py-1.5 rounded-xl bg-[#ff6325] hover:bg-[#e04e13] text-white text-[11px] font-bold shadow-sm transition-all cursor-pointer">
                    {dashLabels.emptyBtn}
                  </button>
                </div>
              )}
            </div>

            {/* Quick Legend */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-[10px] font-bold text-slate-400">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Ready</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#ff6325] inline-block" /> {isTurfBranch ? 'In Play' : 'Occupied'}</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> Reserved</span>
            </div>
          </div>

          {/* Quick Walk-In & Action Console */}
          <div className="bg-gradient-to-br from-[#0a3161] to-[#12427e] dark:from-[#0a192f] dark:to-[#0f2744] text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#ff6325]/20 rounded-full blur-2xl pointer-events-none" />
            
            <div className="flex items-center justify-between mb-4 relative z-10">
              <h3 className="text-sm font-black flex items-center gap-2">
                <Sparkles size={16} className="text-[#ff6325]" />
                Walk-in & Quick Actions
              </h3>
              <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full font-bold">Fast Lane</span>
            </div>

            <p className="text-xs text-white/70 mb-5 relative z-10">
              {dashLabels.walkInDesc}
            </p>

            <div className="space-y-2.5 relative z-10">
              <button
                onClick={() => router.push(isShuttleBranch ? '/shuttle/trips' : '/tracks/calendar')}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-[#ff6325] hover:bg-[#e04e13] text-white font-black text-xs transition-all shadow-lg shadow-[#ff6325]/30 cursor-pointer active:scale-95"
              >
                <span className="flex items-center gap-2">
                  <Plus size={15} /> {dashLabels.walkInBtn}
                </span>
                <ChevronRight size={14} />
              </button>

              <button
                onClick={() => router.push(isShuttleBranch ? '/shuttle/manifest' : '/home/verify-code')}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs transition-all border border-white/15 cursor-pointer active:scale-95"
              >
                <span className="flex items-center gap-2">
                  <QrCode size={15} className="text-amber-400" /> {dashLabels.scanBtn}
                </span>
                <ChevronRight size={14} />
              </button>

              <button
                onClick={() => router.push(isShuttleBranch ? '/shuttle/routes' : isCabBranch ? '/cabs/fleet' : '/workspace/my-services')}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-white/90 font-bold text-xs transition-all border border-white/10 cursor-pointer"
              >
                <span>{dashLabels.editBtn}</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Dynamic Multi-Vertical Revenue Breakdown */}
          {verticals.length > 1 && (
            <div className="bg-white dark:bg-[#0f1624] rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-sm p-6">
              <h3 className="text-sm font-black text-[#0a3161] dark:text-white mb-1">
                Multi-Entity Revenue Split
              </h3>
              <p className="text-[11px] text-slate-400 mb-4">Consolidated real revenue across business units</p>

              <div className="space-y-3">
                {verticalBreakdown.map((vb, idx) => (
                  <div key={vb.id || idx}>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Building2 size={13} className={idx % 2 === 0 ? "text-[#0a3161]" : "text-[#ff6325]"} />
                        {vb.name}
                      </span>
                      <span className="text-slate-900 dark:text-white font-black">
                        {vb.percentage}% (₹{vb.revenue.toLocaleString()})
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${idx % 2 === 0 ? "bg-[#0a3161]" : "bg-[#ff6325]"}`}
                        style={{ width: `${Math.max(vb.percentage, 5)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
