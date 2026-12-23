'use client';

import { useVendorStore, CatalogListing, CatalogService } from '@/lib/store';
import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Plus, ArrowLeft, Image as ImageIcon, Trash2, Calendar, Building2, Clock, Coffee, Utensils, X } from 'lucide-react';
import { BokspotTimePicker } from '@/components/ui/BokspotTimePicker';
import TempleDarshanListingForm from '@/components/darshan/TempleDarshanListingForm';

export default function ServiceListingsPage() {
  const router = useRouter();
  const params = useParams();
  const serviceId = params.serviceId as string;
  const { services, addService, updateService, currentMerchant } = useVendorStore();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'LISTINGS' | 'PASSES' | 'TRAINERS'>('LISTINGS');
  const [newTrainer, setNewTrainer] = useState({ name: '', title: '', experienceYears: 5, certs: '', avatar: '', price: 0, priceUnit: 'session' });
  const [trainerModalOpen, setTrainerModalOpen] = useState(false);
  const [slotTargetListingId, setSlotTargetListingId] = useState<string>('ALL');
  const [editingPassModal, setEditingPassModal] = useState(false);
  const [salonFilterCat, setSalonFilterCat] = useState<string>('ALL');
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);
  const [gymFilterCat, setGymFilterCat] = useState<string>('ALL');
  const [quickGymAddOpen, setQuickGymAddOpen] = useState(false);
  const [quickGymPass, setQuickGymPass] = useState({
    name: '',
    filter: 'Gym Floor',
    duration: 60,
    price: 299,
    originalPrice: 499
  });
  const [gymAmenities, setGymAmenities] = useState<string[]>([
    'Olympic Barbells & Rogue Racks',
    'Hi-Tech Cardio & Sled Track',
    'Steam Sauna & Luxury Showers',
    'InBody Composition Scan',
    'RFID Smart Lockers',
    'Valet Parking'
  ]);
  const [salonOpenTime, setSalonOpenTime] = useState<string>('09:00');
  const [salonCloseTime, setSalonCloseTime] = useState<string>('21:00');
  const [salonSlotInterval, setSalonSlotInterval] = useState<number>(30);
  const [salonCapacity, setSalonCapacity] = useState<number>(2);
  const [eventBufferDays, setEventBufferDays] = useState<number>(0);
  const [eventBlockedDates, setEventBlockedDates] = useState<string[]>([]);
  const [manageSlotsOpen, setManageSlotsOpen] = useState(false);
  const todayIso = new Date().toISOString().split('T')[0];
  const tomorrowIso = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const [slotFromDate, setSlotFromDate] = useState<string>(todayIso);
  const [slotToDate, setSlotToDate] = useState<string>(tomorrowIso);
  const [breakfastBreak, setBreakfastBreak] = useState({ enabled: false, start: '10:30', end: '11:00' });
  const [lunchBreak, setLunchBreak] = useState({ enabled: true, start: '13:00', end: '14:00' });
  const [blockedSlotsByDate, setBlockedSlotsByDate] = useState<Record<string, string[]>>({});
  const [homeConvenienceFee, setHomeConvenienceFee] = useState<number>(49);
  const [homeMinOrderValue, setHomeMinOrderValue] = useState<number>(399);
  const [scheduleSaved, setScheduleSaved] = useState(false);
  const [editingTreatment, setEditingTreatment] = useState<{
    id: string;
    name: string;
    salonCategory: string;
    genderTarget: string;
    serviceMode: string;
    duration: number;
    price: number;
    description: string;
    active: boolean;
    clinicContact?: string;
  } | null>(null);
  const [quickTreatment, setQuickTreatment] = useState({
    name: '',
    salonCategory: 'HAIR',
    genderTarget: 'UNISEX',
    serviceMode: 'BOTH',
    duration: 30,
    price: 499
  });
  const [newPass, setNewPass] = useState<{
    id: string;
    name: string;
    sessions: string;
    price: number;
    originalPrice?: number;
    validity: string;
    perk: string;
  }>({
    id: '',
    name: '',
    sessions: 'Unlimited',
    price: 2999,
    originalPrice: 3800,
    validity: '30 Days Validity',
    perk: ''
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!currentMerchant) {
    return (
      <div className="flex h-full min-h-[500px] items-center justify-center">
        <div className="h-10 w-10 rounded-full border-2 border-[#ff6325] border-t-transparent animate-spin" />
      </div>
    );
  }

  const activeMerchant = currentMerchant;

  let category = services.find(s => s.id === serviceId);
  const [darshanFormOpen, setDarshanFormOpen] = useState(false);
  const isDarshanService =
    mounted &&
    (category?.name?.toLowerCase().includes('darshan') ||
      category?.name?.toLowerCase().includes('dharshan') ||
      currentMerchant?.category?.toLowerCase().includes('darshan') ||
      currentMerchant?.category?.toLowerCase().includes('dharshan'));
  if (isDarshanService && darshanFormOpen) {
    return <TempleDarshanListingForm serviceId={serviceId} onClose={() => setDarshanFormOpen(false)} />;
  }
  if (!category && typeof window !== 'undefined') {
    try {
      const storedOverride = localStorage.getItem(`custom_service_override_${serviceId}`);
      if (storedOverride) {
        category = JSON.parse(storedOverride);
      }
    } catch (err) {
      console.warn('Failed to parse stored service override', err);
    }
  }

  // Fallback: If category not in store, create a clean dynamic template based on active branch / merchant category
  if (!category && serviceId && currentMerchant) {
    const rawCat = (currentMerchant.category || 'Service').trim();
    const branchId = currentMerchant.activeBranchId || 'main-branch';
    const isYoga = rawCat.toLowerCase().includes('yoga');
    const isGym = rawCat.toLowerCase().includes('gym') || rawCat.toLowerCase().includes('fitness');

    category = {
      id: serviceId,
      name: currentMerchant.merchantName || rawCat,
      merchant: currentMerchant.merchantName || 'Service Provider',
      price: isYoga ? 350 : isGym ? 299 : 500,
      duration: 60,
      category: rawCat,
      active: true,
      branchId,
      rating: 5.0,
      bookingsCount: 0,
      imageUrl: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=1200&q=80',
      description: `Active bookable units and passes for ${rawCat}.`,
      city: currentMerchant.city || 'Chennai',
      metadata: {
        branchId,
        merchantName: currentMerchant.merchantName,
        originalCategory: rawCat,
      },
      listings: []
    };
  }

  if (!category) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900 mb-4">Category Not Found</h2>
        <button onClick={() => router.push('/workspace/my-services')} className="px-6 py-2 bg-gradient-to-r from-[#0a3161] to-[#124b8f] text-white rounded-xl font-bold shadow-lg shadow-[#0a3161]/20">Go Back</button>
      </div>
    );
  }

  const listings = category.listings || [];

  const handleDeleteListing = (e: React.MouseEvent, listId: string) => {
    e.stopPropagation();
    const updatedCategory = {
      ...category,
      listings: category.listings!.filter(l => l.id !== listId)
    };
    updateService(updatedCategory);
  };

  const getFallbackImage = (name: string) => {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&size=150`;
  }

  // Display name formatting (clean internal technical identifiers like __BOKSPOT_GROUP__)
  const displayName = (!category.name || category.name === '__BOKSPOT_GROUP__') 
    ? (category.category || 'Service Units') 
    : category.name;

  const isFitnessOrYoga = (category.category || '').toLowerCase().includes('yoga') ||
    (category.category || '').toLowerCase().includes('gym') ||
    (category.category || '').toLowerCase().includes('fitness') ||
    (category.name || '').toLowerCase().includes('yoga') ||
    (category.name || '').toLowerCase().includes('gym') ||
    (category.name || '').toLowerCase().includes('fitness') ||
    (currentMerchant.category || '').toLowerCase().includes('yoga') ||
    (currentMerchant.category || '').toLowerCase().includes('gym') ||
    (currentMerchant.category || '').toLowerCase().includes('fitness');

  const isDoctorClinic = (category.category || '').toLowerCase().includes('doctor') ||
    (category.category || '').toLowerCase().includes('clinic') ||
    (category.category || '').toLowerCase().includes('medical') ||
    (category.name || '').toLowerCase().includes('doctor') ||
    (category.name || '').toLowerCase().includes('clinic') ||
    (currentMerchant.category || '').toLowerCase().includes('doctor') ||
    (currentMerchant.category || '').toLowerCase().includes('clinic');

  const isHomeService = ['electrician', 'plumber', 'cleaning', 'technician'].some(k =>
    (category.category || '').toLowerCase().includes(k) ||
    (category.name || '').toLowerCase().includes(k)
  );

  const isStudio = ['studio', 'podcast', 'jam room', 'photography', 'recording'].some(k =>
    (category.category || '').toLowerCase().includes(k) ||
    (category.name || '').toLowerCase().includes(k)
  );

  const isWorkspace = !isStudio && ['coworking', 'co-working', 'meeting room', 'meeting-room', 'conference', 'training'].some(k =>
    (category.category || '').toLowerCase().includes(k) ||
    (category.name || '').toLowerCase().includes(k)
  );

  const isPetGrooming = !isWorkspace && !isStudio && (
    /pet[\s-]?groom|pet[\s-]?spa|dog[\s-]?groom|cat[\s-]?groom/i.test(category.category || '') ||
    /pet[\s-]?groom|pet[\s-]?spa/i.test(category.name || '') ||
    /pet[\s-]?groom/i.test(currentMerchant?.category || '')
  );

  const passes: any[] = category.metadata?.classPasses || [
    {
      id: 'pass-5-classes',
      name: '5-Class Flexible Pass',
      sessions: '5 Classes',
      price: 1799,
      originalPrice: 2250,
      validity: '45 Days Validity',
      perk: 'Flexible morning/evening access'
    },
    {
      id: 'pass-1-month',
      name: '1-Month Unlimited Pass',
      sessions: 'Unlimited',
      price: 2999,
      originalPrice: 3800,
      validity: '30 Days Validity',
      perk: 'Free Studio Locker + Daily Ayurvedic Brew'
    }
  ];

  const handleSavePasses = (updatedPasses: any[]) => {
    const updatedCategory = {
      ...category,
      metadata: {
        ...(category.metadata || {}),
        classPasses: updatedPasses
      }
    };
    updateService(updatedCategory);
  };

  const trainers: any[] = category.metadata?.trainers || [];

  const handleSaveTrainers = (updatedTrainers: any[]) => {
    const updatedCategory = {
      ...category,
      metadata: {
        ...(category.metadata || {}),
        trainers: updatedTrainers
      }
    };
    updateService(updatedCategory);
  };

  const loadScheduleForTarget = (targetId: string) => {
    const targetListing = targetId !== 'ALL' ? listings.find((l: any) => l.id === targetId) : null;
    const sched = (targetListing?.metadata as any)?.salonSchedule || (category?.metadata as any)?.salonSchedule;
    if (sched) {
      setSalonOpenTime(sched.openTime || '09:00');
      setSalonCloseTime(sched.closeTime || '21:00');
      setSalonSlotInterval(Number(sched.slotInterval) || 60);
      setSalonCapacity(Number(sched.capacity) || Number((targetListing?.metadata as any)?.maxCapacity) || 2);
      setBreakfastBreak(sched.breakfastBreak || { enabled: false, start: '10:30', end: '11:00' });
      setLunchBreak(sched.lunchBreak || { enabled: true, start: '13:00', end: '14:00' });
      setBlockedSlotsByDate(sched.blockedSlotsByDate || {});
    } else {
      setSalonOpenTime('09:00');
      setSalonCloseTime('21:00');
      setSalonSlotInterval(60);
      setSalonCapacity(Number((targetListing?.metadata as any)?.maxCapacity) || 2);
      setBreakfastBreak({ enabled: false, start: '10:30', end: '11:00' });
      setLunchBreak({ enabled: true, start: '13:00', end: '14:00' });
      setBlockedSlotsByDate({});
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12 font-sans">

      {/* 1. Compact Header Strip with Clear Breadcrumbs */}
      <div className="px-5 py-4 rounded-2xl bg-white dark:bg-[#0f1624] border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          {/* Breadcrumb path */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium mb-1">
            <button
              onClick={() => router.push('/workspace/my-services')}
              className="hover:text-[#ff6325] transition-colors flex items-center gap-1 cursor-pointer font-bold"
            >
              <ArrowLeft size={13} />
              <span>Services</span>
            </button>
            {category.category && (
              <>
                <span>/</span>
                <span className="font-bold">{category.category}</span>
              </>
            )}
            {category.name && category.name !== '__BOKSPOT_GROUP__' && category.name !== category.category && (
              <>
                <span>/</span>
                <span className="text-[#ff6325] font-black">{category.name}</span>
              </>
            )}
          </div>

          <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span className="capitalize">{displayName}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#ff6325]/10 text-[#ff6325] font-bold">
              {listings.length} {isPetGrooming ? (listings.length === 1 ? 'Package' : 'Packages') : /event[\s-]?organizer|event[\s-]?planner/i.test(displayName || category.category || '') ? (listings.length === 1 ? 'Event Package' : 'Event Packages') : /rental|cycle|camera|sound|event[\s-]?equip/i.test(displayName || category.category || '') ? (listings.length === 1 ? 'Rental Unit' : 'Rental Units') : isHomeService ? (listings.length === 1 ? 'Service' : 'Services') : isStudio ? (listings.length === 1 ? 'Studio Floor' : 'Studio Floors') : isWorkspace ? (listings.length === 1 ? 'Space / Room' : 'Spaces & Rooms') : `Bookable ${listings.length === 1 ? 'Batch' : 'Batches'}`}
            </span>
          </h1>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => router.push('/workspace/about')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-white font-bold text-xs transition-all border border-slate-200/80 dark:border-white/10 cursor-pointer shadow-sm"
            title="Manage Venue Profile, Photos & Location"
          >
            <Building2 size={14} className="text-[#ff6325]" />
            <span>Venue Profile</span>
          </button>
          {(isFitnessOrYoga || isDoctorClinic || isStudio || isWorkspace || isPetGrooming || /event[\s-]?organizer|event[\s-]?planner/i.test(displayName || category.category || '') || (category.category || '').toLowerCase().includes('salon') || (category.category || '').toLowerCase().includes('spa') || (category.name || '').toLowerCase().includes('salon') || (category.name || '').toLowerCase().includes('spa')) && (
            <button
              type="button"
              onClick={() => {
                loadScheduleForTarget(slotTargetListingId);
                setManageSlotsOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0a3161] hover:bg-[#ff6325] text-white font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <Calendar size={14} />
              <span>{/event[\s-]?organizer|event[\s-]?planner/i.test(displayName || category.category || '') ? 'Manage Availability' : 'Manage Slots'}</span>
            </button>
          )}
          {activeTab === 'LISTINGS' && isFitnessOrYoga && !(category.category || category.name || '').toLowerCase().includes('yoga') ? (
            <button
              type="button"
              onClick={() => setQuickGymAddOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#ff6325] to-[#e04e13] hover:brightness-110 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <Plus size={15} /> Add Pass
            </button>
          ) : activeTab === 'LISTINGS' && !isFitnessOrYoga && (isWorkspace || isStudio || !((category.category || '').toLowerCase().includes('salon') || (category.category || '').toLowerCase().includes('spa') || (category.name || '').toLowerCase().includes('salon') || (category.name || '').toLowerCase().includes('spa'))) && (
            <button
              type="button"
              onClick={() => {
                if (isDoctorClinic) {
                  setEditingTreatment({
                    id: `doc-${Date.now()}`,
                    name: '',
                    price: 500,
                    active: true,
                    duration: 20,
                    salonCategory: 'General Physician',
                    genderTarget: 'ALL',
                    serviceMode: 'IN_SALON',
                    description: 'MBBS • 5+ years experience'
                  });
                } else if (isHomeService) {
                  setEditingTreatment({
                    id: `svc-${Date.now()}`,
                    name: '',
                    price: 499,
                    active: true,
                    duration: 45,
                    salonCategory: 'NONE',
                    genderTarget: 'ALL',
                    serviceMode: 'DOORSTEP',
                    priceType: 'FIXED',
                    materials: 'CHARGED_SEPARATELY',
                    serviceGuarantee: 'NONE',
                    whatsIncluded: '',
                    description: ''
                  } as any);
                } else {
                  router.push(`/workspace/my-services/${serviceId}/listing/new`);
                }
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#ff6325] to-[#e04e13] hover:brightness-110 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
              title={isDoctorClinic ? 'Add a new Doctor' : isHomeService ? 'Add a new Service' : isStudio ? 'Add a new Studio Floor' : isWorkspace ? 'Add a new Space or Room' : isPetGrooming ? 'Add a new Grooming Package' : `Add a new batch under ${displayName}`}
            >
              <Plus size={15} /> {isDoctorClinic ? 'Add Doctor' : isHomeService ? 'Add Service' : isStudio ? 'Add Studio Floor' : isWorkspace ? 'Add Space / Room' : (isPetGrooming || /event[\s-]?organizer|event[\s-]?planner/i.test(displayName || category.category || '')) ? 'Add Package' : /rental|cycle|camera|sound|event[\s-]?equip/i.test(displayName || category.category || '') ? 'Add Gear' : 'Add Batch'}
            </button>
          )}
          {activeTab === 'PASSES' && (
            <button
              onClick={() => {
                setNewPass({
                  id: `pass-${Date.now()}`,
                  name: '',
                  sessions: 'Unlimited',
                  price: 2999,
                  originalPrice: 3800,
                  validity: '30 Days Validity',
                  perk: ''
                });
                if (isDarshanService) setDarshanFormOpen(true); else setEditingPassModal(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#ff6325] to-[#e04e13] hover:brightness-110 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <Plus size={15} /> Add Membership Pass
            </button>
          )}
          {activeTab === 'TRAINERS' && (
            <button
              type="button"
              onClick={() => {
                setNewTrainer({ name: '', title: '', experienceYears: 5, certs: '', avatar: '', price: 0, priceUnit: 'session' });
                setTrainerModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#ff6325] to-[#e04e13] hover:brightness-110 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <Plus size={15} /> Add Trainer
            </button>
          )}
        </div>
      </div>

      {/* Quick Salon / Spa Menu Builder (Single-Screen Multi-Service Adder) */}
      {activeTab === 'LISTINGS' && !isHomeService && !isStudio && !isWorkspace && ((category.category || '').toLowerCase().includes('salon') || (category.category || '').toLowerCase().includes('spa') || (category.name || '').toLowerCase().includes('salon') || (category.name || '').toLowerCase().includes('spa')) && (() => {
        const lowerTitle = `${category.category || ''} ${category.name || ''}`.toLowerCase();
        const hasSpa = lowerTitle.includes('spa');
        const hasSalon = lowerTitle.includes('salon');
        const isSpaOnly = hasSpa && !hasSalon;
        const builderTitle = isSpaOnly ? '🧘 Quick Spa Menu Builder' : (hasSpa && hasSalon) ? '✨ Quick Salon & Spa Menu Builder' : '✂️ Quick Salon Menu Builder';
        const builderDesc = isSpaOnly
          ? 'Add multiple spa therapies (Massage, Aromatherapy, Body Scrub, Steam) in one place.'
          : 'Add multiple treatments (Hair, Beard, Facial, Spa) in one place without opening separate forms.';
        const namePlaceholder = isSpaOnly ? 'e.g. Aromatherapy Deep Tissue' : 'e.g. Signature Haircut';
        const modeBothLabel = isSpaOnly ? 'In-Spa & Doorstep' : 'In-Salon & Doorstep';
        const modeInLabel = isSpaOnly ? 'In-Spa Only' : 'In-Salon Only';

        return (
        <div className="bg-white dark:bg-[#0f1624] rounded-2xl border border-slate-200/80 dark:border-white/10 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>{builderTitle}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#0a3161]/10 text-[#0a3161] dark:bg-blue-500/20 dark:text-blue-300 font-bold">
                  Instant Sync
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {builderDesc}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
            <div className="lg:col-span-3">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">{isSpaOnly ? 'Therapy Name' : 'Treatment Name'}</label>
              <input
                type="text"
                value={quickTreatment.name}
                onChange={(e) => setQuickTreatment(prev => ({ ...prev, name: e.target.value }))}
                placeholder={namePlaceholder}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
              />
            </div>
            <div className="lg:col-span-2 relative">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Filter</label>
              <input
                type="text"
                value={quickTreatment.salonCategory}
                onFocus={() => setFilterDropdownOpen(true)}
                onBlur={() => setTimeout(() => setFilterDropdownOpen(false), 180)}
                onChange={(e) => {
                  setQuickTreatment(prev => ({ ...prev, salonCategory: e.target.value }));
                  setFilterDropdownOpen(true);
                }}
                placeholder="Type or pick filter..."
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
              />
              {filterDropdownOpen && (() => {
                const defaultSuggestions = [
                  'Hair & Styling', 'Beard Grooming', 'Facials & Skin',
                  'Massage & Spa', 'Packages', 'Bridal Makeup', 'Nail Art', 'Ayurvedic Therapy'
                ];
                const existingCats = listings.map(l => l.metadata?.salonCategory).filter(Boolean) as string[];
                const allSuggestions = Array.from(new Set([...defaultSuggestions, ...existingCats]));
                const q = quickTreatment.salonCategory.trim().toLowerCase();
                const matches = allSuggestions.filter(s => !q || s.toLowerCase().includes(q));
                const exactMatch = allSuggestions.some(s => s.toLowerCase() === q);

                return (
                  <div className="absolute left-0 top-full mt-1 w-52 max-h-48 overflow-y-auto z-50 bg-white dark:bg-[#121722] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-1">
                    {matches.map(item => (
                      <button
                        key={item}
                        type="button"
                        onMouseDown={() => {
                          setQuickTreatment(prev => ({ ...prev, salonCategory: item }));
                          setFilterDropdownOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-[#ff6325]/10 hover:text-[#ff6325] cursor-pointer"
                      >
                        {item}
                      </button>
                    ))}
                    {quickTreatment.salonCategory.trim() && !exactMatch && (
                      <button
                        type="button"
                        onMouseDown={() => setFilterDropdownOpen(false)}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#0a3161] dark:text-blue-400 bg-[#0a3161]/5 hover:bg-[#0a3161]/10 cursor-pointer"
                      >
                        + Use &quot;{quickTreatment.salonCategory.trim()}&quot;
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Gender</label>
              <select
                value={quickTreatment.genderTarget}
                onChange={(e) => setQuickTreatment(prev => ({ ...prev, genderTarget: e.target.value }))}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
              >
                <option value="UNISEX">All (Unisex)</option>
                <option value="WOMEN">Women</option>
                <option value="MEN">Men</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mode</label>
              <select
                value={quickTreatment.serviceMode}
                onChange={(e) => setQuickTreatment(prev => ({ ...prev, serviceMode: e.target.value }))}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
              >
                <option value="BOTH">{modeBothLabel}</option>
                <option value="IN_SALON">{modeInLabel}</option>
                <option value="DOORSTEP">Doorstep Only</option>
              </select>
            </div>
            <div className="lg:col-span-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mins</label>
              <input
                type="number"
                min={10}
                value={quickTreatment.duration}
                onChange={(e) => setQuickTreatment(prev => ({ ...prev, duration: e.target.value === '' ? ('' as any) : Number(e.target.value) }))}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
              />
            </div>
            <div className="lg:col-span-2 flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={quickTreatment.price}
                  onChange={(e) => setQuickTreatment(prev => ({ ...prev, price: e.target.value === '' ? ('' as any) : Number(e.target.value) }))}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!quickTreatment.name.trim()) return;
                  const newUnit: CatalogListing = {
                    id: `list-${Date.now()}`,
                    name: quickTreatment.name.trim(),
                    price: quickTreatment.price,
                    duration: quickTreatment.duration,
                    active: true,
                    description: `Professional ${quickTreatment.name.trim()} service.`,
                    metadata: {
                      salonCategory: quickTreatment.salonCategory,
                      genderTarget: quickTreatment.genderTarget,
                      serviceMode: quickTreatment.serviceMode,
                    }
                  };
                  const updatedCategory: CatalogService = {
                    ...category!,
                    listings: [...(category?.listings || []), newUnit]
                  };
                  updateService(updatedCategory);
                  setQuickTreatment(prev => ({ ...prev, name: '' }));
                }}
                className="px-3.5 py-2 rounded-xl bg-[#0a3161] hover:bg-[#ff6325] text-white font-black text-xs transition-colors cursor-pointer shrink-0 flex items-center gap-1"
              >
                <Plus size={14} /> Add
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Quick Gym Pass Builder Modal (Opens on + Add Pass click) */}
      {quickGymAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#0f1624] w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <span>🏋️ Add Gym Pass / Session</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Add Day Passes, CrossFit sessions, or 1-on-1 Personal Training.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickGymAddOpen(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                ✕ Close
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Pass / Session Name</label>
                <input
                  type="text"
                  value={quickGymPass.name}
                  onChange={(e) => setQuickGymPass(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Day Pass (Full Open Gym & Steam)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Filter</label>
                  <select
                    value={quickGymPass.filter}
                    onChange={(e) => setQuickGymPass(prev => ({ ...prev, filter: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  >
                    <option value="Gym Floor">Gym Floor</option>
                    <option value="1-on-1 PT">1-on-1 PT</option>
                    <option value="Group Class">Group Class</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Duration (Mins)</label>
                  <input
                    type="number"
                    min={15}
                    value={quickGymPass.duration}
                    onChange={(e) => setQuickGymPass(prev => ({ ...prev, duration: e.target.value === '' ? ('' as any) : Number(e.target.value) }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={quickGymPass.price}
                    onChange={(e) => setQuickGymPass(prev => ({ ...prev, price: e.target.value === '' ? ('' as any) : Number(e.target.value) }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={quickGymPass.originalPrice}
                    onChange={(e) => setQuickGymPass(prev => ({ ...prev, originalPrice: e.target.value === '' ? ('' as any) : Number(e.target.value) }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
              <button
                type="button"
                onClick={() => setQuickGymAddOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!quickGymPass.name.trim()) return;
                  const dur = Number(quickGymPass.duration) || 60;
                  const newUnit: CatalogListing = {
                    id: `list-${Date.now()}`,
                    name: quickGymPass.name.trim(),
                    price: Number(quickGymPass.price) || 0,
                    originalPrice: Number(quickGymPass.originalPrice) || 0,
                    duration: dur,
                    active: true,
                    description: `${dur} mins session • Turnstile pass`,
                    metadata: {
                      gymFilter: quickGymPass.filter,
                    }
                  };
                  updateService({
                    ...category!,
                    listings: [...(category?.listings || []), newUnit]
                  });
                  setQuickGymPass(prev => ({ ...prev, name: '' }));
                  setQuickGymAddOpen(false);
                }}
                className="px-5 py-2 rounded-xl bg-[#ff6325] hover:bg-[#e04e13] text-white text-xs font-black cursor-pointer shadow-sm"
              >
                + Add Pass
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fitness / Yoga Tab Switcher: Daily Batches vs Memberships & Passes */}
      {isFitnessOrYoga && (
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('LISTINGS')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'LISTINGS'
                ? 'bg-[#ff6325] text-white shadow-xs'
                : 'bg-white dark:bg-[#0f1624] text-slate-600 dark:text-slate-300 hover:text-slate-900 border border-slate-200 dark:border-white/10'
            }`}
          >
            Daily Class Batches ({listings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('PASSES')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'PASSES'
                ? 'bg-[#ff6325] text-white shadow-xs'
                : 'bg-white dark:bg-[#0f1624] text-slate-600 dark:text-slate-300 hover:text-slate-900 border border-slate-200 dark:border-white/10'
            }`}
          >
            Memberships & Multi-Class Passes ({passes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('TRAINERS')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'TRAINERS'
                ? 'bg-[#ff6325] text-white shadow-xs'
                : 'bg-white dark:bg-[#0f1624] text-slate-600 dark:text-slate-300 hover:text-slate-900 border border-slate-200 dark:border-white/10'
            }`}
          >
            Coaches & Trainers ({trainers.length})
          </button>
        </div>
      )}

      {/* 2. TAB A: LISTINGS / BATCHES GRID (Clean Menu/Pass List for Salon, Spa, Gym & Yoga) */}
      {activeTab === 'LISTINGS' && !isWorkspace && !isStudio && (isFitnessOrYoga || isDoctorClinic || (category.category || '').toLowerCase().includes('salon') || (category.category || '').toLowerCase().includes('spa') || (category.name || '').toLowerCase().includes('salon') || (category.name || '').toLowerCase().includes('spa')) ? (
        <div className="space-y-4">
          {/* Dynamic Salon & Spa Category Filter Pills from Vendor's Listings */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'ALL', label: 'All Services' },
              ...Array.from(new Set(listings.map(l => {
                const raw = isFitnessOrYoga ? (l.metadata?.gymCategory || 'Gym Floor') : (l.metadata?.salonCategory || 'Hair & Styling');
                const legacyMap: Record<string, string> = {
                  HAIR: 'Hair & Styling',
                  BEARD: 'Beard Grooming',
                  SKIN_FACIAL: 'Facials & Skin',
                  MASSAGE_SPA: 'Massage & Spa',
                  PACKAGE: 'Packages'
                };
                return legacyMap[raw] || raw;
              }))).map(cat => ({ id: cat, label: cat }))
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSalonFilterCat(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  salonFilterCat === tab.id
                    ? 'bg-[#ff6325] text-white shadow-sm'
                    : 'bg-white dark:bg-[#0f1624] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-[#ff6325]/40'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Clean Menu List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {listings
              .filter(list => {
                if (salonFilterCat === 'ALL') return true;
                const raw = isFitnessOrYoga ? (list.metadata?.gymCategory || 'Gym Floor') : (list.metadata?.salonCategory || 'Hair & Styling');
                const legacyMap: Record<string, string> = {
                  HAIR: 'Hair & Styling',
                  BEARD: 'Beard Grooming',
                  SKIN_FACIAL: 'Facials & Skin',
                  MASSAGE_SPA: 'Massage & Spa',
                  PACKAGE: 'Packages'
                };
                return (legacyMap[raw] || raw) === salonFilterCat;
              })
              .map(list => {
                const catLabel = isFitnessOrYoga
                  ? (list.metadata?.gymFilter || ((category.category || category.name || '').toLowerCase().includes('yoga') ? 'Yoga Batch' : 'Gym Floor'))
                  : (({
                      HAIR: 'Hair & Styling',
                      BEARD: 'Beard Grooming',
                      SKIN_FACIAL: 'Facials & Skin',
                      MASSAGE_SPA: 'Massage & Spa',
                      PACKAGE: 'Packages'
                    } as Record<string, string>)[list.metadata?.salonCategory || 'HAIR'] || list.metadata?.salonCategory || 'Treatment');
                const genderLabel = list.metadata?.genderTarget === 'WOMEN' ? 'Women' : list.metadata?.genderTarget === 'MEN' ? 'Men' : 'Unisex';
                const modeLabel = isDoctorClinic
                  ? (list.metadata?.serviceMode === 'IN_SALON' ? 'In-Clinic' : list.metadata?.serviceMode === 'DOORSTEP' ? 'Video Consult' : 'In-Clinic & Video')
                  : (list.metadata?.serviceMode === 'IN_SALON' ? 'In-Salon Only' : list.metadata?.serviceMode === 'DOORSTEP' ? 'Doorstep Only' : 'In-Salon & Doorstep');

                return (
                  <div
                    key={list.id}
                    onClick={() => setEditingTreatment({
                      id: list.id,
                      name: list.name || '',
                      salonCategory: isFitnessOrYoga ? (list.metadata?.gymFilter || 'Gym Floor') : (list.metadata?.salonCategory || 'HAIR'),
                      genderTarget: list.metadata?.genderTarget || 'UNISEX',
                      serviceMode: list.metadata?.serviceMode || 'BOTH',
                      duration: list.duration || 30,
                      price: list.price || 499,
                      description: list.description || '',
                      active: list.active !== false,
                      clinicContact: list.metadata?.clinicContact || ''
                    })}
                    className="group bg-white dark:bg-[#0f1624] rounded-2xl border border-slate-200/80 dark:border-white/10 p-4 flex items-center justify-between gap-4 hover:border-[#ff6325]/60 hover:shadow-md transition-all cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#0a3161]/10 text-[#0a3161] dark:bg-blue-500/20 dark:text-blue-300">
                          {catLabel}
                        </span>
                        {!isFitnessOrYoga && !isDoctorClinic ? (
                          <>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                              {genderLabel}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                              {modeLabel}
                            </span>
                          </>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            Turnstile Pass
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-black text-slate-900 dark:text-white truncate group-hover:text-[#ff6325] transition-colors">
                        {list.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        {list.duration || 30} mins • <span className="text-emerald-600 dark:text-emerald-400 font-bold">Active</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-base font-black text-slate-900 dark:text-white block">₹{list.price}</span>
                        <span className="text-[10px] font-bold text-[#ff6325] group-hover:underline">Edit →</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const updatedCategory: CatalogService = {
                            ...category!,
                            listings: listings.filter(l => l.id !== list.id)
                          };
                          updateService(updatedCategory);
                        }}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-red-500/15 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                        title="Delete Service"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      ) : activeTab === 'LISTINGS' && (
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {listings.map(list => {
            const isDiningCategory = (category.name || '').toLowerCase().includes('dining') ||
              (category.name || '').toLowerCase().includes('restaurant') ||
              (category.category || '').toLowerCase().includes('dining') ||
              (category.category || '').toLowerCase().includes('restaurant') ||
              Boolean(category.metadata?.isDining);
            const isRentalListing = Boolean((list as any).rentalMeta) || /rental|cycle|sports[\s-]?bike|camera|sound|event[\s-]?equip/i.test(`${category.name || ''} ${category.category || ''}`);
            const isCabListing = Boolean((list as any).cabMeta) || (!isRentalListing && /\b(cab|cabs|taxi)\b/i.test(`${category.name || ''} ${category.category || ''}`));
            const isTurfListing = !isRentalListing && !isCabListing && ((category.name || '').toLowerCase().includes('turf') ||
              (category.name || '').toLowerCase().includes('football') ||
              (category.name || '').toLowerCase().includes('cricket') ||
              (category.name || '').toLowerCase().includes('badminton') ||
              (category.name || '').toLowerCase().includes('tennis') ||
              (category.name || '').toLowerCase().includes('basketball') ||
              (category.name || '').toLowerCase().includes('swimming') ||
              (category.name || '').toLowerCase().includes('court') ||
              (category.name || '').toLowerCase().includes('arena') ||
              (category.category || '').toLowerCase().includes('sports') ||
              (category.category || '').toLowerCase().includes('turf') ||
              (category.category || '').toLowerCase().includes('badminton') ||
              (list.name || '').toLowerCase().includes('court') ||
              (list.name || '').toLowerCase().includes('pitch') ||
              (list.name || '').toLowerCase().includes('turf'));
            const listImg = 
              (list.imageUrl && (list.imageUrl.startsWith('http') || list.imageUrl.startsWith('data:')) && !list.imageUrl.includes('ui-avatars') ? list.imageUrl : null) ||
              ((list as any).images && Array.isArray((list as any).images) && ((list as any).images[0]?.startsWith('http') || (list as any).images[0]?.startsWith('data:')) ? (list as any).images[0] : null) ||
              (list.metadata?.imageUrl?.startsWith('http') ? list.metadata.imageUrl : null) ||
              (list.metadata?.gallery && Array.isArray(list.metadata.gallery) && list.metadata.gallery[0]?.startsWith('http') ? list.metadata.gallery[0] : null) ||
              (category.imageUrl && category.imageUrl.startsWith('http') && !(isStudio || isWorkspace || isRentalListing || isCabListing) ? category.imageUrl : (category.imageUrl && category.imageUrl.startsWith('http') && !category.imageUrl.includes('photo-1545205597-3d9d02c29597') ? category.imageUrl : null)) ||
              (isCabListing
                ? 'https://images.unsplash.com/photo-1549317661-bd82c8ce072d?w=800&auto=format&fit=crop&q=80'
                : isRentalListing
                ? (() => {
                    const rk = String((list as any).rentalMeta?.rentalKind || category.category || category.name || '').toLowerCase();
                    if (rk.includes('car') || rk.includes('self-drive')) return 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&auto=format&fit=crop&q=80';
                    if (rk.includes('camera')) return 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&auto=format&fit=crop&q=80';
                    if (rk.includes('cycle')) return 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800&auto=format&fit=crop&q=80';
                    if (rk.includes('sound')) return 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80';
                    if (rk.includes('event')) return 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&auto=format&fit=crop&q=80';
                    return 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=800&auto=format&fit=crop&q=80';
                  })()
                : isWorkspace
                ? 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=80'
                : isStudio
                  ? 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800&auto=format&fit=crop&q=80'
                : isPetGrooming
                  ? 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=800&auto=format&fit=crop&q=80'
                : isTurfListing
                  ? 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&q=80'
                  : 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80');

            return (
              <div
                key={list.id}
                onClick={() => {
                  if (isFitnessOrYoga) {
                    setEditingTreatment({
                      id: list.id,
                      name: list.name || '',
                      salonCategory: list.metadata?.gymFilter || 'Gym Floor',
                      genderTarget: 'UNISEX',
                      serviceMode: 'IN_SALON',
                      duration: list.duration || 60,
                      price: list.price || 299,
                      description: list.description || '',
                      active: list.active !== false
                    });
                  } else if (isHomeService) {
                    setEditingTreatment({
                      id: list.id,
                      name: list.name || '',
                      salonCategory: (list.metadata as any)?.salonCategory || 'NONE',
                      genderTarget: (list.metadata as any)?.genderTarget || 'ALL',
                      serviceMode: (list.metadata as any)?.serviceMode || 'DOORSTEP',
                      priceType: (list.metadata as any)?.priceType || 'FIXED',
                      materials: (list.metadata as any)?.materials || 'CHARGED_SEPARATELY',
                      serviceGuarantee: (list.metadata as any)?.serviceGuarantee || 'NONE',
                      customGuarantee: (list.metadata as any)?.customGuarantee || '',
                      whatsIncluded: (list.metadata as any)?.whatsIncluded || '',
                      whatsExcluded: (list.metadata as any)?.whatsExcluded || '',
                      technicianName: (list.metadata as any)?.technicianName || '',
                      serviceContact: (list.metadata as any)?.serviceContact || '',
                      expressAvailable: Boolean((list.metadata as any)?.expressAvailable),
                      expressFee: (list.metadata as any)?.expressFee ?? 149,
                      expressAreas: (list.metadata as any)?.expressAreas || '',
                      duration: Number(list.duration) || 45,
                      price: Number(list.price) || 0,
                      description: list.description || '',
                      active: list.active !== false
                    } as any);
                  } else {
                    router.push(`/workspace/my-services/${serviceId}/listing/${list.id}`);
                  }
                }}
                className="bg-white dark:bg-[#0f1624] rounded-2xl border border-slate-200/80 dark:border-white/10 hover:border-[#ff6325]/50 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 overflow-hidden flex flex-col cursor-pointer group"
              >
                {/* Compact Cover Image (h-36 identical to Category/Format card) */}
                <div
                  className="h-36 w-full relative overflow-hidden bg-cover bg-center"
                  style={{
                    backgroundImage: `url("${listImg}"), linear-gradient(135deg, #1e293b, #0f172a)`
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/50" />

                  {/* Top Bar on Cover */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between z-10">
                    <div className="flex flex-col gap-0.5">
                      {isDiningCategory ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black shadow-lg border border-white/20 backdrop-blur-md"
                            style={{ backgroundColor: Number(list.price) > 0 ? 'rgba(255, 99, 37, 0.95)' : 'rgba(16, 185, 129, 0.95)', color: '#ffffff' }}
                          >
                            {Number(list.price) > 0 ? `₹${Number(list.price).toLocaleString('en-IN')} Deposit` : 'Free Hold'}
                          </span>
                          {(list.metadata as any)?.seatingZone && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-white/20 text-white backdrop-blur-md border border-white/20">
                              {(list.metadata as any).seatingZone}
                            </span>
                          )}
                        </div>
                      ) : list.price !== undefined && list.price > 0 ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black shadow-lg border border-white/20 backdrop-blur-md"
                            style={{ backgroundColor: 'rgba(255, 99, 37, 0.95)', color: '#ffffff' }}
                          >
                            ₹{Number(list.price).toLocaleString('en-IN')}
                            <span className="text-[10px] font-semibold ml-1 opacity-90">
                              {isWorkspace
                                ? (((list.priceUnit && list.priceUnit !== 'monthly rent (all inclusive)') ? list.priceUnit : (list.metadata as any)?.priceUnit && (list.metadata as any)?.priceUnit !== 'monthly rent (all inclusive)' ? (list.metadata as any).priceUnit : null) || ((list.metadata as any)?.workspaceMode === 'SEAT_PASS' ? '/ seat / day' : (Number((list.metadata as any)?.hourlyRate) === 0 && Number((list.metadata as any)?.fullDayRate || 0) > 0) ? '/ day' : '/ hr'))
                                : isStudio
                                  ? (((list.priceUnit && list.priceUnit !== 'monthly rent (all inclusive)') ? list.priceUnit : (list.metadata as any)?.priceUnit && (list.metadata as any)?.priceUnit !== 'monthly rent (all inclusive)' ? (list.metadata as any).priceUnit : null) || '/ hr')
                                  : isPetGrooming
                                    ? (list.priceUnit && list.priceUnit !== 'monthly rent (all inclusive)' ? list.priceUnit : '/ session')
                                    : (list.priceUnit || (list.metadata as any)?.priceUnit || (isDarshanService ? '/ticket' : (category?.name?.toLowerCase().includes('theatre') || currentMerchant?.category?.toLowerCase().includes('theatre') || (list as any).theatreMeta) ? '/ seat' : (category?.name?.toLowerCase().includes('concert') || currentMerchant?.category?.toLowerCase().includes('concert') || (list as any).concertMeta) ? '/ pass' : (list as any).rentalMeta ? '/ day' : isTurfListing ? '/hr' : isHomeService ? '/visit' : '/night'))}
                            </span>
                          </span>
                          {(list.discountPercentage || (list.metadata as any)?.discountPercentage) ? (
                            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-rose-500/90 text-white backdrop-blur-md border border-white/20">
                              -{list.discountPercentage || (list.metadata as any)?.discountPercentage}%
                            </span>
                          ) : null}
                        </div>
                      ) : (list as any).eventMeta ? (
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ff6325] shadow-sm"
                          style={{ color: '#ffffff' }}
                        >
                          From ₹{Number((list as any).basePrice ?? list.price ?? 0).toLocaleString('en-IN')} / pass
                        </span>
                      ) : (list as any).workshopMeta ? (
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ff6325] shadow-sm"
                          style={{ color: '#ffffff' }}
                        >
                          From ₹{Number((list as any).basePrice ?? list.price ?? 0).toLocaleString('en-IN')} / seat
                        </span>
                      ) : (list as any).gamingMeta ? (
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ff6325] shadow-sm"
                          style={{ color: '#ffffff' }}
                        >
                          From ₹{Number((list as any).basePrice ?? list.price ?? 0).toLocaleString('en-IN')} / hr
                        </span>
                      ) : (list as any).exhibitionMeta ? (
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ff6325] shadow-sm"
                          style={{ color: '#ffffff' }}
                        >
                          From ₹{Number((list as any).basePrice ?? list.price ?? 0).toLocaleString('en-IN')} / ticket
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur-md"
                          style={{ color: '#ffffff' }}
                        >
                          Custom Pricing
                        </span>
                      )}
                      {(list.securityDeposit || (list.metadata as any)?.securityDeposit) ? (
                        <span className="text-[9px] font-bold text-amber-200 drop-shadow-md backdrop-blur-xs px-1 rounded bg-black/40 w-fit">
                          Deposit: ₹{Number(list.securityDeposit || (list.metadata as any)?.securityDeposit).toLocaleString('en-IN')}
                        </span>
                      ) : null}
                    </div>

                    <button
                      onClick={(e) => handleDeleteListing(e, list.id)}
                      className="h-7 w-7 rounded-full bg-black/60 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer shadow-md"
                      style={{ color: '#ffffff' }}
                      title="Delete Listing"
                    >
                      <Trash2 size={12} style={{ color: '#ffffff', stroke: '#ffffff' }} />
                    </button>
                  </div>

                  {/* Bottom Listing Name on Cover */}
                  <div className="absolute bottom-2.5 left-3 right-3 z-10">
                    <h3
                      className="text-base font-black capitalize truncate tracking-wide drop-shadow-md"
                      style={{ color: '#ffffff' }}
                    >
                      {list.name}
                    </h3>
                    <p
                      className="text-[11px] font-semibold drop-shadow"
                      style={{ color: 'rgba(255, 255, 255, 0.85)' }}
                    >
                      {displayName}
                    </p>
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3 bg-white dark:bg-[#0f1624]">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium line-clamp-2">
                      {list.description || 'Configured bookable listing unit with active pricing, timing and amenities.'}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {isStudio ? (
                        <>
                          <span className="px-2 py-0.5 bg-[#0a3161]/10 text-[#0a3161] dark:text-sky-400 text-[10px] font-bold rounded">
                            {({
                              AUDIO_PODCAST: 'Audio Podcast',
                              VIDEO_PODCAST: 'Video Podcast',
                              RECORDING_BOOTH: 'Recording Booth',
                              MIXING_SUITE: 'Mixing Suite',
                              DANCE: 'Dance Floor',
                              MULTIPURPOSE: 'Multipurpose',
                              PHOTOGRAPHY: 'Photography',
                            } as Record<string, string>)[(list.metadata as any)?.studioType || ''] || ((list.metadata as any)?.studioType === 'CUSTOM' ? ((list.metadata as any)?.customStudioType || 'Podcast Room') : (displayName.toLowerCase().includes('podcast') ? 'Podcast Room' : 'Photography'))}
                          </span>
                          {(list.metadata as any)?.minHours && (
                            <span className="px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold rounded">
                              Min {(list.metadata as any).minHours}h
                            </span>
                          )}
                          {(list.metadata as any)?.floorSize && (
                            <span className="px-2 py-0.5 bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 text-[10px] font-bold rounded">
                              {(list.metadata as any).floorSize}
                            </span>
                          )}
                          {(list.metadata as any)?.maxCapacity && (
                            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold rounded">
                              Max {(list.metadata as any).maxCapacity} {displayName.toLowerCase().includes('podcast') ? 'Speakers' : 'Crew'}
                            </span>
                          )}
                          {Number((list.metadata as any)?.halfDayRate || 0) > 0 && (
                            <span className="px-2 py-0.5 bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[10px] font-bold rounded">
                              Half Day ₹{Number((list.metadata as any).halfDayRate).toLocaleString()}
                            </span>
                          )}
                          {Number((list.metadata as any)?.fullDayRate || 0) > 0 && (
                            <span className="px-2 py-0.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 text-[10px] font-bold rounded">
                              Full Day ₹{Number((list.metadata as any).fullDayRate).toLocaleString()}
                            </span>
                          )}
                          {Number((list.metadata as any)?.perPhotoRate || 0) > 0 && (
                            <span className="px-2 py-0.5 bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[10px] font-bold rounded">
                              ₹{(list.metadata as any).perPhotoRate}/photo
                            </span>
                          )}
                          {Number((list.metadata as any)?.unlimitedPhotoPrice || 0) > 0 && (
                            <span className="px-2 py-0.5 bg-[#ff6325]/10 text-[#ff6325] text-[10px] font-bold rounded">
                              Unlimited Photos ₹{Number((list.metadata as any).unlimitedPhotoPrice).toLocaleString()}
                            </span>
                          )}
                        </>
                      ) : isWorkspace ? (
                        <>
                          <span className="px-2 py-0.5 bg-[#0a3161]/10 text-[#0a3161] dark:text-sky-400 text-[10px] font-bold rounded">
                            {({
                              HOT_DESK: 'Hot Desk',
                              DEDICATED_DESK: 'Dedicated Desk',
                              PRIVATE_CABIN: 'Private Cabin',
                              MEETING_ROOM: 'Meeting Room',
                              CONFERENCE_HALL: 'Conference Hall',
                              TRAINING_ROOM: 'Training Room',
                            } as Record<string, string>)[(list.metadata as any)?.workspaceType || 'HOT_DESK'] || ((list.metadata as any)?.workspaceType !== 'CUSTOM' ? (list.metadata as any)?.workspaceType : (list.metadata as any)?.customWorkspaceType) || 'Workspace'}
                          </span>
                          <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold rounded">
                            {((list.metadata as any)?.workspaceMode || 'SEAT_PASS') === 'SEAT_PASS'
                              ? `${(list.metadata as any)?.maxCapacity || 25} Seats / Day`
                              : `Max ${(list.metadata as any)?.maxCapacity || 10} Seats`}
                          </span>
                          {Number((list.metadata as any)?.halfDayRate || 0) > 0 && (
                            <span className="px-2 py-0.5 bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[10px] font-bold rounded">
                              Half-Day ₹{Number((list.metadata as any).halfDayRate).toLocaleString()}
                            </span>
                          )}
                          {Number((list.metadata as any)?.fullDayRate || 0) > 0 && (
                            <span className="px-2 py-0.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 text-[10px] font-bold rounded">
                              Full-Day ₹{Number((list.metadata as any).fullDayRate).toLocaleString()}
                            </span>
                          )}
                          {Number((list.metadata as any)?.weeklyRate || 0) > 0 && (
                            <span className="px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold rounded">
                              Weekly ₹{Number((list.metadata as any).weeklyRate).toLocaleString()}
                            </span>
                          )}
                          {Number((list.metadata as any)?.monthlyRate || 0) > 0 && (
                            <span className="px-2 py-0.5 bg-[#ff6325]/10 text-[#ff6325] text-[10px] font-bold rounded">
                              Monthly ₹{Number((list.metadata as any).monthlyRate).toLocaleString()}
                            </span>
                          )}
                        </>
                      ) : isPetGrooming ? (
                        <>
                          <span className="px-2 py-0.5 bg-teal-500/10 text-teal-700 dark:text-teal-300 text-[10px] font-bold rounded">
                            {(list.metadata as any)?.petType === 'DOG' ? '🐶 Dogs Only' : (list.metadata as any)?.petType === 'CAT' ? '🐱 Cats Only' : '🐾 Dogs & Cats'}
                          </span>
                          <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold rounded">
                            {(list.metadata as any)?.visitMode === 'HOME_VISIT' ? '🏠 Home Visit' : (list.metadata as any)?.visitMode === 'BOTH' ? 'Salon & Home' : '🏥 In-Salon'}
                          </span>
                          <span className="px-2 py-0.5 bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 text-[10px] font-bold rounded">
                            ⏱️ {Number(list.duration || (list.metadata as any)?.sessionDuration || 60)} mins
                          </span>
                          {(Number((list.metadata as any)?.mediumFee || 0) > 0 || Number((list.metadata as any)?.largeFee || 0) > 0) && (
                            <span className="px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold rounded">
                              Size Tiers Active
                            </span>
                          )}
                          {(list.metadata as any)?.vaccinationRequired !== false && (
                            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold rounded">
                              Rabies Check
                            </span>
                          )}
                        </>
                      ) : isHomeService ? (
                        <>
                          {(list.metadata as any)?.priceType === 'STARTING_FROM' && (
                            <span className="px-2 py-0.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold rounded">Starting From</span>
                          )}
                          {(list.metadata as any)?.priceType === 'CUSTOM_QUOTE' && (
                            <span className="px-2 py-0.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 text-[10px] font-bold rounded">Custom Quote</span>
                          )}
                          {(list.metadata as any)?.serviceGuarantee && (list.metadata as any)?.serviceGuarantee !== 'NONE' && (
                            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold rounded">
                              {(list.metadata as any).serviceGuarantee === '7_DAY_REVISIT' ? '7-Day Revisit' : (list.metadata as any).serviceGuarantee === '30_DAY_LABOR' ? '30-Day Labor' : ((list.metadata as any).customGuarantee || 'Warranty')}
                            </span>
                          )}
                          {(list.metadata as any)?.expressAvailable && (
                            <span className="px-2 py-0.5 bg-[#ff6325]/10 text-[#ff6325] text-[10px] font-bold rounded">
                              ⚡ 90-Min Express (+₹{(list.metadata as any).expressFee || 149})
                            </span>
                          )}
                          {(list.metadata as any)?.materials === 'INCLUDED' && (
                            <span className="px-2 py-0.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-bold rounded">Materials Included</span>
                          )}
                          {(list.metadata as any)?.materials === 'CHARGED_SEPARATELY' && (
                            <span className="px-2 py-0.5 bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 text-[10px] font-bold rounded">Spares Extra</span>
                          )}
                        </>
                      ) : (list as any).cabMeta ? (
                        <>
                          <span className="px-2 py-0.5 bg-slate-900 text-white text-[10px] font-bold rounded">
                            {(list as any).cabMeta.cabTier || 'Sedan'}
                          </span>
                          <span className="px-2 py-0.5 bg-sky-500/10 text-sky-700 text-[10px] font-bold rounded">
                            {(list as any).cabMeta.seats || 4} Seats • {(list as any).cabMeta.acEnabled ? 'AC' : 'Non-AC'}
                          </span>
                          <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-700 text-[10px] font-bold rounded">
                            {(list as any).cabMeta.fleetCount || 1} Cabs Ready
                          </span>
                        </>
                      ) : (list as any).rentalMeta ? (
                        <>
                          {Number((list as any).rentalMeta.stockUnits) > 0 && (
                            <span className="px-2 py-0.5 bg-slate-900 text-white text-[10px] font-bold rounded">
                              {(list as any).rentalMeta.stockUnits} In Stock
                            </span>
                          )}
                          {Number((list as any).rentalMeta.securityDeposit) >= 0 && (
                            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold rounded">
                              Deposit ₹{Number((list as any).rentalMeta.securityDeposit).toLocaleString('en-IN')}
                            </span>
                          )}
                          {(list as any).rentalMeta.billingMode === 'hourly_and_daily' && Number((list as any).rentalMeta.hourlyRate) > 0 && (
                            <span className="px-2 py-0.5 bg-[#ff6325]/10 text-[#ff6325] text-[10px] font-bold rounded">
                              ₹{(list as any).rentalMeta.hourlyRate}/hr
                            </span>
                          )}
                          {(list as any).rentalMeta.engineCc && ((list as any).rentalMeta.rentalKind === 'sports-bike' || (list as any).rentalMeta.rentalKind === 'bike-rental' || (list as any).rentalMeta.rentalKind === 'vehicle') && (
                            <span className="px-2 py-0.5 bg-sky-500/10 text-sky-700 text-[10px] font-bold rounded">
                              {(list as any).rentalMeta.bikeType ? `${(list as any).rentalMeta.bikeType} • ` : ''}{(list as any).rentalMeta.engineCc} • {(list as any).rentalMeta.kmLimitPerDay ?? 150} km/day
                            </span>
                          )}
                          {(list as any).rentalMeta.rentalKind === 'car-rental' && (
                            <span className="px-2 py-0.5 bg-sky-500/10 text-sky-700 text-[10px] font-bold rounded">
                              {(list as any).rentalMeta.transmission || 'Automatic'} • {(list as any).rentalMeta.fuelType || 'Petrol'} • {(list as any).rentalMeta.seatingCapacity || '5-Seater'}
                            </span>
                          )}
                          {(list as any).rentalMeta.cycleType && (list as any).rentalMeta.rentalKind === 'cycle' && (
                            <span className="px-2 py-0.5 bg-sky-500/10 text-sky-700 text-[10px] font-bold rounded">
                              {(list as any).rentalMeta.cycleType} • {(list as any).rentalMeta.gearCount || '21-Speed'}
                            </span>
                          )}
                          {(list as any).rentalMeta.cameraMount && (list as any).rentalMeta.rentalKind === 'camera' && (
                            <span className="px-2 py-0.5 bg-sky-500/10 text-sky-700 text-[10px] font-bold rounded">
                              {(list as any).rentalMeta.cameraMount}
                            </span>
                          )}
                          {(list as any).rentalMeta.audioWattage && (list as any).rentalMeta.rentalKind === 'sound-system' && (
                            <span className="px-2 py-0.5 bg-sky-500/10 text-sky-700 text-[10px] font-bold rounded">
                              {(list as any).rentalMeta.audioWattage}
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          {list.isTimingEnabled && <span className="px-2 py-0.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-bold rounded">Timing</span>}
                          {list.isAddonsEnabled && <span className="px-2 py-0.5 bg-[#ff6325]/10 text-[#ff6325] text-[10px] font-bold rounded">Add-ons</span>}
                          {list.isRulesEnabled && <span className="px-2 py-0.5 bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 text-[10px] font-bold rounded">Rules</span>}
                          {list.isOffersEnabled && <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold rounded">Offers</span>}
                        </>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs">
                    {/* Hourly Slots for Sports/Arenas/Courts */}
                    {isTurfListing ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/workspace/my-services/${serviceId}/listing/${list.id}/slots`);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow-xs border bg-orange-500 hover:bg-orange-600 text-white border-orange-600 dark:bg-[#ff6325] dark:hover:bg-[#e04e13]"
                        title="Manage Hourly Slot Timings & Pricing"
                      >
                        <Calendar size={13} className="shrink-0" />
                        <span className="whitespace-nowrap">Manage Slots</span>
                      </button>
                    ) : (isWorkspace || isStudio || isDoctorClinic || isPetGrooming) ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSlotTargetListingId(list.id);
                          loadScheduleForTarget(list.id);
                          setManageSlotsOpen(true);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer bg-[#0a3161] hover:bg-[#ff6325] text-white shadow-xs"
                        style={{ color: '#ffffff' }}
                        title="Configure slots & timings for this unit"
                      >
                        <Calendar size={12} color="#ffffff" style={{ color: '#ffffff', stroke: '#ffffff' }} className="shrink-0" />
                        <span>Slots</span>
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Available
                      </span>
                    )}

                    <span className="font-bold text-slate-500 dark:text-slate-400 group-hover:text-[#ff6325] transition-colors text-xs flex items-center gap-1 ml-auto">
                      {isHomeService ? 'Edit Service' : isStudio ? 'Edit Floor' : isWorkspace ? 'Edit Space' : isRentalListing ? 'Edit Gear' : 'Edit Unit'} &rarr;
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {listings.length === 0 && (
            <div className="col-span-full py-16 px-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] flex flex-col items-center justify-center text-center">
              <div className="h-12 w-12 bg-white dark:bg-[#162033] rounded-2xl flex items-center justify-center mb-3 text-[#ff6325] shadow-sm border border-slate-200 dark:border-white/10">
                <ImageIcon size={24} />
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white mb-1">{isHomeService ? 'No Services Yet' : isStudio ? 'No Studio Floors Yet' : isWorkspace ? 'No Workspaces or Rooms Yet' : /event[\s-]?organizer|event[\s-]?planner/i.test(displayName || category.category || '') ? 'No Event Packages Yet' : 'No Batches Yet'}</h3>
              <p className="text-slate-400 max-w-sm text-xs mb-4">
                Click below to add the first {isHomeService ? 'service' : isStudio ? 'studio floor' : isWorkspace ? 'desk pass or meeting room' : 'daily batch'} for <strong className="text-slate-700 dark:text-white capitalize">{displayName}</strong>.
              </p>
              <button
                onClick={() => {
                  if (isHomeService) {
                    setEditingTreatment({
                      id: `svc-${Date.now()}`,
                      name: '',
                      price: 499,
                      active: true,
                      duration: 45,
                      salonCategory: 'NONE',
                      genderTarget: 'ALL',
                      serviceMode: 'DOORSTEP',
                      priceType: 'FIXED',
                      materials: 'CHARGED_SEPARATELY',
                      serviceGuarantee: 'NONE',
                      whatsIncluded: '',
                      description: ''
                    } as any);
                  } else {
                    router.push(`/workspace/my-services/${serviceId}/listing/new`);
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#ff6325] to-[#e04e13] hover:brightness-110 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
              >
                {isHomeService ? '+ Add First Service' : isStudio ? '+ Add First Floor' : isWorkspace ? '+ Add First Space / Room' : /event[\s-]?organizer|event[\s-]?planner/i.test(displayName || category.category || '') ? '+ Add First Package' : '+ Add First Batch'}
              </button>
            </div>
          )}
        </div>
      </div>
      )}

      {/* 3B. TAB C: COACHES & TRAINERS */}
      {activeTab === 'TRAINERS' && (
        <div className="space-y-4">
          {trainers.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-[#0f1624] border border-dashed border-slate-200 dark:border-white/10 text-center text-xs text-slate-500">
              No trainers added yet. Click &quot;+ Add Trainer&quot; above so customers can select them!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {trainers.map((tr: any) => (
                <div
                  key={tr.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#0f1624] border border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-black shrink-0 border border-slate-200 dark:border-white/10">
                      {(tr.name || 'TR').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">{tr.name}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {tr.title} • {tr.experienceYears}y exp{tr.certs ? ` • ${tr.certs}` : ''}{Number(tr.price) > 0 ? ` • ₹${tr.price}/${tr.priceUnit === 'month' ? 'month' : 'session'}` : ' • Included'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveTrainers(trainers.filter((t: any) => t.id !== tr.id))}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer shrink-0"
                    title="Delete Trainer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
          {trainerModalOpen && (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0f1624] border border-slate-200 dark:border-white/10 p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">Add Coach / Trainer</h3>
                  <button
                    type="button"
                    onClick={() => setTrainerModalOpen(false)}
                    className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="Trainer Name (e.g. Vikram Sethi)"
                    value={newTrainer.name}
                    onChange={(e) => setNewTrainer({ ...newTrainer, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                  <input
                    type="text"
                    placeholder="Role / Specialty (e.g. Strength Coach)"
                    value={newTrainer.title}
                    onChange={(e) => setNewTrainer({ ...newTrainer, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      min={1}
                      placeholder="Experience (Years)"
                      value={newTrainer.experienceYears || ''}
                      onChange={(e) => setNewTrainer({ ...newTrainer, experienceYears: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    />
                    <input
                      type="text"
                      placeholder="Certifications (e.g. ACE)"
                      value={newTrainer.certs}
                      onChange={(e) => setNewTrainer({ ...newTrainer, certs: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      min={0}
                      placeholder="Fee (₹, 0 = Included)"
                      value={newTrainer.price || ''}
                      onChange={(e) => setNewTrainer({ ...newTrainer, price: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    />
                    <select
                      value={newTrainer.priceUnit}
                      onChange={(e) => setNewTrainer({ ...newTrainer, priceUnit: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    >
                      <option value="session">Per Session</option>
                      <option value="month">Per Month</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setTrainerModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newTrainer.name.trim()) return;
                      const created = {
                        id: `trn-${Date.now()}`,
                        name: newTrainer.name.trim(),
                        title: newTrainer.title.trim() || 'Certified Trainer',
                        experienceYears: Number(newTrainer.experienceYears) || 1,
                        certs: newTrainer.certs.trim() || 'Certified',
                        price: Number(newTrainer.price) || 0,
                        priceUnit: newTrainer.priceUnit || 'session',
                        avatar: ''
                      };
                      handleSaveTrainers([...trainers, created]);
                      setTrainerModalOpen(false);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#ff6325] text-white text-xs font-black hover:bg-[#e5531a] transition-colors cursor-pointer"
                  >
                    Save Trainer
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. TAB B: MEMBERSHIPS & PASSES GRID (SERVICE LEVEL) */}
      {activeTab === 'PASSES' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                All-Access Studio Memberships & Passes
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                These passes grant access across all daily batches. Customers can purchase these passes directly in your studio app.
              </p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {passes.map((pass: any, pIdx: number) => (
              <div
                key={pass.id || pIdx}
                className="p-5 rounded-2xl bg-white dark:bg-[#0f1624] border border-slate-200/90 dark:border-white/10 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
                      {pass.sessions}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = passes.filter((_, idx) => idx !== pIdx);
                        handleSavePasses(updated);
                      }}
                      className="text-slate-400 hover:text-red-500 text-xs font-bold transition-colors cursor-pointer"
                    >
                      ✕ Remove
                    </button>
                  </div>

                  <h4 className="text-base font-black text-slate-900 dark:text-white">
                    {pass.name}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {pass.validity}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
                  <div>
                    <span className="text-lg font-black text-[#ff6325] block">
                      ₹{Number(pass.price).toLocaleString()}
                    </span>
                    {pass.originalPrice && (
                      <span className="text-xs text-slate-400 line-through">
                        ₹{Number(pass.originalPrice).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNewPass(pass);
                      if (isDarshanService) setDarshanFormOpen(true); else setEditingPassModal(true);
                    }}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    Edit Pass
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}



      {/* MODAL: ADD / EDIT PASS */}
      {editingPassModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0f1624] w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {newPass.id && passes.some((p: any) => p.id === newPass.id) ? 'Edit Membership Pass' : 'New Membership Pass'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingPassModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Pass Name *
                </label>
                <input
                  type="text"
                  value={newPass.name}
                  onChange={(e) => setNewPass({ ...newPass, name: e.target.value })}
                  placeholder="e.g. 3-Month Unlimited Sadhana Pass"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    value={newPass.price || ''}
                    onChange={(e) => setNewPass({ ...newPass, price: Number(e.target.value) || 0 })}
                    placeholder="e.g. 7999"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    MRP / Orig Price (₹)
                  </label>
                  <input
                    type="number"
                    value={newPass.originalPrice || ''}
                    onChange={(e) => setNewPass({ ...newPass, originalPrice: Number(e.target.value) || undefined })}
                    placeholder="e.g. 9999"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Sessions Count
                  </label>
                  <input
                    type="text"
                    value={newPass.sessions}
                    onChange={(e) => setNewPass({ ...newPass, sessions: e.target.value })}
                    placeholder="e.g. Unlimited or 10 Classes"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Validity
                  </label>
                  <input
                    type="text"
                    value={newPass.validity}
                    onChange={(e) => setNewPass({ ...newPass, validity: e.target.value })}
                    placeholder="e.g. 90 Days Validity"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditingPassModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!newPass.name.trim()) return alert('Please enter a pass name');
                  let updated;
                  if (passes.some((p: any) => p.id === newPass.id)) {
                    updated = passes.map((p: any) => p.id === newPass.id ? newPass : p);
                  } else {
                    updated = [...passes, { ...newPass, id: `pass-${Date.now()}` }];
                  }
                  handleSavePasses(updated);
                  setEditingPassModal(false);
                }}
                className="px-5 py-2 rounded-xl text-xs font-black bg-[#ff6325] text-white hover:bg-[#e04e13]"
              >
                Save Pass
              </button>
            </div>
          </div>
        </div>
      )}



      {/* Quick Edit Salon & Spa Treatment Modal */}
      {editingTreatment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className={`bg-white dark:bg-[#0f1624] w-full ${(isHomeService || isStudio || isWorkspace) ? 'max-w-xl' : 'max-w-lg'} rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 flex flex-col max-h-[90vh] gap-4`}>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3 shrink-0">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {isDoctorClinic ? 'Doctor / Consultation Details' : isHomeService ? `${displayName} Details` : isStudio ? `${displayName} Floor Details` : isWorkspace ? `${displayName} Space / Room Details` : 'Edit Salon / Spa Service'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTreatment(null)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto pr-1 flex-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">{isDoctorClinic ? 'Doctor Name' : isHomeService ? 'Service Title' : isStudio ? 'Studio / Floor Name' : isWorkspace ? 'Space / Room Name' : 'Treatment Name'}</label>
                <input
                  type="text"
                  placeholder={isDoctorClinic ? 'e.g. Dr. Rajesh Kumar (Senior Consultant)' : isHomeService ? (displayName.toLowerCase().includes('plumb') ? 'e.g. Tap Leak Repair / Drain Unclogging' : displayName.toLowerCase().includes('clean') ? 'e.g. 2BHK Deep Cleaning / Kitchen Degreasing' : displayName.toLowerCase().includes('tech') ? 'e.g. AC Gas Refill / RO Filter Service' : 'e.g. MCB & Wiring Check / Fan Installation') : isStudio ? 'e.g. Cyclorama Floor A / Podcast Booth 1' : isWorkspace ? 'e.g. Open Hot Desk Pass / 10-Seater Boardroom' : 'e.g. Haircut & Styling'}
                  value={editingTreatment.name}
                  onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                />
              </div>

              <div className={`grid grid-cols-1 ${(isDoctorClinic || isHomeService || isStudio || isWorkspace) ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-3`}>
                {isStudio ? (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Studio Type</label>
                      <select
                        value={(editingTreatment as any).studioType || 'PHOTOGRAPHY'}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, studioType: e.target.value } as any) : null)}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      >
                        <option value="PHOTOGRAPHY">Photography Floor</option>
                        <option value="DANCE">Dance / Rehearsal Floor</option>
                        <option value="PODCAST">Podcast / Audio Room</option>
                        <option value="MULTIPURPOSE">Multipurpose Creative Floor</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Min Booking Hours</label>
                      <select
                        value={(editingTreatment as any).minHours || 2}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, minHours: Number(e.target.value) } as any) : null)}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      >
                        <option value={1}>1 Hour Minimum</option>
                        <option value={2}>2 Hours Minimum</option>
                        <option value={3}>3 Hours Minimum</option>
                        <option value={4}>4 Hours (Half-Day)</option>
                      </select>
                    </div>
                  </>
                ) : isWorkspace ? (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Space / Room Type</label>
                      <select
                        value={(editingTreatment as any).workspaceType || 'HOT_DESK'}
                        onChange={(e) => {
                          const wt = e.target.value;
                          const autoMode = (wt === 'HOT_DESK' || wt === 'DEDICATED_DESK') ? 'SEAT_PASS' : 'ROOM_LEASE';
                          setEditingTreatment(prev => prev ? ({ ...prev, workspaceType: wt, workspaceMode: autoMode } as any) : null);
                        }}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      >
                        <option value="HOT_DESK">Hot Desk (Day Pass)</option>
                        <option value="DEDICATED_DESK">Dedicated / Quiet Desk</option>
                        <option value="PRIVATE_CABIN">Private Day Cabin</option>
                        <option value="MEETING_ROOM">Meeting Room / Boardroom</option>
                        <option value="CONFERENCE_HALL">Conference Hall</option>
                        <option value="TRAINING_ROOM">Training / Classroom</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Booking Model</label>
                      <select
                        value={(editingTreatment as any).workspaceMode || 'SEAT_PASS'}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, workspaceMode: e.target.value } as any) : null)}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      >
                        <option value="SEAT_PASS">Seat / Day Pass (Daily Inventory)</option>
                        <option value="ROOM_LEASE">Exclusive Room Lease (Hourly / Day)</option>
                      </select>
                    </div>
                  </>
                ) : isHomeService ? (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Price Type</label>
                      <select
                        value={(editingTreatment as any).priceType || 'FIXED'}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, priceType: e.target.value } as any) : null)}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      >
                        <option value="FIXED">Fixed Price</option>
                        <option value="STARTING_FROM">Starting From ₹</option>
                        <option value="CUSTOM_QUOTE">Custom Quote (Inspect First)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Materials / Spares</label>
                      <select
                        value={(editingTreatment as any).materials || 'CHARGED_SEPARATELY'}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, materials: e.target.value } as any) : null)}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      >
                        <option value="INCLUDED">Included in Price</option>
                        <option value="CHARGED_SEPARATELY">Charged Separately (Actuals)</option>
                        <option value="CUSTOMER_PROVIDES">Customer to Provide</option>
                      </select>
                    </div>
                  </>
                ) : (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">{isDoctorClinic ? 'Specialization' : 'Filter'}</label>
                  {isDoctorClinic ? (
                    <input
                      type="text"
                      placeholder="e.g. Cardiologist, Dentist"
                      value={editingTreatment.salonCategory}
                      onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, salonCategory: e.target.value }) : null)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    />
                  ) : (
                    <select
                      value={editingTreatment.salonCategory}
                      onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, salonCategory: e.target.value }) : null)}
                      className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    >
                      <option value="HAIR">Hair & Styling</option>
                      <option value="BEARD">Beard Grooming</option>
                      <option value="SKIN_FACIAL">Facials & Skin</option>
                      <option value="MASSAGE_SPA">Massage & Spa</option>
                      <option value="PACKAGE">Packages</option>
                    </select>
                  )}
                </div>
                )}
                {!isDoctorClinic && !isHomeService && !isStudio && !isWorkspace && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Gender</label>
                  <select
                    value={editingTreatment.genderTarget}
                    onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, genderTarget: e.target.value }) : null)}
                    className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  >
                    <option value="UNISEX">All (Unisex)</option>
                    <option value="WOMEN">Women</option>
                    <option value="MEN">Men</option>
                  </select>
                </div>
                )}
                {!isHomeService && !isStudio && !isWorkspace && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">{isDoctorClinic ? 'Consultation Mode' : 'Service Mode'}</label>
                  <select
                    value={editingTreatment.serviceMode}
                    onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, serviceMode: e.target.value }) : null)}
                    className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  >
                    {isDoctorClinic ? (
                      <>
                        <option value="BOTH">In-Clinic & Video</option>
                        <option value="IN_SALON">In-Clinic Only</option>
                        <option value="DOORSTEP">Video Consult Only</option>
                      </>
                    ) : (
                      <>
                        <option value="BOTH">In-Salon & Doorstep</option>
                        <option value="IN_SALON">In-Salon Only</option>
                        <option value="DOORSTEP">Doorstep Only</option>
                      </>
                    )}
                  </select>
                </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(isStudio || isWorkspace) ? (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">{isWorkspace ? 'Zone / Size' : 'Floor Size (Sq.ft)'}</label>
                      <input
                        type="text"
                        placeholder={isWorkspace ? 'e.g. 3rd Floor • 800 sq.ft' : 'e.g. 1200 sq.ft'}
                        value={(editingTreatment as any).floorSize || ''}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, floorSize: e.target.value } as any) : null)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">{isWorkspace ? ((editingTreatment as any).workspaceMode === 'SEAT_PASS' ? 'Total Seats / Day' : 'Max Seating Capacity') : 'Max Crew / Dancers'}</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="e.g. 10"
                        value={(editingTreatment as any).maxCapacity || ''}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9]/g, '');
                          setEditingTreatment(prev => prev ? ({ ...prev, maxCapacity: val ? Number(val) : 0 } as any) : null);
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    </div>
                  </>
                ) : (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Duration (Mins)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="e.g. 20"
                    value={editingTreatment.duration || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9]/g, '');
                      setEditingTreatment(prev => prev ? ({ ...prev, duration: val ? Number(val) : 0 }) : null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                </div>
                )}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    {isDoctorClinic ? 'Consultation Fee (₹)' : isStudio ? 'Hourly Rate (₹/hr)' : isWorkspace ? ((editingTreatment as any).workspaceMode === 'SEAT_PASS' ? 'Day Pass Price / Seat (₹)' : 'Hourly Rate (₹/hr)') : 'Price (₹)'}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="e.g. 500"
                    value={editingTreatment.price || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9]/g, '');
                      setEditingTreatment(prev => prev ? ({ ...prev, price: val ? Number(val) : 0 }) : null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                </div>
                {isStudio && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Cleaning / Setup Fee (₹ Optional)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="e.g. 0 or 300"
                      value={(editingTreatment as any).cleaningFee ?? ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9]/g, '');
                        setEditingTreatment(prev => prev ? ({ ...prev, cleaningFee: val ? Number(val) : 0 } as any) : null);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    />
                  </div>
                )}
              </div>

              {isWorkspace && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] space-y-3">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                      Workspace Package &amp; Layout Options
                    </span>
                    {(editingTreatment as any).workspaceMode === 'SEAT_PASS' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Monthly Flexi Pass (₹ Optional)</label>
                          <input
                            type="number"
                            min={0}
                            placeholder="e.g. 6999"
                            value={(editingTreatment as any).monthlyRate || ''}
                            onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, monthlyRate: Math.max(0, Number(e.target.value) || 0) } as any) : null)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Access Hours Note</label>
                          <input
                            type="text"
                            placeholder="e.g. 09:00 AM – 08:00 PM • Mon-Sat"
                            value={(editingTreatment as any).layouts || ''}
                            onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, layouts: e.target.value } as any) : null)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Min Hours</label>
                          <select
                            value={(editingTreatment as any).minHours || 1}
                            onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, minHours: Number(e.target.value) } as any) : null)}
                            className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          >
                            <option value={1}>1 Hour</option>
                            <option value={2}>2 Hours</option>
                            <option value={4}>4 Hours</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Half-Day (₹ / 4h)</label>
                          <input
                            type="number"
                            min={0}
                            placeholder="e.g. 3200"
                            value={(editingTreatment as any).halfDayRate || ''}
                            onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, halfDayRate: Math.max(0, Number(e.target.value) || 0) } as any) : null)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Full-Day (₹ / 8h)</label>
                          <input
                            type="number"
                            min={0}
                            placeholder="e.g. 5800"
                            value={(editingTreatment as any).fullDayRate || ''}
                            onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, fullDayRate: Math.max(0, Number(e.target.value) || 0) } as any) : null)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Layouts (Comma)</label>
                          <input
                            type="text"
                            placeholder="Boardroom, Theatre"
                            value={(editingTreatment as any).layouts || ''}
                            onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, layouts: e.target.value } as any) : null)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Included Amenities &amp; AV Tech</label>
                      <textarea
                        rows={2}
                        placeholder="e.g. 1 Gbps Wi-Fi, 4K TV / Projector, Whiteboard, Unlimited Tea & Coffee"
                        value={(editingTreatment as any).includedGear || ''}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, includedGear: e.target.value } as any) : null)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Workspace Rules &amp; Check-in Policy</label>
                      <textarea
                        rows={2}
                        placeholder="e.g. Valid Govt ID at reception, silent zone in hot desk area"
                        value={(editingTreatment as any).studioRules || ''}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, studioRules: e.target.value } as any) : null)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {isStudio && (
                <div className="space-y-3">
                  {/* Optional Full-Day, Photo Packages & Extra Dancer Tiered Pricing */}
                  <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Optional Package &amp; Tiered Pricing
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">Leave 0 / blank if Hourly only</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Full-Day / Workshop (₹ / 8h)</label>
                        <input
                          type="number"
                          min={0}
                          placeholder="e.g. 7500"
                          value={(editingTreatment as any).fullDayRate || ''}
                          onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, fullDayRate: Math.max(0, Number(e.target.value) || 0) } as any) : null)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                        />
                      </div>

                      {((editingTreatment as any).studioType === 'DANCE' || (editingTreatment as any).studioType === 'MULTIPURPOSE') && (
                        <>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Base Dancers Included</label>
                            <input
                              type="number"
                              min={0}
                              placeholder="e.g. 6"
                              value={(editingTreatment as any).baseIncludedCrew || ''}
                              onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, baseIncludedCrew: Math.max(0, Number(e.target.value) || 0) } as any) : null)}
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Extra Dancer Fee (₹/hr)</label>
                            <input
                              type="number"
                              min={0}
                              placeholder="e.g. 150"
                              value={(editingTreatment as any).extraCrewFeePerHr || ''}
                              onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, extraCrewFeePerHr: Math.max(0, Number(e.target.value) || 0) } as any) : null)}
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                            />
                          </div>
                        </>
                      )}
                    </div>

                    {((editingTreatment as any).studioType !== 'DANCE') && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 border-t border-slate-200/70 dark:border-white/10">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Per-Photo Rate (₹)</label>
                          <input
                            type="number"
                            min={0}
                            placeholder="e.g. 200"
                            value={(editingTreatment as any).perPhotoRate || ''}
                            onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, perPhotoRate: Math.max(0, Number(e.target.value) || 0) } as any) : null)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Min Photos</label>
                          <input
                            type="number"
                            min={1}
                            placeholder="e.g. 10"
                            value={(editingTreatment as any).minPhotos || ''}
                            onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, minPhotos: Math.max(1, Number(e.target.value) || 10) } as any) : null)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Unlimited Photos (₹)</label>
                          <input
                            type="number"
                            min={0}
                            placeholder="e.g. 5999"
                            value={(editingTreatment as any).unlimitedPhotoPrice || ''}
                            onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, unlimitedPhotoPrice: Math.max(0, Number(e.target.value) || 0) } as any) : null)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Pkg Duration (hrs)</label>
                          <input
                            type="number"
                            min={1}
                            placeholder="e.g. 2"
                            value={(editingTreatment as any).unlimitedPhotoHours || ''}
                            onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, unlimitedPhotoHours: Math.max(1, Number(e.target.value) || 2) } as any) : null)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Included Gear / Floor Features</label>
                      <textarea
                        rows={2}
                        placeholder={(editingTreatment as any).studioType === 'DANCE' ? 'e.g. Sprung wooden floor, full mirrors, Bluetooth PA sound, AC' : 'e.g. White cyclorama wall, 2x Godox strobes, C-stands, makeup room'}
                        value={(editingTreatment as any).includedGear || ''}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, includedGear: e.target.value } as any) : null)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Studio Rules (Footwear / Buffer)</label>
                      <textarea
                        rows={2}
                        placeholder={(editingTreatment as any).studioType === 'DANCE' ? 'e.g. Non-marking shoes or barefoot only, 10-min wrap-up buffer' : 'e.g. Shoe covers on cyc wall, no outside catering, overtime 1.5x'}
                        value={(editingTreatment as any).studioRules || ''}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, studioRules: e.target.value } as any) : null)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-black text-slate-800 dark:text-white uppercase tracking-wider block">
                          Optional Studio Add-ons
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          Add extra gear or crew passes (Flat, Per Hour, or Per Person)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingTreatment((prev: any) => prev ? ({
                          ...prev,
                          studioAddons: [...(Array.isArray(prev.studioAddons) ? prev.studioAddons : []), { name: '', price: 300, billingMode: 'FLAT', stockType: 'REUSABLE', maxStock: 5, currentStock: 5 }]
                        }) : null)}
                        className="px-3 py-1.5 rounded-xl bg-[#ff6325] hover:bg-[#e04e13] text-white text-[10px] font-black flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Plus size={12} /> Add Add-on
                      </button>
                    </div>
                    {Array.isArray((editingTreatment as any).studioAddons) && (editingTreatment as any).studioAddons.map((ad: any, idx: number) => (
                      <div key={idx} className="bg-white dark:bg-[#0f1624] p-2.5 rounded-xl border border-slate-200/70 dark:border-white/10 space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            placeholder={(editingTreatment as any).studioType === 'DANCE' ? 'e.g. DJ / PA Pro Sound Rig' : 'e.g. Godox Strobe Kit / Extra Crew'}
                            value={ad.name || ''}
                            onChange={(e) => setEditingTreatment((prev: any) => {
                              if (!prev) return null;
                              const next = [...(prev.studioAddons || [])];
                              next[idx] = { ...next[idx], name: e.target.value };
                              return { ...prev, studioAddons: next };
                            })}
                            className="sm:col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                          <select
                            value={ad.billingMode || 'FLAT'}
                            onChange={(e) => setEditingTreatment((prev: any) => {
                              if (!prev) return null;
                              const next = [...(prev.studioAddons || [])];
                              next[idx] = { ...next[idx], billingMode: e.target.value };
                              return { ...prev, studioAddons: next };
                            })}
                            className="sm:col-span-4 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          >
                            <option value="FLAT">Flat (Session)</option>
                            <option value="PER_HOUR">Per Hour</option>
                            <option value="PER_PERSON">Per Person</option>
                          </select>
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="₹"
                            value={ad.price ?? ''}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9]/g, '');
                              setEditingTreatment((prev: any) => {
                                if (!prev) return null;
                                const next = [...(prev.studioAddons || [])];
                                next[idx] = { ...next[idx], price: val ? Number(val) : 0 };
                                return { ...prev, studioAddons: next };
                              });
                            }}
                            className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                          <button
                            type="button"
                            onClick={() => setEditingTreatment((prev: any) => {
                              if (!prev) return null;
                              const next = (prev.studioAddons || []).filter((_: any, i: number) => i !== idx);
                              return { ...prev, studioAddons: next };
                            })}
                            className="sm:col-span-1 h-7 w-7 mx-auto rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                            title="Remove add-on"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>

                        {/* Stock Mode & Limited Qty Control (Matching Hotel Add-ons) */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/5 text-[10px]">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-400 uppercase">Stock:</span>
                            <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                              {([
                                { id: 'REUSABLE', label: '🔄 Reusable (Slot Lock)' },
                                { id: 'CONSUMABLE', label: '📦 Consumable (Stock)' },
                                { id: 'UNLIMITED', label: '♾️ Unlimited' },
                              ] as const).map((mode) => (
                                <button
                                  key={mode.id}
                                  type="button"
                                  onClick={() => setEditingTreatment((prev: any) => {
                                    if (!prev) return null;
                                    const next = [...(prev.studioAddons || [])];
                                    next[idx] = { ...next[idx], stockType: mode.id };
                                    return { ...prev, studioAddons: next };
                                  })}
                                  className={`px-2 py-0.5 rounded-md font-bold cursor-pointer ${
                                    (ad.stockType || 'REUSABLE') === mode.id
                                      ? 'bg-white dark:bg-[#162033] text-[#ff6325] shadow-2xs'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {mode.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          {(ad.stockType || 'REUSABLE') !== 'UNLIMITED' && (
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-400 uppercase">Max Qty:</span>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={ad.maxStock ?? 5}
                                onChange={(e) => {
                                  const val = e.target.value.replace(/[^0-9]/g, '');
                                  const num = val ? Number(val) : 0;
                                  setEditingTreatment((prev: any) => {
                                    if (!prev) return null;
                                    const next = [...(prev.studioAddons || [])];
                                    next[idx] = { ...next[idx], maxStock: num, currentStock: num };
                                    return { ...prev, studioAddons: next };
                                  });
                                }}
                                className="w-12 px-2 py-0.5 rounded-md border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-center font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                              />
                              {(ad.stockType || 'REUSABLE') === 'CONSUMABLE' && (
                                <button
                                  type="button"
                                  onClick={() => setEditingTreatment((prev: any) => {
                                    if (!prev) return null;
                                    const next = [...(prev.studioAddons || [])];
                                    next[idx] = { ...next[idx], currentStock: next[idx].maxStock ?? 5, refilledAt: Date.now() };
                                    return { ...prev, studioAddons: next };
                                  })}
                                  className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold hover:bg-emerald-500/25 cursor-pointer"
                                  title="Reset consumable stock back to Max Qty"
                                >
                                  🔄 Refill
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {isHomeService && (
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Service Guarantee (Optional)</label>
                    <select
                      value={(editingTreatment as any).serviceGuarantee || 'NONE'}
                      onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, serviceGuarantee: e.target.value } as any) : null)}
                      className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    >
                      <option value="NONE">None (No Guarantee)</option>
                      <option value="7_DAY_REVISIT">7-Day Free Revisit</option>
                      <option value="30_DAY_LABOR">30-Day Labor Warranty</option>
                      <option value="CUSTOM">Custom Policy</option>
                    </select>
                    {(editingTreatment as any).serviceGuarantee === 'CUSTOM' && (
                      <input
                        type="text"
                        placeholder="e.g. 15-Day Parts & Labor Warranty"
                        value={(editingTreatment as any).customGuarantee || ''}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, customGuarantee: e.target.value } as any) : null)}
                        className="mt-2 w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">What&apos;s Included</label>
                      <textarea
                        rows={2}
                        placeholder={displayName.toLowerCase().includes('plumb') ? 'e.g. Labor, leak inspection, washer replacement' : displayName.toLowerCase().includes('clean') ? 'e.g. Floor scrubbing, bathroom sanitization, dusting' : displayName.toLowerCase().includes('tech') ? 'e.g. Full diagnostics, filter cleaning, safety check' : 'e.g. Labor charges, fault diagnosis, basic fitting up to 2 points'}
                        value={(editingTreatment as any).whatsIncluded || ''}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, whatsIncluded: e.target.value } as any) : null)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">What&apos;s NOT Included (Exclusions)</label>
                      <textarea
                        rows={2}
                        placeholder={displayName.toLowerCase().includes('plumb') ? 'e.g. New pipes, taps, concealed wall breaking' : displayName.toLowerCase().includes('clean') ? 'e.g. Paint/cement stain removal, high-ceiling chandelier' : displayName.toLowerCase().includes('tech') ? 'e.g. Spare parts, PCB replacement, gas refill' : 'e.g. Spare MCBs, concealed wiring, civil/wall work'}
                        value={(editingTreatment as any).whatsExcluded || ''}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, whatsExcluded: e.target.value } as any) : null)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">{isDoctorClinic ? 'Qualification & Experience' : isHomeService ? 'Description / Notes' : 'Description'}</label>
                <textarea
                  rows={2}
                  placeholder={isDoctorClinic ? 'e.g. MBBS, MD • 12 yrs exp' : 'Service details...'}
                  value={editingTreatment.description}
                  onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, description: e.target.value }) : null)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                />
              </div>

              {isHomeService && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Technician / Pro Name (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. Ramesh Kumar"
                        value={(editingTreatment as any).technicianName || ''}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, technicianName: e.target.value } as any) : null)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Technician Contact (Post-Booking)</label>
                      <input
                        type="tel"
                        placeholder="e.g. +91 98765 43210"
                        value={(editingTreatment as any).serviceContact || ''}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, serviceContact: e.target.value } as any) : null)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    </div>
                  </div>

                  {/* Express 90-Min Dispatch Configuration */}
                  <div className="p-3.5 rounded-2xl bg-orange-50/70 dark:bg-[#ff6325]/10 border border-orange-200/80 dark:border-[#ff6325]/30 space-y-3">
                    <label className="flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                          ⚡ Express 90-Min Dispatch
                        </span>
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 block">
                          Enable urgent doorstep arrival (8 AM – 8 PM) for nearby areas
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={Boolean((editingTreatment as any).expressAvailable)}
                        onChange={(e) => setEditingTreatment(prev => prev ? ({
                          ...prev,
                          expressAvailable: e.target.checked,
                          expressFee: (prev as any).expressFee ?? 149,
                        } as any) : null)}
                        className="h-4 w-4 accent-[#ff6325] cursor-pointer"
                      />
                    </label>
                    {(editingTreatment as any).expressAvailable && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-orange-200/60 dark:border-[#ff6325]/20">
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Express Coverage Areas</label>
                          <input
                            type="text"
                            placeholder="e.g. Anna Nagar, T. Nagar, Adyar (Within 8 km)"
                            value={(editingTreatment as any).expressAreas || ''}
                            onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, expressAreas: e.target.value } as any) : null)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">Express Fee (₹)</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="149"
                            value={(editingTreatment as any).expressFee ?? ''}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9]/g, '');
                              setEditingTreatment(prev => prev ? ({ ...prev, expressFee: val ? Number(val) : 0 } as any) : null);
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {isDoctorClinic && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Clinic Contact (Optional • Shown After Booking)</label>
                  <input
                    type="tel"
                    placeholder="e.g. +91 98765 43210"
                    value={editingTreatment.clinicContact || ''}
                    onChange={(e) => setEditingTreatment(prev => prev ? ({ ...prev, clinicContact: e.target.value }) : null)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
              <button
                type="button"
                onClick={() => setEditingTreatment(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editingTreatment.name.trim()) return;
                  const exists = listings.some(l => l.id === editingTreatment.id);
                  const newMetadata = {
                    salonCategory: editingTreatment.salonCategory,
                    genderTarget: editingTreatment.genderTarget,
                    serviceMode: editingTreatment.serviceMode,
                    priceType: (editingTreatment as any).priceType,
                    materials: (editingTreatment as any).materials,
                    serviceGuarantee: (editingTreatment as any).serviceGuarantee,
                    customGuarantee: (editingTreatment as any).customGuarantee,
                    whatsIncluded: (editingTreatment as any).whatsIncluded,
                    whatsExcluded: (editingTreatment as any).whatsExcluded,
                    technicianName: (editingTreatment as any).technicianName,
                    serviceContact: (editingTreatment as any).serviceContact,
                    expressAvailable: Boolean((editingTreatment as any).expressAvailable),
                    expressFee: Number((editingTreatment as any).expressFee ?? 149),
                    expressAreas: (editingTreatment as any).expressAreas || '',
                    studioType: (editingTreatment as any).studioType || 'PHOTOGRAPHY',
                    minHours: Number((editingTreatment as any).minHours ?? 2),
                    floorSize: (editingTreatment as any).floorSize || '',
                    maxCapacity: Number((editingTreatment as any).maxCapacity ?? 10),
                    cleaningFee: Number((editingTreatment as any).cleaningFee ?? 0),
                    fullDayRate: Number((editingTreatment as any).fullDayRate ?? 0),
                    perPhotoRate: Number((editingTreatment as any).perPhotoRate ?? 0),
                    minPhotos: Number((editingTreatment as any).minPhotos ?? 10),
                    unlimitedPhotoPrice: Number((editingTreatment as any).unlimitedPhotoPrice ?? 0),
                    unlimitedPhotoHours: Number((editingTreatment as any).unlimitedPhotoHours ?? 2),
                    baseIncludedCrew: Number((editingTreatment as any).baseIncludedCrew ?? 0),
                    extraCrewFeePerHr: Number((editingTreatment as any).extraCrewFeePerHr ?? 0),
                    workspaceType: (editingTreatment as any).workspaceType || 'HOT_DESK',
                    workspaceMode: (editingTreatment as any).workspaceMode || 'SEAT_PASS',
                    halfDayRate: Number((editingTreatment as any).halfDayRate ?? 0),
                    monthlyRate: Number((editingTreatment as any).monthlyRate ?? 0),
                    layouts: (editingTreatment as any).layouts || '',
                    includedGear: (editingTreatment as any).includedGear || '',
                    studioRules: (editingTreatment as any).studioRules || '',
                    addonGearName: (editingTreatment as any).addonGearName || '',
                    addonGearPrice: Number((editingTreatment as any).addonGearPrice ?? 0),
                    addons: Array.isArray((editingTreatment as any).studioAddons)
                      ? (editingTreatment as any).studioAddons.filter((a: any) => a.name && a.name.trim())
                      : [],
                    studioAddons: Array.isArray((editingTreatment as any).studioAddons) ? (editingTreatment as any).studioAddons : [],
                  };
                  const updatedListings = exists
                    ? listings.map(l =>
                        l.id === editingTreatment.id
                          ? {
                              ...l,
                              name: editingTreatment.name.trim(),
                              duration: editingTreatment.duration,
                              price: editingTreatment.price,
                              description: editingTreatment.description,
                              active: editingTreatment.active,
                              metadata: {
                                ...(l.metadata || {}),
                                ...newMetadata,
                              }
                            }
                          : l
                      )
                    : [
                        ...listings,
                        {
                          id: editingTreatment.id,
                          name: editingTreatment.name.trim(),
                          duration: editingTreatment.duration,
                          price: editingTreatment.price,
                          description: editingTreatment.description,
                          active: editingTreatment.active,
                          metadata: newMetadata,
                        }
                      ];
                  updateService({ ...category!, listings: updatedListings });
                  setEditingTreatment(null);
                }}
                className="px-5 py-2 rounded-xl bg-[#ff6325] hover:bg-[#e04e13] text-white text-xs font-black cursor-pointer shadow-sm"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}



      {/* Manage Slots Modal (Multi-Date, When-to-When, Interval, Breakfast/Lunch Breaks, Manual Block) */}
      {manageSlotsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#0f1624] w-full max-w-3xl rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock size={16} className="text-[#ff6325] shrink-0" />
                  <span>
                    {/event[\s-]?organizer|event[\s-]?planner/i.test(displayName || category.category || '')
                      ? 'Manage Availability'
                      : `Manage ${isWorkspace ? 'Workspace & Room Slots' : isStudio ? ((displayName || '').toLowerCase().includes('podcast') ? 'Podcast & Recording Room Slots' : `${displayName} Slots`) : isPetGrooming ? 'Pet Grooming Slots' : isDoctorClinic ? 'Doctor & Clinic Slots' : 'Salon & Spa Slots'}`}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {/event[\s-]?organizer|event[\s-]?planner/i.test(displayName || category.category || '')
                    ? 'Block dates, set events per day and buffer days for one or many days at once.'
                    : 'Set operating hours, interval, breakfast/lunch breaks, and block slots for 1 or multiple days at once.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManageSlotsOpen(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer inline-flex items-center gap-1"
              >
                <X size={14} /> Close
              </button>
            </div>

            {/event[\s-]?organizer|event[\s-]?planner/i.test(displayName || category.category || '') ? (
              <div className="space-y-4">
                {/* Apply to Package */}
                {listings.length > 0 && (
                  <div className="bg-slate-50 dark:bg-white/5 p-3.5 rounded-2xl border border-slate-200/70 dark:border-white/10">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5">
                      Apply Availability to Package
                    </label>
                    <select
                      value={slotTargetListingId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setSlotTargetListingId(nextId);
                        loadScheduleForTarget(nextId);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325] cursor-pointer"
                    >
                      <option value="ALL">All Packages (Event Organizer Default)</option>
                      {listings.map((l: any) => (
                        <option key={l.id} value={l.id}>{l.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* From / To Date & Quick Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end bg-slate-50 dark:bg-white/5 p-3.5 rounded-2xl border border-slate-200/70 dark:border-white/10">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">From Date</label>
                    <input
                      type="date"
                      value={slotFromDate}
                      min={todayIso}
                      onChange={(e) => setSlotFromDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">To Date</label>
                    <input
                      type="date"
                      value={slotToDate}
                      min={slotFromDate}
                      onChange={(e) => setSlotToDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[
                      { label: 'Today', days: 0 },
                      { label: '7 Days', days: 6 },
                      { label: '30 Days', days: 29 },
                    ].map((p) => {
                      const base = new Date();
                      base.setDate(base.getDate() + p.days);
                      const targetIso = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`;
                      const active = slotFromDate === todayIso && slotToDate === targetIso;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            setSlotFromDate(todayIso);
                            setSlotToDate(targetIso);
                          }}
                          className={`flex-1 py-2 px-2 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#ff6325] text-white border-[#ff6325]'
                              : 'bg-white dark:bg-[#0f1624] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Events / Day & Buffer Days */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-white/5 p-3.5 rounded-2xl border border-slate-200/70 dark:border-white/10">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Events / Day</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={salonCapacity}
                      onChange={(e) => setSalonCapacity(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-black text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Buffer Days After Each Event</label>
                    <div className="flex gap-2">
                      {[0, 1, 2].map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setEventBufferDays(b)}
                          className={`flex-1 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                            eventBufferDays === b
                              ? 'bg-[#0a3161] text-white border-[#0a3161]'
                              : 'bg-white dark:bg-[#0f1624] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                          }`}
                        >
                          {b} {b === 1 ? 'Day' : 'Days'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Date Preview Grid (max 60 days) */}
                {(() => {
                  const parseLocalYmd = (ymd: string) => {
                    const [y, m, d] = (ymd || todayIso).split('-').map(Number);
                    return new Date(y, (m || 1) - 1, d || 1);
                  };
                  const formatLocalYmd = (dt: Date) =>
                    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
                  const dates: string[] = [];
                  const cur = parseLocalYmd(slotFromDate || todayIso);
                  const end = parseLocalYmd(slotToDate || slotFromDate || todayIso);
                  while (cur <= end && dates.length < 60) {
                    dates.push(formatLocalYmd(cur));
                    cur.setDate(cur.getDate() + 1);
                  }
                  const targetListing = slotTargetListingId === 'ALL' ? listings[0] : listings.find((l: any) => l.id === slotTargetListingId);
                  const existingBlocked: string[] = Array.isArray(targetListing?.metadata?.blockedDates) ? targetListing.metadata.blockedDates : [];
                  return (
                    <div className="space-y-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                        Date Preview ({dates.length} Days) — Click Any Date to Block / Unblock
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
                        {dates.map((dStr) => {
                          const isBlocked = eventBlockedDates.includes(dStr) || existingBlocked.includes(dStr);
                          return (
                            <button
                              key={dStr}
                              type="button"
                              onClick={() => {
                                setEventBlockedDates((prev: string[]) =>
                                  prev.includes(dStr) ? prev.filter((x: string) => x !== dStr) : [...prev, dStr]
                                );
                              }}
                              className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                                isBlocked
                                  ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300'
                                  : 'bg-white dark:bg-[#0f1624] border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 hover:border-[#ff6325]'
                              }`}
                            >
                              <span className="text-xs font-black block">{dStr}</span>
                              <span className={`text-[10px] font-bold ${isBlocked ? 'text-rose-600' : 'text-emerald-600'}`}>
                                {isBlocked ? 'Blocked' : 'Available'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setManageSlotsOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const updatedListings = (category.listings || []).map((l: any) => {
                        if (slotTargetListingId !== 'ALL' && l.id !== slotTargetListingId) return l;
                        return {
                          ...l,
                          metadata: {
                            ...(l.metadata || {}),
                            maxEventsPerDay: salonCapacity,
                            bufferDays: eventBufferDays,
                            blockedDates: eventBlockedDates,
                          },
                        };
                      });
                      await updateService({
                        ...category,
                        listings: updatedListings,
                        metadata: { ...(category.metadata || {}), listings: updatedListings },
                      });
                      setManageSlotsOpen(false);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#ff6325] hover:brightness-110 text-white text-xs font-black cursor-pointer"
                  >
                    Save &amp; Apply to Selected Dates
                  </button>
                </div>
              </div>
            ) : (
            <>

            {/* 0. Target Unit / Room / Doctor Selector (Doctor, Workspace, Studio/Podcast & Pet Grooming) */}
            {(isDoctorClinic || isWorkspace || isStudio || isPetGrooming) && listings.length > 0 && (
              <div className="bg-slate-50 dark:bg-white/5 p-3.5 rounded-2xl border border-slate-200/70 dark:border-white/10">
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  {isDoctorClinic
                    ? 'Apply Schedule To Doctor'
                    : isPetGrooming
                      ? 'Apply Schedule To Grooming Package'
                      : isStudio
                        ? ((displayName || '').toLowerCase().includes('podcast') ? 'Apply Schedule To Recording Room' : 'Apply Schedule To Studio Floor')
                        : 'Apply Schedule To Space / Room'}
                </label>
                <select
                  value={slotTargetListingId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSlotTargetListingId(nextId);
                    loadScheduleForTarget(nextId);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325] cursor-pointer"
                >
                  <option value="ALL">
                    {isDoctorClinic
                      ? 'All Doctors (Clinic Default)'
                      : isPetGrooming
                        ? 'All Packages (Pet Spa Default)'
                        : isStudio
                          ? 'All Rooms / Floors (Studio Default)'
                          : 'All Spaces & Rooms (Venue Default)'}
                  </option>
                  {listings.map((l: any) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* 1. Date Range (2 to 7 days at once) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end bg-slate-50 dark:bg-white/5 p-3.5 rounded-2xl border border-slate-200/70 dark:border-white/10">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">From Date</label>
                <input
                  type="date"
                  value={slotFromDate}
                  min={todayIso}
                  onChange={(e) => setSlotFromDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">To Date</label>
                <input
                  type="date"
                  value={slotToDate}
                  min={slotFromDate}
                  onChange={(e) => setSlotToDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                />
              </div>
              <div className="flex items-center gap-1.5 relative z-10">
                {[
                  { label: 'Today', days: 0 },
                  { label: '2 Days', days: 1 },
                  { label: '7 Days', days: 6 },
                ].map(p => {
                  const baseDate = new Date();
                  baseDate.setDate(baseDate.getDate() + p.days);
                  const targetToDate = `${baseDate.getFullYear()}-${String(baseDate.getMonth() + 1).padStart(2, '0')}-${String(baseDate.getDate()).padStart(2, '0')}`;
                  const isActivePreset = slotFromDate === todayIso && slotToDate === targetToDate;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setSlotFromDate(todayIso);
                        setSlotToDate(targetToDate);
                      }}
                      className={`flex-1 py-2 rounded-xl border text-[11px] font-bold cursor-pointer transition-all ${
                        isActivePreset
                          ? 'bg-[#ff6325] text-white border-[#ff6325] shadow-sm'
                          : 'bg-white dark:bg-[#0f1624] border-slate-200 dark:border-white/10 hover:border-[#ff6325] text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. When to When, Interval, Chairs / Rooms */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Opens At</label>
                <BokspotTimePicker
                  value={salonOpenTime}
                  onChange={setSalonOpenTime}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Closes At</label>
                <BokspotTimePicker
                  value={salonCloseTime}
                  onChange={setSalonCloseTime}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Interval</label>
                <select
                  value={(isStudio || isWorkspace) && salonSlotInterval < 60 ? 60 : salonSlotInterval}
                  onChange={(e) => setSalonSlotInterval(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                >
                  {(isStudio || isWorkspace) ? (
                    <>
                      <option value={60}>1 hr (60 mins)</option>
                      <option value={120}>2 hrs (120 mins)</option>
                      <option value={180}>3 hrs (180 mins)</option>
                      <option value={240}>4 hrs (240 mins)</option>
                    </>
                  ) : (
                    <>
                      <option value={15}>15 mins</option>
                      <option value={30}>30 mins</option>
                      <option value={45}>45 mins</option>
                      <option value={60}>60 mins</option>
                      {isPetGrooming && (
                        <>
                          <option value={90}>90 mins</option>
                          <option value={120}>120 mins</option>
                        </>
                      )}
                    </>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">{isFitnessOrYoga ? 'Batch Capacity' : isDoctorClinic ? 'Consultation Rooms' : isPetGrooming ? 'Groomers / Bays' : /event[\s-]?organizer|event[\s-]?planner/i.test(displayName || category.category || '') ? 'Events / Day' : isStudio ? ((displayName || '').toLowerCase().includes('podcast') ? 'Recording Rooms' : 'Studio Floors') : isWorkspace ? 'Desks / Rooms' : 'Chairs / Rooms'}</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={salonCapacity}
                  onChange={(e) => setSalonCapacity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                />
              </div>
            </div>

            {/* 3. Breakfast & Lunch Breaks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/5 space-y-2">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                    <Coffee size={13} className="text-[#ff6325]" /> Breakfast Break
                  </span>
                  <input
                    type="checkbox"
                    checked={breakfastBreak.enabled}
                    onChange={(e) => setBreakfastBreak(prev => ({ ...prev, enabled: e.target.checked }))}
                    className="accent-[#ff6325] w-4 h-4"
                  />
                </label>
                {breakfastBreak.enabled && (
                  <div className="flex items-center gap-2">
                    <BokspotTimePicker
                      value={breakfastBreak.start}
                      onChange={(val) => setBreakfastBreak(prev => ({ ...prev, start: val }))}
                      className="flex-1"
                    />
                    <span className="text-xs text-slate-400">to</span>
                    <BokspotTimePicker
                      value={breakfastBreak.end}
                      onChange={(val) => setBreakfastBreak(prev => ({ ...prev, end: val }))}
                      className="flex-1"
                    />
                  </div>
                )}
              </div>

              <div className="p-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/5 space-y-2">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                    <Utensils size={13} className="text-[#ff6325]" /> Lunch Break
                  </span>
                  <input
                    type="checkbox"
                    checked={lunchBreak.enabled}
                    onChange={(e) => setLunchBreak(prev => ({ ...prev, enabled: e.target.checked }))}
                    className="accent-[#ff6325] w-4 h-4"
                  />
                </label>
                {lunchBreak.enabled && (
                  <div className="flex items-center gap-2">
                    <BokspotTimePicker
                      value={lunchBreak.start}
                      onChange={(val) => setLunchBreak(prev => ({ ...prev, start: val }))}
                      className="flex-1"
                    />
                    <span className="text-xs text-slate-400">to</span>
                    <BokspotTimePicker
                      value={lunchBreak.end}
                      onChange={(val) => setLunchBreak(prev => ({ ...prev, end: val }))}
                      className="flex-1"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* 3b. Doorstep Convenience Fee & Min Order (Salon & Spa only) */}
            {!isFitnessOrYoga && !isDoctorClinic && !isStudio && !isWorkspace && !isPetGrooming && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 dark:bg-white/5 p-3.5 rounded-2xl border border-slate-200/70 dark:border-white/10">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Doorstep Convenience Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={homeConvenienceFee}
                  onChange={(e) => setHomeConvenienceFee(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Min Order for Doorstep (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={homeMinOrderValue}
                  onChange={(e) => setHomeMinOrderValue(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                />
              </div>
            </div>
            )}

            {/* 4. Generated Slots Preview (Click to Block/Unblock) */}
            {(() => {
              const toMins = (t: string) => {
                const [h, m] = (t || '09:00').split(':').map(Number);
                return (h || 0) * 60 + (m || 0);
              };
              const fmt = (mins: number) => {
                let h = Math.floor(mins / 60);
                const m = mins % 60;
                const ap = h >= 12 ? 'PM' : 'AM';
                h = h % 12 || 12;
                return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ap}`;
              };
              const sM = toMins(salonOpenTime);
              const eM = toMins(salonCloseTime);
              const bStart = toMins(breakfastBreak.start);
              const bEnd = toMins(breakfastBreak.end);
              const lStart = toMins(lunchBreak.start);
              const lEnd = toMins(lunchBreak.end);
              const effectiveSlotInterval = (isStudio || isWorkspace) && salonSlotInterval < 60 ? 60 : salonSlotInterval;
              const previewSlots: { label: string; slotValue: string; isBreak: boolean }[] = [];
              for (let m = sM; m <= eM - effectiveSlotInterval; m += effectiveSlotInterval) {
                const isBreak =
                  (breakfastBreak.enabled && m >= bStart && m < bEnd) ||
                  (lunchBreak.enabled && m >= lStart && m < lEnd);
                const sTime = fmt(m);
                previewSlots.push({ label: `${sTime} – ${fmt(m + effectiveSlotInterval)}`, slotValue: sTime, isBreak });
              }
              const currentBlocked = blockedSlotsByDate[slotFromDate] || [];

              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      Generated Slots Preview ({previewSlots.length} slots) — Click any slot to Block/Unblock
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                    {previewSlots.map(s => {
                      const isBlocked = currentBlocked.includes(s.slotValue);
                      return (
                        <button
                          key={s.label}
                          type="button"
                          disabled={s.isBreak}
                          onClick={() => {
                            const dates: string[] = [];
                            const cur = new Date(slotFromDate + 'T00:00:00');
                            const end = new Date(slotToDate + 'T00:00:00');
                            while (cur <= end) {
                              dates.push(cur.toISOString().split('T')[0]);
                              cur.setDate(cur.getDate() + 1);
                            }
                            setBlockedSlotsByDate(prev => {
                              const next = { ...prev };
                              dates.forEach(d => {
                                const list = next[d] || [];
                                next[d] = isBlocked ? list.filter(x => x !== s.slotValue) : Array.from(new Set([...list, s.slotValue]));
                              });
                              return next;
                            });
                          }}
                          className={`p-2 rounded-xl border text-left transition-all ${
                            s.isBreak
                              ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20 text-amber-700 dark:text-amber-300 cursor-not-allowed'
                              : isBlocked
                                ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-300 text-rose-600 line-through cursor-pointer'
                                : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-[#ff6325] text-slate-800 dark:text-white cursor-pointer'
                          }`}
                        >
                          <span className="text-[11px] font-bold block">{s.label}</span>
                          <span className="text-[9px] font-semibold opacity-80">
                            {s.isBreak ? '☕ Break' : isBlocked ? 'Blocked' : 'Available'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-white/10">
              <button
                type="button"
                onClick={() => setManageSlotsOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const schedulePayload = {
                    openTime: salonOpenTime,
                    closeTime: salonCloseTime,
                    slotInterval: (isStudio || isWorkspace) && salonSlotInterval < 60 ? 60 : salonSlotInterval,
                    capacity: salonCapacity,
                    breakfastBreak,
                    lunchBreak,
                    blockedSlotsByDate,
                  };
                  if ((isDoctorClinic || isWorkspace || isStudio || isPetGrooming) && slotTargetListingId !== 'ALL') {
                    updateService({
                      ...category!,
                      listings: (category?.listings || []).map((l: any) =>
                        l.id === slotTargetListingId
                          ? { ...l, metadata: { ...(l.metadata || {}), salonSchedule: schedulePayload } }
                          : l
                      )
                    });
                  } else {
                    updateService({
                      ...category!,
                      metadata: {
                        ...(category?.metadata || {}),
                        homeConvenienceFee,
                        homeMinOrderValue,
                        gymAmenities,
                        salonSchedule: schedulePayload
                      }
                    });
                  }
                  setManageSlotsOpen(false);
                }}
                className="px-5 py-2 rounded-xl bg-[#ff6325] hover:bg-[#e04e13] text-white text-xs font-black cursor-pointer shadow-sm"
              >
                Save &amp; Apply to Selected Dates
              </button>
            </div>
            </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
