'use client';

import { useVendorStore, CatalogListing, CatalogService } from '@/lib/store';
import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { ArrowLeft, Clock, Package, AlertTriangle, Tag, Users, CheckSquare, Info, X, Save, Bed, Image as ImageIcon, Activity, Heart, Car, Ticket, Briefcase, Zap, CheckCircle2, Plus, Calendar, ChevronDown, Check, PawPrint, Home, Building2, Baby, ShieldCheck } from 'lucide-react';
import DynamicForm from '@/components/DynamicForm';
import { getArchetypeFromCategory, Archetype } from '@/lib/archetypes';
import { compressImage } from '@/lib/imageUtils';
import { BokspotTimePicker } from '@/components/ui/BokspotTimePicker';
import TempleDarshanListingForm from '@/components/darshan/TempleDarshanListingForm';
import ExhibitionListingForm from '@/components/exhibition/ExhibitionListingForm';
import GamingArenaListingForm from '@/components/gaming/GamingArenaListingForm';
import WorkshopListingForm from '@/components/workshop/WorkshopListingForm';
import EventFestivalListingForm from '@/components/events/EventFestivalListingForm';
import TheatreShowListingForm from '@/components/theatre/TheatreShowListingForm';
import ConcertListingForm from '@/components/concerts/ConcertListingForm';
import RentalListingForm from '@/components/rentals/RentalListingForm';
import CabListingForm from '@/components/cabs/CabListingForm';

export default function ListingEditorPage() {
  const router = useRouter();
  const params = useParams();
  const serviceId = params.serviceId as string;
  const { services, currentMerchant } = useVendorStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentSvc = services.find((s) => s.id === serviceId);
  const isDarshanService =
    mounted &&
    (currentSvc?.name?.toLowerCase().includes('darshan') ||
      currentSvc?.name?.toLowerCase().includes('dharshan') ||
      currentMerchant?.category?.toLowerCase().includes('darshan') ||
      currentMerchant?.category?.toLowerCase().includes('dharshan'));

  const isPoojaService =
    mounted &&
    (currentSvc?.name?.toLowerCase().includes('pooja') ||
      currentSvc?.name?.toLowerCase().includes('puja') ||
      currentMerchant?.category?.toLowerCase().includes('pooja') ||
      currentMerchant?.category?.toLowerCase().includes('puja'));

  if (isDarshanService || isPoojaService) {
    return (
      <TempleDarshanListingForm
        serviceId={serviceId}
        listingId={params.listingId as string}
        mode={isPoojaService ? 'pooja' : 'darshan'}
        onClose={() => router.push(`/workspace/my-services/${serviceId}`)}
      />
    );
  }

  const isExhibitionService =
    mounted &&
    (currentSvc?.name?.toLowerCase().includes('exhibition') ||
      currentSvc?.name?.toLowerCase().includes('expo') ||
      currentSvc?.name?.toLowerCase().includes('museum') ||
      currentSvc?.name?.toLowerCase().includes('gallery') ||
      currentSvc?.name?.toLowerCase().includes('theme park') ||
      currentSvc?.name?.toLowerCase().includes('water park') ||
      currentSvc?.name?.toLowerCase().includes('amusement') ||
      currentMerchant?.category?.toLowerCase().includes('exhibition') ||
      currentMerchant?.category?.toLowerCase().includes('expo') ||
      currentMerchant?.category?.toLowerCase().includes('museum') ||
      currentMerchant?.category?.toLowerCase().includes('theme') ||
      currentMerchant?.category?.toLowerCase().includes('water'));

  if (isExhibitionService) {
    return (
      <ExhibitionListingForm
        serviceId={serviceId}
        listingId={params.listingId as string}
        onClose={() => router.push(`/workspace/my-services/${serviceId}`)}
      />
    );
  }

  const isGamingService =
    mounted &&
    (currentSvc?.name?.toLowerCase().includes('gaming') ||
      currentSvc?.name?.toLowerCase().includes('esports') ||
      currentSvc?.name?.toLowerCase().includes('vr') ||
      currentSvc?.name?.toLowerCase().includes('snooker') ||
      currentSvc?.name?.toLowerCase().includes('bowling') ||
      currentMerchant?.category?.toLowerCase().includes('gaming') ||
      currentMerchant?.category?.toLowerCase().includes('esports') ||
      currentMerchant?.category?.toLowerCase().includes('vr') ||
      currentMerchant?.category?.toLowerCase().includes('snooker'));

  if (isGamingService) {
    return (
      <GamingArenaListingForm
        serviceId={serviceId}
        listingId={params.listingId as string}
        onClose={() => router.push(`/workspace/my-services/${serviceId}`)}
      />
    );
  }

  const isWorkshopService =
    mounted &&
    (currentSvc?.name?.toLowerCase().includes('workshop') ||
      currentSvc?.name?.toLowerCase().includes('class') ||
      currentSvc?.name?.toLowerCase().includes('masterclass') ||
      currentSvc?.name?.toLowerCase().includes('pottery') ||
      currentMerchant?.category?.toLowerCase().includes('workshop') ||
      currentMerchant?.category?.toLowerCase().includes('class'));

  if (isWorkshopService) {
    return (
      <WorkshopListingForm
        serviceId={serviceId}
        listingId={params.listingId as string}
        onClose={() => router.push(`/workspace/my-services/${serviceId}`)}
      />
    );
  }

  const isEventFestivalService =
    mounted &&
    !(currentSvc?.name?.toLowerCase().includes('rental') ||
      currentSvc?.name?.toLowerCase().includes('equip') ||
      currentMerchant?.category?.toLowerCase().includes('rental') ||
      currentMerchant?.category?.toLowerCase().includes('equip')) &&
    (currentSvc?.name?.toLowerCase().includes('event') ||
      currentSvc?.name?.toLowerCase().includes('festival') ||
      currentSvc?.name?.toLowerCase().includes('carnival') ||
      currentSvc?.name?.toLowerCase().includes('flea') ||
      currentMerchant?.category?.toLowerCase().includes('event') ||
      currentMerchant?.category?.toLowerCase().includes('festival') ||
      currentMerchant?.category?.toLowerCase().includes('carnival'));

  if (isEventFestivalService) {
    return (
      <EventFestivalListingForm
        serviceId={serviceId}
        listingId={params.listingId as string}
        onClose={() => router.push(`/workspace/my-services/${serviceId}`)}
      />
    );
  }

  const isTheatreService =
    mounted &&
    (currentSvc?.name?.toLowerCase().includes('theatre') ||
      currentSvc?.name?.toLowerCase().includes('drama') ||
      currentSvc?.name?.toLowerCase().includes('play') ||
      currentMerchant?.category?.toLowerCase().includes('theatre'));

  if (isTheatreService) {
    return (
      <TheatreShowListingForm
        serviceId={serviceId}
        listingId={params.listingId as string}
        onClose={() => router.push(`/workspace/my-services/${serviceId}`)}
      />
    );
  }

  const isConcertService =
    mounted &&
    (currentSvc?.name?.toLowerCase().includes('concert') ||
      currentSvc?.name?.toLowerCase().includes('music') ||
      currentSvc?.name?.toLowerCase().includes('band') ||
      currentMerchant?.category?.toLowerCase().includes('concert'));

  if (isConcertService) {
    return (
      <ConcertListingForm
        serviceId={serviceId}
        listingId={params.listingId as string}
        onClose={() => router.push(`/workspace/my-services/${serviceId}`)}
      />
    );
  }

  const svcLower = (currentSvc?.name || '').toLowerCase();
  const merchCatLower = (currentMerchant?.category || '').toLowerCase();
  const isCabService =
    mounted &&
    !svcLower.includes('rental') &&
    !merchCatLower.includes('rental') &&
    (/\b(cab|cabs|taxi)\b/i.test(svcLower) || /\b(cab|cabs|taxi)\b/i.test(merchCatLower));

  if (isCabService) {
    return (
      <CabListingForm
        serviceId={serviceId}
        listingId={params.listingId as string}
        onClose={() => router.push(`/workspace/my-services/${serviceId}`)}
      />
    );
  }

  const isRentalService =
    mounted &&
    (svcLower.includes('rental') ||
      svcLower.includes('cycle') ||
      svcLower.includes('bike') ||
      svcLower.includes('camera') ||
      svcLower.includes('sound') ||
      svcLower.includes('event equip') ||
      merchCatLower.includes('rental') ||
      merchCatLower.includes('cycle') ||
      merchCatLower.includes('sports bike') ||
      merchCatLower.includes('camera') ||
      merchCatLower.includes('sound system') ||
      merchCatLower.includes('event equip'));

  if (isRentalService) {
    return (
      <RentalListingForm
        serviceId={serviceId}
        listingId={params.listingId as string}
        onClose={() => router.push(`/workspace/my-services/${serviceId}`)}
      />
    );
  }

  return <StandardListingEditor />;
}

function StandardListingEditor() {
  const router = useRouter();
  const params = useParams();
  const serviceId = params.serviceId as string;
  const listingId = params.listingId as string;
  const isCreating = listingId === 'new';

  const { services, updateService, currentMerchant } = useVendorStore();
  const [mounted, setMounted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [step, setStep] = useState(1);

  // Form State
  const [serviceName, setServiceName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [newGalleryInput, setNewGalleryInput] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [discountPercentage, setDiscountPercentage] = useState('');
  const [offerBadge, setOfferBadge] = useState('');
  const [bannerTagline, setBannerTagline] = useState('');
  const [priceUnit, setPriceUnit] = useState('monthly rent (all inclusive)');
  const [securityDeposit, setSecurityDeposit] = useState('');
  const [isTokenAdvanceEnabled, setIsTokenAdvanceEnabled] = useState(true);
  const [tokenAdvanceAmount, setTokenAdvanceAmount] = useState('');
  const [foodFacilityProvided, setFoodFacilityProvided] = useState(true);
  const [foodDeductionAmount, setFoodDeductionAmount] = useState('');

  // Tenure Discount Packages for Long-Stay (PG / Hostel Monthly Offers)
  const [tenureDiscounts, setTenureDiscounts] = useState<{
    mo3Pct: string;   // % off for 3 months
    mo3Price: string; // Direct Monthly Rent for 3 months (₹)
    mo6Pct: string;   // % off for 6 months
    mo6Price: string; // Direct Monthly Rent for 6 months (₹)
    mo11Pct: string;  // % off for 11 months
    mo11Price: string;// Direct Monthly Rent for 11 months (₹)
  }>({
    mo3Pct: '5',
    mo3Price: '',
    mo6Pct: '10',
    mo6Price: '',
    mo11Pct: '15',
    mo11Price: '',
  });

  const [addons, setAddons] = useState<{ 
    name: string; 
    price: number; 
    stockType?: 'REUSABLE' | 'CONSUMABLE' | 'UNLIMITED';
    maxStock?: number;
    currentStock?: number;
  }[]>([]);
  const [equipmentAddons, setEquipmentAddons] = useState('');

  // GST Tax State for this Listing
  const [gstEnabled, setGstEnabled] = useState(false);
  const [gstPercentage, setGstPercentage] = useState(18); // Default standard 18% (9% SGST + 9% CGST)
  const [gstNumber, setGstNumber] = useState('');
  const [petDropdown, setPetDropdown] = useState<'PET_TYPE' | 'VISIT_MODE' | 'DURATION' | 'CARE_MODE' | 'SHIFT_HOURS' | null>(null);
  const [customDurationText, setCustomDurationText] = useState('');
  const [customCareModeInput, setCustomCareModeInput] = useState('');
  const [customShiftHoursText, setCustomShiftHoursText] = useState('');
  const [customAgeGroupInput, setCustomAgeGroupInput] = useState('');

  // Config-Driven Metadata State
  const [metadata, setMetadata] = useState<Record<string, any>>({});
  const [isCustomFloor, setIsCustomFloor] = useState(false);
  const [isCustomHours, setIsCustomHours] = useState(false);

  const resolveCategory = () => {
    let cat = services.find(s => s.id === serviceId);
    if (!cat && typeof window !== 'undefined') {
      try {
        const storedOverride = localStorage.getItem(`custom_service_override_${serviceId}`);
        if (storedOverride) {
          cat = JSON.parse(storedOverride);
        }
      } catch (err) {
        console.warn('Failed to parse stored service override', err);
      }
    }
    if (cat) return cat;

    if (!cat && serviceId && currentMerchant) {
      const rawCat = (currentMerchant.category || 'Service').trim();
      const branchId = currentMerchant.activeBranchId || 'main-branch';
      const isYoga = rawCat.toLowerCase().includes('yoga');
      const isGym = rawCat.toLowerCase().includes('gym') || rawCat.toLowerCase().includes('fitness');

      return {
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
      } as CatalogService;
    }
    return cat || null;
  };

  useEffect(() => {
    setMounted(true);
    let category = resolveCategory();
    if (category && currentMerchant) {
      if (!isCreating) {
        let list = category.listings?.find(l => l.id === listingId);
        if (!list && typeof window !== 'undefined') {
          try {
            const storedListing = localStorage.getItem(`custom_listing_override_${listingId}`);
            if (storedListing) {
              list = JSON.parse(storedListing);
            }
          } catch (err) {
            console.warn('Failed to parse stored listing override', err);
          }
        }
        if (list) {
          setServiceName(list.name || '');
          setImageUrl(list.imageUrl || '');
          const existingGallery = Array.isArray(list.metadata?.gallery)
            ? list.metadata.gallery
            : Array.isArray((list as any).images)
              ? (list as any).images
              : list.imageUrl ? [list.imageUrl] : [];
          setGalleryImages(existingGallery);
          setDescription(list.description || '');
          const effectiveBase = (list.metadata?.workspaceMode === 'ROOM_LEASE' && list.metadata?.hourlyRate !== undefined)
            ? list.metadata.hourlyRate
            : list.price;
          setBasePrice(effectiveBase !== undefined && effectiveBase !== null ? effectiveBase.toString() : '');
          const orig = list.metadata?.originalPrice || (list as any).originalPrice;
          const disc = list.metadata?.discountPercentage || (list as any).discountPercentage;
          const currentBase = list.price !== undefined && list.price !== null ? Number(list.price) : 0;

          if (orig && Number(orig) > 0) {
            setOriginalPrice(orig.toString());
          } else if (currentBase > 0) {
            setOriginalPrice(currentBase.toString());
          } else {
            setOriginalPrice('');
          }

          if (disc && Number(disc) > 0) {
            setDiscountPercentage(disc.toString());
          } else if (orig && Number(orig) > currentBase && currentBase > 0) {
            setDiscountPercentage(Math.round(((Number(orig) - currentBase) / Number(orig)) * 100).toString());
          } else {
            setDiscountPercentage('');
          }

          setOfferBadge(list.metadata?.offerBadge || (list as any).offerBadge || '');
          setBannerTagline(list.metadata?.bannerTagline || (list as any).bannerTagline || '');
          const categoryArchetype = getArchetypeFromCategory(category.category) || getArchetypeFromCategory(category.name);
          const isListingDining = category.metadata?.isDining || (category.category || '').toLowerCase().includes('dining') || (category.category || '').toLowerCase().includes('restaurant') || categoryArchetype === 'DINING';
          const defaultPriceUnit = isListingDining
            ? 'per reservation / table deposit'
            : (category.category || '').toLowerCase().includes('turf')
              ? '/ hour'
              : (category.category || '').toLowerCase().includes('pg') || (category.category || '').toLowerCase().includes('hostel')
                ? 'monthly rent (all inclusive)'
                : '/ unit';

          setPriceUnit(list.metadata?.priceUnit || (list as any).priceUnit || defaultPriceUnit);
          const existingDeposit = list.metadata?.securityDeposit !== undefined
            ? list.metadata.securityDeposit
            : (list as any).securityDeposit;
          setSecurityDeposit(existingDeposit !== undefined && existingDeposit !== null ? existingDeposit.toString() : '');
          setIsTokenAdvanceEnabled(list.metadata?.isTokenAdvanceEnabled ?? (list as any).isTokenAdvanceEnabled ?? true);
          const existingToken = list.metadata?.tokenAdvanceAmount ?? (list as any).tokenAdvanceAmount;
          setTokenAdvanceAmount(existingToken !== undefined && existingToken !== null ? existingToken.toString() : '');
          setFoodFacilityProvided(list.metadata?.foodFacilityProvided ?? (list as any).foodFacilityProvided ?? true);
          const existingFoodDed = list.metadata?.foodDeductionAmount ?? (list as any).foodDeductionAmount;
          setFoodDeductionAmount(existingFoodDed !== undefined && existingFoodDed !== null ? existingFoodDed.toString() : '');
          if (list.metadata?.tenureDiscounts || (list as any).tenureDiscounts) {
            const td = list.metadata?.tenureDiscounts || (list as any).tenureDiscounts;
            const bPrice = Number(list.price) || 0;
            const pct3 = td.mo3Pct ?? td.mo3 ?? 5;
            const pct6 = td.mo6Pct ?? td.mo6 ?? 10;
            const pct11 = td.mo11Pct ?? td.mo11 ?? 15;
            setTenureDiscounts({
              mo3Pct: pct3.toString(),
              mo3Price: td.mo3Price ? td.mo3Price.toString() : (bPrice > 0 ? Math.round(bPrice * (1 - Number(pct3) / 100)).toString() : ''),
              mo6Pct: pct6.toString(),
              mo6Price: td.mo6Price ? td.mo6Price.toString() : (bPrice > 0 ? Math.round(bPrice * (1 - Number(pct6) / 100)).toString() : ''),
              mo11Pct: pct11.toString(),
              mo11Price: td.mo11Price ? td.mo11Price.toString() : (bPrice > 0 ? Math.round(bPrice * (1 - Number(pct11) / 100)).toString() : ''),
            });
          }
          // Extract existing unit add-ons & gear
          const existingAddons = list.metadata?.addons || (list as any).addons || category.metadata?.addons || [];
          const normalizedAddons = Array.isArray(existingAddons)
            ? existingAddons.map((a: any) => ({
                name: a.name || a.title || '',
                price: Number(a.price) || 0,
                stockType: a.stockType || 'REUSABLE',
                maxStock: a.maxStock ?? 5,
                currentStock: a.currentStock ?? a.maxStock ?? 5
              }))
            : [];
          setAddons(normalizedAddons);

          const existingGear = list.metadata?.equipmentAddons || (list as any).equipmentAddons || category.metadata?.includedGear || '';
          setEquipmentAddons(existingGear);

          // Build complete initial metadata dynamically from the listing or category metadata (no category-specific hardcoding)
          const resolvedMetadata = {
            surfaceType: list.metadata?.surface || list.metadata?.surfaceType || '',
            turfSize: list.metadata?.turfSize || list.metadata?.dimensions || '',
            facilityName: list.name || '',
            refereeOrManager: list.metadata?.refereeOrManager || category.metadata?.supervisorTitle || '',
            totalUnits: list.metadata?.totalUnits || 1,
            hourlyRate: Number(list.price) || 0,
            ...(list.metadata || {})
          };
          setMetadata(resolvedMetadata);
          setGstEnabled(list.metadata?.gstEnabled ?? (category.gstType === 'WITH_GST' || currentMerchant.gstStatus === 'WITH_GST'));
          setGstPercentage(list.metadata?.gstPercentage ?? 18);
          setGstNumber(list.metadata?.gstNumber || currentMerchant.gstNumber || '');
        }
      } else if (category && isCreating) {
        setGstEnabled(category.gstType === 'WITH_GST' || currentMerchant.gstStatus === 'WITH_GST');
        setGstNumber(currentMerchant.gstNumber || '');
      }
    }
  }, [services, serviceId, listingId, isCreating, currentMerchant]);

  if (!mounted || !currentMerchant) return null;

  const category = resolveCategory();
  if (!category) return null;

  // Clean human-readable category name
  const categoryDisplayName = (!category.name || category.name === '__BOKSPOT_GROUP__')
    ? (category.category || 'Service')
    : category.name;

  const isWorkspaceCategory = ['coworking', 'co-working', 'meeting room', 'meeting-room', 'conference', 'training'].some(k =>
    (categoryDisplayName || '').toLowerCase().includes(k) ||
    (category.category || '').toLowerCase().includes(k) ||
    (currentMerchant?.category || '').toLowerCase().includes(k)
  );

  const isStudioCategory = !isWorkspaceCategory && ['studio', 'podcast', 'jam room', 'photography', 'recording'].some(k =>
    (categoryDisplayName || '').toLowerCase().includes(k) ||
    (category.category || '').toLowerCase().includes(k) ||
    (currentMerchant?.category || '').toLowerCase().includes(k)
  );

  const isTurfCategory = !isWorkspaceCategory && !isStudioCategory && (
    (categoryDisplayName || '').toLowerCase().includes('turf') ||
    (categoryDisplayName || '').toLowerCase().includes('football') ||
    (categoryDisplayName || '').toLowerCase().includes('cricket') ||
    (categoryDisplayName || '').toLowerCase().includes('court') ||
    (category.category || '').toLowerCase().includes('turf') ||
    (category.category || '').toLowerCase().includes('football')
  );

  const isHotel = !isWorkspaceCategory && !isStudioCategory && !(categoryDisplayName || '').toLowerCase().includes('groom') && !(category.category || '').toLowerCase().includes('groom') && (
    (categoryDisplayName || '').toLowerCase().includes('hotel') ||
    /\broom\b/i.test(categoryDisplayName || '') ||
    (currentMerchant?.category || '').toLowerCase().includes('hotel')
  );

  const isResortVilla =
    (categoryDisplayName || '').toLowerCase().includes('resort') ||
    (categoryDisplayName || '').toLowerCase().includes('villa') ||
    (categoryDisplayName || '').toLowerCase().includes('cottage');

  const isCamping =
    (categoryDisplayName || '').toLowerCase().includes('camp') ||
    (categoryDisplayName || '').toLowerCase().includes('tent');

  const isPgOrHostel =
    (categoryDisplayName || '').toLowerCase().includes('pg') ||
    (categoryDisplayName || '').toLowerCase().includes('hostel') ||
    (categoryDisplayName || '').toLowerCase().includes('dorm') ||
    (categoryDisplayName || '').toLowerCase().includes('co-living') ||
    (categoryDisplayName || '').toLowerCase().includes('coliving') ||
    (category.category || '').toLowerCase().includes('hostel') ||
    (category.category || '').toLowerCase().includes('pg') ||
    (currentMerchant?.category || '').toLowerCase().includes('hostel') ||
    (currentMerchant?.category || '').toLowerCase().includes('pg');

  const isDining =
    (categoryDisplayName || '').toLowerCase().includes('dining') ||
    (categoryDisplayName || '').toLowerCase().includes('restaurant') ||
    (categoryDisplayName || '').toLowerCase().includes('bistro') ||
    (categoryDisplayName || '').toLowerCase().includes('cafe') ||
    (categoryDisplayName || '').toLowerCase().includes('table') ||
    (category.category || '').toLowerCase().includes('restaurant') ||
    (category.category || '').toLowerCase().includes('dining') ||
    (currentMerchant?.category || '').toLowerCase().includes('dining') ||
    (currentMerchant?.category || '').toLowerCase().includes('restaurant') ||
    Boolean(category.metadata?.isDining);

  const isPetGroomingCategory = !isWorkspaceCategory && !isStudioCategory && (
    /pet[\s-]?groom|pet[\s-]?spa|dog[\s-]?groom|cat[\s-]?groom/i.test(categoryDisplayName || '') ||
    /pet[\s-]?groom|pet[\s-]?spa/i.test(category.category || '') ||
    /pet[\s-]?groom/i.test(currentMerchant?.category || '')
  );

  const isBabysittingCategory = !isWorkspaceCategory && !isStudioCategory && !isPetGroomingCategory && (
    /babysit|nanny|child[\s-]?care|creche|daycare/i.test(categoryDisplayName || '') ||
    /babysit|nanny|child[\s-]?care/i.test(category.category || '') ||
    /babysit|nanny|child[\s-]?care/i.test(currentMerchant?.category || '')
  );

  const isElderCareCategory = !isWorkspaceCategory && !isStudioCategory && !isPetGroomingCategory && !isBabysittingCategory && (
    /elder[\s-]?care|senior[\s-]?care|geriatric|home[\s-]?nursing|caretaker/i.test(categoryDisplayName || '') ||
    /elder[\s-]?care|senior[\s-]?care|geriatric/i.test(category.category || '') ||
    /elder[\s-]?care|senior[\s-]?care|geriatric/i.test(currentMerchant?.category || '')
  );

  const isCaregiverCategory = isBabysittingCategory || isElderCareCategory;

  const isEventOrganizerCategory = !isWorkspaceCategory && !isStudioCategory && !isPetGroomingCategory && !isCaregiverCategory && (
    /event[\s-]?organizer|event[\s-]?planner|wedding[\s-]?planner|party[\s-]?planner/i.test(categoryDisplayName || '') ||
    /event[\s-]?organizer|event[\s-]?planner/i.test(category.category || '') ||
    /event[\s-]?organizer|event[\s-]?planner/i.test(currentMerchant?.category || '')
  );

  const salonRegex = /\b(salon|spa|hair|beauty|grooming|wellness)\b/i;
  const isSalonCategory = !isWorkspaceCategory && !isStudioCategory && !isPetGroomingCategory && (
    salonRegex.test(categoryDisplayName || '') ||
    salonRegex.test(category.category || '') ||
    salonRegex.test(currentMerchant?.category || '') ||
    Boolean(category.metadata?.isWellness)
  );

  const isYogaCategory =
    (categoryDisplayName || '').toLowerCase().includes('yoga') ||
    (categoryDisplayName || '').toLowerCase().includes('meditation') ||
    (category.category || '').toLowerCase().includes('yoga') ||
    (category.category || '').toLowerCase().includes('meditation') ||
    (currentMerchant?.category || '').toLowerCase().includes('yoga') ||
    (currentMerchant?.category || '').toLowerCase().includes('meditation');

  const isFitnessCategory =
    !isYogaCategory && (
      (categoryDisplayName || '').toLowerCase().includes('gym') ||
      (categoryDisplayName || '').toLowerCase().includes('fitness') ||
      (categoryDisplayName || '').toLowerCase().includes('crossfit') ||
      (category.category || '').toLowerCase().includes('gym') ||
      (category.category || '').toLowerCase().includes('fitness') ||
      (currentMerchant?.category || '').toLowerCase().includes('gym') ||
      (currentMerchant?.category || '').toLowerCase().includes('fitness') ||
      Boolean(category.metadata?.isFitness)
    );

  const isAccommodation = !isDining && !isSalonCategory && !isFitnessCategory && !isYogaCategory && !isWorkspaceCategory && (isHotel || isResortVilla || isCamping || isPgOrHostel ||
    (categoryDisplayName || '').toLowerCase().includes('suite') ||
    (categoryDisplayName || '').toLowerCase().includes('stay') ||
    (currentMerchant?.archetype?.toUpperCase() === 'ACCOMMODATION') ||
    ((currentMerchant?.category || '').toLowerCase().includes('hotel') || (currentMerchant?.category || '').toLowerCase().includes('resort')));

  const archetype: Archetype =
    isDining ? 'DINING' :
      (isTurfCategory || isWorkspaceCategory) ? 'RENTAL' :
        isAccommodation ? 'ACCOMMODATION' :
          (isSalonCategory || isFitnessCategory || isYogaCategory || isPetGroomingCategory) ? 'APPOINTMENT' :
            getArchetypeFromCategory(category?.name) ||
            getArchetypeFromCategory(category?.category) ||
            getArchetypeFromCategory(currentMerchant?.category) ||
            'APPOINTMENT';

  const handleSaveDetails = async () => {
    if (isSaving) return;
    if (!serviceName.trim()) {
      alert("Please enter a Listing Name");
      setStep(1);
      return;
    }

    if (gstEnabled && !gstNumber.trim()) {
      alert("Please enter a valid 15-character Business GSTIN Number to apply GST Invoice.");
      return;
    }

    if (gstEnabled && gstNumber.trim().length !== 15) {
      alert("GSTIN must be exactly 15 alphanumeric characters (e.g., 33AAAAA0000A1Z5).");
      return;
    }

    setIsSaving(true);

    const parsedTenureDiscounts = {
      mo3: tenureDiscounts.mo3Pct !== '' ? Number(tenureDiscounts.mo3Pct) : 0,
      mo3Pct: tenureDiscounts.mo3Pct !== '' ? Number(tenureDiscounts.mo3Pct) : 0,
      mo3Price: tenureDiscounts.mo3Price !== '' ? Number(tenureDiscounts.mo3Price) : undefined,
      mo6: tenureDiscounts.mo6Pct !== '' ? Number(tenureDiscounts.mo6Pct) : 0,
      mo6Pct: tenureDiscounts.mo6Pct !== '' ? Number(tenureDiscounts.mo6Pct) : 0,
      mo6Price: tenureDiscounts.mo6Price !== '' ? Number(tenureDiscounts.mo6Price) : undefined,
      mo11: tenureDiscounts.mo11Pct !== '' ? Number(tenureDiscounts.mo11Pct) : 0,
      mo11Pct: tenureDiscounts.mo11Pct !== '' ? Number(tenureDiscounts.mo11Pct) : 0,
      mo11Price: tenureDiscounts.mo11Price !== '' ? Number(tenureDiscounts.mo11Price) : undefined,
    };

    const updatedListing: CatalogListing = {
      id: isCreating ? `list-${Date.now()}` : listingId,
      name: serviceName.trim(),
      imageUrl: imageUrl.trim() || (galleryImages.length > 0 ? galleryImages[0] : undefined),
      images: galleryImages.length > 0 ? galleryImages : (imageUrl.trim() ? [imageUrl.trim()] : []),
      description: description.trim() || undefined,
      active: true,
      price: parseFloat(basePrice) || Number(metadata.fullDayRate) || Number(metadata.weeklyRate) || Number(metadata.monthlyRate) || 0,
      originalPrice: originalPrice ? parseFloat(originalPrice) : undefined,
      discountPercentage: discountPercentage ? parseFloat(discountPercentage) : undefined,
      offerBadge: offerBadge.trim() || undefined,
      bannerTagline: bannerTagline.trim() || undefined,
      priceUnit: (isWorkspaceCategory && (!priceUnit.trim() || priceUnit === 'monthly rent (all inclusive)'))
        ? ((metadata.workspaceMode || 'SEAT_PASS') === 'SEAT_PASS' ? '/ seat / day' : (parseFloat(basePrice) > 0 ? '/ hr' : Number(metadata.fullDayRate || 0) > 0 ? '/ day' : Number(metadata.weeklyRate || 0) > 0 ? '/ wk' : '/ mo'))
        : isPetGroomingCategory
          ? (priceUnit.trim() && priceUnit !== 'monthly rent (all inclusive)' ? priceUnit.trim() : '/ session')
        : isBabysittingCategory
          ? (priceUnit.trim() && priceUnit !== 'monthly rent (all inclusive)' ? priceUnit.trim() : ((metadata.careMode || 'HOURLY') === 'MONTHLY' ? '/ month' : (metadata.careMode === 'FULL_DAY' ? '/ day' : '/ hr')))
          : (priceUnit.trim() || (isTurfCategory ? '/ hour' : isAccommodation ? '/ night' : '/ service')),
      securityDeposit: securityDeposit ? parseFloat(securityDeposit) : undefined,
      isTokenAdvanceEnabled,
      tokenAdvanceAmount: tokenAdvanceAmount ? parseFloat(tokenAdvanceAmount) : undefined,
      foodFacilityProvided,
      foodDeductionAmount: foodDeductionAmount ? parseFloat(foodDeductionAmount) : undefined,
      tenureDiscounts: parsedTenureDiscounts,
      duration: isPetGroomingCategory ? Number(metadata.sessionDuration || 60) : isCaregiverCategory ? Number(metadata.shiftDurationHours || 4) * 60 : 30, // Default duration
      metadata: {
        ...metadata,
        ...(isPetGroomingCategory ? {
          petType: metadata.petType || 'DOG_AND_CAT',
          visitMode: metadata.visitMode || 'BOTH',
          sessionDuration: Number(metadata.sessionDuration || 60),
          vaccinationRequired: metadata.vaccinationRequired !== false,
          mediumFee: Number(metadata.mediumFee || 0),
          largeFee: Number(metadata.largeFee || 0),
          giantFee: Number(metadata.giantFee || 0),
          homeVisitFee: Number(metadata.homeVisitFee || 0),
          offerRate: Number(metadata.offerRate || 0),
          maxPetsPerBooking: Math.max(1, Number(metadata.maxPetsPerBooking || 4)),
        } : {}),
        ...(isCaregiverCategory ? {
          careLocation: metadata.careLocation || 'HOME_VISIT',
          homeVisitFee: (metadata.careLocation || 'HOME_VISIT') === 'CARE_CENTER' ? 0 : Number(metadata.homeVisitFee || 0),
          ageGroups: Array.isArray(metadata.ageGroups) ? metadata.ageGroups : [],
          maxChildren: Math.max(1, Number(metadata.maxChildren || 3)),
          extraChildFee: Number(metadata.extraChildFee || 0),
          shiftDurationHours: Number(metadata.shiftDurationHours || 4),
          yearsExperience: Number(metadata.yearsExperience || 3),
          languages: metadata.languages || 'English, Tamil',
          policeVerified: metadata.policeVerified !== false,
          idVerified: metadata.idVerified !== false,
          cprFirstAidCertified: Boolean(metadata.cprFirstAidCertified),
          offerRate: Number(metadata.offerRate || 0),
          availableDays: Array.isArray(metadata.availableDays) && metadata.availableDays.length > 0
            ? metadata.availableDays
            : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          availableFrom: metadata.availableFrom || '08:00 AM',
          availableTo: metadata.availableTo || '09:00 PM',
          customRateTiers: Array.isArray(metadata.customRateTiers)
            ? metadata.customRateTiers
                .filter((t: any) => Number(t.price || 0) > 0 && (t.isMonthly || Number(t.hours || 0) > 0))
                .map((t: any) => ({
                  hours: t.isMonthly ? 0 : Math.max(1, Math.min(24, Number(t.hours || 4))),
                  isMonthly: Boolean(t.isMonthly),
                  label: String(t.label || '').trim(),
                  price: Number(t.price || 0),
                  ...(t.isMonthly ? {
                    monthlyFrom: String(t.monthlyFrom || metadata.availableFrom || '09:00'),
                    monthlyTo: String(t.monthlyTo || metadata.availableTo || '18:00'),
                  } : {}),
                }))
            : [],
        } : {}),
        ...(isStudioCategory ? {
          maxCapacity: Number(metadata.maxCapacity || 6),
          baseIncludedCrew: Number(metadata.baseIncludedCrew || 4),
          extraCrewFeePerHr: Number(metadata.extraCrewFeePerHr || 0),
        } : {}),
        ...(isWorkspaceCategory ? {
          workspaceType: metadata.workspaceType === 'CUSTOM'
            ? (metadata.customWorkspaceType?.trim() || 'Custom Space')
            : (metadata.workspaceType || 'HOT_DESK'),
          workspaceMode: metadata.workspaceMode === 'CABIN_LEASE' ? 'ROOM_LEASE' : (metadata.workspaceMode || 'SEAT_PASS'),
          hourlyRate: (metadata.workspaceMode || 'SEAT_PASS') === 'ROOM_LEASE' ? (parseFloat(basePrice) || 0) : undefined,
        } : {}),
        gallery: galleryImages.length > 0 ? galleryImages : (imageUrl.trim() ? [imageUrl.trim()] : []),
        addons,
        equipmentAddons: equipmentAddons.trim() || undefined,
        originalPrice: originalPrice ? parseFloat(originalPrice) : undefined,
        discountPercentage: discountPercentage ? parseFloat(discountPercentage) : undefined,
        offerBadge: offerBadge.trim() || undefined,
        bannerTagline: bannerTagline.trim() || undefined,
        priceUnit: (isWorkspaceCategory && (!priceUnit.trim() || priceUnit === 'monthly rent (all inclusive)'))
        ? ((metadata.workspaceMode || 'SEAT_PASS') === 'SEAT_PASS' ? '/ seat / day' : (parseFloat(basePrice) > 0 ? '/ hr' : Number(metadata.fullDayRate || 0) > 0 ? '/ day' : Number(metadata.weeklyRate || 0) > 0 ? '/ wk' : '/ mo'))
        : (priceUnit.trim() || (isTurfCategory ? '/ hour' : isAccommodation ? '/ night' : '/ service')),
        securityDeposit: securityDeposit ? parseFloat(securityDeposit) : undefined,
        isTokenAdvanceEnabled,
        tokenAdvanceAmount: tokenAdvanceAmount ? parseFloat(tokenAdvanceAmount) : undefined,
        foodFacilityProvided,
        foodDeductionAmount: foodDeductionAmount ? parseFloat(foodDeductionAmount) : undefined,
        tenureDiscounts: parsedTenureDiscounts,
        gstEnabled,
        gstPercentage: gstEnabled ? gstPercentage : 0,
        gstNumber: gstEnabled ? gstNumber : undefined
      },
      // Direct root attributes for instant compatibility with consumer app & templates
      gstEnabled,
      gstPercentage: gstEnabled ? gstPercentage : 0,
      gstNumber: gstEnabled ? gstNumber : undefined,
      bedType: metadata.bedType,
      sizeSqFt: metadata.sizeSqFt ? Number(metadata.sizeSqFt) : undefined,
      maxGuests: metadata.maxGuests ? Number(metadata.maxGuests) : undefined,
      totalUnits: metadata.totalUnits ? Number(metadata.totalUnits) : undefined,
      inventoryLeft: metadata.totalUnits ? Number(metadata.totalUnits) : undefined,
      checkInTime: metadata.checkInTime,
      checkOutTime: metadata.checkOutTime,
      viewType: metadata.viewType,
      petPolicy: metadata.petPolicy,
      cancellationPolicy: metadata.cancellationPolicy,
      mealPlanOptions: metadata.mealPlanOptions,
      perks: Array.isArray(metadata.perks)
        ? metadata.perks
        : typeof metadata.perks === 'string' && metadata.perks.trim() !== ''
          ? metadata.perks.split(',').map((s: string) => s.trim())
          : [],
      amenities: Array.isArray(metadata.amenities)
        ? metadata.amenities
        : typeof metadata.amenities === 'string' && metadata.amenities.trim() !== ''
          ? metadata.amenities.split(',').map((s: string) => s.trim())
          : []
    } as any;

    let updatedListings = category.listings || [];
    if (isCreating) {
      updatedListings = [...updatedListings, updatedListing];
    } else {
      updatedListings = updatedListings.map(l => l.id === updatedListing.id ? updatedListing : l);
    }

    const updatedCategory = {
      ...category,
      listings: updatedListings,
      metadata: {
        ...(category.metadata || {}),
        listings: updatedListings
      }
    };

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`custom_service_override_${serviceId}`, JSON.stringify(updatedCategory));
        localStorage.setItem(`custom_listing_override_${updatedListing.id}`, JSON.stringify(updatedListing));
        // Direct event dispatch to notify listening windows/tabs instantly
        window.dispatchEvent(new Event('storage'));
      } catch (err) {
        console.warn('Failed to save to localStorage', err);
      }
    }

    // Wait for backend sync so Customer App immediately sees the updated values
    try {
      await updateService(updatedCategory);
    } finally {
      setIsSaving(false);
    }
    router.push(`/workspace/my-services/${serviceId}`);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-24 font-sans max-w-7xl mx-auto px-2 sm:px-4">

      {/* 1. Header Strip - Clean Non-Overlapping Bar */}
      <div className="px-6 py-4 rounded-2xl bg-white dark:bg-[#0f1624] border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            onClick={() => router.push(`/workspace/my-services/${serviceId}`)}
            className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-[#ff6325] font-bold mb-1 transition-colors cursor-pointer"
          >
            <ArrowLeft size={13} /> Back to <span className="capitalize">{categoryDisplayName}</span>
          </button>
          <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>{isCreating ? 'Add Bookable Unit' : 'Edit Unit Details'}</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#ff6325]/10 text-[#ff6325] font-black uppercase tracking-wider">
              {categoryDisplayName}
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          {!isCreating && !isCaregiverCategory && !isPetGroomingCategory && !isWorkspaceCategory && !isStudioCategory && !isDining && (
            <button
              type="button"
              onClick={() => router.push(`/workspace/my-services/${serviceId}/listing/${listingId}/slots`)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-800 dark:text-white font-bold text-xs transition-colors cursor-pointer border border-slate-200/80 dark:border-white/10 shadow-xs"
              title="Configure hourly booking slots & pricing"
            >
              <Calendar size={14} className="text-[#ff6325]" />
              <span>Manage Slots</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => router.push(`/workspace/my-services/${serviceId}`)}
            className="px-4 py-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 font-bold text-xs transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveDetails}
            disabled={isSaving}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#ff6325] to-[#e04e13] hover:brightness-110 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-[#ff6325]/20 active:scale-95 cursor-pointer ${isSaving ? 'opacity-80 cursor-wait' : ''}`}
          >
            {isSaving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Saving Unit...</span>
              </>
            ) : (
              <>
                <Save size={15} /> <span>{isCreating ? 'Save & Publish Unit' : 'Save Changes'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. Responsive 2-Column Executive Studio Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* Left Column: Comprehensive Form (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">

          {/* Section 1: Overview & Pricing */}
          <div className="bg-white dark:bg-[#0f1624] rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-sm overflow-hidden transition-all hover:shadow-md">
            {/* Top Accent Bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#ff6325] via-amber-500 to-[#0a3161]" />

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full bg-[#ff6325] ring-4 ring-[#ff6325]/15" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    1. Unit Overview & Pricing
                  </h2>
                </div>
                <span className="text-[11px] font-bold text-slate-400">Step 1 of {(isDining || isWorkspaceCategory || isStudioCategory || isPetGroomingCategory || isCaregiverCategory || isEventOrganizerCategory) ? 3 : 4}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2 space-y-2">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                    {isDining
                      ? 'Table / Seating Unit Title'
                      : isTurfCategory
                      ? 'Pitch / Court / Unit Title'
                      : isPetGroomingCategory
                      ? 'Grooming Package Title'
                      : isElderCareCategory
                      ? 'Elder Care / Senior Support Package Title'
                      : isEventOrganizerCategory
                      ? 'Event Package Title'
                      : isBabysittingCategory
                      ? 'Childcare / Babysitting Package Title'
                      : isYogaCategory
                      ? 'Batch Discipline & Title'
                      : isFitnessCategory
                      ? 'Pass / Membership Title'
                      : 'Unit / Listing Title'} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    placeholder={
                      isWorkspaceCategory
                        ? "e.g. Open Hot Desk Zone, 10-Seater Glass Boardroom, 50-Seater Conference Hall"
                        : isStudioCategory
                        ? "e.g. Soundproof 4-Mic Audio Podcast Suite, 4K Video Podcast Room, Cyclorama Floor"
                        : isDining
                        ? "e.g. Cozy Couple Table (2 Seater), Prime Family Booth (4 Seater), Royal PDR"
                        : isTurfCategory
                        ? "e.g. 7-a-side Main Astro Turf A, 5s Cage Pitch B, Box Cricket Arena"
                        : isPetGroomingCategory
                      ? 'Grooming Package Title'
                      : isElderCareCategory
                      ? 'e.g. Certified Post-Surgery Nurse, 12h Senior Companion, Dementia Care'
                      : isEventOrganizerCategory
                      ? 'e.g. Royal Wedding Full Planning, Corporate Summit Production, Kids Birthday Bash'
                      : isBabysittingCategory
                      ? 'e.g. Certified Infant & Toddler Sitter, Evening Date-Night Care, Full-Day Nanny'
                      : isYogaCategory
                        ? "e.g. Traditional Hatha Yoga Sunrise Batch, Sunset Sound Bath & Meditation"
                        : isFitnessCategory
                        ? "e.g. Full Day Open Gym & Steam Pass, Monthly Unlimited Access"
                        : isHotel
                          ? "e.g. Deluxe AC Room, Executive Suite, Standard Non-AC Room"
                          : isCamping
                            ? "e.g. 2-Person Alpine Tent, Luxury Glamping Pod, Riverside Dome"
                            : "e.g. 3BHK Private Pool Villa, Sunset Hill View Cottage, Deluxe Suite"
                    }
                    className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-semibold text-sm focus:border-[#ff6325] focus:bg-white dark:focus:bg-[#131d2e] outline-none transition-all shadow-xs"
                    required
                  />
                </div>

                {/* If Co-working / Office / Meeting Room: Dedicated Full-Page Workspace Setup */}
                {isWorkspaceCategory ? (
                  <div className="md:col-span-2 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Space / Room Type <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={['HOT_DESK', 'DEDICATED_DESK', 'PRIVATE_CABIN', 'MEETING_ROOM', 'CONFERENCE_HALL', 'TRAINING_ROOM'].includes(metadata.workspaceType) ? metadata.workspaceType : (metadata.workspaceType ? 'CUSTOM' : 'HOT_DESK')}
                          onChange={(e) => {
                            const wt = e.target.value;
                            if (wt === 'CUSTOM') {
                              setMetadata({ ...metadata, workspaceType: 'CUSTOM', customWorkspaceType: metadata.customWorkspaceType || '' });
                            } else {
                              const autoMode = (wt === 'HOT_DESK' || wt === 'DEDICATED_DESK') ? 'SEAT_PASS' : 'ROOM_LEASE';
                              setMetadata({ ...metadata, workspaceType: wt, workspaceMode: autoMode });
                            }
                          }}
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-semibold text-sm focus:border-[#ff6325] outline-none"
                        >
                          <option value="HOT_DESK">Hot Desk (Day Pass)</option>
                          <option value="DEDICATED_DESK">Dedicated / Quiet Desk</option>
                          <option value="PRIVATE_CABIN">Private Day Cabin</option>
                          <option value="MEETING_ROOM">Meeting Room / Boardroom</option>
                          <option value="CONFERENCE_HALL">Conference Hall</option>
                          <option value="TRAINING_ROOM">Training / Classroom</option>
                          <option value="CUSTOM">+ Custom Space / Room Type</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Space Inventory Mode <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setMetadata({ ...metadata, workspaceMode: 'SEAT_PASS' })}
                            className={`text-left px-3.5 py-2.5 rounded-2xl border transition-all cursor-pointer ${
                              (metadata.workspaceMode || 'SEAT_PASS') === 'SEAT_PASS'
                                ? 'border-[#ff6325] bg-[#ff6325]/10 ring-1 ring-[#ff6325]'
                                : 'border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] hover:border-slate-300'
                            }`}
                          >
                            <span className="text-xs font-black text-slate-900 dark:text-white block">🪑 Shared Seats</span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Per-seat (Day / Wk / Mo)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setMetadata({ ...metadata, workspaceMode: 'ROOM_LEASE' })}
                            className={`text-left px-3.5 py-2.5 rounded-2xl border transition-all cursor-pointer ${
                              (metadata.workspaceMode || 'SEAT_PASS') !== 'SEAT_PASS'
                                ? 'border-[#ff6325] bg-[#ff6325]/10 ring-1 ring-[#ff6325]'
                                : 'border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] hover:border-slate-300'
                            }`}
                          >
                            <span className="text-xs font-black text-slate-900 dark:text-white block">🏢 Exclusive Room / Cabin</span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">Hr / Day / Wk / Mo rates</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {(metadata.workspaceType === 'CUSTOM' || (metadata.workspaceType && !['HOT_DESK', 'DEDICATED_DESK', 'PRIVATE_CABIN', 'MEETING_ROOM', 'CONFERENCE_HALL', 'TRAINING_ROOM'].includes(metadata.workspaceType))) && (
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Custom Space / Room Type Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={metadata.customWorkspaceType ?? (metadata.workspaceType !== 'CUSTOM' ? metadata.workspaceType : '')}
                          onChange={(e) => setMetadata({ ...metadata, workspaceType: 'CUSTOM', customWorkspaceType: e.target.value })}
                          placeholder="e.g. Executive Podcast Pod, Design Thinking Lab, Quiet Focus Booth"
                          className="w-full px-4 py-3 rounded-2xl border border-[#ff6325]/50 bg-orange-50/30 dark:bg-[#162033] text-slate-900 dark:text-white font-semibold text-sm focus:border-[#ff6325] outline-none"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {(() => {
                        const rawFloor = String(metadata.floorSize || '');
                        const parts = rawFloor.split(' • ');
                        const floorVal = parts.find((p: string) => p && !/sq\.?\s*ft/i.test(p)) || '';
                        const areaMatch = rawFloor.match(/([\d,]+)\s*sq\.?\s*ft/i);
                        const areaVal = areaMatch ? areaMatch[1].replace(/,/g, '') : (/^\d+$/.test(rawFloor.trim()) ? rawFloor.trim() : '');
                        const floorPresets = ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor', '5th Floor', 'Rooftop'];
                        const buildFloorSize = (fl: string, ar: string) => {
                          const arNum = ar.replace(/\D/g, '');
                          const arClean = arNum ? `${Number(arNum).toLocaleString('en-IN')} sq.ft` : '';
                          if (fl.trim() && arClean) return `${fl} • ${arClean}`;
                          return fl || arClean || '';
                        };
                        return (
                          <div className="space-y-1.5">
                            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                              Floor &amp; Area (sq.ft)
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              {isCustomFloor || (floorVal && !floorPresets.includes(floorVal)) ? (
                                <div className="relative">
                                  <input
                                    type="text"
                                    value={floorVal}
                                    onChange={(e) => setMetadata({ ...metadata, floorSize: buildFloorSize(e.target.value, areaVal) })}
                                    placeholder="e.g. Mezzanine"
                                    className="w-full pl-3 pr-7 py-3 rounded-2xl border border-[#ff6325]/50 bg-orange-50/30 dark:bg-[#162033] text-slate-900 dark:text-white font-semibold text-xs focus:border-[#ff6325] outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsCustomFloor(false);
                                      if (!floorPresets.includes(floorVal)) {
                                        setMetadata({ ...metadata, floorSize: buildFloorSize('', areaVal) });
                                      }
                                    }}
                                    title="Back to floor list"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#ff6325] text-xs font-bold cursor-pointer"
                                  >
                                    ✕
                                  </button>
                                </div>
                              ) : (
                                <select
                                  value={floorVal}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (v === 'CUSTOM') {
                                      setMetadata({ ...metadata, floorSize: buildFloorSize('', areaVal) });
                                      setIsCustomFloor(true);
                                    } else {
                                      setMetadata({ ...metadata, floorSize: buildFloorSize(v, areaVal) });
                                    }
                                  }}
                                  className="w-full px-3 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-semibold text-xs focus:border-[#ff6325] outline-none cursor-pointer"
                                >
                                  <option value="">Select Floor</option>
                                  {floorPresets.map((fp) => (
                                    <option key={fp} value={fp}>{fp}</option>
                                  ))}
                                  <option value="CUSTOM">+ Custom Zone...</option>
                                </select>
                              )}
                              <div className="relative">
                                <input
                                  type="number"
                                  min="0"
                                  value={areaVal}
                                  onChange={(e) => setMetadata({ ...metadata, floorSize: buildFloorSize(floorVal, e.target.value) })}
                                  placeholder="1400"
                                  className="w-full pl-3 pr-10 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-bold text-xs focus:border-[#ff6325] outline-none"
                                />
                                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 pointer-events-none">sq.ft</span>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          {(metadata.workspaceMode || 'SEAT_PASS') === 'SEAT_PASS' ? 'Total Seats / Day' : 'Max Seating Capacity'} <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={metadata.maxCapacity ?? ((metadata.workspaceMode || 'SEAT_PASS') === 'SEAT_PASS' ? 25 : 10)}
                          onChange={(e) => setMetadata({ ...metadata, maxCapacity: Math.max(1, Number(e.target.value) || 1) })}
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-sm focus:border-[#ff6325] outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider truncate">
                          {(metadata.workspaceMode || 'SEAT_PASS') === 'SEAT_PASS' ? 'Day Pass Price / Seat (₹) *' : 'Hourly Rate (₹ / hr)'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={basePrice}
                          onChange={(e) => setBasePrice(e.target.value)}
                          placeholder={(metadata.workspaceMode || 'SEAT_PASS') === 'SEAT_PASS' ? '599' : '1200 (0 = Day/Mo only)'}
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-sm focus:border-[#ff6325] outline-none"
                        />
                      </div>
                    </div>

                    {(metadata.workspaceMode || 'SEAT_PASS') === 'SEAT_PASS' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-slate-500 uppercase">Weekly / 5-Day Pass (₹ Optional)</label>
                          <input
                            type="number"
                            min="0"
                            value={metadata.weeklyRate || ''}
                            onChange={(e) => setMetadata({ ...metadata, weeklyRate: Math.max(0, Number(e.target.value) || 0) })}
                            placeholder="e.g. 2499"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-slate-500 uppercase">Monthly Flexi Pass (₹ Optional)</label>
                          <input
                            type="number"
                            min="0"
                            value={metadata.monthlyRate || ''}
                            onChange={(e) => setMetadata({ ...metadata, monthlyRate: Math.max(0, Number(e.target.value) || 0) })}
                            placeholder="e.g. 6999"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        {(() => {
                          const hoursPresets = [
                            '09:00 AM – 08:00 PM • Mon-Sat',
                            '09:00 AM – 06:00 PM • Mon-Fri',
                            '08:00 AM – 10:00 PM • All Days',
                            '24/7 Access • All Days',
                          ];
                          const curH = String(metadata.layouts || '');
                          const isCustomH = Boolean(curH) && !hoursPresets.includes(curH);
                          return (
                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-bold text-slate-500 uppercase">Access Hours</label>
                              {isCustomHours || isCustomH ? (
                                <div className="relative">
                                  <input
                                    type="text"
                                    value={curH}
                                    onChange={(e) => setMetadata({ ...metadata, layouts: e.target.value })}
                                    placeholder="e.g. 10:00 AM – 07:00 PM • Mon-Sat"
                                    className="w-full pl-3 pr-7 py-2.5 rounded-xl border border-[#ff6325]/50 bg-orange-50/30 dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsCustomHours(false);
                                      if (!hoursPresets.includes(curH)) {
                                        setMetadata({ ...metadata, layouts: '' });
                                      }
                                    }}
                                    title="Back to preset hours"
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#ff6325] text-xs font-bold cursor-pointer"
                                  >
                                    ✕
                                  </button>
                                </div>
                              ) : (
                                <select
                                  value={curH}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    if (v === 'CUSTOM') {
                                      setIsCustomHours(true);
                                    } else {
                                      setMetadata({ ...metadata, layouts: v });
                                    }
                                  }}
                                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325] cursor-pointer"
                                >
                                  <option value="">Select Access Hours</option>
                                  {hoursPresets.map((hp) => (
                                    <option key={hp} value={hp}>{hp}</option>
                                  ))}
                                  <option value="CUSTOM">+ Custom Hours...</option>
                                </select>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    ) : (
                      <div className="space-y-3 p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          Fill whichever booking packages you want customers to see (leave blank to hide):
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-bold text-slate-500 uppercase">Min Hours</label>
                            <select
                              value={metadata.minHours || 1}
                              onChange={(e) => setMetadata({ ...metadata, minHours: Number(e.target.value) || 1 })}
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                            >
                              <option value={1}>1 Hour</option>
                              <option value={2}>2 Hours</option>
                              <option value={4}>4 Hours</option>
                            </select>
                          </div>
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-bold text-slate-500 uppercase">Half-Day (₹ / 4h)</label>
                            <input
                              type="number"
                              min="0"
                              value={metadata.halfDayRate || ''}
                              onChange={(e) => setMetadata({ ...metadata, halfDayRate: Math.max(0, Number(e.target.value) || 0) })}
                              placeholder="e.g. 3200"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-bold text-slate-500 uppercase">Full-Day (₹ / 8h)</label>
                            <input
                              type="number"
                              min="0"
                              value={metadata.fullDayRate || ''}
                              onChange={(e) => setMetadata({ ...metadata, fullDayRate: Math.max(0, Number(e.target.value) || 0) })}
                              placeholder="e.g. 5800"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-bold text-slate-500 uppercase">Weekly Lease (₹ Optional)</label>
                            <input
                              type="number"
                              min="0"
                              value={metadata.weeklyRate || ''}
                              onChange={(e) => setMetadata({ ...metadata, weeklyRate: Math.max(0, Number(e.target.value) || 0) })}
                              placeholder="e.g. 14999"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-bold text-slate-500 uppercase">Monthly Lease (₹ Optional)</label>
                            <input
                              type="number"
                              min="0"
                              value={metadata.monthlyRate || ''}
                              onChange={(e) => setMetadata({ ...metadata, monthlyRate: Math.max(0, Number(e.target.value) || 0) })}
                              placeholder="e.g. 42000"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-bold text-slate-500 uppercase">Layouts (Comma)</label>
                            <input
                              type="text"
                              value={metadata.layouts || ''}
                              onChange={(e) => setMetadata({ ...metadata, layouts: e.target.value })}
                              placeholder="Boardroom, Theatre"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Promotional Offer & Discount (Optional) */}
                    <div className="p-4 rounded-2xl bg-rose-50/50 dark:bg-rose-950/15 border border-rose-200/70 dark:border-rose-900/40 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm">🏷️</span>
                          <div>
                            <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider block">
                              Promotional Offer &amp; Discount <span className="text-slate-400 font-normal normal-case">(Optional)</span>
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                              Enter a lower offer price than your standard rate above — customer sees strikethrough + % OFF and pays the offer price.
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {/* 1. Day Pass / Hourly Offer Price */}
                        {Number(basePrice || 0) > 0 && (() => {
                          const std = Number(basePrice || 0);
                          const off = Number(metadata.dayOfferRate || 0);
                          const valid = off > 0 && off < std;
                          const pct = valid ? Math.round(((std - off) / std) * 100) : 0;
                          return (
                            <div className="space-y-1">
                              <label className="flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                <span>{(metadata.workspaceMode || 'SEAT_PASS') === 'ROOM_LEASE' ? 'Hourly Offer (₹)' : 'Day Pass Offer (₹)'}</span>
                                {valid && <span className="text-emerald-600 font-black">-{pct}% OFF</span>}
                              </label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={metadata.dayOfferRate || ''}
                                  onChange={(e) => {
                                    const val = Math.max(0, Number(e.target.value) || 0);
                                    setMetadata({ ...metadata, dayOfferRate: val });
                                  }}
                                  placeholder={`e.g. ${Math.round(std * 0.8)} (< ₹${std})`}
                                  className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                />
                              </div>
                              <span className={`text-[10px] block ${valid ? 'text-emerald-600 font-semibold' : off >= std && off > 0 ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
                                {valid ? `Shows: ₹${std.toLocaleString()} → ₹${off.toLocaleString()}` : off >= std && off > 0 ? `Enter less than ₹${std.toLocaleString()}` : `Standard: ₹${std.toLocaleString()}`}
                              </span>
                            </div>
                          );
                        })()}

                        {/* 2. Half-Day Offer (Room Lease only) */}
                        {metadata.workspaceMode === 'ROOM_LEASE' && Number(metadata.halfDayRate || 0) > 0 && (() => {
                          const std = Number(metadata.halfDayRate || 0);
                          const off = Number(metadata.halfDayOfferRate || 0);
                          const valid = off > 0 && off < std;
                          const pct = valid ? Math.round(((std - off) / std) * 100) : 0;
                          return (
                            <div className="space-y-1">
                              <label className="flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                <span>Half-Day Offer (₹)</span>
                                {valid && <span className="text-emerald-600 font-black">-{pct}% OFF</span>}
                              </label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={metadata.halfDayOfferRate || ''}
                                  onChange={(e) => setMetadata({ ...metadata, halfDayOfferRate: Math.max(0, Number(e.target.value) || 0) })}
                                  placeholder={`e.g. ${Math.round(std * 0.8)} (< ₹${std})`}
                                  className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                />
                              </div>
                              <span className={`text-[10px] block ${valid ? 'text-emerald-600 font-semibold' : off >= std && off > 0 ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
                                {valid ? `Shows: ₹${std.toLocaleString()} → ₹${off.toLocaleString()}` : off >= std && off > 0 ? `Enter less than ₹${std.toLocaleString()}` : `Standard: ₹${std.toLocaleString()}`}
                              </span>
                            </div>
                          );
                        })()}

                        {/* 3. Full-Day Offer (Room Lease only) */}
                        {metadata.workspaceMode === 'ROOM_LEASE' && Number(metadata.fullDayRate || 0) > 0 && (() => {
                          const std = Number(metadata.fullDayRate || 0);
                          const off = Number(metadata.fullDayOfferRate || 0);
                          const valid = off > 0 && off < std;
                          const pct = valid ? Math.round(((std - off) / std) * 100) : 0;
                          return (
                            <div className="space-y-1">
                              <label className="flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                <span>Full-Day Offer (₹)</span>
                                {valid && <span className="text-emerald-600 font-black">-{pct}% OFF</span>}
                              </label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={metadata.fullDayOfferRate || ''}
                                  onChange={(e) => setMetadata({ ...metadata, fullDayOfferRate: Math.max(0, Number(e.target.value) || 0) })}
                                  placeholder={`e.g. ${Math.round(std * 0.8)} (< ₹${std})`}
                                  className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                />
                              </div>
                              <span className={`text-[10px] block ${valid ? 'text-emerald-600 font-semibold' : off >= std && off > 0 ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
                                {valid ? `Shows: ₹${std.toLocaleString()} → ₹${off.toLocaleString()}` : off >= std && off > 0 ? `Enter less than ₹${std.toLocaleString()}` : `Standard: ₹${std.toLocaleString()}`}
                              </span>
                            </div>
                          );
                        })()}

                        {/* 4. Weekly Offer Price */}
                        {Number(metadata.weeklyRate || 0) > 0 && (() => {
                          const std = Number(metadata.weeklyRate || 0);
                          const off = Number(metadata.weeklyOfferRate || 0);
                          const valid = off > 0 && off < std;
                          const pct = valid ? Math.round(((std - off) / std) * 100) : 0;
                          return (
                            <div className="space-y-1">
                              <label className="flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                <span>Weekly Offer (₹)</span>
                                {valid && <span className="text-emerald-600 font-black">-{pct}% OFF</span>}
                              </label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={metadata.weeklyOfferRate || ''}
                                  onChange={(e) => setMetadata({ ...metadata, weeklyOfferRate: Math.max(0, Number(e.target.value) || 0) })}
                                  placeholder={`e.g. ${Math.round(std * 0.8)} (< ₹${std})`}
                                  className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                />
                              </div>
                              <span className={`text-[10px] block ${valid ? 'text-emerald-600 font-semibold' : off >= std && off > 0 ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
                                {valid ? `Shows: ₹${std.toLocaleString()} → ₹${off.toLocaleString()}` : off >= std && off > 0 ? `Enter less than ₹${std.toLocaleString()}` : `Standard: ₹${std.toLocaleString()}`}
                              </span>
                            </div>
                          );
                        })()}

                        {/* 5. Monthly Offer Price */}
                        {Number(metadata.monthlyRate || 0) > 0 && (() => {
                          const std = Number(metadata.monthlyRate || 0);
                          const off = Number(metadata.monthlyOfferRate || 0);
                          const valid = off > 0 && off < std;
                          const pct = valid ? Math.round(((std - off) / std) * 100) : 0;
                          return (
                            <div className="space-y-1">
                              <label className="flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                                <span>Monthly Offer (₹)</span>
                                {valid && <span className="text-emerald-600 font-black">-{pct}% OFF</span>}
                              </label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={metadata.monthlyOfferRate || ''}
                                  onChange={(e) => setMetadata({ ...metadata, monthlyOfferRate: Math.max(0, Number(e.target.value) || 0) })}
                                  placeholder={`e.g. ${Math.round(std * 0.75)} (< ₹${std})`}
                                  className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                />
                              </div>
                              <span className={`text-[10px] block ${valid ? 'text-emerald-600 font-semibold' : off >= std && off > 0 ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
                                {valid ? `Shows: ₹${std.toLocaleString()} → ₹${off.toLocaleString()}` : off >= std && off > 0 ? `Enter less than ₹${std.toLocaleString()}` : `Standard: ₹${std.toLocaleString()}`}
                              </span>
                            </div>
                          );
                        })()}

                        {/* 6. Deal Label / Offer Badge */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                            Deal Label / Offer Badge
                          </label>
                          <input
                            type="text"
                            value={offerBadge}
                            onChange={(e) => setOfferBadge(e.target.value)}
                            placeholder="e.g. Early Bird Offer"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                          <span className="text-[10px] text-slate-400 block">
                            Shown as ⚡ highlight box on customer card
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Included Amenities &amp; AV Tech
                        </label>
                        <textarea
                          rows={2}
                          value={metadata.includedGear || ''}
                          onChange={(e) => setMetadata({ ...metadata, includedGear: e.target.value })}
                          placeholder="e.g. 1 Gbps Wi-Fi, 4K TV / Projector, Whiteboard, Unlimited Tea & Coffee"
                          className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white text-sm font-medium focus:border-[#ff6325] outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Workspace Rules &amp; Check-in Policy
                        </label>
                        <textarea
                          rows={2}
                          value={metadata.studioRules || ''}
                          onChange={(e) => setMetadata({ ...metadata, studioRules: e.target.value })}
                          placeholder="e.g. Valid Govt ID at reception, silent zone in hot desk area"
                          className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white text-sm font-medium focus:border-[#ff6325] outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ) : isStudioCategory ? (
                  <div className="md:col-span-2 space-y-5">
                    {(() => {
                      const isPod = ['podcast', 'recording'].some((k) =>
                        (categoryDisplayName || '').toLowerCase().includes(k) ||
                        (category.category || '').toLowerCase().includes(k) ||
                        (currentMerchant?.category || '').toLowerCase().includes(k)
                      );
                      const typePresets = isPod
                        ? [
                            { value: 'AUDIO_PODCAST', label: '🎙️ Audio Podcast Room' },
                            { value: 'VIDEO_PODCAST', label: '🎬 Video Podcast Suite' },
                            { value: 'RECORDING_BOOTH', label: '🎧 Soundproof Recording Booth' },
                            { value: 'MIXING_SUITE', label: '🎛️ Mixing & Mastering Suite' },
                          ]
                        : [
                            { value: 'PHOTOGRAPHY', label: '📸 Photography Studio Floor' },
                            { value: 'DANCE', label: '💃 Dance / Rehearsal Floor' },
                            { value: 'MULTIPURPOSE', label: '🎬 Multipurpose Production Studio' },
                          ];
                      const curType = metadata.studioType || typePresets[0].value;
                      const isCustomType = curType === 'CUSTOM' || !typePresets.some((p) => p.value === curType);
                      const floorPresets = ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', 'Basement Soundproof', 'Top Floor'];
                      const rawFs = String(metadata.floorSize || '');
                      const fsParts = rawFs.split('•').map((s: string) => s.trim()).filter(Boolean);
                      const floorPart = fsParts.find((p: string) => !/sq\.?\s*ft/i.test(p)) || '';
                      const areaPart = (fsParts.find((p: string) => /sq\.?\s*ft/i.test(p)) || '').replace(/[^\d]/g, '');
                      const showCustomFloor = isCustomFloor || (Boolean(floorPart) && !floorPresets.includes(floorPart));
                      const buildStudioSize = (fl: string, ar: string) => {
                        const cleanAr = ar.replace(/[^\d]/g, '');
                        return [fl, cleanAr ? `${cleanAr} sq.ft` : ''].filter(Boolean).join(' • ');
                      };
                      const stdHr = Number(basePrice || 0);
                      const stdHalf = Number(metadata.halfDayRate || 0);
                      const stdFull = Number(metadata.fullDayRate || 0);

                      return (
                        <>
                          {/* 1. Room Type, Acoustic Rating & Floor Size */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                                {isPod ? 'Recording Room Type' : 'Studio Floor Type'} <span className="text-red-500">*</span>
                              </label>
                              <select
                                value={isCustomType ? 'CUSTOM' : curType}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setMetadata({ ...metadata, studioType: val, customStudioType: val === 'CUSTOM' ? (metadata.customStudioType || '') : '' });
                                }}
                                className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-semibold text-xs focus:border-[#ff6325] outline-none cursor-pointer"
                              >
                                {typePresets.map((p) => (
                                  <option key={p.value} value={p.value}>{p.label}</option>
                                ))}
                                <option value="CUSTOM">+ Custom Room Type...</option>
                              </select>
                              {isCustomType && (
                                <input
                                  type="text"
                                  value={metadata.customStudioType ?? (curType !== 'CUSTOM' ? curType : '')}
                                  onChange={(e) => setMetadata({ ...metadata, studioType: 'CUSTOM', customStudioType: e.target.value })}
                                  placeholder="e.g. Foley & Voiceover Suite"
                                  className="w-full mt-1.5 px-3 py-2 rounded-xl border border-[#ff6325]/50 bg-orange-50/30 dark:bg-[#162033] text-xs font-semibold text-slate-900 dark:text-white outline-none"
                                />
                              )}
                            </div>

                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                                Floor &amp; Area (sq.ft)
                              </label>
                              <div className="grid grid-cols-2 gap-2">
                                {showCustomFloor ? (
                                  <div className="relative">
                                    <input
                                      type="text"
                                      value={floorPart}
                                      onChange={(e) => setMetadata({ ...metadata, floorSize: buildStudioSize(e.target.value, areaPart) })}
                                      placeholder="e.g. Studio Wing B"
                                      className="w-full pl-3 pr-7 py-3 rounded-2xl border border-[#ff6325]/60 bg-orange-50/30 dark:bg-[#162033] text-slate-900 dark:text-white font-semibold text-xs outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsCustomFloor(false);
                                        setMetadata({ ...metadata, floorSize: buildStudioSize('', areaPart) });
                                      }}
                                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ) : (
                                  <select
                                    value={floorPart}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      if (v === 'CUSTOM') {
                                        setIsCustomFloor(true);
                                        setMetadata({ ...metadata, floorSize: buildStudioSize('', areaPart) });
                                      } else {
                                        setMetadata({ ...metadata, floorSize: buildStudioSize(v, areaPart) });
                                      }
                                    }}
                                    className="w-full px-3 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-semibold text-xs outline-none cursor-pointer"
                                  >
                                    <option value="">Select Floor</option>
                                    {floorPresets.map((fp) => (
                                      <option key={fp} value={fp}>{fp}</option>
                                    ))}
                                    <option value="CUSTOM">+ Custom Zone...</option>
                                  </select>
                                )}
                                <div className="relative">
                                  <input
                                    type="number"
                                    min="0"
                                    value={areaPart}
                                    onChange={(e) => setMetadata({ ...metadata, floorSize: buildStudioSize(floorPart, e.target.value) })}
                                    placeholder="400"
                                    className="w-full pl-3 pr-10 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-bold text-xs outline-none"
                                  />
                                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 pointer-events-none">sq.ft</span>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                                {isPod ? 'Soundproofing & Mic Count' : 'Acoustic / Lighting Spec'}
                              </label>
                              <input
                                type="text"
                                value={metadata.acousticSpecs || ''}
                                onChange={(e) => setMetadata({ ...metadata, acousticSpecs: e.target.value })}
                                placeholder={isPod ? 'e.g. STC 55+ Soundproof • 4 × Shure SM7B' : 'e.g. Cyclorama Wall • Godox Pro Strobes'}
                                className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-semibold text-xs focus:border-[#ff6325] outline-none"
                              />
                            </div>
                          </div>

                          {/* 2. Hourly Pricing, Min Hours, Half-Day & Full-Day */}
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase">Hourly Rate (₹ / hr) *</label>
                              <input
                                type="number"
                                min="0"
                                value={basePrice}
                                onChange={(e) => setBasePrice(e.target.value)}
                                placeholder="e.g. 1800"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-black text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-bold text-slate-500 uppercase">Min Hours</label>
                              <select
                                value={Number(metadata.minHours || 1)}
                                onChange={(e) => setMetadata({ ...metadata, minHours: Number(e.target.value) || 1 })}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325] cursor-pointer"
                              >
                                <option value={1}>1 Hour</option>
                                <option value={2}>2 Hours</option>
                                <option value={3}>3 Hours</option>
                                <option value={4}>4 Hours</option>
                              </select>
                            </div>
                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-bold text-slate-500 uppercase">Half-Day (₹ / 4h Opt.)</label>
                              <input
                                type="number"
                                min="0"
                                value={metadata.halfDayRate || ''}
                                onChange={(e) => setMetadata({ ...metadata, halfDayRate: Math.max(0, Number(e.target.value) || 0) })}
                                placeholder="e.g. 6400"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-bold text-slate-500 uppercase">Full-Day (₹ / 8h Opt.)</label>
                              <input
                                type="number"
                                min="0"
                                value={metadata.fullDayRate || ''}
                                onChange={(e) => setMetadata({ ...metadata, fullDayRate: Math.max(0, Number(e.target.value) || 0) })}
                                placeholder="e.g. 11500"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                              />
                            </div>
                          </div>

                          {/* 3. Capacity, Extra Guest Fee, Technician & Recording Format */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                                {isPod ? 'Max Guests Allowed *' : 'Max Crew Capacity *'}
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={metadata.maxCapacity ?? 6}
                                onChange={(e) => setMetadata({ ...metadata, maxCapacity: e.target.value === '' ? '' : Math.max(1, Number(e.target.value)) })}
                                onBlur={() => {
                                  if (!metadata.maxCapacity || Number(metadata.maxCapacity) < 1) {
                                    setMetadata({ ...metadata, maxCapacity: 6 });
                                  }
                                }}
                                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-sm font-black text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                                {isPod ? 'Base Included Guests' : 'Base Included Crew'}
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={metadata.baseIncludedCrew ?? 4}
                                onChange={(e) => setMetadata({ ...metadata, baseIncludedCrew: e.target.value === '' ? '' : Math.max(1, Number(e.target.value)) })}
                                onBlur={() => {
                                  if (!metadata.baseIncludedCrew || Number(metadata.baseIncludedCrew) < 1) {
                                    setMetadata({ ...metadata, baseIncludedCrew: 4 });
                                  }
                                }}
                                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                              />
                              {Number(metadata.baseIncludedCrew || 0) > Number(metadata.maxCapacity || 0) && Number(metadata.maxCapacity || 0) > 0 && (
                                <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                  ⚠️ Base Included ({metadata.baseIncludedCrew}) exceeds Max Guests ({metadata.maxCapacity}). Increase Max Guests to allow extra guests.
                                </p>
                              )}
                            </div>
                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                                Extra Guest Fee (₹ / person / hr)
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={metadata.extraCrewFeePerHr ?? ''}
                                onChange={(e) => setMetadata({ ...metadata, extraCrewFeePerHr: Math.max(0, Number(e.target.value) || 0) })}
                                placeholder="e.g. 250 (0 = None)"
                                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                              />
                            </div>
                          </div>

                          {/* 4. Audio Technician Support, Recording Format & Setup Fee */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase">
                                {isPod ? 'Audio Technician Support' : 'Studio Technician Support'}
                              </label>
                              <select
                                value={metadata.technicianMode || 'INCLUDED'}
                                onChange={(e) => setMetadata({ ...metadata, technicianMode: e.target.value })}
                                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325] cursor-pointer"
                              >
                                <option value="INCLUDED">🎧 Technician Included in Rate</option>
                                <option value="ADDON">🎛️ Optional Technician Add-on</option>
                                <option value="SELF_SERVICE">🎚️ Self-Operated (Pre-configured)</option>
                              </select>
                            </div>
                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase">
                                Default Recording Format
                              </label>
                              <select
                                value={metadata.recordingFormat || (isPod ? 'AUDIO_VIDEO' : 'PHOTO_VIDEO')}
                                onChange={(e) => setMetadata({ ...metadata, recordingFormat: e.target.value })}
                                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325] cursor-pointer"
                              >
                                {isPod ? (
                                  <>
                                    <option value="AUDIO_ONLY">🎙️ Audio Only (Multitrack WAV)</option>
                                    <option value="AUDIO_VIDEO">🎬 Audio + 4K Multi-Cam Video</option>
                                    <option value="LIVESTREAM">📡 Live Stream / Remote Guest Ready</option>
                                  </>
                                ) : (
                                  <>
                                    <option value="PHOTO_VIDEO">📸 Photography &amp; Video Production</option>
                                    <option value="DANCE_REHEARSAL">💃 Dance / Music Rehearsal</option>
                                  </>
                                )}
                              </select>
                            </div>
                            <div className="space-y-1.5">
                              <label className="block text-[11px] font-bold text-slate-500 uppercase">
                                Setup / Cleanup Fee (₹ Optional)
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={metadata.cleaningFee ?? ''}
                                onChange={(e) => setMetadata({ ...metadata, cleaningFee: Math.max(0, Number(e.target.value) || 0) })}
                                placeholder="e.g. 0 or 500"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                              />
                            </div>
                          </div>

                          {/* 5. Promotional Offer & Discount */}
                          <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-50/80 to-rose-50/50 dark:from-orange-950/20 dark:to-rose-950/10 border border-orange-200/80 dark:border-orange-500/20 space-y-3">
                            <div>
                              <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                                🏷️ Promotional Offer &amp; Discount <span className="text-[10px] font-semibold text-slate-500 normal-case">(Optional)</span>
                              </span>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                Enter a lower offer price than your standard rate above — customer sees strikethrough + % OFF.
                              </p>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                              {stdHr > 0 && (() => {
                                const off = Number(metadata.hourlyOfferRate || 0);
                                const valid = off > 0 && off < stdHr;
                                const pct = valid ? Math.round(((stdHr - off) / stdHr) * 100) : 0;
                                return (
                                  <div className="space-y-1">
                                    <label className="flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                                      <span>Hourly Offer (₹)</span>
                                      {valid && <span className="text-emerald-600 font-black">-{pct}% OFF</span>}
                                    </label>
                                    <input
                                      type="number"
                                      min="0"
                                      value={metadata.hourlyOfferRate || ''}
                                      onChange={(e) => setMetadata({ ...metadata, hourlyOfferRate: Math.max(0, Number(e.target.value) || 0) })}
                                      placeholder={`e.g. ${Math.round(stdHr * 0.85)} (< ₹${stdHr})`}
                                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                    />
                                  </div>
                                );
                              })()}
                              {stdHalf > 0 && (() => {
                                const off = Number(metadata.halfDayOfferRate || 0);
                                const valid = off > 0 && off < stdHalf;
                                const pct = valid ? Math.round(((stdHalf - off) / stdHalf) * 100) : 0;
                                return (
                                  <div className="space-y-1">
                                    <label className="flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                                      <span>Half-Day Offer (₹)</span>
                                      {valid && <span className="text-emerald-600 font-black">-{pct}% OFF</span>}
                                    </label>
                                    <input
                                      type="number"
                                      min="0"
                                      value={metadata.halfDayOfferRate || ''}
                                      onChange={(e) => setMetadata({ ...metadata, halfDayOfferRate: Math.max(0, Number(e.target.value) || 0) })}
                                      placeholder={`e.g. ${Math.round(stdHalf * 0.85)} (< ₹${stdHalf})`}
                                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                    />
                                  </div>
                                );
                              })()}
                              {stdFull > 0 && (() => {
                                const off = Number(metadata.fullDayOfferRate || 0);
                                const valid = off > 0 && off < stdFull;
                                const pct = valid ? Math.round(((stdFull - off) / stdFull) * 100) : 0;
                                return (
                                  <div className="space-y-1">
                                    <label className="flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                                      <span>Full-Day Offer (₹)</span>
                                      {valid && <span className="text-emerald-600 font-black">-{pct}% OFF</span>}
                                    </label>
                                    <input
                                      type="number"
                                      min="0"
                                      value={metadata.fullDayOfferRate || ''}
                                      onChange={(e) => setMetadata({ ...metadata, fullDayOfferRate: Math.max(0, Number(e.target.value) || 0) })}
                                      placeholder={`e.g. ${Math.round(stdFull * 0.85)} (< ₹${stdFull})`}
                                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                    />
                                  </div>
                                );
                              })()}
                              <div className="space-y-1">
                                <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                                  Deal Label / Offer Badge
                                </label>
                                <input
                                  type="text"
                                  value={offerBadge}
                                  onChange={(e) => setOfferBadge(e.target.value)}
                                  placeholder="e.g. Creator Launch Deal"
                                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                />
                              </div>
                            </div>
                          </div>

                          {/* 6. Included Gear, File Delivery & Rules */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                                {isPod ? 'Included Mics, Mixers & Gear' : 'Included Studio Gear'}
                              </label>
                              <textarea
                                rows={2}
                                value={metadata.includedGear || ''}
                                onChange={(e) => setMetadata({ ...metadata, includedGear: e.target.value })}
                                placeholder={isPod ? 'e.g. 4x Shure SM7B, Rodecaster Pro II, Headphones, Acoustic Panels' : 'e.g. 2x Godox Strobes, Cyclorama Wall, Bluetooth PA'}
                                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white text-xs font-medium focus:border-[#ff6325] outline-none"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                                File Delivery &amp; Turnaround
                              </label>
                              <textarea
                                rows={2}
                                value={metadata.fileDeliveryPolicy || ''}
                                onChange={(e) => setMetadata({ ...metadata, fileDeliveryPolicy: e.target.value })}
                                placeholder="e.g. Instant raw WAV/MP4 offload to client SSD or cloud link within 24 hrs"
                                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white text-xs font-medium focus:border-[#ff6325] outline-none"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                                Studio Rules &amp; Overtime Policy
                              </label>
                              <textarea
                                rows={2}
                                value={metadata.studioRules || ''}
                                onChange={(e) => setMetadata({ ...metadata, studioRules: e.target.value })}
                                placeholder="e.g. 15 mins setup buffer, no outside shoes on acoustic floor, overtime billed per 30 mins"
                                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white text-xs font-medium focus:border-[#ff6325] outline-none"
                              />
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                ) : isPetGroomingCategory ? (
                  <div className="md:col-span-2 space-y-5">
                    {/* 1. Pet Type, Visit Mode, Session Duration & Max Pets/Booking */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* Pet Type Custom Dropdown */}
                      <div className="space-y-1.5 relative">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Pet Type <span className="text-red-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setPetDropdown((v) => (v === 'PET_TYPE' ? null : 'PET_TYPE'))}
                          className="w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-bold text-xs focus:border-[#ff6325] outline-none cursor-pointer"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <PawPrint size={14} className="text-[#ff6325] shrink-0" />
                            <span className="truncate">
                              {(metadata.petType || 'DOG_AND_CAT') === 'DOG'
                                ? 'Dogs Only'
                                : (metadata.petType || 'DOG_AND_CAT') === 'CAT'
                                ? 'Cats Only'
                                : 'Dogs & Cats'}
                            </span>
                          </span>
                          <ChevronDown size={14} className={`text-slate-400 shrink-0 transition-transform ${petDropdown === 'PET_TYPE' ? 'rotate-180' : ''}`} />
                        </button>
                        {petDropdown === 'PET_TYPE' && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setPetDropdown(null)} />
                            <div className="absolute left-0 top-full mt-1.5 w-full min-w-[180px] rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/15 shadow-2xl p-1.5 z-50 space-y-0.5">
                              {[
                                { value: 'DOG_AND_CAT', label: 'Dogs & Cats' },
                                { value: 'DOG', label: 'Dogs Only' },
                                { value: 'CAT', label: 'Cats Only' },
                              ].map((opt) => {
                                const isActive = (metadata.petType || 'DOG_AND_CAT') === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                      setMetadata({ ...metadata, petType: opt.value });
                                      setPetDropdown(null);
                                    }}
                                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-between ${
                                      isActive
                                        ? 'bg-[#ff6325] text-white'
                                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    <span>{opt.label}</span>
                                    {isActive && <Check size={13} />}
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Visit Mode Custom Dropdown */}
                      <div className="space-y-1.5 relative">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Visit Mode <span className="text-red-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setPetDropdown((v) => (v === 'VISIT_MODE' ? null : 'VISIT_MODE'))}
                          className="w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-bold text-xs focus:border-[#ff6325] outline-none cursor-pointer"
                        >
                          <span className="flex items-center gap-2 truncate">
                            {(metadata.visitMode || 'BOTH') === 'IN_SALON' ? (
                              <Building2 size={14} className="text-[#ff6325] shrink-0" />
                            ) : (
                              <Home size={14} className="text-[#ff6325] shrink-0" />
                            )}
                            <span className="truncate">
                              {(metadata.visitMode || 'BOTH') === 'IN_SALON'
                                ? 'In-Salon Visit Only'
                                : (metadata.visitMode || 'BOTH') === 'HOME_VISIT'
                                ? 'Doorstep Home Visit Only'
                                : 'In-Salon & Home Visit'}
                            </span>
                          </span>
                          <ChevronDown size={14} className={`text-slate-400 shrink-0 transition-transform ${petDropdown === 'VISIT_MODE' ? 'rotate-180' : ''}`} />
                        </button>
                        {petDropdown === 'VISIT_MODE' && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setPetDropdown(null)} />
                            <div className="absolute left-0 top-full mt-1.5 w-full min-w-[200px] rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/15 shadow-2xl p-1.5 z-50 space-y-0.5">
                              {[
                                { value: 'BOTH', label: 'In-Salon & Home Visit' },
                                { value: 'IN_SALON', label: 'In-Salon Visit Only' },
                                { value: 'HOME_VISIT', label: 'Doorstep Home Visit Only' },
                              ].map((opt) => {
                                const isActive = (metadata.visitMode || 'BOTH') === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                      setMetadata({ ...metadata, visitMode: opt.value });
                                      setPetDropdown(null);
                                    }}
                                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-between ${
                                      isActive
                                        ? 'bg-[#ff6325] text-white'
                                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    <span>{opt.label}</span>
                                    {isActive && <Check size={13} />}
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Session Duration Custom Combobox (Presets + Custom Minutes) */}
                      <div className="space-y-1.5 relative">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Session Duration
                        </label>
                        <div className="flex items-center gap-2 px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] focus-within:border-[#ff6325] focus-within:ring-2 focus-within:ring-[#ff6325]/20 transition-all">
                          <Clock size={14} className="text-[#ff6325] shrink-0" />
                          <input
                            type="text"
                            value={
                              petDropdown === 'DURATION' && customDurationText !== ''
                                ? customDurationText
                                : `${Number(metadata.sessionDuration || 60)} Minutes`
                            }
                            onFocus={(e) => {
                              setCustomDurationText(String(metadata.sessionDuration || 60));
                              setPetDropdown('DURATION');
                              e.target.select();
                            }}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/[^0-9]/g, '');
                              setCustomDurationText(raw);
                              setPetDropdown('DURATION');
                            }}
                            onBlur={() => {
                              const n = Number(customDurationText);
                              if (n >= 15 && n <= 480) {
                                setMetadata({ ...metadata, sessionDuration: n });
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const n = Number(customDurationText);
                                if (n >= 15 && n <= 480) {
                                  setMetadata({ ...metadata, sessionDuration: n });
                                }
                                setPetDropdown(null);
                              }
                            }}
                            placeholder="e.g. 60 or 75 mins"
                            className="w-full bg-transparent text-xs font-bold text-slate-900 dark:text-white outline-none min-w-0"
                          />
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setCustomDurationText('');
                              setPetDropdown((v) => (v === 'DURATION' ? null : 'DURATION'));
                            }}
                            className="text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0 cursor-pointer"
                            tabIndex={-1}
                          >
                            <ChevronDown size={14} className={`transition-transform ${petDropdown === 'DURATION' ? 'rotate-180 text-[#ff6325]' : ''}`} />
                          </button>
                        </div>
                        {petDropdown === 'DURATION' && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setPetDropdown(null)} />
                            <div className="bokspot-time-scroll absolute left-0 top-full mt-1.5 w-full min-w-[210px] max-h-56 overflow-y-scroll rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/15 shadow-2xl p-1.5 pr-1 z-50 space-y-0.5">
                              {(() => {
                                const typedNum = Number(customDurationText);
                                const isValidCustom = customDurationText !== '' && typedNum >= 15 && typedNum <= 480 && ![30, 45, 60, 90, 120].includes(typedNum);
                                if (!isValidCustom) return null;
                                return (
                                  <button
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      setMetadata({ ...metadata, sessionDuration: typedNum });
                                      setCustomDurationText('');
                                      setPetDropdown(null);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-black text-[#ff6325] hover:bg-[#ff6325]/10 transition-colors cursor-pointer border-b border-slate-100 dark:border-white/10 mb-1"
                                  >
                                    Use {typedNum} Minutes (Custom)
                                  </button>
                                );
                              })()}
                              {[
                                { value: 30, label: '30 Minutes (Quick)' },
                                { value: 45, label: '45 Minutes' },
                                { value: 60, label: '60 Minutes (Standard)' },
                                { value: 75, label: '75 Minutes' },
                                { value: 90, label: '90 Minutes (Full Spa)' },
                                { value: 120, label: '120 Minutes (Double Coat)' },
                                { value: 150, label: '150 Minutes (Extended)' },
                                { value: 180, label: '180 Minutes (Full Day Care)' },
                              ].map((opt) => {
                                const isActive = Number(metadata.sessionDuration || 60) === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      setMetadata({ ...metadata, sessionDuration: opt.value });
                                      setCustomDurationText('');
                                      setPetDropdown(null);
                                    }}
                                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-between ${
                                      isActive
                                        ? 'bg-[#ff6325] text-white'
                                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    <span>{opt.label}</span>
                                    {isActive && <Check size={13} />}
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Max Pets / Booking
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={metadata.maxPetsPerBooking ?? 4}
                          onChange={(e) => setMetadata({ ...metadata, maxPetsPerBooking: e.target.value === '' ? '' : Math.max(1, Math.min(10, Number(e.target.value))) })}
                          onBlur={() => {
                            if (!metadata.maxPetsPerBooking || Number(metadata.maxPetsPerBooking) < 1) {
                              setMetadata({ ...metadata, maxPetsPerBooking: 4 });
                            }
                          }}
                          className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-xs focus:border-[#ff6325] outline-none"
                        />
                      </div>
                    </div>

                    {/* 2. Base Price (Small Pet) & Size-Tier Surcharges */}
                    <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        Set base rate for Small / Standard pets, plus optional size surcharges &amp; doorstep travel fee:
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">Small / Base (₹) *</label>
                          <input
                            type="number"
                            min="0"
                            value={basePrice}
                            onChange={(e) => setBasePrice(e.target.value)}
                            placeholder="e.g. 799"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-black text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Medium (+₹)</label>
                          <input
                            type="number"
                            min="0"
                            value={metadata.mediumFee ?? ''}
                            onChange={(e) => setMetadata({ ...metadata, mediumFee: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)) })}
                            placeholder="e.g. 200"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Large (+₹)</label>
                          <input
                            type="number"
                            min="0"
                            value={metadata.largeFee ?? ''}
                            onChange={(e) => setMetadata({ ...metadata, largeFee: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)) })}
                            placeholder="e.g. 400"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Giant (+₹)</label>
                          <input
                            type="number"
                            min="0"
                            value={metadata.giantFee ?? ''}
                            onChange={(e) => setMetadata({ ...metadata, giantFee: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)) })}
                            placeholder="e.g. 600"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Home Visit (+₹)</label>
                          <input
                            type="number"
                            min="0"
                            value={metadata.homeVisitFee ?? ''}
                            onChange={(e) => setMetadata({ ...metadata, homeVisitFee: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)) })}
                            placeholder="e.g. 199"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 3. Promotional Offer & Vaccination */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-gradient-to-br from-teal-50/70 to-emerald-50/40 dark:from-teal-950/20 dark:to-emerald-950/10 border border-teal-200/70 dark:border-teal-500/20">
                      <div className="space-y-1">
                        <label className="flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                          <span>Offer Price (₹ Optional)</span>
                          {Number(basePrice || 0) > 0 && Number(metadata.offerRate || 0) > 0 && Number(metadata.offerRate || 0) < Number(basePrice) && (
                            <span className="text-emerald-600 font-black">
                              -{Math.round(((Number(basePrice) - Number(metadata.offerRate)) / Number(basePrice)) * 100)}% OFF
                            </span>
                          )}
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={metadata.offerRate || ''}
                          onChange={(e) => setMetadata({ ...metadata, offerRate: Math.max(0, Number(e.target.value) || 0) })}
                          placeholder="Lower than base price"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                          Deal Label / Offer Badge
                        </label>
                        <input
                          type="text"
                          value={offerBadge}
                          onChange={(e) => setOfferBadge(e.target.value)}
                          placeholder="e.g. First Spa Deal"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-[#0f1624] border border-slate-200 dark:border-white/10">
                        <div>
                          <span className="text-xs font-bold text-slate-900 dark:text-white block">Anti-Rabies Check</span>
                          <span className="text-[10px] text-slate-400">Require vaccination confirmation</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={metadata.vaccinationRequired !== false}
                          onChange={(e) => setMetadata({ ...metadata, vaccinationRequired: e.target.checked })}
                          className="w-4 h-4 accent-[#ff6325] cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* 4. Included Care & Coat Guidelines */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Included Grooming Steps (Comma)
                        </label>
                        <textarea
                          rows={2}
                          value={metadata.careInclusions || ''}
                          onChange={(e) => setMetadata({ ...metadata, careInclusions: e.target.value })}
                          placeholder="e.g. Warm Bath & Conditioning, Blow-Dry, Nail Clipping, Ear Cleaning, Sanitary Trim"
                          className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white text-xs font-medium focus:border-[#ff6325] outline-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Coat &amp; Safety Policy
                        </label>
                        <textarea
                          rows={2}
                          value={metadata.coatRules || ''}
                          onChange={(e) => setMetadata({ ...metadata, coatRules: e.target.value })}
                          placeholder="e.g. Severe matting de-shedding may incur extra time; pet must be tick-free for salon bays"
                          className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white text-xs font-medium focus:border-[#ff6325] outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ) : isEventOrganizerCategory ? (
                  <div className="md:col-span-2 space-y-5">
                    {/* 1. Service Scope, Base Guests, Max Guests & Crew */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Planning Scope *
                        </label>
                        {(() => {
                          const defaultScopes = [
                            { value: 'FULL_PLANNING', label: 'Full End-to-End' },
                            { value: 'DECOR_ONLY', label: 'Decor & Theme Setup' },
                            { value: 'DAY_OF', label: 'Day-Of Coordination' },
                          ];
                          const customScopes: string[] = Array.isArray(metadata.customEventScopes) ? metadata.customEventScopes : [];
                          const addCustomScope = () => {
                            const val = (metadata._scopeDraft || '').trim().slice(0, 30);
                            if (!val || customScopes.length >= 10) return;
                            const exists = defaultScopes.some((d) => d.label.toLowerCase() === val.toLowerCase()) || customScopes.some((c) => c.toLowerCase() === val.toLowerCase());
                            setMetadata({
                              ...metadata,
                              customEventScopes: exists ? customScopes : [...customScopes, val],
                              eventScope: val,
                              _scopeDraft: '',
                            });
                          };
                          return (
                            <div className="space-y-1.5">
                              <div className="flex flex-col gap-1.5">
                                {defaultScopes.map((sc) => {
                                  const active = (metadata.eventScope || 'FULL_PLANNING') === sc.value;
                                  return (
                                    <button
                                      key={sc.value}
                                      type="button"
                                      onClick={() => setMetadata({ ...metadata, eventScope: sc.value })}
                                      className={`px-3 py-2 rounded-xl text-xs font-bold border text-left cursor-pointer transition-colors ${
                                        active
                                          ? 'bg-[#033266] text-white border-[#033266]'
                                          : 'bg-slate-50 dark:bg-[#162033] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                      }`}
                                    >
                                      {sc.label}
                                    </button>
                                  );
                                })}
                                {customScopes.map((cs) => {
                                  const active = metadata.eventScope === cs;
                                  return (
                                    <div
                                      key={cs}
                                      className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-between gap-1.5 ${
                                        active
                                          ? 'bg-[#033266] text-white border-[#033266]'
                                          : 'bg-slate-50 dark:bg-[#162033] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => setMetadata({ ...metadata, eventScope: cs })}
                                        className="flex-1 text-left truncate cursor-pointer"
                                      >
                                        {cs}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = customScopes.filter((x) => x !== cs);
                                          setMetadata({
                                            ...metadata,
                                            customEventScopes: next,
                                            eventScope: active ? 'FULL_PLANNING' : metadata.eventScope,
                                          });
                                        }}
                                        className="hover:bg-white/20 rounded-full p-0.5 cursor-pointer"
                                      >
                                        <X size={11} />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  maxLength={30}
                                  value={metadata._scopeDraft || ''}
                                  onChange={(e) => setMetadata({ ...metadata, _scopeDraft: e.target.value })}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      addCustomScope();
                                    }
                                  }}
                                  placeholder="Custom scope..."
                                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-[11px] font-semibold outline-none focus:border-[#ff6325]"
                                />
                                <button
                                  type="button"
                                  onClick={addCustomScope}
                                  className="px-3 py-1.5 rounded-lg bg-[#033266] hover:bg-[#02244a] active:scale-95 text-white text-[11px] font-bold cursor-pointer shrink-0 transition-all"
                                >
                                  + Add
                                </button>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Base Guests Included
                        </label>
                        <input
                          type="number"
                          min="10"
                          value={metadata.baseGuestsIncluded ?? 100}
                          onChange={(e) => setMetadata({ ...metadata, baseGuestsIncluded: Math.max(1, Number(e.target.value) || 100) })}
                          className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-xs focus:border-[#ff6325] outline-none"
                        />
                        <span className="text-[10px] text-slate-400 block">Guests covered in base price</span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Max Guest Capacity
                        </label>
                        <input
                          type="number"
                          min="10"
                          value={metadata.maxGuests ?? 500}
                          onChange={(e) => setMetadata({ ...metadata, maxGuests: Math.max(10, Number(e.target.value) || 500) })}
                          className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-xs focus:border-[#ff6325] outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          On-Site Crew Size
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={metadata.crewSize ?? 4}
                          onChange={(e) => setMetadata({ ...metadata, crewSize: Math.max(1, Number(e.target.value) || 4) })}
                          className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-xs focus:border-[#ff6325] outline-none"
                        />
                      </div>
                    </div>

                    {/* 2. Event Types Covered */}
                    <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3">
                      <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                        Event Types Covered <span className="text-red-500">*</span>
                      </label>
                      {(() => {
                        const presetEvents = [
                          'Wedding & Reception',
                          'Birthday & Private Party',
                          'Corporate & Conferences',
                          'Engagement & Sangeet',
                          'Baby Shower / Naming',
                        ];
                        const curEvents: string[] = Array.isArray(metadata.eventTypes) && metadata.eventTypes.length > 0
                          ? metadata.eventTypes
                          : ['Wedding & Reception', 'Birthday & Private Party'];
                        const customEvents = curEvents.filter((ev) => !presetEvents.includes(ev));
                        return (
                          <div className="space-y-2">
                            <div className="flex flex-wrap gap-2">
                              {presetEvents.map((ev) => {
                                const active = curEvents.includes(ev);
                                return (
                                  <button
                                    key={ev}
                                    type="button"
                                    onClick={() => {
                                      const next = active ? curEvents.filter((x) => x !== ev) : [...curEvents, ev];
                                      if (next.length > 0) setMetadata({ ...metadata, eventTypes: next });
                                    }}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                                      active
                                        ? 'bg-[#ff6325] text-white border-[#ff6325]'
                                        : 'bg-white dark:bg-[#0f1624] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                    }`}
                                  >
                                    {ev}
                                  </button>
                                );
                              })}
                              {customEvents.map((ev) => (
                                <span
                                  key={ev}
                                  className="px-3.5 py-2 rounded-xl text-xs font-bold border bg-[#033266] text-white border-[#033266] flex items-center gap-1.5"
                                >
                                  <span>{ev}</span>
                                  <button
                                    type="button"
                                    onClick={() => setMetadata({ ...metadata, eventTypes: curEvents.filter((x) => x !== ev) })}
                                    className="hover:bg-white/20 rounded-full p-0.5 cursor-pointer"
                                  >
                                    <X size={12} />
                                  </button>
                                </span>
                              ))}
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={metadata._eventTypeDraft || ''}
                                onChange={(e) => setMetadata({ ...metadata, _eventTypeDraft: e.target.value })}
                                placeholder="Add custom event type (e.g. College Fest, Product Launch)..."
                                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const val = (metadata._eventTypeDraft || '').trim();
                                  if (!val) return;
                                  setMetadata({
                                    ...metadata,
                                    eventTypes: curEvents.includes(val) ? curEvents : [...curEvents, val],
                                    _eventTypeDraft: '',
                                  });
                                }}
                                className="px-4 py-2 rounded-xl bg-[#033266] hover:bg-[#02244a] text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <Plus size={13} />
                                <span>Add</span>
                              </button>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* 3. Venue Type, Services Offered & Pricing */}
                    <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                            Venue Type
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              { id: 'CLIENT_VENUE', label: 'Client Venue' },
                              { id: 'OUR_VENUE', label: 'Our Venue' },
                              { id: 'BOTH', label: 'Both' },
                            ].map((v) => (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => setMetadata({ ...metadata, eventVenueType: v.id })}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                                  (metadata.eventVenueType || 'CLIENT_VENUE') === v.id
                                    ? 'bg-[#033266] text-white border-[#033266]'
                                    : 'bg-white dark:bg-[#0f1624] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                }`}
                              >
                                {v.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                            Services Offered
                          </label>
                          {(() => {
                            const presetServices = ['Decor', 'Catering', 'DJ & Sound', 'Photography', 'Lighting', 'MC / Host'];
                            const list: string[] = Array.isArray(metadata.eventServicesOffered) ? metadata.eventServicesOffered : ['Decor', 'Lighting'];
                            const customServices = list.filter((s) => !presetServices.includes(s));
                            const addCustomService = () => {
                              const val = (metadata._serviceDraft || '').trim().slice(0, 30);
                              if (!val || customServices.length >= 10) return;
                              if (!list.some((x) => x.toLowerCase() === val.toLowerCase())) {
                                setMetadata({ ...metadata, eventServicesOffered: [...list, val], _serviceDraft: '' });
                              } else {
                                setMetadata({ ...metadata, _serviceDraft: '' });
                              }
                            };
                            return (
                              <div className="space-y-2">
                                <div className="flex flex-wrap gap-1.5">
                                  {presetServices.map((srv) => {
                                    const active = list.includes(srv);
                                    return (
                                      <button
                                        key={srv}
                                        type="button"
                                        onClick={() => {
                                          const next = active ? list.filter((x) => x !== srv) : [...list, srv];
                                          if (next.length > 0) setMetadata({ ...metadata, eventServicesOffered: next });
                                        }}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                          active
                                            ? 'bg-[#ff6325] text-white border-[#ff6325]'
                                            : 'bg-white dark:bg-[#0f1624] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                        }`}
                                      >
                                        {srv}
                                      </button>
                                    );
                                  })}
                                  {customServices.map((cs) => (
                                    <span key={cs} className="px-2.5 py-1 rounded-lg text-[11px] font-bold border bg-[#033266] text-white border-[#033266] flex items-center gap-1">
                                      <span>{cs}</span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = list.filter((x) => x !== cs);
                                          if (next.length > 0) setMetadata({ ...metadata, eventServicesOffered: next });
                                        }}
                                        className="hover:bg-white/20 rounded-full p-0.5 cursor-pointer"
                                      >
                                        <X size={11} />
                                      </button>
                                    </span>
                                  ))}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    maxLength={30}
                                    value={metadata._serviceDraft || ''}
                                    onChange={(e) => setMetadata({ ...metadata, _serviceDraft: e.target.value })}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        addCustomService();
                                      }
                                    }}
                                    placeholder="Add service (e.g. Mehendi, Photo Booth, Live Band)..."
                                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-[11px] font-semibold outline-none focus:border-[#ff6325]"
                                  />
                                  <button
                                    type="button"
                                    onClick={addCustomService}
                                    className="px-3 py-1.5 rounded-lg bg-[#033266] hover:bg-[#02244a] active:scale-95 text-white text-[11px] font-bold cursor-pointer shrink-0 transition-all"
                                  >
                                    + Add
                                  </button>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200/70 dark:border-white/10">
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                            Base Package Price (₹) *
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={basePrice}
                            onChange={(e) => setBasePrice(e.target.value)}
                            placeholder="e.g. 45000"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-black text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                            Offer Price (₹ Optional)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={metadata.offerRate || ''}
                            onChange={(e) => setMetadata({ ...metadata, offerRate: Math.max(0, Number(e.target.value) || 0) })}
                            placeholder="e.g. 39999"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">
                            Extra Guest (+₹/guest)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={metadata.extraGuestFee ?? ''}
                            onChange={(e) => setMetadata({ ...metadata, extraGuestFee: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)) })}
                            placeholder="e.g. 350"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">
                            Deal Label / Offer Badge
                          </label>
                          <input
                            type="text"
                            value={offerBadge}
                            onChange={(e) => setOfferBadge(e.target.value)}
                            placeholder="e.g. Early Bird 15% Off"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                      </div>

                      {/* Custom Extra Charges (+ Add Charge) */}
                      <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase block">
                              Extra Charges (Overtime, Peak Day, Setup Fee)
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Required charges auto-add to total; Optional charges appear as checkboxes to customers.
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={(Array.isArray(metadata.customCharges) ? metadata.customCharges.length : 0) >= 10}
                            onClick={() => {
                              const list = Array.isArray(metadata.customCharges) ? metadata.customCharges : [];
                              if (list.length >= 10) return;
                              setMetadata({
                                ...metadata,
                                customCharges: [...list, { id: `chg-${Date.now()}`, label: '', amount: 0, unit: 'FLAT', required: true }],
                              });
                            }}
                            className="px-3 py-1.5 rounded-xl bg-[#033266] disabled:opacity-40 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Plus size={12} />
                            <span>Add Charge</span>
                          </button>
                        </div>

                        {Array.isArray(metadata.customCharges) &&
                          metadata.customCharges.map((chg: any, cIdx: number) => (
                            <div key={chg.id || cIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-white dark:bg-[#0f1624] border border-slate-200 dark:border-white/10">
                              <input
                                type="text"
                                maxLength={30}
                                value={chg.label || ''}
                                onChange={(e) => {
                                  const next = [...metadata.customCharges];
                                  next[cIdx] = { ...chg, label: e.target.value };
                                  setMetadata({ ...metadata, customCharges: next });
                                }}
                                placeholder="Label (e.g. Overtime, Setup Fee)"
                                className="sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 text-xs font-semibold outline-none"
                              />
                              <input
                                type="number"
                                min="0"
                                value={chg.amount ?? ''}
                                onChange={(e) => {
                                  const next = [...metadata.customCharges];
                                  next[cIdx] = { ...chg, amount: Math.max(0, Number(e.target.value) || 0) };
                                  setMetadata({ ...metadata, customCharges: next });
                                }}
                                placeholder="₹ Amount"
                                className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 text-xs font-black outline-none"
                              />
                              <div className="sm:col-span-4 flex flex-wrap gap-1">
                                {[
                                  { id: 'FLAT', label: 'Flat' },
                                  { id: 'PER_GUEST', label: 'Guest' },
                                  { id: 'PER_HOUR', label: 'Hr' },
                                  { id: 'PER_DAY', label: 'Day' },
                                ].map((u) => (
                                  <button
                                    key={u.id}
                                    type="button"
                                    onClick={() => {
                                      const next = [...metadata.customCharges];
                                      next[cIdx] = { ...chg, unit: u.id };
                                      setMetadata({ ...metadata, customCharges: next });
                                    }}
                                    className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                                      (chg.unit || 'FLAT') === u.id
                                        ? 'bg-[#ff6325] text-white border-[#ff6325]'
                                        : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                    }`}
                                  >
                                    {u.label}
                                  </button>
                                ))}
                              </div>
                              <div className="sm:col-span-2 flex items-center justify-end gap-2">
                                <label className="flex items-center gap-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={chg.required !== false}
                                    onChange={(e) => {
                                      const next = [...metadata.customCharges];
                                      next[cIdx] = { ...chg, required: e.target.checked };
                                      setMetadata({ ...metadata, customCharges: next });
                                    }}
                                    className="accent-[#ff6325]"
                                  />
                                  <span>Req</span>
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = metadata.customCharges.filter((_: any, i: number) => i !== cIdx);
                                    setMetadata({ ...metadata, customCharges: next });
                                  }}
                                  className="text-slate-400 hover:text-red-500 p-0.5 cursor-pointer"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>

                    {/* 4. Availability, Event Policies & Booking Rules */}
                    <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                            Working Days
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                              const days: string[] = Array.isArray(metadata.availableDays) && metadata.availableDays.length > 0
                                ? metadata.availableDays
                                : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                              const active = days.includes(day);
                              return (
                                <button
                                  key={day}
                                  type="button"
                                  onClick={() => {
                                    const next = active ? days.filter((d) => d !== day) : [...days, day];
                                    if (next.length > 0) setMetadata({ ...metadata, availableDays: next });
                                  }}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                                    active
                                      ? 'bg-[#033266] text-white'
                                      : 'bg-white dark:bg-[#0f1624] text-slate-500 border border-slate-200 dark:border-white/10'
                                  }`}
                                >
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                            Max Events / Day
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="20"
                            value={metadata.maxEventsPerDay ?? 2}
                            onChange={(e) => setMetadata({ ...metadata, maxEventsPerDay: Math.max(1, Number(e.target.value) || 2) })}
                            className="w-28 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-black text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-200/70 dark:border-white/10">
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Travel / Outstation (₹)</label>
                          <input
                            type="number"
                            min="0"
                            value={metadata.travelCharge ?? ''}
                            onChange={(e) => setMetadata({ ...metadata, travelCharge: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)) })}
                            placeholder="0 = Free in city"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Event Duration (Hours)</label>
                          <input
                            type="number"
                            min="1"
                            max="72"
                            value={metadata.eventDurationHours ?? 12}
                            onChange={(e) => setMetadata({ ...metadata, eventDurationHours: Math.max(1, Number(e.target.value) || 12) })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Advance Payment (%)</label>
                          <input
                            type="number"
                            min="10"
                            max="100"
                            value={metadata.advancePercent ?? 30}
                            onChange={(e) => setMetadata({ ...metadata, advancePercent: Math.max(10, Math.min(100, Number(e.target.value) || 30)) })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Min Notice (Days)</label>
                          <input
                            type="number"
                            min="1"
                            max="90"
                            value={metadata.minNoticeDays ?? 7}
                            onChange={(e) => setMetadata({ ...metadata, minNoticeDays: Math.max(1, Number(e.target.value) || 7) })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Base Service City</label>
                          <input
                            type="text"
                            value={metadata.serviceCity ?? (currentMerchant?.city || 'Chennai')}
                            onChange={(e) => setMetadata({ ...metadata, serviceCity: e.target.value })}
                            placeholder="e.g. Chennai"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Service Radius (km)</label>
                          <input
                            type="number"
                            min="5"
                            max="500"
                            value={metadata.serviceRadiusKm ?? 50}
                            onChange={(e) => setMetadata({ ...metadata, serviceRadiusKm: Math.max(5, Number(e.target.value) || 50) })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Full Refund (Days Before)</label>
                          <input
                            type="number"
                            min="0"
                            max="180"
                            value={metadata.freeCancelDays ?? 30}
                            onChange={(e) => setMetadata({ ...metadata, freeCancelDays: Math.max(0, Number(e.target.value) || 0) })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">50% Refund (Days Before)</label>
                          <input
                            type="number"
                            min="0"
                            max="180"
                            value={metadata.partialCancelDays ?? 14}
                            onChange={(e) => setMetadata({ ...metadata, partialCancelDays: Math.max(0, Number(e.target.value) || 0) })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : isEventOrganizerCategory ? (
                  <>
                    <div className="flex items-center gap-1">
                      <Users size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>Up to {metadata.maxGuests || 500} guests</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Home size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>{metadata.eventVenueType === 'OUR_VENUE' ? 'Our Venue' : metadata.eventVenueType === 'BOTH' ? 'Client & Our Venue' : 'Client Venue'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>Min {metadata.minNoticeDays || 7} days notice</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Zap size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span className="truncate">{(Array.isArray(metadata.eventServicesOffered) && metadata.eventServicesOffered.length > 0 ? metadata.eventServicesOffered : ['Decor', 'Lighting']).slice(0, 2).join(', ')}</span>
                    </div>
                  </>
                ) : isCaregiverCategory ? (
                  <div className="md:col-span-2 space-y-5">
                    {/* 1. Care Mode, Shift Duration, Max Children & Experience */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* Care Location Custom Dropdown */}
                      <div className="space-y-1.5 relative">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Care Location <span className="text-red-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setPetDropdown((v) => (v === 'CARE_MODE' ? null : 'CARE_MODE'))}
                          className="w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-bold text-xs focus:border-[#ff6325] outline-none cursor-pointer"
                        >
                          <span className="flex items-center gap-2 truncate">
                            {(metadata.careLocation || 'HOME_VISIT') === 'CARE_CENTER' ? (
                              <Building2 size={14} className="text-[#ff6325] shrink-0" />
                            ) : (
                              <Home size={14} className="text-[#ff6325] shrink-0" />
                            )}
                            <span className="truncate">
                              {(metadata.careLocation || 'HOME_VISIT') === 'CARE_CENTER'
                                ? (isElderCareCategory ? 'Assisted Care Center' : 'At Care Center / Creche')
                                : (metadata.careLocation || 'HOME_VISIT') === 'BOTH'
                                ? 'Both (Home & Center)'
                                : (isElderCareCategory ? "At Senior's Home" : "At Parent's Home")}
                            </span>
                          </span>
                          <ChevronDown size={14} className={`text-slate-400 shrink-0 transition-transform ${petDropdown === 'CARE_MODE' ? 'rotate-180' : ''}`} />
                        </button>
                        {petDropdown === 'CARE_MODE' && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setPetDropdown(null)} />
                            <div className="absolute left-0 top-full mt-1.5 w-full min-w-[220px] rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/15 shadow-2xl p-1.5 z-50 space-y-0.5">
                              {[
                                { value: 'HOME_VISIT', label: isElderCareCategory ? "At Senior's Home" : "At Parent's Home" },
                                { value: 'CARE_CENTER', label: isElderCareCategory ? 'Assisted Care Center' : 'At Care Center / Creche' },
                                { value: 'BOTH', label: 'Both (Home & Center)' },
                              ].map((opt) => {
                                const isActive = (metadata.careLocation || 'HOME_VISIT') === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                      setMetadata({ ...metadata, careLocation: opt.value });
                                      setPetDropdown(null);
                                    }}
                                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-between ${
                                      isActive
                                        ? 'bg-[#ff6325] text-white'
                                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    <span>{opt.label}</span>
                                    {isActive && <Check size={13} />}
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Minimum Booking Hours Custom Combobox (Presets + Custom Hours) */}
                      <div className="space-y-1.5 relative">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Minimum Booking Hours
                        </label>
                        <div className="flex items-center gap-2 px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] focus-within:border-[#ff6325] focus-within:ring-2 focus-within:ring-[#ff6325]/20 transition-all">
                          <Clock size={14} className="text-[#ff6325] shrink-0" />
                          <input
                            type="text"
                            value={
                              petDropdown === 'SHIFT_HOURS' && customShiftHoursText !== ''
                                ? customShiftHoursText
                                : `${Number(metadata.shiftDurationHours || 4)} Hours`
                            }
                            onFocus={(e) => {
                              setCustomShiftHoursText(String(metadata.shiftDurationHours || 4));
                              setPetDropdown('SHIFT_HOURS');
                              e.target.select();
                            }}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/[^0-9]/g, '');
                              setCustomShiftHoursText(raw);
                              setPetDropdown('SHIFT_HOURS');
                            }}
                            onBlur={() => {
                              const n = Number(customShiftHoursText);
                              if (n >= 1 && n <= 24) {
                                setMetadata({ ...metadata, shiftDurationHours: n });
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const n = Number(customShiftHoursText);
                                if (n >= 1 && n <= 24) {
                                  setMetadata({ ...metadata, shiftDurationHours: n });
                                }
                                setPetDropdown(null);
                              }
                            }}
                            placeholder="e.g. 4 or 5 hrs"
                            className="w-full bg-transparent text-xs font-bold text-slate-900 dark:text-white outline-none min-w-0"
                          />
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setCustomShiftHoursText('');
                              setPetDropdown((v) => (v === 'SHIFT_HOURS' ? null : 'SHIFT_HOURS'));
                            }}
                            className="text-slate-400 hover:text-slate-700 dark:hover:text-white shrink-0 cursor-pointer"
                            tabIndex={-1}
                          >
                            <ChevronDown size={14} className={`transition-transform ${petDropdown === 'SHIFT_HOURS' ? 'rotate-180 text-[#ff6325]' : ''}`} />
                          </button>
                        </div>
                        {petDropdown === 'SHIFT_HOURS' && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setPetDropdown(null)} />
                            <div className="bokspot-time-scroll absolute left-0 top-full mt-1.5 w-full min-w-[205px] max-h-56 overflow-y-scroll rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/15 shadow-2xl p-1.5 pr-1 z-50 space-y-0.5">
                              {(() => {
                                const typedNum = Number(customShiftHoursText);
                                const isValidCustom = customShiftHoursText !== '' && typedNum >= 1 && typedNum <= 24 && ![1, 2, 3, 4, 6, 8, 10, 12, 24].includes(typedNum);
                                if (!isValidCustom) return null;
                                return (
                                  <button
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      setMetadata({ ...metadata, shiftDurationHours: typedNum });
                                      setCustomShiftHoursText('');
                                      setPetDropdown(null);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-black text-[#ff6325] hover:bg-[#ff6325]/10 transition-colors cursor-pointer border-b border-slate-100 dark:border-white/10 mb-1"
                                  >
                                    Use {typedNum} Hours (Custom)
                                  </button>
                                );
                              })()}
                              {[
                                { value: 1, label: '1 Hour (Quick Sit)' },
                                { value: 2, label: '2 Hours' },
                                { value: 3, label: '3 Hours' },
                                { value: 4, label: '4 Hours (Half-Day)' },
                                { value: 6, label: '6 Hours' },
                                { value: 8, label: '8 Hours (Full Day)' },
                                { value: 10, label: '10 Hours' },
                                { value: 12, label: '12 Hours (Night/Day)' },
                                { value: 24, label: '24 Hours (Live-In)' },
                              ].map((opt) => {
                                const isActive = Number(metadata.shiftDurationHours || 4) === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      setMetadata({ ...metadata, shiftDurationHours: opt.value });
                                      setCustomShiftHoursText('');
                                      setPetDropdown(null);
                                    }}
                                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-between ${
                                      isActive
                                        ? 'bg-[#ff6325] text-white'
                                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    <span>{opt.label}</span>
                                    {isActive && <Check size={13} />}
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Max Children / Seniors */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          {isElderCareCategory ? 'Max Seniors / Booking' : 'Max Children / Booking'}
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="6"
                          value={metadata.maxChildren ?? 3}
                          onChange={(e) => setMetadata({ ...metadata, maxChildren: e.target.value === '' ? '' : Math.max(1, Math.min(6, Number(e.target.value))) })}
                          onBlur={() => {
                            if (!metadata.maxChildren || Number(metadata.maxChildren) < 1) {
                              setMetadata({ ...metadata, maxChildren: 3 });
                            }
                          }}
                          className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-xs focus:border-[#ff6325] outline-none"
                        />
                      </div>

                      {/* Years of Experience */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Experience (Years)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="40"
                          value={metadata.yearsExperience ?? 3}
                          onChange={(e) => setMetadata({ ...metadata, yearsExperience: e.target.value === '' ? 0 : Math.max(0, Math.min(40, Number(e.target.value))) })}
                          className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-xs focus:border-[#ff6325] outline-none"
                        />
                      </div>
                    </div>

                    {/* 2. Age Groups Handled (No predefined selection; supports custom age groups) */}
                    <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3">
                      <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                        {isElderCareCategory ? 'Elder Care Specializations' : 'Age Groups Handled'} <span className="text-red-500">*</span>
                      </label>
                      {(() => {
                        const presetGroups = isElderCareCategory
                          ? [
                              { id: 'COMPANION', label: 'Companion & Daily Aid' },
                              { id: 'POST_SURGERY', label: 'Bedridden / Post-Surgery' },
                              { id: 'DEMENTIA', label: "Dementia / Alzheimer's" },
                              { id: 'PHYSIO', label: 'Physiotherapy & Rehab' },
                              { id: 'VITALS', label: 'Vitals & Meds Management' },
                            ]
                          : [
                              { id: 'INFANT', label: 'Infant (0–1 yr)' },
                              { id: 'TODDLER', label: 'Toddler (1–3 yrs)' },
                              { id: 'PRESCHOOL', label: 'Preschool (4–5 yrs)' },
                              { id: 'SCHOOL_AGE', label: 'School-age (6+ yrs)' },
                            ];
                        const currentGroups: string[] = Array.isArray(metadata.ageGroups) ? metadata.ageGroups : [];
                        const customGroups = currentGroups.filter((g) => !presetGroups.some((p) => p.id === g));

                        const addCustomAgeGroup = () => {
                          const val = customAgeGroupInput.trim();
                          if (!val) return;
                          if (!currentGroups.includes(val)) {
                            setMetadata({ ...metadata, ageGroups: [...currentGroups, val] });
                          }
                          setCustomAgeGroupInput('');
                        };

                        return (
                          <>
                            <div className="flex flex-wrap gap-2">
                              {presetGroups.map((grp) => {
                                const selected = currentGroups.includes(grp.id);
                                return (
                                  <button
                                    key={grp.id}
                                    type="button"
                                    onClick={() => {
                                      const next = selected
                                        ? currentGroups.filter((g) => g !== grp.id)
                                        : [...currentGroups, grp.id];
                                      setMetadata({ ...metadata, ageGroups: next });
                                    }}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                                      selected
                                        ? 'bg-[#ff6325] text-white border-[#ff6325] shadow-xs'
                                        : 'bg-white dark:bg-[#0f1624] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-[#ff6325]/50'
                                    }`}
                                  >
                                    {selected && <Check size={12} />}
                                    <span>{grp.label}</span>
                                  </button>
                                );
                              })}

                              {customGroups.map((cg) => (
                                <span
                                  key={cg}
                                  className="px-3.5 py-2 rounded-xl text-xs font-bold border bg-[#ff6325] text-white border-[#ff6325] shadow-xs flex items-center gap-1.5"
                                >
                                  <span>{cg}</span>
                                  <button
                                    type="button"
                                    onClick={() => setMetadata({ ...metadata, ageGroups: currentGroups.filter((g) => g !== cg) })}
                                    className="hover:bg-white/20 rounded-full p-0.5 cursor-pointer"
                                    title="Remove"
                                  >
                                    <X size={12} />
                                  </button>
                                </span>
                              ))}
                            </div>

                            <div className="flex items-center gap-2 pt-1">
                              <input
                                type="text"
                                value={customAgeGroupInput}
                                onChange={(e) => setCustomAgeGroupInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addCustomAgeGroup();
                                  }
                                }}
                                placeholder={isElderCareCategory ? 'Add custom care skill (e.g. Tracheostomy, Stroke Rehab)...' : 'Add custom age group (e.g. Newborn 0–6m, Twins, Special Needs)...'}
                                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                              />
                              <button
                                type="button"
                                onClick={addCustomAgeGroup}
                                className="px-4 py-2.5 rounded-xl bg-[#033266] hover:bg-[#02244a] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                              >
                                <Plus size={14} />
                                <span>Add</span>
                              </button>
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    {/* 3. Pricing & Extra Child Rate */}
                    <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3">
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {isElderCareCategory
                          ? 'Set your per-hour rate for 1 senior (auto-multiplied by booked hours), optional extra-person surcharge, and languages spoken:'
                          : 'Set your per-hour rate for 1 child (auto-multiplied by booked hours), optional extra-child surcharge, and languages spoken:'}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                            Hourly Rate (₹ / hr) *
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={basePrice}
                            onChange={(e) => setBasePrice(e.target.value)}
                            placeholder="e.g. 350"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-sm font-black text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">
                            {isElderCareCategory ? 'Extra Person (+₹/hr)' : 'Extra Child (+₹/hr)'}
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={metadata.extraChildFee ?? ''}
                            onChange={(e) => setMetadata({ ...metadata, extraChildFee: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)) })}
                            placeholder="e.g. 100"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        {(metadata.careLocation || 'HOME_VISIT') !== 'CARE_CENTER' && (
                          <div className="space-y-1">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase">
                              Home Visit (+₹/visit)
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={metadata.homeVisitFee ?? ''}
                              onChange={(e) => setMetadata({ ...metadata, homeVisitFee: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)) })}
                              placeholder="0 = Free"
                              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                            />
                          </div>
                        )}
                        <div className={`space-y-1 ${(metadata.careLocation || 'HOME_VISIT') !== 'CARE_CENTER' ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Languages Spoken</label>
                          <input
                            type="text"
                            value={metadata.languages ?? 'English, Tamil'}
                            onChange={(e) => setMetadata({ ...metadata, languages: e.target.value })}
                            placeholder="e.g. English, Tamil, Hindi"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                      </div>

                      {/* Dynamic Custom Multi-Hour & Package Rate Tiers (Optional) */}
                      <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                              Custom Multi-Hour / Package Rates
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              Optional: Add discounted bundle prices for longer shifts (e.g. 4h Half-Day, 8h Full-Day). Leave empty to charge Hourly Rate × Hours.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const existing: any[] = Array.isArray(metadata.customRateTiers) ? metadata.customRateTiers : [];
                              const usedHours = new Set(existing.map((t) => Number(t.hours)));
                              const nextHrs = [4, 8, 12, 2, 6, 3, 5].find((h) => !usedHours.has(h)) ?? 4;
                              setMetadata({
                                ...metadata,
                                customRateTiers: [...existing, { hours: nextHrs, isMonthly: false, label: '', price: 0 }],
                              });
                            }}
                            className="px-3.5 py-2 rounded-xl bg-[#033266] hover:bg-[#02244a] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                          >
                            <Plus size={14} />
                            <span>Add Rate Tier</span>
                          </button>
                        </div>

                        {Array.isArray(metadata.customRateTiers) && metadata.customRateTiers.length > 0 && (
                          <div className="space-y-2.5">
                            {metadata.customRateTiers.map((tier: any, idx: number) => {
                              const hrs = Number(tier.hours || 4);
                              const val = Number(tier.price || 0);
                              const hourlyStd = Number(basePrice || 0) * hrs;
                              const savings = !tier.isMonthly && hrs > 0 && val > 0 && hourlyStd > val ? hourlyStd - val : 0;

                              return (
                                <div
                                  key={idx}
                                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end p-3 rounded-xl bg-white dark:bg-[#0f1624] border border-slate-200 dark:border-white/10"
                                >
                                  {/* Hours or Monthly */}
                                  <div className="sm:col-span-3 space-y-1">
                                    <div className="flex items-center justify-between">
                                      <label className="text-[10px] font-bold text-slate-500 uppercase">
                                        {tier.isMonthly ? 'Plan Type' : 'Hours'}
                                      </label>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = [...metadata.customRateTiers];
                                          next[idx] = { ...tier, isMonthly: !tier.isMonthly, hours: !tier.isMonthly ? 0 : 4 };
                                          setMetadata({ ...metadata, customRateTiers: next });
                                        }}
                                        className="text-[10px] font-bold text-[#ff6325] hover:underline cursor-pointer"
                                      >
                                        {tier.isMonthly ? 'Switch to Hours' : 'Set Monthly'}
                                      </button>
                                    </div>
                                    {tier.isMonthly ? (
                                      <div className="px-3 py-2 rounded-lg bg-[#033266]/10 dark:bg-[#ff6325]/15 text-[#033266] dark:text-[#ff6325] text-xs font-black text-center">
                                        Monthly Plan
                                      </div>
                                    ) : (
                                      <input
                                        type="number"
                                        min="1"
                                        max="24"
                                        value={tier.hours ?? 4}
                                        onChange={(e) => {
                                          const next = [...metadata.customRateTiers];
                                          next[idx] = { ...tier, hours: e.target.value === '' ? '' : Math.max(1, Math.min(24, Number(e.target.value))) };
                                          setMetadata({ ...metadata, customRateTiers: next });
                                        }}
                                        placeholder="e.g. 4"
                                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 text-xs font-black text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                      />
                                    )}
                                  </div>

                                  {/* Optional Label */}
                                  <div className="sm:col-span-4 space-y-1">
                                    <label className="block text-[10px] font-bold text-slate-500 uppercase">
                                      Label (Optional)
                                    </label>
                                    <input
                                      type="text"
                                      value={tier.label ?? ''}
                                      onChange={(e) => {
                                        const next = [...metadata.customRateTiers];
                                        next[idx] = { ...tier, label: e.target.value };
                                        setMetadata({ ...metadata, customRateTiers: next });
                                      }}
                                      placeholder={tier.isMonthly ? 'e.g. Full-Time Nanny' : 'e.g. Half-Day / Evening Sit'}
                                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                    />
                                  </div>

                                  {/* Rate (₹) */}
                                  <div className="sm:col-span-4 space-y-1">
                                    <label className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
                                      <span>Package Rate (₹) *</span>
                                      {savings > 0 && (
                                        <span className="text-emerald-600 font-black">Save ₹{savings}</span>
                                      )}
                                    </label>
                                    <input
                                      type="number"
                                      min="0"
                                      value={tier.price || ''}
                                      onChange={(e) => {
                                        const next = [...metadata.customRateTiers];
                                        next[idx] = { ...tier, price: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)) };
                                        setMetadata({ ...metadata, customRateTiers: next });
                                      }}
                                      placeholder="e.g. 1200"
                                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900 text-xs font-black text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                    />
                                  </div>

                                  {tier.isMonthly && (
                                    <div className="sm:col-span-12 grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-white/5">
                                      <div className="space-y-1">
                                        <label className="block text-[10px] font-bold text-slate-500 uppercase">
                                          Monthly Daily Start Time
                                        </label>
                                        <BokspotTimePicker
                                          value={tier.monthlyFrom || metadata.availableFrom || '09:00'}
                                          onChange={(val) => {
                                            const next = [...metadata.customRateTiers];
                                            next[idx] = { ...tier, monthlyFrom: val };
                                            setMetadata({ ...metadata, customRateTiers: next });
                                          }}
                                        />
                                      </div>
                                      <div className="space-y-1">
                                        <label className="block text-[10px] font-bold text-slate-500 uppercase">
                                          Monthly Daily End Time
                                        </label>
                                        <BokspotTimePicker
                                          value={tier.monthlyTo || metadata.availableTo || '18:00'}
                                          onChange={(val) => {
                                            const next = [...metadata.customRateTiers];
                                            next[idx] = { ...tier, monthlyTo: val };
                                            setMetadata({ ...metadata, customRateTiers: next });
                                          }}
                                        />
                                      </div>
                                    </div>
                                  )}

                                  {/* Remove */}
                                  <div className="sm:col-span-1 flex justify-end">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = metadata.customRateTiers.filter((_: any, i: number) => i !== idx);
                                        setMetadata({ ...metadata, customRateTiers: next });
                                      }}
                                      className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                                      title="Remove tier"
                                    >
                                      <X size={15} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 4. Trust & Safety Verification Badges */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-gradient-to-br from-emerald-50/70 to-teal-50/40 dark:from-emerald-950/20 dark:to-teal-950/10 border border-emerald-200/70 dark:border-emerald-500/20">
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-[#0f1624] border border-slate-200 dark:border-white/10">
                        <div>
                          <span className="text-xs font-bold text-slate-900 dark:text-white block">Aadhaar / ID Verified</span>
                          <span className="text-[10px] text-slate-400">Govt ID checked</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={metadata.idVerified !== false}
                          onChange={(e) => setMetadata({ ...metadata, idVerified: e.target.checked })}
                          className="w-4 h-4 accent-[#ff6325] cursor-pointer"
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-[#0f1624] border border-slate-200 dark:border-white/10">
                        <div>
                          <span className="text-xs font-bold text-slate-900 dark:text-white block">Police Background Check</span>
                          <span className="text-[10px] text-slate-400">Criminal & address check</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={metadata.policeVerified !== false}
                          onChange={(e) => setMetadata({ ...metadata, policeVerified: e.target.checked })}
                          className="w-4 h-4 accent-[#ff6325] cursor-pointer"
                        />
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-[#0f1624] border border-slate-200 dark:border-white/10">
                        <div>
                          <span className="text-xs font-bold text-slate-900 dark:text-white block">
                            {isElderCareCategory ? 'Geriatric / First Aid' : 'CPR / First Aid'}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {isElderCareCategory ? 'Senior medical & emergency trained' : 'Pediatric emergency certified'}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={Boolean(metadata.cprFirstAidCertified)}
                          onChange={(e) => setMetadata({ ...metadata, cprFirstAidCertified: e.target.checked })}
                          className="w-4 h-4 accent-[#ff6325] cursor-pointer"
                        />
                      </div>

                      {Array.isArray(metadata.customCertCards) &&
                        metadata.customCertCards.map((cert: any, cIdx: number) => (
                          <div
                            key={cert.id || cIdx}
                            className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white dark:bg-[#0f1624] border border-slate-200 dark:border-white/10"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <input
                                type="text"
                                value={cert.label || ''}
                                onChange={(e) => {
                                  const next = [...metadata.customCertCards];
                                  next[cIdx] = { ...cert, label: e.target.value };
                                  setMetadata({ ...metadata, customCertCards: next });
                                }}
                                placeholder="Certification title (e.g. BLS Certified)"
                                className="w-full bg-transparent text-xs font-bold text-slate-900 dark:text-white outline-none placeholder:text-slate-400"
                              />
                              <input
                                type="text"
                                value={cert.subtitle || ''}
                                onChange={(e) => {
                                  const next = [...metadata.customCertCards];
                                  next[cIdx] = { ...cert, subtitle: e.target.value };
                                  setMetadata({ ...metadata, customCertCards: next });
                                }}
                                placeholder="Short details (e.g. Nursing council reg)"
                                className="w-full bg-transparent text-[10px] text-slate-500 dark:text-slate-400 outline-none placeholder:text-slate-400"
                              />
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <input
                                type="checkbox"
                                checked={cert.checked !== false}
                                onChange={(e) => {
                                  const next = [...metadata.customCertCards];
                                  next[cIdx] = { ...cert, checked: e.target.checked };
                                  setMetadata({ ...metadata, customCertCards: next });
                                }}
                                className="w-4 h-4 accent-[#ff6325] cursor-pointer"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = metadata.customCertCards.filter((_: any, i: number) => i !== cIdx);
                                  setMetadata({ ...metadata, customCertCards: next });
                                }}
                                className="text-slate-400 hover:text-red-500 p-0.5 cursor-pointer"
                                title="Remove"
                              >
                                <X size={13} />
                              </button>
                            </div>
                          </div>
                        ))}

                      <div className="sm:col-span-3 flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const list = Array.isArray(metadata.customCertCards) ? metadata.customCertCards : [];
                            setMetadata({
                              ...metadata,
                              customCertCards: [
                                ...list,
                                { id: `cert-${Date.now()}`, label: '', subtitle: '', checked: true },
                              ],
                            });
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[#033266] hover:bg-[#02244a] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus size={12} />
                          <span>Add Certification</span>
                        </button>
                      </div>
                    </div>

                    {isElderCareCategory && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                            Caregiver Qualification
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {['Trained Attendant', 'Certified Nurse (GNM/BSc)', 'Physiotherapist', ...(Array.isArray(metadata.customQualList) ? metadata.customQualList : [])].map((q) => {
                              const active = (metadata.caregiverQualification || 'Trained Attendant') === q;
                              return (
                                <button
                                  key={q}
                                  type="button"
                                  onClick={() => setMetadata({ ...metadata, caregiverQualification: q })}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-[#033266] text-white border-[#033266]'
                                      : 'bg-white dark:bg-[#0f1624] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                  }`}
                                >
                                  {q}
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={metadata._qualDraft || ''}
                              onChange={(e) => setMetadata({ ...metadata, _qualDraft: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  const val = (metadata._qualDraft || '').trim();
                                  if (!val) return;
                                  const list = Array.isArray(metadata.customQualList) ? metadata.customQualList : [];
                                  setMetadata({
                                    ...metadata,
                                    customQualList: list.includes(val) ? list : [...list, val],
                                    caregiverQualification: val,
                                    _qualDraft: '',
                                  });
                                }
                              }}
                              placeholder="Or type custom qualification (e.g. ICU Nurse)..."
                              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const val = (metadata._qualDraft || '').trim();
                                if (!val) return;
                                const list = Array.isArray(metadata.customQualList) ? metadata.customQualList : [];
                                setMetadata({
                                  ...metadata,
                                  customQualList: list.includes(val) ? list : [...list, val],
                                  caregiverQualification: val,
                                  _qualDraft: '',
                                });
                              }}
                              className="px-3.5 py-2 rounded-xl bg-[#033266] hover:bg-[#02244a] text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Plus size={13} />
                              <span>Add</span>
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                            Caregiver Gender Available
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {['Both (Male & Female)', 'Female Only', 'Male Only'].map((g) => {
                              const active = (metadata.caregiverGender || 'Both (Male & Female)') === g;
                              return (
                                <button
                                  key={g}
                                  type="button"
                                  onClick={() => setMetadata({ ...metadata, caregiverGender: g })}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-[#ff6325] text-white border-[#ff6325]'
                                      : 'bg-white dark:bg-[#0f1624] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                  }`}
                                >
                                  {g}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="sm:col-span-2 space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-white/10">
                          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                            Senior Age Groups Supported
                          </label>
                          {(() => {
                            const presetAges = ['60–70 yrs', '70–80 yrs', '80+ yrs'];
                            const curAges: string[] = Array.isArray(metadata.seniorAgeGroups) && metadata.seniorAgeGroups.length > 0
                              ? metadata.seniorAgeGroups
                              : presetAges;
                            const customAges = curAges.filter((a) => !presetAges.includes(a));
                            return (
                              <div className="space-y-2">
                                <div className="flex flex-wrap gap-1.5">
                                  {presetAges.map((age) => {
                                    const active = curAges.includes(age);
                                    return (
                                      <button
                                        key={age}
                                        type="button"
                                        onClick={() => {
                                          const next = active ? curAges.filter((a) => a !== age) : [...curAges, age];
                                          if (next.length > 0) setMetadata({ ...metadata, seniorAgeGroups: next });
                                        }}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                                          active
                                            ? 'bg-[#033266] text-white border-[#033266]'
                                            : 'bg-white dark:bg-[#0f1624] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                        }`}
                                      >
                                        {age}
                                      </button>
                                    );
                                  })}
                                  {customAges.map((age) => (
                                    <span
                                      key={age}
                                      className="px-3 py-1.5 rounded-xl text-xs font-bold border bg-[#ff6325] text-white border-[#ff6325] flex items-center gap-1.5"
                                    >
                                      <span>{age}</span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = curAges.filter((a) => a !== age);
                                          if (next.length > 0) setMetadata({ ...metadata, seniorAgeGroups: next });
                                        }}
                                        className="hover:bg-white/20 rounded-full p-0.5 cursor-pointer"
                                        title="Remove"
                                      >
                                        <X size={12} />
                                      </button>
                                    </span>
                                  ))}
                                </div>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={metadata._seniorAgeDraft || ''}
                                    onChange={(e) => setMetadata({ ...metadata, _seniorAgeDraft: e.target.value })}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        const val = (metadata._seniorAgeDraft || '').trim();
                                        if (!val) return;
                                        setMetadata({
                                          ...metadata,
                                          seniorAgeGroups: curAges.includes(val) ? curAges : [...curAges, val],
                                          _seniorAgeDraft: '',
                                        });
                                      }
                                    }}
                                    placeholder="Add custom senior age group (e.g. 55–60 yrs, 90+ yrs)..."
                                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const val = (metadata._seniorAgeDraft || '').trim();
                                      if (!val) return;
                                      setMetadata({
                                        ...metadata,
                                        seniorAgeGroups: curAges.includes(val) ? curAges : [...curAges, val],
                                        _seniorAgeDraft: '',
                                      });
                                    }}
                                    className="px-3.5 py-2 rounded-xl bg-[#033266] hover:bg-[#02244a] text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                                  >
                                    <Plus size={13} />
                                    <span>Add</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    )}

                    {/* 5. Promotional Offer & Deal Badge */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10">
                      <div className="space-y-1">
                        <label className="flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                          <span>Offer Price (₹ Optional)</span>
                          {Number(basePrice || 0) > 0 && Number(metadata.offerRate || 0) > 0 && Number(metadata.offerRate || 0) < Number(basePrice) && (
                            <span className="text-emerald-600 font-black">
                              -{Math.round(((Number(basePrice) - Number(metadata.offerRate)) / Number(basePrice)) * 100)}% OFF
                            </span>
                          )}
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={metadata.offerRate || ''}
                          onChange={(e) => setMetadata({ ...metadata, offerRate: Math.max(0, Number(e.target.value) || 0) })}
                          placeholder="Lower than base price"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase">
                          Deal Label / Offer Badge
                        </label>
                        <input
                          type="text"
                          value={offerBadge}
                          onChange={(e) => setOfferBadge(e.target.value)}
                          placeholder="e.g. First Sit Deal"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                        />
                      </div>
                    </div>

                    {/* 6. Available Days & Care Hours Window */}
                    <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Available Days &amp; Care Hours
                        </label>
                        <span className="text-[10px] font-semibold text-slate-400">
                          Defines bookable days &amp; start time slots on User app
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                          const currentDays: string[] = Array.isArray(metadata.availableDays) && metadata.availableDays.length > 0
                            ? metadata.availableDays
                            : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                          const active = currentDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => {
                                const next = active
                                  ? currentDays.filter((d) => d !== day)
                                  : [...currentDays, day];
                                if (next.length > 0) setMetadata({ ...metadata, availableDays: next });
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#033266] text-white border-[#033266]'
                                  : 'bg-white dark:bg-[#0f1624] text-slate-500 border-slate-200 dark:border-white/10'
                              }`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                            Available From
                          </label>
                          <BokspotTimePicker
                            value={metadata.availableFrom || '08:00 AM'}
                            onChange={(val) => setMetadata({ ...metadata, availableFrom: val })}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">
                            Available To
                          </label>
                          <BokspotTimePicker
                            value={metadata.availableTo || '09:00 PM'}
                            onChange={(val) => setMetadata({ ...metadata, availableTo: val })}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : isDining ? (
                  <div className="md:col-span-2 space-y-5">
                    {/* Seating Zone & Table Capacity Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* 1. Seating Zone Dropdown */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Seating Zone / Ambiance <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={metadata.seatingZone || 'AC Main Hall'}
                          onChange={(e) => setMetadata({ ...metadata, seatingZone: e.target.value })}
                          className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-xs focus:border-[#ff6325] outline-none shadow-xs cursor-pointer"
                        >
                          <option value="AC Main Hall">🌟 AC Main Hall (Indoor)</option>
                          <option value="Romantic Rooftop">🌆 Romantic Rooftop (Open-Air)</option>
                          <option value="Garden Patio">🌿 Garden Patio (Al-fresco)</option>
                          <option value="Private Dining Suite">👑 Private Dining Suite (PDR)</option>
                        </select>
                        <span className="text-[10px] text-slate-400">
                          Zone shown on customer table filter chips.
                        </span>
                      </div>

                      {/* 2. Min Guests Allowed */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Min Guests Allowed <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="30"
                          value={metadata.minGuests !== undefined ? metadata.minGuests : 1}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 1;
                            const maxG = metadata.maxGuests || 2;
                            setMetadata({ 
                              ...metadata, 
                              minGuests: val, 
                              tableCapacity: `${val} - ${maxG} Guests` 
                            });
                          }}
                          placeholder="e.g. 1 or 2"
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-sm focus:border-[#ff6325] outline-none shadow-xs"
                          required
                        />
                        <span className="text-[10px] text-slate-400">
                          Minimum party size for this table.
                        </span>
                      </div>

                      {/* 3. Max Guests Allowed */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Max Guests Allowed <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="50"
                          value={metadata.maxGuests !== undefined ? metadata.maxGuests : 2}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 2;
                            const minG = metadata.minGuests || 1;
                            setMetadata({ 
                              ...metadata, 
                              maxGuests: val, 
                              tableCapacity: `${minG} - ${val} Guests` 
                            });
                          }}
                          placeholder="e.g. 2, 4 or 8"
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-sm focus:border-[#ff6325] outline-none shadow-xs"
                          required
                        />
                        <span className="text-[10px] text-slate-400">
                          Maximum party size for this table.
                        </span>
                      </div>
                    </div>

                    {/* Table Deposit & Booking Fee */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* Hold Deposit Fee */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Table Hold Deposit (₹)
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400 text-sm">₹</span>
                          <input
                            type="number"
                            value={basePrice}
                            onChange={(e) => setBasePrice(e.target.value)}
                            placeholder="0 (Free) or 200 / 500"
                            min="0"
                            className="w-full pl-9 pr-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-sm focus:border-[#ff6325] outline-none shadow-xs"
                          />
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {Number(basePrice) > 0 ? `₹${basePrice} adjustable against food bill` : 'Free Table Reservation (No upfront payment)'}
                        </span>
                      </div>

                      {/* Minimum Food Spend Commitment */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Min Food Spend Commitment (₹)
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400 text-sm">₹</span>
                          <input
                            type="number"
                            value={metadata.minSpend || ''}
                            onChange={(e) => setMetadata({ ...metadata, minSpend: Number(e.target.value) || 0 })}
                            placeholder="0 (No minimum bill)"
                            min="0"
                            className="w-full pl-9 pr-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-sm focus:border-[#ff6325] outline-none shadow-xs"
                          />
                        </div>
                        <span className="text-[10px] text-slate-400">
                          Optional minimum food spend for PDR/VIP tables.
                        </span>
                      </div>

                      {/* Total Number of Identical Tables in this Zone */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Total Table Inventory Count
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={metadata.totalUnits || 1}
                          onChange={(e) => setMetadata({ ...metadata, totalUnits: Number(e.target.value) || 1 })}
                          placeholder="e.g. 4 tables"
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-sm focus:border-[#ff6325] outline-none shadow-xs"
                        />
                        <span className="text-[10px] text-slate-400">
                          Number of tables of this exact type available.
                        </span>
                      </div>
                    </div>

                    {/* Table Highlight Badge */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1">
                          Highlight Badge <span className="text-slate-400 font-normal">(Optional Tag)</span>
                        </label>
                        <input
                          type="text"
                          value={offerBadge}
                          onChange={(e) => setOfferBadge(e.target.value)}
                          placeholder="e.g. MOST POPULAR, ROMANTIC, CELEBRATIONS, VIP SUITE"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1">
                          Table Ambiance Description
                        </label>
                        <input
                          type="text"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="e.g. Intimate candlelit seating with panoramic city rooftop views"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                        />
                      </div>
                    </div>
                  </div>
                ) : isPgOrHostel ? (
                  <div className="md:col-span-2 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* 1. Monthly Rent (Selling Price) */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                          Monthly Rent (With Food) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400 text-sm">₹</span>
                          <input
                            type="number"
                            value={basePrice}
                            onChange={(e) => {
                              const val = e.target.value;
                              setBasePrice(val);
                              if (originalPrice && Number(originalPrice) > Number(val) && Number(val) > 0) {
                                setDiscountPercentage(Math.round(((Number(originalPrice) - Number(val)) / Number(originalPrice)) * 100).toString());
                              }
                            }}
                            placeholder="e.g. 7500"
                            min="0"
                            className="w-full pl-9 pr-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-sm focus:border-[#ff6325] outline-none shadow-xs"
                            required
                          />
                        </div>
                        <span className="text-[10px] text-slate-400">
                          Final price resident pays.
                        </span>
                      </div>

                      {/* 2. Original Rate (Before Discount / Strikethrough) */}
                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                          Original Rate (₹) <span className="text-slate-400 font-normal">(Optional Offer)</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">₹</span>
                          <input
                            type="number"
                            value={originalPrice}
                            onChange={(e) => {
                              const orig = e.target.value;
                              setOriginalPrice(orig);
                              if (orig && Number(orig) > Number(basePrice) && Number(basePrice) > 0) {
                                setDiscountPercentage(Math.round(((Number(orig) - Number(basePrice)) / Number(orig)) * 100).toString());
                              } else {
                                setDiscountPercentage('');
                              }
                            }}
                            placeholder="e.g. 9000 (Strikethrough)"
                            min="0"
                            className="w-full pl-7 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {discountPercentage ? `Shows: ₹${originalPrice} (-${discountPercentage}% OFF)` : 'Shown crossed out to attract residents.'}
                        </span>
                      </div>

                      {/* 3. Optional Urgency / Offer Tag */}
                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                          Deal Label / Badge <span className="text-slate-400 font-normal">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          value={offerBadge}
                          onChange={(e) => setOfferBadge(e.target.value)}
                          placeholder="e.g. Early Bird 10% Offer, Limited Beds"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                        />
                        <span className="text-[10px] text-slate-400">
                          Promotional tag shown on bed card.
                        </span>
                      </div>
                    </div>

                    {/* Refundable Security Deposit & Rent Cadence */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                          Billing Period / Rent Cadence
                        </label>
                        <select
                          value={priceUnit || 'monthly rent (all inclusive)'}
                          onChange={(e) => setPriceUnit(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325] cursor-pointer"
                        >
                          <option value="monthly rent (all inclusive)">monthly rent (all inclusive)</option>
                          <option value="/ month (stay only)">/ month (stay only)</option>
                          <option value="/ bed per month">/ bed per month</option>
                          <option value="/ day (daily stay)">/ day (daily stay / transit)</option>
                        </select>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Subtitle shown below price on customer card (e.g. ₹3,000 monthly rent).
                        </span>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                          Refundable Security Deposit (₹) <span className="text-slate-400 font-normal">(Optional)</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">₹</span>
                          <input
                            type="number"
                            value={securityDeposit}
                            onChange={(e) => setSecurityDeposit(e.target.value)}
                            placeholder="e.g. 3000"
                            min="0"
                            className="w-full pl-7 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Shown as &apos;Refundable Deposit: ₹X,XXX&apos; on listing card.
                        </span>
                      </div>
                    </div>

                    {/* 3. Food / Mess Option */}
                    <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm">🍱</span>
                            <span className="text-xs font-black text-slate-900 dark:text-white">
                              Is Food Provided in this PG?
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                            {foodFacilityProvided
                              ? 'Yes, residents get daily meals (Breakfast, Lunch, Dinner).'
                              : 'No, this is a stay-only room without food.'}
                          </span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={foodFacilityProvided}
                            onChange={(e) => setFoodFacilityProvided(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-10 h-5 bg-slate-300 dark:bg-white/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                        </label>
                      </div>

                      {foodFacilityProvided && (
                        <div className="pt-2 border-t border-emerald-200/50 dark:border-emerald-800/30 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                              Discount if resident does NOT want food (₹ / Month)
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">₹</span>
                              <input
                                type="number"
                                value={foodDeductionAmount}
                                onChange={(e) => setFoodDeductionAmount(e.target.value)}
                                placeholder="e.g. 1000 or 1500"
                                min="0"
                                className="w-full pl-7 pr-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0f1624] text-xs font-black text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                              />
                            </div>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block">
                              Amount reduced when guest chooses &apos;Stay Only&apos;.
                            </span>
                          </div>

                          {/* Customer Live Price Preview Box */}
                          <div className="rounded-xl bg-white dark:bg-[#162033] p-3 border border-emerald-200/60 dark:border-emerald-800/30 shadow-2xs space-y-1.5">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                              Resident Monthly Rent:
                            </span>
                            <div className="flex justify-between items-center text-xs font-bold text-slate-800 dark:text-slate-200">
                              <span>🍱 Stay + Food:</span>
                              <span className="font-black text-[#033266] dark:text-[#ff6325]">
                                ₹{basePrice ? Number(basePrice).toLocaleString() : '3,000'}/mo
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-xs font-bold text-emerald-600 dark:text-emerald-400">
                              <span>🍳 Stay Only (No Food):</span>
                              <span className="font-black">
                                ₹{Math.max(0, (Number(basePrice) || 3000) - (Number(foodDeductionAmount) || 0)).toLocaleString()}/mo
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 4. Lock Bed Option / Token Advance Config */}
                    <div className="p-4 rounded-2xl bg-orange-50/60 dark:bg-[#ff6325]/10 border border-orange-200/60 dark:border-[#ff6325]/20 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm">🔒</span>
                            <span className="text-xs font-black text-slate-900 dark:text-white">
                              Allow Bed Lock / Token Advance
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                            Let residents reserve & hold this bed with partial advance instead of paying full 1st month rent.
                          </span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={isTokenAdvanceEnabled}
                            onChange={(e) => setIsTokenAdvanceEnabled(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-10 h-5 bg-slate-300 dark:bg-white/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#ff6325]"></div>
                        </label>
                      </div>

                      {isTokenAdvanceEnabled && (
                        <div className="pt-2 border-t border-orange-200/50 dark:border-[#ff6325]/20 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                              Bed Lock Token Amount (₹) <span className="text-[#ff6325]">*</span>
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">₹</span>
                              <input
                                type="number"
                                value={tokenAdvanceAmount}
                                onChange={(e) => setTokenAdvanceAmount(e.target.value)}
                                placeholder="e.g. 999 or 1500"
                                min="100"
                                className="w-full pl-7 pr-3.5 py-2 rounded-xl border border-orange-300 dark:border-[#ff6325]/40 bg-white dark:bg-[#0f1624] text-xs font-black text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                              />
                            </div>
                            <span className="text-[10px] text-slate-400 mt-1 block">
                              Displayed on user app as: &apos;🔒 Lock this bed today for just ₹{tokenAdvanceAmount ? Number(tokenAdvanceAmount).toLocaleString() : '0'}&apos;
                            </span>
                          </div>
                          <div className="p-3 rounded-xl bg-white dark:bg-[#162033] border border-orange-200/60 dark:border-[#ff6325]/20 text-xs text-slate-600 dark:text-slate-300">
                            Resident pays <strong className="text-[#ff6325]">₹{tokenAdvanceAmount ? Number(tokenAdvanceAmount).toLocaleString() : '0'}</strong> immediately to book. Remaining rent & deposit collected on check-in day.
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 5. Stay Duration & Monthly Tenure Offers (Tenure Discount Packages) */}
                    <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-base">🎁</span>
                          <div>
                            <span className="text-xs font-black text-amber-950 dark:text-amber-200 uppercase tracking-wider block">
                              Stay Duration &amp; Tenure Discount Packages
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                              Incentivize long-term residents with special monthly agreement discounts.
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-200/60 dark:bg-amber-900/60 text-amber-900 dark:text-amber-300">
                          Live on User App
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 border-t border-amber-200/50 dark:border-amber-900/30">
                        {/* 1 Month (Flexi Stay) */}
                        <div className="p-3 rounded-2xl bg-white dark:bg-[#162033] border border-amber-200/60 dark:border-white/10 text-center flex flex-col justify-between">
                          <div>
                            <span className="text-xs font-black text-slate-900 dark:text-white block">1 Month</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">Flexi Plan (Standard)</span>
                          </div>
                          <div className="mt-2 py-1.5 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-black text-slate-700 dark:text-slate-300">
                            ₹{basePrice ? Number(basePrice).toLocaleString() : '6,000'}/mo
                          </div>
                        </div>

                        {/* 3 Months Offer */}
                        <div className="p-3 rounded-2xl bg-white dark:bg-[#162033] border border-amber-200/60 dark:border-white/10 text-center flex flex-col justify-between space-y-2">
                          <div>
                            <span className="text-xs font-black text-slate-900 dark:text-white block">3 Months</span>
                            <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold block mt-0.5">🔥 Most Popular</span>
                          </div>
                          
                          {/* Monthly Rent Input (₹) */}
                          <div>
                            <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Monthly Rent</label>
                            <div className="relative">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">₹</span>
                              <input
                                type="number"
                                placeholder={basePrice ? String(Math.round(Number(basePrice) * 0.95)) : '5700'}
                                value={tenureDiscounts.mo3Price}
                                onChange={(e) => {
                                  const pr = e.target.value.replace(/^0+(?=\d)/, '');
                                  const bp = Number(basePrice) || 0;
                                  let calcPct = tenureDiscounts.mo3Pct;
                                  if (bp > 0 && pr && Number(pr) <= bp) {
                                    calcPct = Math.round(((bp - Number(pr)) / bp) * 100).toString();
                                  }
                                  setTenureDiscounts({ ...tenureDiscounts, mo3Price: pr, mo3Pct: calcPct });
                                }}
                                className="w-full h-8 pl-6 pr-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-amber-950/30 text-xs font-black text-slate-900 dark:text-white outline-none"
                              />
                            </div>
                          </div>

                          {/* Discount % OFF */}
                          <div className="flex items-center justify-center gap-1 text-[11px]">
                            <input
                              type="number"
                              min="0"
                              max="50"
                              value={tenureDiscounts.mo3Pct}
                              onChange={(e) => {
                                const pct = e.target.value.replace(/^0+(?=\d)/, '');
                                const bp = Number(basePrice) || 0;
                                const calcPrice = (bp > 0 && pct) ? Math.round(bp * (1 - Number(pct) / 100)).toString() : '';
                                setTenureDiscounts({ ...tenureDiscounts, mo3Pct: pct, mo3Price: calcPrice });
                              }}
                              className="w-12 h-6 text-center rounded-lg border border-slate-200 dark:border-white/10 text-xs font-black text-[#ff6325] outline-none"
                            />
                            <span className="font-bold text-slate-400">% OFF</span>
                          </div>
                        </div>

                        {/* 6 Months Offer */}
                        <div className="p-3 rounded-2xl bg-white dark:bg-[#162033] border border-amber-200/60 dark:border-white/10 text-center flex flex-col justify-between space-y-2">
                          <div>
                            <span className="text-xs font-black text-slate-900 dark:text-white block">6 Months</span>
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block mt-0.5">⭐ Best Value</span>
                          </div>

                          {/* Monthly Rent Input (₹) */}
                          <div>
                            <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Monthly Rent</label>
                            <div className="relative">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">₹</span>
                              <input
                                type="number"
                                placeholder={basePrice ? String(Math.round(Number(basePrice) * 0.90)) : '5400'}
                                value={tenureDiscounts.mo6Price}
                                onChange={(e) => {
                                  const pr = e.target.value.replace(/^0+(?=\d)/, '');
                                  const bp = Number(basePrice) || 0;
                                  let calcPct = tenureDiscounts.mo6Pct;
                                  if (bp > 0 && pr && Number(pr) <= bp) {
                                    calcPct = Math.round(((bp - Number(pr)) / bp) * 100).toString();
                                  }
                                  setTenureDiscounts({ ...tenureDiscounts, mo6Price: pr, mo6Pct: calcPct });
                                }}
                                className="w-full h-8 pl-6 pr-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-amber-950/30 text-xs font-black text-slate-900 dark:text-white outline-none"
                              />
                            </div>
                          </div>

                          {/* Discount % OFF */}
                          <div className="flex items-center justify-center gap-1 text-[11px]">
                            <input
                              type="number"
                              min="0"
                              max="50"
                              value={tenureDiscounts.mo6Pct}
                              onChange={(e) => {
                                const pct = e.target.value.replace(/^0+(?=\d)/, '');
                                const bp = Number(basePrice) || 0;
                                const calcPrice = (bp > 0 && pct) ? Math.round(bp * (1 - Number(pct) / 100)).toString() : '';
                                setTenureDiscounts({ ...tenureDiscounts, mo6Pct: pct, mo6Price: calcPrice });
                              }}
                              className="w-12 h-6 text-center rounded-lg border border-slate-200 dark:border-white/10 text-xs font-black text-[#ff6325] outline-none"
                            />
                            <span className="font-bold text-slate-400">% OFF</span>
                          </div>
                        </div>

                        {/* 11 Months Offer */}
                        <div className="p-3 rounded-2xl bg-white dark:bg-[#162033] border border-amber-200/60 dark:border-white/10 text-center flex flex-col justify-between space-y-2">
                          <div>
                            <span className="text-xs font-black text-slate-900 dark:text-white block">11 Months</span>
                            <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold block mt-0.5">🏆 Annual Contract</span>
                          </div>

                          {/* Monthly Rent Input (₹) */}
                          <div>
                            <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Monthly Rent</label>
                            <div className="relative">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">₹</span>
                              <input
                                type="number"
                                placeholder={basePrice ? String(Math.round(Number(basePrice) * 0.85)) : '5100'}
                                value={tenureDiscounts.mo11Price}
                                onChange={(e) => {
                                  const pr = e.target.value.replace(/^0+(?=\d)/, '');
                                  const bp = Number(basePrice) || 0;
                                  let calcPct = tenureDiscounts.mo11Pct;
                                  if (bp > 0 && pr && Number(pr) <= bp) {
                                    calcPct = Math.round(((bp - Number(pr)) / bp) * 100).toString();
                                  }
                                  setTenureDiscounts({ ...tenureDiscounts, mo11Price: pr, mo11Pct: calcPct });
                                }}
                                className="w-full h-8 pl-6 pr-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-amber-950/30 text-xs font-black text-slate-900 dark:text-white outline-none"
                              />
                            </div>
                          </div>

                          {/* Discount % OFF */}
                          <div className="flex items-center justify-center gap-1 text-[11px]">
                            <input
                              type="number"
                              min="0"
                              max="50"
                              value={tenureDiscounts.mo11Pct}
                              onChange={(e) => {
                                const pct = e.target.value.replace(/^0+(?=\d)/, '');
                                const bp = Number(basePrice) || 0;
                                const calcPrice = (bp > 0 && pct) ? Math.round(bp * (1 - Number(pct) / 100)).toString() : '';
                                setTenureDiscounts({ ...tenureDiscounts, mo11Pct: pct, mo11Price: calcPrice });
                              }}
                              className="w-12 h-6 text-center rounded-lg border border-slate-200 dark:border-white/10 text-xs font-black text-[#ff6325] outline-none"
                            />
                            <span className="font-bold text-slate-400">% OFF</span>
                          </div>
                        </div>
                      </div>

                      {/* Customer Price Calculation Preview */}
                      {basePrice && Number(basePrice) > 0 && (
                        <div className="p-3 rounded-2xl bg-white/80 dark:bg-[#162033]/80 border border-amber-200/50 dark:border-white/5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                          <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                            Resident Total Contract Value Breakdown:
                          </span>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800">
                              <span className="text-slate-400 block text-[10px]">1 Mo Flexi:</span>
                              <strong className="text-slate-900 dark:text-white">₹{Number(basePrice).toLocaleString()}</strong>
                            </div>
                            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800">
                              <span className="text-slate-400 block text-[10px]">3 Mo (3 × ₹{tenureDiscounts.mo3Price || Math.round(Number(basePrice) * (1 - (Number(tenureDiscounts.mo3Pct) || 0) / 100))}):</span>
                              <strong className="text-amber-600">₹{(3 * (Number(tenureDiscounts.mo3Price) || Math.round(Number(basePrice) * (1 - (Number(tenureDiscounts.mo3Pct) || 0) / 100)))).toLocaleString()}</strong>
                            </div>
                            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800">
                              <span className="text-slate-400 block text-[10px]">6 Mo (6 × ₹{tenureDiscounts.mo6Price || Math.round(Number(basePrice) * (1 - (Number(tenureDiscounts.mo6Pct) || 0) / 100))}):</span>
                              <strong className="text-emerald-600">₹{(6 * (Number(tenureDiscounts.mo6Price) || Math.round(Number(basePrice) * (1 - (Number(tenureDiscounts.mo6Pct) || 0) / 100)))).toLocaleString()}</strong>
                            </div>
                            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800">
                              <span className="text-slate-400 block text-[10px]">11 Mo (11 × ₹{tenureDiscounts.mo11Price || Math.round(Number(basePrice) * (1 - (Number(tenureDiscounts.mo11Pct) || 0) / 100))}):</span>
                              <strong className="text-purple-600">₹{(11 * (Number(tenureDiscounts.mo11Price) || Math.round(Number(basePrice) * (1 - (Number(tenureDiscounts.mo11Pct) || 0) / 100)))).toLocaleString()}</strong>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                /* Standard Hotel / Turf Pricing Grid (For other categories only) */
                <div className="contents">
                {/* 1. Original Rate (Rack Price / MRP) */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                    {isDining
                      ? 'Standard Table Deposit / Minimum Spend (₹)'
                      : isTurfCategory
                      ? 'Original Hourly Slot Rate (₹)'
                      : isYogaCategory
                      ? 'Single Drop-in Session Fee (₹)'
                      : isFitnessCategory
                      ? 'Standard Pass / Membership Fee (₹)'
                      : isWorkspaceCategory
                      ? 'Original Day Pass / Hourly Rate (₹)'
                      : archetype === 'ACCOMMODATION'
                      ? 'Original Rate / Rack Price (₹)'
                      : 'Original Price / MRP (₹)'} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400 text-sm">₹</span>
                    <input
                      type="number"
                      value={originalPrice}
                      onChange={(e) => {
                        const orig = e.target.value;
                        setOriginalPrice(orig);
                        if (orig && Number(orig) > 0) {
                          const disc = discountPercentage ? Number(discountPercentage) : 0;
                          const finalSelling = Math.round(Number(orig) * (1 - disc / 100));
                          setBasePrice(finalSelling.toString());
                        } else {
                          setBasePrice('');
                        }
                      }}
                      placeholder={
                        isDining
                          ? "e.g. 0 (Free Table) or 200 (Deposit)"
                          : isTurfCategory
                          ? "e.g. 1500 or 1200"
                          : isYogaCategory
                          ? "e.g. 450 or 399"
                          : isFitnessCategory
                          ? "e.g. 299 or 499"
                          : isWorkspaceCategory
                          ? "e.g. 799 or 1500"
                          : "e.g. 16111 or 15000"
                      }
                      min="0"
                      className="w-full pl-9 pr-4 py-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-sm focus:border-[#ff6325] focus:bg-white dark:focus:bg-[#131d2e] outline-none transition-all shadow-xs"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isDining
                      ? 'Reservation deposit or cover charge payable to hold table.'
                      : isTurfCategory
                      ? 'Standard hourly court/pitch tariff before discount.'
                      : isYogaCategory
                      ? 'Standard per-class drop-in fee before applying offer.'
                      : isFitnessCategory
                      ? 'Standard entry pass rate before discount.'
                      : 'Your standard rack tariff before applying discount.'}
                  </p>
                </div>

                {/* 2. Discount Percentage (% OFF) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      Discount Percentage (% OFF) <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    {discountPercentage && Number(discountPercentage) > 0 ? (
                      <span className="text-[10px] font-black text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-900/40">
                        -{discountPercentage}% OFF Applied
                      </span>
                    ) : null}
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      value={discountPercentage}
                      onChange={(e) => {
                        const disc = e.target.value;
                        setDiscountPercentage(disc);
                        if (originalPrice && Number(originalPrice) > 0) {
                          const pct = disc ? Number(disc) : 0;
                          const finalSelling = Math.round(Number(originalPrice) * (1 - pct / 100));
                          setBasePrice(finalSelling.toString());
                        }
                      }}
                      placeholder="e.g. 10 (Leave empty for 0%)"
                      min="0"
                      max="95"
                      className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-black text-sm focus:border-[#ff6325] focus:bg-white dark:focus:bg-[#131d2e] outline-none transition-all shadow-xs"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 font-black text-slate-400 text-sm">%</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Type 10 for 10% discount, 20 for 20% discount.
                  </p>
                </div>

                {/* 3. Auto-Calculated Final Tariff Per Night & Deal Badges */}
                <div className="md:col-span-2 p-4 rounded-2xl bg-slate-50 dark:bg-[#162033] border border-slate-200 dark:border-white/10 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        {isDining ? 'Final Reservation Deposit / Cover Charge' : isTurfCategory ? 'Final Tariff (Customer Hourly Checkout Price)' : 'Final Tariff (Guest Checkout Price)'}
                      </span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-2xl font-black text-[#ff6325]">
                          ₹{basePrice ? Number(basePrice).toLocaleString() : '0'}
                        </span>
                        {originalPrice && Number(originalPrice) > Number(basePrice || 0) && (
                          <span className="text-xs text-slate-400 line-through">
                            ₹{Number(originalPrice).toLocaleString()}
                          </span>
                        )}
                        <span className="text-xs text-slate-500 dark:text-slate-300 font-bold">
                          {priceUnit || (isDining ? 'per reservation / table deposit' : isTurfCategory ? '/ hour' : isYogaCategory ? '/ drop-in class' : isFitnessCategory ? '/ pass' : isAccommodation ? '/ night' : '/ service')}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                        {isDining
                          ? (Number(basePrice) === 0 ? 'Free Table Booking (No upfront deposit required).' : 'Deposit adjusted against final dining bill at venue.')
                          : discountPercentage && Number(discountPercentage) > 0
                            ? `Customer saves ₹${(Number(originalPrice) - Number(basePrice)).toLocaleString()} (${discountPercentage}% OFF)`
                            : 'Full price tariff without discount.'}
                      </span>
                      {!isDining && securityDeposit && Number(securityDeposit) > 0 && (
                        <span className="inline-block mt-1 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          Refundable Deposit: <span className="font-extrabold text-[#ff6325]">₹{Number(securityDeposit).toLocaleString()}</span>
                        </span>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                        Deal Label / Urgency Badge <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={offerBadge}
                        onChange={(e) => setOfferBadge(e.target.value)}
                        placeholder={isDining ? "e.g. Romantic, Most Popular, 15% OFF Chef Menu" : isTurfCategory ? "e.g. Prime Evening Slot, Weekend Match Offer" : isWorkspaceCategory ? "e.g. Early Bird 20% OFF, Startup Desk Deal" : "e.g. Early Bird 10% Offer, Limited Period"}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                      />
                    </div>
                  </div>

                  {/* Rent Cadence / Price Unit & Refundable Deposit Inputs (Hidden for Dining, Salon, Fitness, Yoga, Workspace & Studio/Podcast) */}
                  {!isDining && !isSalonCategory && !isFitnessCategory && !isYogaCategory && !isWorkspaceCategory && !isStudioCategory && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-white/10">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                          Billing Period / Rent Cadence <span className="text-slate-400 font-normal">(e.g. monthly rent)</span>
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={priceUnit}
                            onChange={(e) => setPriceUnit(e.target.value)}
                            placeholder={isTurfCategory ? "/ hour" : "e.g. monthly rent (all inclusive) or / night"}
                            list="price-unit-suggestions"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                          <datalist id="price-unit-suggestions">
                            <option value="monthly rent (all inclusive)" />
                            <option value="/ month" />
                            <option value="/ night" />
                            <option value="/ hour" />
                            <option value="/ day" />
                            <option value="/ slot" />
                            <option value="/ person / month" />
                          </datalist>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Subtitle shown below price (e.g. &apos;monthly rent (all inclusive)&apos;).
                        </p>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                          Refundable Security Deposit (₹) <span className="text-slate-400 font-normal">(Optional)</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">₹</span>
                          <input
                            type="number"
                            value={securityDeposit}
                            onChange={(e) => setSecurityDeposit(e.target.value)}
                            placeholder="e.g. 3000"
                            min="0"
                            className="w-full pl-7 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                          />
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Shown as &apos;Refundable Deposit: ₹X,XXX&apos; on listing card.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              )}

                  {/* Promo Banner Tagline Field */}
                  <div className="md:col-span-2 pt-2 border-t border-slate-200 dark:border-white/10">
                    <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      {isDining
                        ? 'Dining Table Atmosphere Tagline'
                        : isWorkspaceCategory
                        ? 'Workspace Atmosphere Tagline'
                        : isStudioCategory
                        ? 'Studio / Podcast Room Tagline'
                        : isTurfCategory
                        ? 'Arena / Pitch Banner Tagline'
                        : isPetGroomingCategory
                        ? 'Pet Spa Banner Tagline'
                        : isBabysittingCategory
                        ? 'Childcare Trust Tagline'
                        : isYogaCategory
                        ? 'Yoga Shala Atmosphere Tagline'
                        : isSalonCategory
                        ? 'Salon Treatment Tagline'
                        : 'Promotional Getaway Banner Tagline'} <span className="text-slate-400 font-normal">(Shown on bottom card)</span>
                    </label>
                    <input
                      type="text"
                      value={bannerTagline}
                      onChange={(e) => setBannerTagline(e.target.value)}
                      placeholder={
                        isDining
                          ? "e.g. Candlelit Starlit Dinner, Sunset Bistro Vibes, Royal Heritage Dining"
                          : isWorkspaceCategory
                            ? "e.g. High-Speed 1 Gbps Lounge, Ergonomic Seating & Executive Boardrooms"
                          : isStudioCategory
                            ? "e.g. Acoustic STC 55+ Soundproof Suite • Shure SM7B & 4K Multi-Cam"
                          : isTurfCategory 
                            ? "e.g. Premier FIFA 7v7 Astro Arena, Floodlit Night Tournament Pitch" 
                            : isPetGroomingCategory
                            ? "e.g. Gentle Breed-Safe Pet Spa, Fear-Free Dog & Cat Grooming"
                            : isBabysittingCategory
                            ? "e.g. Verified Pediatric-Trained Caregivers • Safe & Loving Home Care"
                            : isYogaCategory
                            ? "e.g. Silent Bamboo Sanctuary, Post-Practice Ayurvedic Herbal Brew Included"
                            : isSalonCategory
                            ? "e.g. Relax & Revitalize with Certified Master Stylists"
                            : isHotel
                            ? "e.g. Comfortable City Centre Stay, Peaceful Business & Leisure Getaway"
                            : isCamping
                            ? "e.g. Camp Under the Stars, Serene Riverfront Wilderness Camp"
                            : "e.g. Your Perfect Getaway Awaits, Serene Waterfront Escape, Luxury Weekend Treat"
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      {isDining
                        ? "Custom promotional caption overlaid onto the table card's atmospheric dining banner."
                        : isWorkspaceCategory
                          ? "Custom caption overlaid onto the workspace card's showcase banner."
                        : isStudioCategory
                          ? "Custom caption overlaid onto the studio / podcast card's showcase banner."
                        : isTurfCategory 
                          ? "Custom promotional caption overlaid onto the turf card's showcase banner." 
                          : "Custom caption overlaid onto the room card's atmospheric getaway banner."}
                    </p>
                  </div>

                  {isSalonCategory && (
                    <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-200 dark:border-white/10">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                          Treatment Category
                        </label>
                        <select
                          value={metadata.salonCategory || 'HAIR'}
                          onChange={(e) => setMetadata((prev: any) => ({ ...prev, salonCategory: e.target.value }))}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                        >
                          <option value="HAIR">Hair & Styling</option>
                          <option value="BEARD">Beard Grooming</option>
                          <option value="SKIN_FACIAL">Facials & Skin</option>
                          <option value="MASSAGE_SPA">Massage & Spa</option>
                          <option value="PACKAGE">Packages</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                          Gender Target
                        </label>
                        <select
                          value={metadata.genderTarget || 'UNISEX'}
                          onChange={(e) => setMetadata((prev: any) => ({ ...prev, genderTarget: e.target.value }))}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                        >
                          <option value="UNISEX">All (Unisex)</option>
                          <option value="WOMEN">Women</option>
                          <option value="MEN">Men</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                          Service Mode
                        </label>
                        <select
                          value={metadata.serviceMode || 'BOTH'}
                          onChange={(e) => setMetadata((prev: any) => ({ ...prev, serviceMode: e.target.value }))}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-[#ff6325]"
                        >
                          <option value="BOTH">Both (In-Salon & Doorstep)</option>
                          <option value="IN_SALON">In-Salon Visit Only</option>
                          <option value="DOORSTEP">Doorstep Service Only</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      Tax & Billing Settlement
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/5 hover:bg-slate-200 transition-colors">
                      <input
                        type="checkbox"
                        checked={gstEnabled}
                        onChange={(e) => setGstEnabled(e.target.checked)}
                        className="w-3.5 h-3.5 rounded text-[#ff6325] accent-[#ff6325] cursor-pointer"
                      />
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                        Apply GST
                      </span>
                    </label>
                  </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#162033] border border-slate-200 dark:border-white/10 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-black text-xs text-slate-900 dark:text-white block">
                        {gstEnabled ? `GST Tax Invoice (${gstPercentage}%)` : 'Nett Direct Pricing'}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                        {gstEnabled 
                          ? `${gstPercentage / 2}% SGST + ${gstPercentage / 2}% CGST itemized breakdown` 
                          : 'Zero extra tax surcharge added to customer'}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="font-black text-[#ff6325] text-base block">
                        ₹{gstEnabled 
                          ? Math.round(Number(basePrice || 0) * (1 + gstPercentage / 100)).toLocaleString() 
                          : Number(basePrice || 0).toLocaleString()}
                      </span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                        {gstEnabled ? `Total Incl. ${gstPercentage}% GST` : 'Nett Payable'}
                      </span>
                    </div>
                  </div>

                  {gstEnabled && (
                    <div className="pt-2 border-t border-slate-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                          GST Tax Slab
                        </label>
                        <select
                          value={gstPercentage}
                          onChange={(e) => setGstPercentage(Number(e.target.value))}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
                        >
                          <option value={18}>18% GST (Standard Hospitality & Commercial)</option>
                          <option value={12}>12% GST (Budget Rooms & Stays under ₹7,500)</option>
                          <option value={5}>5% GST (Special Exemption & Standalone Dining)</option>
                          <option value={28}>28% GST (Luxury Suites / Amusement / Events)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider mb-1">
                          Business GSTIN <span className="text-red-500 font-black">* Required</span>
                        </label>
                        <input
                          type="text"
                          value={gstNumber}
                          onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                          placeholder="e.g. 33AAAAA0000A1Z5"
                          maxLength={15}
                          required={gstEnabled}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0f1624] text-xs font-bold text-slate-900 dark:text-white outline-none uppercase placeholder-slate-400 focus:border-[#ff6325]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {gstEnabled 
                    ? `Itemized SGST (${gstPercentage / 2}%) + CGST (${gstPercentage / 2}%) will be shown to the customer on checkout.` 
                    : 'Customer pays exactly the base tariff without tax surcharge.'}
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Photos & Media */}
          <div className="bg-white dark:bg-[#0f1624] rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-sm overflow-hidden transition-all hover:shadow-md">
            <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 to-teal-600" />
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full bg-emerald-500 ring-4 ring-emerald-500/15" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    2. Photos & Media
                  </h2>
                </div>
                <span className="text-[11px] font-bold text-slate-400">Step 2 of {(isDining || isWorkspaceCategory || isStudioCategory || isPetGroomingCategory || isCaregiverCategory || isEventOrganizerCategory) ? 3 : 4}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">

                {/* 1. Dedicated Primary Cover Image Dropzone */}
                <div className="flex flex-col space-y-3">
                  <div className="flex items-center justify-between h-6">
                    <label className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <span>Primary Cover Photo</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#ff6325]/10 text-[#ff6325] font-black">Main Card</span>
                    </label>
                  </div>

                  <div
                    onClick={() => document.getElementById('cover-image-upload')?.click()}
                    className="h-44 rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/10 hover:border-[#ff6325] bg-slate-50/70 dark:bg-[#162033] flex flex-col items-center justify-center cursor-pointer transition-all relative overflow-hidden group shadow-inner"
                  >
                    {imageUrl ? (
                      <>
                        <img src={imageUrl} alt="Cover Preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-xs font-bold backdrop-blur-xs">
                          Change Cover Photo
                        </div>
                      </>
                    ) : (
                      <div className="text-center p-4">
                        <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-white/10 text-[#ff6325] flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                          <ImageIcon size={20} />
                        </div>
                        <span className="text-xs font-black text-slate-800 dark:text-slate-200 block">Upload Main Cover</span>
                        <span className="text-[10px] text-slate-400 mt-0.5 block">Visible first on search & card headers</span>
                      </div>
                    )}
                  </div>

                  <input
                    id="cover-image-upload"
                    type="file"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          const compressed = await compressImage(file, 1200, 800, 0.88);
                          setImageUrl(compressed);
                          if (!galleryImages.includes(compressed)) {
                            setGalleryImages(prev => [compressed, ...prev]);
                          }
                        } catch (err) {
                          console.error('Image compression error', err);
                        }
                      }
                    }}
                    accept="image/*"
                  />

                  <div className="h-10 flex items-center">
                    <input
                      type="url"
                      value={imageUrl}
                      onChange={(e) => {
                        const val = e.target.value;
                        setImageUrl(val);
                        if (val.trim() && !galleryImages.includes(val.trim())) {
                          setGalleryImages(prev => [val.trim(), ...prev]);
                        }
                      }}
                      placeholder="Or paste Direct Cover URL..."
                      className="w-full h-full px-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#162033] text-slate-900 dark:text-white font-medium text-xs focus:border-[#ff6325] outline-none"
                    />
                  </div>
                </div>

                {/* 2. Dedicated Folder / Bulk Gallery Dropzone */}
                <div className="flex flex-col space-y-3">
                  <div className="flex items-center justify-between h-6">
                    <label className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      {isTurfCategory ? 'Pitch & Arena Action Photos' : 'Room & Facility Gallery Photos'}
                    </label>
                    <span className="text-[11px] font-bold text-slate-400">
                      {galleryImages.length} uploaded
                    </span>
                  </div>

                  {/* Bulk / Folder Dropzone */}
                  <div
                    onClick={() => document.getElementById('gallery-bulk-upload')?.click()}
                    className="h-44 rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/10 hover:border-[#ff6325] bg-slate-50/70 dark:bg-[#162033] flex flex-col items-center justify-center cursor-pointer transition-all relative overflow-hidden group shadow-inner"
                  >
                    <div className="text-center p-4">
                      <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-white/10 text-amber-500 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                        📁
                      </div>
                      <span className="text-xs font-black text-slate-800 dark:text-slate-200 block">
                        Upload Folder or Select Multiple Photos
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5 block">
                        {isTurfCategory
                          ? 'Select photos of Pitch Grass, Goal Posts, Floodlights, Dugout'
                          : isDining ? 'Select photos of Table Setup, City View, Interior Ambiance, Cutlery' : 'Select multiple files together (Bedroom, Jacuzzi, Balcony, Sunset View)'}
                      </span>
                    </div>
                  </div>

                  <input
                    id="gallery-bulk-upload"
                    type="file"
                    multiple
                    className="hidden"
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (files && files.length > 0) {
                        try {
                          const newCompressed: string[] = [];
                          for (let i = 0; i < files.length; i++) {
                            const compressed = await compressImage(files[i], 1200, 800, 0.85);
                            newCompressed.push(compressed);
                          }
                          if (!imageUrl && newCompressed.length > 0) {
                            setImageUrl(newCompressed[0]);
                          }
                          setGalleryImages(prev => Array.from(new Set([...prev, ...newCompressed])));
                        } catch (err) {
                          console.error('Gallery bulk error', err);
                        }
                      }
                    }}
                    accept="image/*"
                  />

                  {/* Direct URL input for quick web image add - auto adds on paste or enter */}
                  <div className="h-10 flex items-center">
                    <input
                      type="url"
                      value={newGalleryInput}
                      onChange={(e) => setNewGalleryInput(e.target.value)}
                      onPaste={(e) => {
                        const pasted = e.clipboardData.getData('text')?.trim();
                        if (pasted) {
                          e.preventDefault();
                          if (!galleryImages.includes(pasted)) {
                            setGalleryImages(prev => [...prev, pasted]);
                          }
                          if (!imageUrl) setImageUrl(pasted);
                          setNewGalleryInput('');
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (newGalleryInput.trim()) {
                            const trimmed = newGalleryInput.trim();
                            if (!galleryImages.includes(trimmed)) {
                              setGalleryImages(prev => [...prev, trimmed]);
                            }
                            if (!imageUrl) setImageUrl(trimmed);
                            setNewGalleryInput('');
                          }
                        }
                      }}
                      onBlur={() => {
                        if (newGalleryInput.trim()) {
                          const trimmed = newGalleryInput.trim();
                          if (!galleryImages.includes(trimmed)) {
                            setGalleryImages(prev => [...prev, trimmed]);
                          }
                          if (!imageUrl) setImageUrl(trimmed);
                          setNewGalleryInput('');
                        }
                      }}
                      placeholder="Or paste photo web link here..."
                      className="w-full h-full px-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#162033] text-slate-900 dark:text-white font-medium text-xs focus:border-[#ff6325] outline-none"
                    />
                  </div>
                </div>

                {/* Multi-Photo Gallery Preview Thumbnails - Full width across both columns */}
                {galleryImages.length > 0 && (
                  <div className="col-span-1 md:col-span-2 pt-2 border-t border-slate-100 dark:border-white/5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        Unit Gallery ({galleryImages.length} {galleryImages.length === 1 ? 'Photo' : 'Photos'})
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Click image to set as Primary Cover
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2.5 max-h-40 overflow-y-auto custom-scrollbar p-1">
                      {galleryImages.map((img, idx) => (
                        <div
                          key={idx}
                          onClick={() => setImageUrl(img)}
                          className={`h-16 w-20 rounded-xl relative overflow-hidden group cursor-pointer border-2 transition-all ${img === imageUrl ? 'border-[#ff6325] ring-2 ring-[#ff6325]/30' : 'border-slate-200 dark:border-white/10 hover:border-slate-400'
                            }`}
                        >
                          <img src={img} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                          {img === imageUrl && (
                            <span className="absolute top-1 left-1 bg-[#ff6325] text-white text-[8px] font-black px-1.5 py-0.2 rounded-full shadow">
                              Cover
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const updated = galleryImages.filter((_, i) => i !== idx);
                              setGalleryImages(updated);
                              if (img === imageUrl) {
                                setImageUrl(updated[0] || '');
                              }
                            }}
                            className="absolute top-1 right-1 h-4 w-4 bg-black/70 hover:bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Delete photo"
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Highlights & Add-ons */}
          <div className="bg-white dark:bg-[#0f1624] rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-sm overflow-hidden transition-all hover:shadow-md">
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 to-indigo-600" />
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full bg-blue-500 ring-4 ring-blue-500/15" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    3. Description & Inclusions
                  </h2>
                </div>
                <span className="text-[11px] font-bold text-slate-400">Step 3 of {(isDining || isWorkspaceCategory || isStudioCategory || isPetGroomingCategory || isCaregiverCategory || isEventOrganizerCategory) ? 3 : 4}</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
                  {isDining
                    ? 'Table Ambiance Highlights & Dining Policy'
                    : isWorkspaceCategory
                    ? 'Workspace Highlights & Floor Access'
                    : isStudioCategory
                    ? 'Studio / Podcast Highlights & Acoustic Notes'
                    : isTurfCategory
                    ? 'Pitch Highlights & Ground Rules'
                    : isYogaCategory
                    ? 'Yoga Shala Atmosphere & Class Flow'
                    : isFitnessCategory
                    ? 'Gym Floor Rules & Equipment Overview'
                    : 'Unit Highlights & Layout'}
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    isWorkspaceCategory
                      ? "e.g. Ergonomic seating, 1 Gbps dedicated fiber Wi-Fi, soundproof phone booths, 4K smart TV, unlimited specialty coffee, and reception support..."
                      : isStudioCategory
                      ? "e.g. Soundproof STC 55+ podcast suite with 4x Shure SM7B mics, Rodecaster Pro II, 4K multi-cam lighting, and on-site audio technician..."
                      : isTurfCategory
                      ? "e.g. FIFA certified 50mm monofilament turf, high-intensity LED floodlights, professional dugout, complimentary match bibs and ball, shower facilities..."
                      : isPetGroomingCategory
                      ? "e.g. Warm herbal bath, gentle blow-dry, breed-specific haircut, nail clipping, ear cleaning, and coat conditioning by certified groomers..."
                      : isBabysittingCategory
                      ? "e.g. Experienced, background-verified caregiver for infants and toddlers. Handles feeding, nap routines, creative play, and live parent check-ins..."
                      : isYogaCategory
                        ? "e.g. Bamboo wooden flooring sanctuary with Tibetan singing bowls, pranayama breathwork, sound healing meditation, and post-practice tea ritual..."
                        : isFitnessCategory
                          ? "e.g. State-of-the-art strength machines, free weights zone, cardio suite, steam room, and certified floor trainers..."
                          : isHotel
                            ? "e.g. Well-ventilated modern room featuring comfortable bedding, clean attached washroom with 24/7 hot water, work desk, high-speed WiFi, and daily housekeeping..."
                            : isCamping
                              ? "e.g. Weatherproof pitched dome tent with foam sleeping mats, clean sleeping bags, campfire setup, shared washrooms, and starry night outdoor BBQ..."
                              : isDining ? "e.g. Intimate candlelit setting on the 5th floor open-air rooftop with panoramic city views, live acoustic music, and dedicated steward service..." : "e.g. Spacious beachfront villa featuring private plunge pool, king-size bed, sunset sea views, complimentary breakfast, and signature bath amenities..."
                  }
                  rows={3}
                  className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-medium text-xs focus:border-[#ff6325] focus:bg-white dark:focus:bg-[#131d2e] outline-none transition-all shadow-xs"
                />
              </div>

              {/* Complimentary / Included Gear or Inclusions (Hotels, Turfs, Camps, Yoga only - PG handles this cleanly in Step 4) */}
              {!isPgOrHostel && (
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-2">
                    {isDining
                      ? '🍽️ Complimentary Table Amenities & Inclusions'
                      : isWorkspaceCategory
                      ? '🏢 Complimentary Workspace Perks & Inclusions'
                      : isStudioCategory
                      ? '🎙️ Complimentary Studio Perks & Inclusions'
                      : isTurfCategory
                      ? '⚽ Complimentary / Included Playing Gear'
                      : isPetGroomingCategory
                      ? '🐾 Complimentary Pet Care Perks'
                      : isBabysittingCategory
                      ? 'Complimentary Childcare Perks'
                      : isYogaCategory
                      ? '🧘 Studio Inclusions & Shala Protocols'
                      : isFitnessCategory
                      ? '🏋️ Complimentary Gym Inclusions'
                      : isHotel
                        ? '🎁 Complimentary Welcome Pack & Free Inclusions'
                        : 'Included Amenities / Welcome Gear'}
                  </label>
                  <input
                    type="text"
                    value={equipmentAddons}
                    onChange={(e) => setEquipmentAddons(e.target.value)}
                    placeholder={
                      isWorkspaceCategory
                        ? "e.g. 1 Gbps Fiber Wi-Fi, Unlimited Tea & Coffee, Power Backup, Printing Credits"
                        : isStudioCategory
                        ? "e.g. Studio Monitoring Headphones, 1 Gbps Fiber Wi-Fi, Green Room Lounge, Bottled Water"
                        : isTurfCategory
                        ? "e.g. 2 Match Balls (Size 5), 14 Team Bibs (Neon Green & Orange), Goalkeeper Gloves"
                        : isPetGroomingCategory
                        ? "e.g. Organic Oatmeal Shampoo, Bow or Bandana, Post-Grooming Treat, Sanitized Clippers"
                        : isBabysittingCategory
                        ? "e.g. Age-Safe Activity Kit, Hourly Photo Updates, Meal Warming Support"
                        : isYogaCategory
                        ? "e.g. Natural Bamboo Flooring, Pre-Sanitized Eco Cork Mats & Blocks, Tibetan Bowls, Ayurvedic Tea"
                        : isFitnessCategory
                        ? "e.g. Locker Access, Shower & Steam Bath, RO Water Dispenser, Workout Towel"
                        : isHotel
                          ? "e.g. RO Drinking Water, High-Speed WiFi, Clean Towels & Bath Soap, Electric Kettle"
                          : isCamping
                            ? "e.g. Sleeping Bags, Flashlight & Lanterns, Campfire Wood, Mineral Water"
                            : isDining ? "e.g. Welcome Drink, Warm Hand Towels, Cutlery & Napkin Setup, Mineral Water Bottle" : "e.g. Welcome Drinks, High-Speed WiFi, Beach Towels, Snorkeling Kit"
                    }
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#162033] text-slate-900 dark:text-white font-medium text-xs focus:border-[#ff6325] outline-none transition-all shadow-xs"
                  />
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    Items you provide for free with this booking (displayed in the green banner on the customer page).
                  </span>
                </div>
              )}

              <div className="pt-2">
                <div className="flex items-center justify-between mb-3 bg-slate-50 dark:bg-white/[0.03] p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10">
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider block">
                      {isDining
                        ? 'Signature Food & Menu Pre-order Dishes'
                        : isTurfCategory
                        ? 'Optional Turf Add-ons'
                        : isPetGroomingCategory
                        ? 'Optional Pet Care Add-ons'
                        : isBabysittingCategory
                        ? 'Optional Childcare Add-ons'
                        : isYogaCategory
                        ? 'Optional Shala / Wellness Add-ons'
                        : isFitnessCategory
                        ? 'Optional Fitness Add-ons'
                        : 'Optional Unit Add-ons'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isTurfCategory
                        ? 'Match Referee, Mineral Water Dispenser, Extra Match Ball, Video Recording'
                        : isPetGroomingCategory
                        ? 'Tick & Flea Treatment (+₹299), Undercoat De-shedding (+₹399), Teeth Brushing (+₹199), Paw Balm'
                        : isBabysittingCategory
                        ? 'Evening / Late-Night Extension (+₹200), Homework Tutoring (+₹150), Infant Care Specialist (+₹250)'
                        : isYogaCategory
                        ? 'Reserve Studio Cork Mat (+₹60), Organic Lavender Eye Pillow (+₹120), Herbal Detox Brew'
                        : isFitnessCategory
                        ? 'Personal Trainer Session, Whey Protein Shake, Pre-Workout Drink, Locker Rental'
                        : isWorkspaceCategory
                          ? 'Additional 4K Monitor, Private Locker, Extra Meeting Credits, Catering / Snacks'
                        : isStudioCategory
                          ? 'Pro Audio/Video Technician, 4K Multi-Cam Upgrade, Audio Mixing & Mastering, 3 Reels/Shorts Clips'
                        : isHotel
                          ? 'Homely 3 Meals (Breakfast/Lunch/Dinner), Extra Pillow & Blanket, Covered Parking'
                          : isCamping
                            ? 'BBQ Grill Kit, Extra Sleeping Bag, Guided Night Trek, Bonfire Wood'
                            : isDining ? 'Special Chef Dishes (Dum Biryani, Pepper Chicken, Sizzlers, Payasam) guests can pre-order' : 'Homely Meals (Mess), Extra Bed, BBQ Setup, Candlelight Dinner, Airport Pickup'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddons(prev => [...prev, { name: '', price: 0 }])}
                    className="px-4 py-2 rounded-xl bg-[#ff6325] hover:bg-[#e04e13] text-white font-black text-xs flex items-center gap-1.5 cursor-pointer transition-all shadow-md shadow-[#ff6325]/25 active:scale-95"
                  >
                    <Plus size={15} /> {isDining ? 'Add Menu Dish' : 'Add Add-on'}
                  </button>
                </div>

                {addons.length > 0 ? (
                  <div className="space-y-3">
                    {addons.map((addon, idx) => {
                      const stockType = addon.stockType || 'REUSABLE';
                      const maxStock = addon.maxStock ?? 5;
                      const currentStock = addon.currentStock ?? maxStock;

                      return (
                        <div key={idx} className="p-3.5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#162033]/60 space-y-3">
                          <div className="flex items-center gap-2.5">
                            <input
                              type="text"
                              placeholder={
                                isTurfCategory
                                  ? "Add-on item (e.g. Match Referee / Video Recording / Energy Drinks)"
                                  : isPetGroomingCategory
                                  ? "Add-on item (e.g. Tick & Flea Bath / De-shedding / Teeth Brushing)"
                                  : isBabysittingCategory
                                  ? "Add-on service (e.g. Late-Night Extension / Homework Help / Infant Care)"
                                  : isYogaCategory
                                    ? "Add-on item (e.g. Reserve Studio Cork Mat / Organic Eye Pillow / Herbal Brew)"
                                    : isFitnessCategory
                                      ? "Add-on item (e.g. Personal Trainer / Whey Protein Shake / Locker)"
                                      : archetype === 'APPOINTMENT'
                                        ? "Add-on service (e.g. Consultation / Diagnostic Test / Therapy)"
                                        : "Add-on item (e.g. Extra Bed / Candlelight Dinner / Airport Pickup)"
                              }
                              value={addon.name}
                              onChange={(e) => {
                                const next = [...addons];
                                next[idx].name = e.target.value;
                                setAddons(next);
                              }}
                              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111927] text-xs font-semibold outline-none text-slate-900 dark:text-white shadow-2xs"
                            />
                            <div className="relative w-28">
                              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">₹</span>
                              <input
                                type="number"
                                placeholder="Price"
                                value={addon.price || ''}
                                onChange={(e) => {
                                  const next = [...addons];
                                  next[idx].price = Number(e.target.value);
                                  setAddons(next);
                                }}
                                className="w-full pl-7 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111927] text-xs font-black outline-none text-slate-900 dark:text-white shadow-2xs"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => setAddons(prev => prev.filter((_, i) => i !== idx))}
                              className="h-9 w-9 rounded-xl bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                              title="Remove Add-on"
                            >
                              <X size={15} />
                            </button>
                          </div>

                          {/* Inventory Control & Refill Engine */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/60 dark:border-white/5 text-[11px]">
                            {/* Stock Type Selector */}
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
                                Stock Mode:
                              </span>
                              <div className="inline-flex rounded-xl p-0.5 bg-slate-200/70 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = [...addons];
                                    next[idx].stockType = 'REUSABLE';
                                    setAddons(next);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg font-extrabold text-[10px] transition-all ${
                                    stockType === 'REUSABLE'
                                      ? 'bg-white dark:bg-[#0f1624] text-blue-600 dark:text-blue-400 shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                                  }`}
                                  title="Auto-refills when slot/day finishes (Extra Bed, Sports Kit, Helmet)"
                                >
                                  🔄 Reusable (Slot Lock)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = [...addons];
                                    next[idx].stockType = 'CONSUMABLE';
                                    setAddons(next);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg font-extrabold text-[10px] transition-all ${
                                    stockType === 'CONSUMABLE'
                                      ? 'bg-white dark:bg-[#0f1624] text-amber-600 dark:text-amber-400 shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                                  }`}
                                  title="Physical stock consumed per order (Carton, Toiletries, Firewood)"
                                >
                                  📦 Consumable (Stock)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = [...addons];
                                    next[idx].stockType = 'UNLIMITED';
                                    setAddons(next);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg font-extrabold text-[10px] transition-all ${
                                    stockType === 'UNLIMITED'
                                      ? 'bg-white dark:bg-[#0f1624] text-emerald-600 dark:text-emerald-400 shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                                  }`}
                                  title="No inventory limit"
                                >
                                  ♾️ Unlimited
                                </button>
                              </div>
                            </div>

                            {/* Stock Limits & Refill Controls */}
                            {stockType !== 'UNLIMITED' && (
                              <div className="flex items-center gap-3">
                                <div className="flex items-center gap-1.5 bg-white dark:bg-[#111927] px-2.5 py-1 rounded-xl border border-slate-200 dark:border-white/10">
                                  <span className="text-slate-400 font-bold">Max Limit:</span>
                                  <input
                                    type="number"
                                    min="1"
                                    max="999"
                                    value={maxStock}
                                    onChange={(e) => {
                                      const next = [...addons];
                                      const val = Math.max(1, Number(e.target.value) || 1);
                                      next[idx].maxStock = val;
                                      if ((next[idx].currentStock ?? val) > val) next[idx].currentStock = val;
                                      setAddons(next);
                                    }}
                                    className="w-12 text-center font-black text-slate-900 dark:text-white outline-none"
                                  />
                                  <span className="text-slate-400 text-[10px]">units</span>
                                </div>

                                {stockType === 'CONSUMABLE' && (
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-amber-700 dark:text-amber-400">
                                      Remaining: <strong className="font-black">{currentStock}</strong>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = [...addons];
                                        next[idx].currentStock = maxStock;
                                        setAddons(next);
                                      }}
                                      className="px-2 py-0.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 text-emerald-600 hover:text-white font-extrabold text-[10px] transition-all cursor-pointer border border-emerald-500/20"
                                      title="Refill stock to max limit"
                                    >
                                      ⚡ Refill Stock
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">{isDining ? 'No menu items configured yet. Click "Add Menu Dish" to let guests pre-order signature delicacies.' : 'No add-ons added yet. Click "Add Add-on" to configure optional upsells.'}</p>
                )}
              </div>
            </div>
          </div>

          {/* Section 4: Category Details Dynamic Grid */}
          {!isDining && !isWorkspaceCategory && !isStudioCategory && !isPetGroomingCategory && !isCaregiverCategory && !isEventOrganizerCategory && (
          <div className="bg-white dark:bg-[#0f1624] rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-sm overflow-hidden transition-all hover:shadow-md">
            <div className="h-1.5 w-full bg-gradient-to-r from-purple-500 via-violet-600 to-indigo-600" />
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full bg-purple-500 ring-4 ring-purple-500/15" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    4. <span className="capitalize">{categoryDisplayName}</span> Specifications & Setup
                  </h2>
                </div>
                <span className="text-[11px] font-bold text-slate-400">Step 4 of 4</span>
              </div>

              <DynamicForm
                archetype={archetype}
                categoryName={category?.name || ''}
                merchantCategory={currentMerchant?.category || ''}
                initialData={metadata}
                inlineMode={true}
                onChange={(data) => {
                  setMetadata(data);
                }}
                onSubmit={(data) => {
                  setMetadata(data);
                }}
              />
            </div>
          </div>
          )}

          {/* Bottom Action Bar (Normal flow - never overlaps content) */}
          <div className="mt-8 p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#0f1624] border border-slate-200/90 dark:border-white/10 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#ff6325]/10 text-[#ff6325] flex items-center justify-center font-black text-sm shrink-0">
                ✓
              </div>
              <div>
                <span className="text-xs font-black text-slate-900 dark:text-white block">
                  {serviceName.trim() ? serviceName : 'Ready to save bookable unit'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {basePrice ? `₹${Number(basePrice).toLocaleString()} per unit` : 'Set your base tariff to publish'} • {gstEnabled ? `GST Registered (${gstPercentage}%)` : 'Direct Nett'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => router.push(`/workspace/my-services/${serviceId}`)}
                className="px-5 py-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 font-bold text-xs cursor-pointer transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSaveDetails}
                disabled={isSaving}
                className={`flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-[#ff6325] to-[#e04e13] hover:brightness-110 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-[#ff6325]/20 active:scale-95 cursor-pointer ${isSaving ? 'opacity-80 cursor-wait' : ''}`}
              >
                {isSaving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Saving Unit...</span>
                  </>
                ) : (
                  <>
                    <Save size={16} /> <span>{isCreating ? 'Save & Publish Unit' : 'Save Changes'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </div>

        {/* Right Column: Sticky Live Customer View Mockup (4 Cols) */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">

          {/* Card: Customer Card Real-Time Preview */}
          <div className="bg-white dark:bg-[#0f1624] rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-lg overflow-hidden p-6 space-y-5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-800 dark:text-white">
                  Live Customer Preview
                </span>
              </div>
              <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                Active Simulator
              </span>
            </div>

            {/* Exact Agoda-style Live Customer Booking Card Preview */}
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden bg-white dark:bg-[#162033] shadow-md p-4 space-y-4">

              {/* Photo with Units Badge & Image Pill */}
              <div
                className="h-44 w-full relative rounded-xl overflow-hidden bg-cover bg-center bg-slate-800"
                style={{
                  backgroundImage: `url("${imageUrl || (galleryImages.length > 0 ? galleryImages[0] : (isWorkspaceCategory ? 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=80' : isStudioCategory ? 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800&auto=format&fit=crop&q=80' : isPetGroomingCategory ? 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=800&auto=format&fit=crop&q=80' : isBabysittingCategory ? 'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=800&auto=format&fit=crop&q=80' : isTurfCategory ? 'https://images.unsplash.com/photo-1574629810360-7efbb49fec90?w=800&auto=format&fit=crop&q=80' : 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80'))}"), linear-gradient(135deg, ${isTurfCategory ? '#0d381e, #1a5632' : '#1e293b, #0f172a'})`
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />
                <div className="absolute top-2.5 left-2.5 bg-[#033266]/90 dark:bg-[#ff6325]/90 backdrop-blur-md px-2.5 py-1 rounded-lg text-[10px] font-black text-white flex items-center gap-1 shadow-md z-10">
                  <Users size={11} />
                  <span>
                    {isPetGroomingCategory
                      ? (metadata.petType === 'DOG' ? 'DOGS ONLY' : metadata.petType === 'CAT' ? 'CATS ONLY' : 'DOGS & CATS')
                      : isBabysittingCategory
                      ? (metadata.policeVerified !== false ? 'POLICE VERIFIED' : 'ID VERIFIED')
                      : metadata.totalUnits
                      ? `${metadata.totalUnits} ${isTurfCategory ? (Number(metadata.totalUnits) > 1 ? 'PITCHES OPEN' : 'PITCH AVAILABLE') : 'UNITS LEFT'}`
                      : (isTurfCategory ? 'PITCH AVAILABLE' : '3 UNITS LEFT')}
                  </span>
                </div>
                <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/75 backdrop-blur-md text-white text-[10px] font-bold z-10">
                  📷 See Photos ({galleryImages.length || 1})
                </div>
              </div>

              {/* Title & Review */}
              <div>
                <h3 className="font-black text-base text-slate-900 dark:text-white leading-tight">
                  {serviceName.trim() ? serviceName : `${categoryDisplayName} (Unit Title)`}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-emerald-600 text-white font-black text-[10px]">
                    ★ 4.8
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">
                    (120 Reviews)
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                  {description.trim()
                    ? description
                    : (isWorkspaceCategory
                      ? 'High-speed 1 Gbps Wi-Fi, ergonomic seating, power backup, and complimentary beverages.'
                      : isStudioCategory
                      ? 'Acoustic soundproof recording room with broadcast mics, mixer & studio support.'
                      : isPetGroomingCategory
                      ? 'Gentle breed-safe bath, blow-dry, nail clipping, and coat care by certified pet groomers.'
                      : isBabysittingCategory
                      ? 'Background-verified babysitter for infants, toddlers & school-age kids with live parent updates.'
                      : isTurfCategory
                      ? 'FIFA certified astro turf with high-mast floodlights, dugout seating, and match ball gear.'
                      : isElderCareCategory
                      ? 'Experienced geriatric caregiver for seniors. Handles vitals monitoring, medication reminders, mobility support, and post-surgery recovery.'
                      : 'Spacious modern unit featuring premium bedding, clean washroom, and essential hospitality amenities.')}
                </p>
              </div>

              {/* Inclusions pill */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-bold text-[10px] border border-emerald-200 dark:border-emerald-800/50">
                <CheckCircle2 size={11} />
                <span>Instant Confirmation • {isTurfCategory ? 'Free Equipment' : 'Free Cancellation'}</span>
              </div>

              {/* Specs Grid */}
              <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-sky-50/60 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/30 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                {isWorkspaceCategory ? (
                  <>
                    <div className="flex items-center gap-1">
                      <Users size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>{metadata.maxCapacity || metadata.maxGuests || ((metadata.workspaceMode || 'SEAT_PASS') === 'SEAT_PASS' ? 25 : 10)} Seats Capacity</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🏢</span>
                      <span className="truncate">{metadata.floorSize || metadata.sizeSqFt || 'Open Lounge / Suite'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⏱️</span>
                      <span>{(metadata.workspaceMode || 'SEAT_PASS') === 'ROOM_LEASE' ? 'Hourly / Day Lease' : metadata.workspaceMode === 'CABIN_LEASE' ? 'Daily / Monthly Cabin' : 'Day / Monthly Pass'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>📶</span>
                      <span>1 Gbps Wi-Fi & Power</span>
                    </div>
                  </>
                ) : isStudioCategory ? (
                  <>
                    <div className="flex items-center gap-1">
                      <Users size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>Max {metadata.maxCapacity || 6} Guests</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🎙️</span>
                      <span className="truncate">{metadata.floorSize || 'Soundproof Suite'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🎧</span>
                      <span>{metadata.technicianMode === 'SELF_SERVICE' ? 'Self-Operated' : metadata.technicianMode === 'ADDON' ? 'Tech Optional' : 'Tech Included'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⏱️</span>
                      <span>Min {metadata.minHours || 1} hr Slot</span>
                    </div>
                  </>
                ) : isEventOrganizerCategory ? (
                  <>
                    <div className="flex items-center gap-1">
                      <Users size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>Up to {metadata.maxGuests || 500} guests</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Home size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>{metadata.eventVenueType === 'OUR_VENUE' ? 'Our Venue' : metadata.eventVenueType === 'BOTH' ? 'Client & Our Venue' : 'Client Venue'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>Min {metadata.minNoticeDays || 7} days notice</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Zap size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span className="truncate">{(Array.isArray(metadata.eventServicesOffered) && metadata.eventServicesOffered.length > 0 ? metadata.eventServicesOffered : ['Decor', 'Lighting']).slice(0, 2).join(', ')}</span>
                    </div>
                  </>
                ) : isCaregiverCategory ? (
                  <>
                    <div className="flex items-center gap-1">
                      <Baby size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>
                        {isElderCareCategory
                          ? `Max ${metadata.maxChildren || 2} ${Number(metadata.maxChildren || 2) === 1 ? 'Senior' : 'Seniors'}`
                          : `Max ${metadata.maxChildren || 3} Kids`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Home size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>
                        {(metadata.careLocation || 'HOME_VISIT') === 'CARE_CENTER'
                          ? 'Care Center'
                          : (metadata.careLocation || 'HOME_VISIT') === 'BOTH'
                          ? 'Home & Center'
                          : Number(metadata.homeVisitFee || 0) > 0
                          ? `Home (+₹${metadata.homeVisitFee})`
                          : 'Free Home Visit'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <ShieldCheck size={12} className="text-emerald-600 shrink-0" />
                      <span>{metadata.cprFirstAidCertified ? 'CPR & Verified' : 'ID & Police Checked'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>{metadata.yearsExperience || 3}+ Yrs Exp</span>
                    </div>
                  </>
                ) : isPetGroomingCategory ? (
                  <>
                    <div className="flex items-center gap-1">
                      <span>🐾</span>
                      <span>{metadata.petType === 'DOG' ? 'Dogs Only' : metadata.petType === 'CAT' ? 'Cats Only' : 'Dogs & Cats'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🏥</span>
                      <span>{metadata.visitMode === 'HOME_VISIT' ? 'Home Visit' : metadata.visitMode === 'BOTH' ? 'In-Salon & Home' : 'In-Salon Visit'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⏱️</span>
                      <span>{metadata.sessionDuration || 60} Mins Session</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🛡️</span>
                      <span>{metadata.vaccinationRequired !== false ? 'Rabies Check' : 'All Pets Welcome'}</span>
                    </div>
                  </>
                ) : isDining ? (
                  <>
                    <div className="flex items-center gap-1">
                      <Users size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>{metadata.tableCapacity || (metadata.maxGuests ? `${metadata.maxGuests} Guests` : '2 Guests')}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>📍</span>
                      <span className="truncate">{metadata.seatingZone || 'Rooftop / AC Hall'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⏱️</span>
                      <span>{metadata.sessionDurationMinutes || 90} Mins Dine</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🍽️</span>
                      <span>{metadata.minSpend ? `Min ₹${metadata.minSpend}` : 'Instant Seating'}</span>
                    </div>
                  </>
                ) : isTurfCategory ? (
                  <>
                    <div className="flex items-center gap-1">
                      <Users size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>{metadata.turfSize || '7-a-side Pitch'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⚡</span>
                      <span className="truncate">{metadata.floodlightsSurcharge ? 'Night Floodlit' : 'Day & Night Play'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🌱</span>
                      <span>{metadata.surfaceType || 'FIFA 50mm Astro'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⚽</span>
                      <span>Bibs & Ball Inc.</span>
                    </div>
                  </>
                ) : isFitnessCategory ? (
                  <>
                    <div className="flex items-center gap-1">
                      <span>🏋️</span>
                      <span className="truncate">{metadata.doctorName || 'Lead Coach'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⏱️</span>
                      <span>{metadata.consultationDuration === 720 ? 'Full Day' : `${metadata.consultationDuration || 60}m`} Session</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⚡</span>
                      <span>QR Turnstile Entry</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🔒</span>
                      <span>Locker & Shower</span>
                    </div>
                  </>
                ) : isSalonCategory ? (
                  <>
                    <div className="flex items-center gap-1">
                      <span>✂️</span>
                      <span className="truncate">{metadata.doctorName || metadata.speciality || 'Master Stylist'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⏱️</span>
                      <span>{metadata.consultationDuration || 45} Mins Duration</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>💺</span>
                      <span>{metadata.opdRoomNumber || 'Styling Chair'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>✨</span>
                      <span>Instant Slot</span>
                    </div>
                  </>
                ) : archetype === 'APPOINTMENT' ? (
                  <>
                    <div className="flex items-center gap-1">
                      <span>🩺</span>
                      <span className="truncate">{metadata.doctorName || metadata.speciality || 'Specialist Consult'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⏱️</span>
                      <span>{metadata.consultationDuration || 20} Mins Slot</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🏥</span>
                      <span>{metadata.opdRoomNumber || 'Consultation Cabin'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🎟️</span>
                      <span>Verified Token</span>
                    </div>
                  </>
                ) : archetype === 'DINING' ? (
                  <>
                    <div className="flex items-center gap-1">
                      <span>🍽️</span>
                      <span>Cost for Two: ₹{metadata.costForTwo || 1200}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🍷</span>
                      <span>Table Reservation</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>✨</span>
                      <span>AC & Outdoor</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⚡</span>
                      <span>Instant Booking</span>
                    </div>
                  </>
                ) : archetype === 'ASSET_RENTAL' ? (
                  <>
                    <div className="flex items-center gap-1">
                      <span>🚗</span>
                      <span className="truncate">{metadata.assetModel || 'Vehicle Rental'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🛣️</span>
                      <span>{metadata.freeKmPerDay || '250 km / Day'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🛡️</span>
                      <span>Deposit: ₹{metadata.securityDeposit || 2000}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>📄</span>
                      <span>Original DL Req.</span>
                    </div>
                  </>
                ) : archetype === 'PASS_ENTRY' || archetype === 'EVENT' ? (
                  <>
                    <div className="flex items-center gap-1">
                      <span>🎟️</span>
                      <span className="truncate">{metadata.passTitle || 'Entry Ticket / Pass'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>📍</span>
                      <span className="truncate">{metadata.originDeparturePoint || 'Main Venue Gate'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🕒</span>
                      <span>{metadata.scheduleTimings || 'Event Schedule'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>📱</span>
                      <span>Digital QR Pass</span>
                    </div>
                  </>
                ) : archetype === 'HOME_CALL' ? (
                  <>
                    <div className="flex items-center gap-1">
                      <span>🔧</span>
                      <span className="truncate">{metadata.serviceTitle || 'Doorstep Service'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>⏱️</span>
                      <span>{metadata.serviceDuration || '60 Mins'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🛡️</span>
                      <span>30 Days Warranty</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>✅</span>
                      <span>Verified Pro</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-1">
                      <Users size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span>Max {metadata.maxGuests || 4} Adults</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Bed size={12} className="text-[#033266] dark:text-[#ff6325] shrink-0" />
                      <span className="truncate">{metadata.bedType || 'King Bed'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>📐</span>
                      <span>{metadata.sizeSqFt || 450} sq.ft</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🚿</span>
                      <span>Ensuite Bath</span>
                    </div>
                  </>
                )}
              </div>

              {/* Deal Pricing & CTA matching Consumer UI */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    {originalPrice && Number(originalPrice) > Number(basePrice || 0) && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-400 line-through">
                          ₹{Number(originalPrice).toLocaleString()}
                        </span>
                        {discountPercentage && Number(discountPercentage) > 0 && (
                          <span className="px-1.5 py-0.2 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-[10px] font-black border border-rose-200 dark:border-rose-900/40">
                            -{discountPercentage}%
                          </span>
                        )}
                      </div>
                    )}
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-xl font-black text-[#033266] dark:text-[#ff6325]">
                        ₹{basePrice ? Number(basePrice).toLocaleString() : '0'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {isPetGroomingCategory ? '/ session' : isEventOrganizerCategory ? '/ event' : isCaregiverCategory ? ((metadata.careMode || 'HOURLY') === 'MONTHLY' ? '/ month' : metadata.careMode === 'FULL_DAY' ? '/ day' : '/ hr') : isPgOrHostel ? (priceUnit || 'monthly rent (all inclusive)') : isDining ? (priceUnit || 'per reservation') : (isTurfCategory || isStudioCategory || isWorkspaceCategory) ? '/ hour' : isFitnessCategory ? '/ pass' : archetype === 'ACCOMMODATION' ? (priceUnit || '/ night') : archetype === 'ASSET_RENTAL' ? '/ day' : archetype === 'APPOINTMENT' ? '/ consult' : '/ person'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#ff6325] to-[#f4511e] text-white text-[11px] font-black uppercase tracking-wider shadow-sm opacity-90 cursor-default"
                  >
                    {isPetGroomingCategory ? 'BOOK GROOMING →' : isEventOrganizerCategory ? 'BOOK EVENT PLANNER →' : isElderCareCategory ? 'BOOK CAREGIVER →' : isBabysittingCategory ? 'BOOK SITTER →' : isWorkspaceCategory ? ((metadata.workspaceMode || 'SEAT_PASS') === 'ROOM_LEASE' ? 'RESERVE ROOM →' : metadata.workspaceMode === 'CABIN_LEASE' ? 'RESERVE CABIN →' : 'BOOK PASS →') : isPgOrHostel ? 'SELECT BED & BOOK →' : isTurfCategory ? 'BOOK SLOT →' : isFitnessCategory ? 'BOOK PASS →' : archetype === 'ACCOMMODATION' ? 'BOOK ROOM →' : archetype === 'APPOINTMENT' ? 'BOOK APPOINTMENT →' : archetype === 'DINING' ? 'RESERVE TABLE →' : archetype === 'ASSET_RENTAL' ? 'RENT NOW →' : 'BOOK NOW →'}
                  </button>
                </div>

                {offerBadge && (
                  <div className="pt-1.5 border-t border-slate-200 dark:border-white/10 flex items-center gap-1 text-[10px] font-bold text-[#033266] dark:text-[#ff6325]">
                    <span>⚡</span>
                    <span className="truncate">{offerBadge}</span>
                  </div>
                )}
              </div>

              {/* Getaway / Turf Showcase Banner Preview */}
              <div
                className="h-24 rounded-xl overflow-hidden relative shadow-inner border border-slate-200 dark:border-white/10 bg-cover bg-center"
                style={{
                  backgroundImage: `url("${imageUrl || (galleryImages.length > 0 ? galleryImages[0] : (isWorkspaceCategory ? 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=80' : isStudioCategory ? 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800&auto=format&fit=crop&q=80' : isPetGroomingCategory ? 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=800&auto=format&fit=crop&q=80' : isBabysittingCategory ? 'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=800&auto=format&fit=crop&q=80' : isTurfCategory ? 'https://images.unsplash.com/photo-1574629810360-7efbb49fec90?w=800&auto=format&fit=crop&q=80' : 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80'))}"), linear-gradient(135deg, ${isTurfCategory ? '#0d381e, #1a5632' : '#1e293b, #0f172a'})`
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-end p-2.5">
                  <span className="font-serif italic text-white text-xs font-bold drop-shadow-md">
                    {bannerTagline.trim() ? bannerTagline : (isPetGroomingCategory ? 'Gentle Breed-Safe Pet Care & Spa' : isEventOrganizerCategory ? 'Your Dream Event, Perfectly Planned' : isElderCareCategory ? 'Verified Senior Care & Nursing Support' : isBabysittingCategory ? 'Verified Pediatric-Trained Caregivers' : isWorkspaceCategory ? 'Focused Workspaces & Executive Meeting Suites' : isDining ? 'Romantic Rooftop & Gourmet Dining Experience' : isTurfCategory ? 'Premier FIFA Astro Turf Arena' : 'Your Perfect Getaway Awaits')}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Tips */}
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/5 border border-amber-200 dark:border-amber-500/15 text-[11px] text-amber-800 dark:text-amber-300 space-y-1">
              <span className="font-bold flex items-center gap-1">
                <CheckCircle2 size={13} className="text-amber-600" /> BOKSPOT Verified Guarantee
              </span>
              <p className="text-[10px] text-amber-700/80 dark:text-amber-300/80 leading-normal">
                {isWorkspaceCategory
                  ? 'Workspaces with real room photos, Wi-Fi speeds, and clear seating specs receive 3.6x higher bookings.'
                  : isDining
                  ? 'Dining tables with clear seating capacity, ambiance photos and menu highlights receive 3.8x higher advance reservations.'
                  : isTurfCategory
                    ? 'Turf pitches with lighting specs and boundary dimensions receive 3.5x higher bookings.'
                    : 'Units with high-resolution photos and detailed bed & washroom specs receive 3.4x higher bookings.'}
              </p>
            </div>
          </div>

          {/* Quick Stats Pill Bar */}
          <div className="bg-white dark:bg-[#0f1624] rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-sm p-4 space-y-2.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Unit Configuration Status
            </span>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Inventory Units:</span>
                <span className="font-black text-slate-900 dark:text-white">{metadata.totalUnits || 1} available</span>
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Configured Add-ons:</span>
                <span className="font-black text-[#ff6325]">{addons.length} items</span>
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Tax Compliance:</span>
                <span className={`font-bold ${gstEnabled ? 'text-emerald-500' : 'text-slate-500'}`}>
                  {gstEnabled ? `GST Registered (${gstPercentage}%)` : 'Direct Nett (Tax-Exempt)'}
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
