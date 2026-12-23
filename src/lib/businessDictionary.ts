import { 
  Stethoscope, 
  Dumbbell, 
  Briefcase, 
  Bed, 
  Scissors, 
  MonitorPlay,
  HeartPulse,
  Activity,
  User,
  Users,
  Wrench,
  Key,
  Calendar,
  Clock,
  Tent,
  type LucideIcon 
} from 'lucide-react';

export type ArchetypeConfig = {
  staffIcon?: any;

  feature1Label?: string;
  feature1Desc?: string;
  feature2Label?: string;
  feature2Desc?: string;

  bookingTitle: string;
  bookingIcon: LucideIcon;
  servicesTitle: string;
  servicesIcon: LucideIcon;
  staffTitle: string;
  
  kpiTotalBookings: string;
  kpiNewBookings: string;
  quickActionNew: string;
  liveWidgetTitle: string;
  
  drawerHeader: string;
  assignedStaffLabel: string;
  hasHealthVitals: boolean;
  hasMatchNotes: boolean;
  
  staffRoleLabel: string;
  staffRosterLabel: string;
  scanLabel: string;
  customerDirLabel: string;
  managementLabel: string;
  settingsLabel: string;
  themeClass: string;
  
  staffOnboardTitle: string;
  staffOnboardDesc: string;
  activeStaffLabel: string;
  newShiftLabel: string;
  servicesDesc: string;
  servicesEmptyTitle: string;
  servicesEmptyDesc: string;
  staffEmptyTitle: string;
  staffEmptyDesc: string;
  priceLabel: string;
  createServiceLabel: string;
  editServiceLabel: string;
  assignStaffLabel: string;
  deployServiceLabel: string;
  bookingHeaderTitle?: string;
  bookingHeaderDesc?: string;
  customerSearchPlaceholder?: string;
  bookingRefLabel?: string;
  bookingAssignedLabel?: string;
  emptyStateIcon?: any;
  customerDesc?: string;
  customerTierLabel?: string;
  customerMetricsLabel?: string;
  customerSpendLabel?: string;
  customerVolumeLabel?: string;
  gradientClass?: string;
  dashboardTitle?: string;
  metric1Title?: string;
  metric2Title?: string;
  metric3Title?: string;
  metric4Title?: string;
  trendTitle?: string;
  chartLabel?: string;
  liveQueueTitle?: string;
  hasOutdoorConditions?: boolean;
  staffRolePlaceholder?: string;
  serviceDurationPlaceholder?: string;
  staffNamePlaceholder?: string;
  staffEmailPlaceholder?: string;
  serviceNamePlaceholder?: string;
  serviceFeePlaceholder?: string;
  staffPermissionDesc?: string;
  staffPrefix?: string;
  gridNavLabel?: string;
  gridTitle?: string;
};

export const businessDictionary: Record<string, ArchetypeConfig> = {
  Healthcare: {

    staffIcon: 'Stethoscope',
    feature1Label: 'Manage Patient Vitals & Triage',
    feature1Desc: 'Can update BP, Temp, Pulse and view queue. (Ideal for Nurses)',
    feature2Label: 'Write Prescriptions & EMR',
    feature2Desc: 'Can add medicines, view medical reports. (Ideal for Sub-Doctors)',

    bookingTitle: 'Medical Records',
    bookingIcon: Activity,
    servicesTitle: 'Treatments',
    servicesIcon: Stethoscope,
    staffTitle: 'Medical Staff',
    kpiTotalBookings: 'Total Patients',
    kpiNewBookings: 'New Appointments',
    quickActionNew: '+ New Patient',
    liveWidgetTitle: 'Emergency Cases',
    drawerHeader: 'Master Clinical Chart',
    assignedStaffLabel: 'Consulting Physician',
    hasHealthVitals: true,
    hasMatchNotes: false,
    staffRoleLabel: 'Doctor/Specialist',
    staffRosterLabel: 'Staff Access & Roster',
    scanLabel: 'Scan Patient Token',
    customerDirLabel: 'Patient Database',
    managementLabel: 'Schedules & Shifts',
    settingsLabel: 'Clinic Settings',
    themeClass: 'theme-medical',
    staffOnboardTitle: 'Onboard Doctor',
    staffOnboardDesc: 'Onboard medical professionals to your platform to start accepting appointments.',
    activeStaffLabel: 'Active Medical Professionals',
    newShiftLabel: 'New Shift',
    servicesDesc: 'Manage your medical staff, create consultation services, and assign detailed shift timings across the hospital network.',
    servicesEmptyTitle: 'No Shifts Defined',
    servicesEmptyDesc: 'Create shifts to allocate time slots for your doctors to receive patient bookings.',
    staffEmptyTitle: 'No Doctors Found',
    staffEmptyDesc: 'Onboard medical professionals to your platform to start accepting appointments.',
    priceLabel: 'Fee',
    createServiceLabel: 'Create Shift',
    editServiceLabel: 'Edit Shift',
    assignStaffLabel: 'Assign Doctor',
    deployServiceLabel: 'Deploy Shift Schedule',
  },
  ResourceBooking: {
    bookingTitle: 'Match Logs',
    bookingIcon: Calendar,
    servicesTitle: 'Facilities',
    servicesIcon: MonitorPlay,
    staffTitle: 'Ground Staff',
    kpiTotalBookings: 'Total Matches',
    kpiNewBookings: 'Upcoming Games',
    quickActionNew: '+ New Booking',
    liveWidgetTitle: 'Pitch/Weather Status',
    drawerHeader: 'Match Log Details',
    assignedStaffLabel: 'Assigned Staff/Ref',
    hasHealthVitals: false,
    hasMatchNotes: true,
    staffRoleLabel: 'Referee/Manager',
    staffRosterLabel: 'Ground Staff Roster',
    scanLabel: 'Scan Player Pass',
    customerDirLabel: 'Teams & Players',
    managementLabel: 'Pitch Management',
    settingsLabel: 'Facility Settings',
    themeClass: 'theme-turf',
    staffOnboardTitle: 'Onboard Staff',
    staffOnboardDesc: 'Onboard referees and managers to your platform.',
    activeStaffLabel: 'Active Ground Staff',
    newShiftLabel: 'New Pitch Slot',
    servicesDesc: 'Manage your referees, ground staff, and create pitch booking slots for teams.',
    servicesEmptyTitle: 'No Pitches Defined',
    servicesEmptyDesc: 'Create pitch availability slots for customers to book.',
    staffEmptyTitle: 'No Staff Found',
    staffEmptyDesc: 'Onboard referees and managers to your platform.',
    priceLabel: 'Price',
    createServiceLabel: 'Create Pitch Slot',
    editServiceLabel: 'Edit Pitch Slot',
    assignStaffLabel: 'Assign Referee/Manager',
    deployServiceLabel: 'Deploy Pitch Slot',
  },
  Service: {

    staffIcon: 'User',
    feature1Label: 'Manage Core Operations',
    feature1Desc: 'Can view and update daily business operations and schedules.',
    feature2Label: 'Advanced Reports & Billing',
    feature2Desc: 'Can view sensitive financial reports and manage billing operations.',

    bookingTitle: 'Work Orders',
    bookingIcon: Clock,
    servicesTitle: 'Services',
    servicesIcon: Wrench,
    staffTitle: 'Technicians',
    kpiTotalBookings: 'Total Work Orders',
    kpiNewBookings: 'New Requests',
    quickActionNew: '+ New Work Order',
    liveWidgetTitle: 'Active Service Calls',
    drawerHeader: 'Work Order Details',
    assignedStaffLabel: 'Assigned Technician',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Technician/Pro',
    staffRosterLabel: 'Technician Roster',
    scanLabel: 'Scan Job ID',
    customerDirLabel: 'Client Base',
    managementLabel: 'Field Operations',
    settingsLabel: 'Business Settings',
    themeClass: 'theme-service',
    staffOnboardTitle: 'Onboard Technician',
    staffOnboardDesc: 'Onboard your technical workforce.',
    activeStaffLabel: 'Active Technicians',
    newShiftLabel: 'New Work Shift',
    servicesDesc: 'Manage your field technicians, electricians, and schedule work shifts.',
    servicesEmptyTitle: 'No Slots Defined',
    servicesEmptyDesc: 'Create service availability slots for clients.',
    staffEmptyTitle: 'No Technicians Found',
    staffEmptyDesc: 'Onboard your technical workforce.',
    priceLabel: 'Service Charge',
    createServiceLabel: 'Create Shift',
    editServiceLabel: 'Edit Shift',
    assignStaffLabel: 'Assign Technician',
    deployServiceLabel: 'Deploy Service Slot',
  },
  Accommodation: {

    staffIcon: 'User',
    feature1Label: 'Manage Core Operations',
    feature1Desc: 'Can view and update daily business operations and schedules.',
    feature2Label: 'Advanced Reports & Billing',
    feature2Desc: 'Can view sensitive financial reports and manage billing operations.',

    bookingTitle: 'Reservations',
    bookingIcon: Calendar,
    servicesTitle: 'Room Types',
    servicesIcon: Bed,
    staffTitle: 'Hotel Staff',
    kpiTotalBookings: 'Total Reservations',
    kpiNewBookings: 'Check-ins Today',
    quickActionNew: '+ New Reservation',
    liveWidgetTitle: 'Room Availability',
    drawerHeader: 'Reservation Details',
    assignedStaffLabel: 'Assigned Staff',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Reception/Housekeeping',
    staffRosterLabel: 'Staff & Access Control',
    scanLabel: 'Scan Booking ID',
    customerDirLabel: 'Customer Database',
    managementLabel: 'Room Management',
    settingsLabel: 'Hotel Settings',
    themeClass: 'theme-hotel',
    staffOnboardTitle: 'Onboard Staff',
    staffOnboardDesc: 'Onboard your reception and housekeeping staff.',
    activeStaffLabel: 'Active Hotel Staff',
    newShiftLabel: 'New Room Type',
    servicesDesc: 'Manage your hotel staff, create room types, and define tariff prices.',
    servicesEmptyTitle: 'No Rooms Defined',
    servicesEmptyDesc: 'Create room categories and define tariff prices.',
    staffEmptyTitle: 'No Staff Found',
    staffEmptyDesc: 'Onboard your reception and housekeeping staff to manage guests.',
    priceLabel: 'Tariff/Night',
    createServiceLabel: 'Create Room',
    editServiceLabel: 'Edit Room',
    assignStaffLabel: 'Assign Manager',
    deployServiceLabel: 'Add Room',
    customerSearchPlaceholder: 'Search guest name, room number, or reservation ID...',
    customerMetricsLabel: 'Stays',
    customerSpendLabel: 'Total Spent',
    customerVolumeLabel: 'Total Revenue',
    bookingRefLabel: 'Guest & Room',
    bookingAssignedLabel: 'Assigned Host / Manager',
    staffRolePlaceholder: 'e.g. Front Desk Executive, Housekeeping Lead, Resort Manager',
    staffNamePlaceholder: 'e.g. Rajesh Kumar',
    staffEmailPlaceholder: 'e.g. frontdesk@resort.com',
    serviceNamePlaceholder: 'e.g. Deluxe Ocean View Villa, Luxury Swiss Cottage',
  },
  Hostel: {
    staffIcon: 'User',
    feature1Label: 'Manage Dorms & Bunks',
    feature1Desc: 'Can assign dorm beds, track locker keys, and manage check-in/out schedules.',
    feature2Label: 'Hostel Revenue & Billing',
    feature2Desc: 'Can view dormitory occupancy revenue, caution deposits, and guest billing.',
    bookingTitle: 'Hostel Bookings',
    bookingIcon: Calendar,
    servicesTitle: 'Dorm & Room Types',
    servicesIcon: Bed,
    staffTitle: 'Hostel Crew',
    kpiTotalBookings: 'Total Hostellers',
    kpiNewBookings: 'Check-ins Today',
    quickActionNew: '+ New Hostel Booking',
    liveWidgetTitle: 'Dorm & Bed Availability',
    drawerHeader: 'Hostel Reservation Details',
    assignedStaffLabel: 'Hostel Warden / Manager',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Warden / Front Desk / Caretaker',
    staffRosterLabel: 'Hostel Crew Roster',
    scanLabel: 'Scan Student / Guest Pass',
    customerDirLabel: 'Hosteller Directory',
    managementLabel: 'Dorm & Bed Management',
    settingsLabel: 'Hostel Settings',
    themeClass: 'theme-hotel',
    staffOnboardTitle: 'Onboard Hostel Staff',
    staffOnboardDesc: 'Onboard wardens, caretakers, and front desk receptionists.',
    activeStaffLabel: 'Active Hostel Staff',
    newShiftLabel: 'New Dorm / Bed Plan',
    servicesDesc: 'Manage hostel rooms, 4-bed/6-bed/8-bed AC/Non-AC dorms, and bed tariffs.',
    servicesEmptyTitle: 'No Dorms or Beds Defined',
    servicesEmptyDesc: 'Create dorm categories (e.g. Mixed Dorm, Female Dorm, Private Room) and define bed tariffs.',
    staffEmptyTitle: 'No Hostel Crew Found',
    staffEmptyDesc: 'Onboard wardens and caretakers to manage check-ins and hostel curfew logs.',
    priceLabel: 'Tariff / Bed / Night',
    createServiceLabel: 'Add Dorm / Bed Type',
    editServiceLabel: 'Edit Dorm / Bed Type',
    assignStaffLabel: 'Assign Warden',
    deployServiceLabel: 'Publish Dorm / Bed',
    customerSearchPlaceholder: 'Search hosteller name, bed/bunk number, or reservation ID...',
    customerMetricsLabel: 'Hostel Stays',
    customerSpendLabel: 'Total Paid',
    customerVolumeLabel: 'Total Hostel Revenue',
    bookingRefLabel: 'Guest & Bed / Dorm',
    bookingAssignedLabel: 'Assigned Warden / Caretaker',
    staffRolePlaceholder: 'e.g. Hostel Warden, Night Caretaker, Frontdesk Associate',
    staffNamePlaceholder: 'e.g. Anand Sharma',
    staffEmailPlaceholder: 'e.g. warden@backpackershostel.com',
    serviceNamePlaceholder: 'e.g. 6-Bed Mixed AC Dorm Bed, 4-Bed Female Dorm Bed, Private Deluxe Bunk',
    serviceFeePlaceholder: 'e.g. 799',
    gridNavLabel: 'Dorm & Bed Grid',
    gridTitle: 'Hostel Dorm & Bed Allocation',
  },
  Camping: {
    staffIcon: 'User',
    feature1Label: 'Manage Tents, Domes & Campsites',
    feature1Desc: 'Can assign tent pitches, oversee campfire zones, and manage check-in/out schedules.',
    feature2Label: 'Camp Revenue & Gear Add-ons',
    feature2Desc: 'Can track overnight camp occupancy, BBQ packages, sleeping bags, and equipment rentals.',
    bookingTitle: 'Camp & Tent Reservations',
    bookingIcon: Tent,
    servicesTitle: 'Tents, Domes & Campsites',
    servicesIcon: Tent,
    staffTitle: 'Camp Crew & Guides',
    kpiTotalBookings: 'Total Campers',
    kpiNewBookings: 'Arrivals Today',
    quickActionNew: '+ New Camp Reservation',
    liveWidgetTitle: 'Tent & Campsite Availability',
    drawerHeader: 'Camp Reservation Details',
    assignedStaffLabel: 'Camp Manager / Trek Leader',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Camp Guide / Caretaker / Safety Officer',
    staffRosterLabel: 'Camp Crew Roster',
    scanLabel: 'Scan Camper Pass',
    customerDirLabel: 'Camper Directory',
    managementLabel: 'Campsite & Pitch Allocation',
    settingsLabel: 'Campsite Settings',
    themeClass: 'theme-hotel',
    staffOnboardTitle: 'Onboard Camp Staff',
    staffOnboardDesc: 'Onboard trek leaders, camp guides, safety marshals, and caretakers.',
    activeStaffLabel: 'Active Camp Crew',
    newShiftLabel: 'New Tent / Campsite Pitch',
    servicesDesc: 'Manage luxury alpine tents, stargazing glamping domes, wilderness pitches, and campfire packages.',
    servicesEmptyTitle: 'No Tents or Campsites Defined',
    servicesEmptyDesc: 'Create tent packages (e.g. 2-Person Alpine Tent, Luxury Glamping Dome, Open Campsite Pitch) and set tariffs.',
    staffEmptyTitle: 'No Camp Crew Found',
    staffEmptyDesc: 'Onboard camp guides and safety officers to manage check-ins and outdoor activities.',
    priceLabel: 'Tariff / Tent / Night',
    createServiceLabel: 'Add Tent / Campsite',
    editServiceLabel: 'Edit Tent / Campsite',
    assignStaffLabel: 'Assign Camp Guide',
    deployServiceLabel: 'Publish Campsite / Tent',
    customerSearchPlaceholder: 'Search camper name, tent/pitch ID, or reservation number...',
    customerMetricsLabel: 'Camp Stays',
    customerSpendLabel: 'Total Paid',
    customerVolumeLabel: 'Total Campsite Revenue',
    bookingRefLabel: 'Camper & Pitch / Tent',
    bookingAssignedLabel: 'Assigned Camp Guide / Lead',
    staffRolePlaceholder: 'e.g. Senior Trek Leader, Camp Marshal, Outdoor Chef',
    staffNamePlaceholder: 'e.g. Vikram Rana',
    staffEmailPlaceholder: 'e.g. leader@pinetrailscamp.com',
    serviceNamePlaceholder: 'e.g. 2-Person Alpine Tent, Luxury Stargazing Dome, Forest Clearing Pitch',
    serviceFeePlaceholder: 'e.g. 1999',
    gridNavLabel: 'Tent & Pitch Grid',
    gridTitle: 'Campsite & Pitch Allocation',
  },
  Yoga: {
    staffIcon: 'User',
    feature1Label: 'Manage Batches & Attendance',
    feature1Desc: 'Can check in practitioners, assign yoga mat spots, and record batch attendance.',
    feature2Label: 'Membership Passes & Sadhana Logs',
    feature2Desc: 'Can manage multi-class passes, monthly sadhana renewals, and fee collections.',
    bookingTitle: 'Batch Bookings',
    bookingIcon: Calendar,
    servicesTitle: 'Yoga Batches & Shala',
    servicesIcon: Activity,
    staffTitle: 'Yoga Gurus & Teachers',
    kpiTotalBookings: 'Total Practitioners',
    kpiNewBookings: 'Batches Today',
    quickActionNew: '+ Book Mat Slot',
    liveWidgetTitle: 'Shala Floor & Mat Grid',
    drawerHeader: 'Yoga Batch & Sadhana Details',
    assignedStaffLabel: 'Lead Acharya / Guru',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Yoga Guru / Certified Instructor',
    staffRosterLabel: 'Guru & Acharya Roster',
    scanLabel: 'Scan Shala Pass',
    customerDirLabel: 'Practitioners Directory',
    managementLabel: 'Shala & Mat Management',
    settingsLabel: 'Shala Settings',
    themeClass: 'theme-wellness',
    staffOnboardTitle: 'Onboard Yoga Teacher',
    staffOnboardDesc: 'Onboard certified yoga teachers, Acharyas, and meditation guides.',
    activeStaffLabel: 'Active Yoga Instructors',
    newShiftLabel: 'New Yoga Batch',
    servicesDesc: 'Manage daily drop-in batches, monthly memberships, yoga styles, and shala mat capacities.',
    servicesEmptyTitle: 'No Yoga Batches Defined',
    servicesEmptyDesc: 'Create batches (e.g. Sunrise Hatha, Ashtanga Vinyasa, Evening Pranayama) with session timings and mat slots.',
    staffEmptyTitle: 'No Yoga Instructors Found',
    staffEmptyDesc: 'Onboard yoga acharyas and instructors to guide practitioners.',
    priceLabel: 'Session Fee / Month Tariff',
    createServiceLabel: 'Create Yoga Batch',
    editServiceLabel: 'Edit Batch Details',
    assignStaffLabel: 'Assign Instructor',
    deployServiceLabel: 'Publish Batch Schedule',
    customerSearchPlaceholder: 'Search practitioner name, mobile number, or pass ID...',
    customerMetricsLabel: 'Sadhana Sessions',
    customerSpendLabel: 'Total Paid',
    customerVolumeLabel: 'Total Shala Revenue',
    bookingRefLabel: 'Practitioner & Batch',
    bookingAssignedLabel: 'Lead Instructor',
    staffRolePlaceholder: 'e.g. Senior Hatha Acharya, Vinyasa Flow Teacher, Sound Healer',
    staffNamePlaceholder: 'e.g. Acharya Sundaram',
    staffEmailPlaceholder: 'e.g. acharya@yogashala.com',
    serviceNamePlaceholder: 'e.g. Sunrise Hatha Sadhana (6:00 AM), Ashtanga Vinyasa Flow',
    serviceFeePlaceholder: 'e.g. 500',
    gridNavLabel: 'Mat & Shala Grid',
    gridTitle: 'Shala Floor & Mat Slot Allocation',
  },
  Gym: {
    staffIcon: 'Dumbbell',
    feature1Label: 'Manage Turnstile & Floor Access',
    feature1Desc: 'Can monitor gym floor capacity, turnstile check-ins, and locker assignments.',
    feature2Label: 'Memberships & PT Packages',
    feature2Desc: 'Can track active monthly/annual memberships, personal trainer assignments, and diet plans.',
    bookingTitle: 'Gym Admissions',
    bookingIcon: Calendar,
    servicesTitle: 'Gym Plans & Shifts',
    servicesIcon: Dumbbell,
    staffTitle: 'Trainers & Coaches',
    kpiTotalBookings: 'Total Members',
    kpiNewBookings: 'Check-ins Today',
    quickActionNew: '+ New Member Entry',
    liveWidgetTitle: 'Gym Floor & Weight Room',
    drawerHeader: 'Member Admission & Plan Details',
    assignedStaffLabel: 'Personal Trainer / Coach',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Fitness Trainer / Coach',
    staffRosterLabel: 'Trainer & Coach Roster',
    scanLabel: 'Scan Member QR',
    customerDirLabel: 'Gym Members Directory',
    managementLabel: 'Floor & Equipment Management',
    settingsLabel: 'Gym Settings',
    themeClass: 'theme-fitness',
    staffOnboardTitle: 'Onboard Fitness Trainer',
    staffOnboardDesc: 'Onboard certified personal trainers, strength coaches, and floor supervisors.',
    activeStaffLabel: 'Active Gym Trainers',
    newShiftLabel: 'New Gym Plan / Shift',
    servicesDesc: 'Manage gym floor open hours, strength equipment zones, and personal training packages.',
    servicesEmptyTitle: 'No Gym Plans Defined',
    servicesEmptyDesc: 'Create monthly, quarterly, or annual gym membership plans.',
    staffEmptyTitle: 'No Trainers Found',
    staffEmptyDesc: 'Onboard personal trainers and coaches to guide members.',
    priceLabel: 'Membership Tariff',
    createServiceLabel: 'Create Gym Plan',
    editServiceLabel: 'Edit Plan Details',
    assignStaffLabel: 'Assign Trainer',
    deployServiceLabel: 'Publish Gym Plan',
    customerSearchPlaceholder: 'Search member name, phone number, or RFID tag...',
    customerMetricsLabel: 'Workouts',
    customerSpendLabel: 'Total Paid',
    customerVolumeLabel: 'Total Gym Revenue',
    bookingRefLabel: 'Member & Plan',
    bookingAssignedLabel: 'Assigned Trainer',
    staffRolePlaceholder: 'e.g. Master Strength Coach, CrossFit Trainer, Floor Supervisor',
    staffNamePlaceholder: 'e.g. Vikram Trainer',
    staffEmailPlaceholder: 'e.g. trainer@powergym.com',
    serviceNamePlaceholder: 'e.g. Full Floor Access Membership, 1-on-1 PT Transformation',
    serviceFeePlaceholder: 'e.g. 2000',
    gridNavLabel: 'Floor & Locker Grid',
    gridTitle: 'Gym Floor & Digital Locker Allocation',
  },
  Beauty: {

    staffIcon: 'User',
    feature1Label: 'Manage Core Operations',
    feature1Desc: 'Can view and update daily business operations and schedules.',
    feature2Label: 'Advanced Reports & Billing',
    feature2Desc: 'Can view sensitive financial reports and manage billing operations.',

    bookingTitle: 'Appointments',
    bookingIcon: Calendar,
    servicesTitle: 'Services',
    servicesIcon: Scissors,
    staffTitle: 'Stylists',
    kpiTotalBookings: 'Total Appointments',
    kpiNewBookings: 'New Bookings',
    quickActionNew: '+ New Appointment',
    liveWidgetTitle: 'Stylist Availability',
    drawerHeader: 'Appointment Details',
    assignedStaffLabel: 'Assigned Stylist',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Stylist/Therapist',
    staffRosterLabel: 'Stylist Roster',
    scanLabel: 'Scan Appointment',
    customerDirLabel: 'Client Directory',
    managementLabel: 'Salon Management',
    settingsLabel: 'Salon Settings',
    themeClass: 'theme-salon',
    staffOnboardTitle: 'Onboard Stylist',
    staffOnboardDesc: 'Onboard your stylists and therapists.',
    activeStaffLabel: 'Active Stylists',
    newShiftLabel: 'New Service',
    servicesDesc: 'Manage your stylists and create beauty service slots.',
    servicesEmptyTitle: 'No Services Defined',
    servicesEmptyDesc: 'Create service availability slots for clients.',
    staffEmptyTitle: 'No Stylists Found',
    staffEmptyDesc: 'Onboard your stylists and therapists.',
    priceLabel: 'Price',
    createServiceLabel: 'Create Service',
    editServiceLabel: 'Edit Service',
    assignStaffLabel: 'Assign Stylist',
    deployServiceLabel: 'Deploy Service',
  },
  PetGrooming: {
    staffIcon: 'Scissors',
    feature1Label: 'Manage Grooming & Bath Bays',
    feature1Desc: 'Can check in pets, update coat/vaccination notes, and complete grooming sessions.',
    feature2Label: 'Home Visit & Billing Access',
    feature2Desc: 'Can manage doorstep van dispatches, add-ons, and customer billing.',
    bookingTitle: 'Pet Appointments',
    bookingIcon: Calendar,
    servicesTitle: 'Grooming Packages',
    servicesIcon: Scissors,
    staffTitle: 'Pet Groomers',
    kpiTotalBookings: 'Grooming Sessions',
    kpiNewBookings: 'New Pet Bookings',
    quickActionNew: '+ Book Pet Session',
    liveWidgetTitle: 'Grooming Bay Availability',
    drawerHeader: 'Pet Grooming Details',
    assignedStaffLabel: 'Assigned Groomer',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Pet Groomer',
    staffRosterLabel: 'Groomer Roster',
    scanLabel: 'Verify Pet Pass QR',
    customerDirLabel: 'Pet Parents',
    managementLabel: 'Pet Spa Management',
    settingsLabel: 'Pet Spa Settings',
    themeClass: 'theme-salon',
    staffOnboardTitle: 'Onboard Pet Groomer',
    staffOnboardDesc: 'Onboard certified dog & cat groomers and bath technicians.',
    activeStaffLabel: 'Active Groomers',
    newShiftLabel: 'New Package',
    servicesDesc: 'Manage dog & cat grooming packages, size-tier pricing, and salon/home visit slots.',
    servicesEmptyTitle: 'No Grooming Packages Defined',
    servicesEmptyDesc: 'Add bath, haircut, and spa packages for dogs and cats.',
    staffEmptyTitle: 'No Groomers Found',
    staffEmptyDesc: 'Onboard pet groomers to assign appointments and home visits.',
    priceLabel: 'Base Fee',
    createServiceLabel: 'Add Package',
    editServiceLabel: 'Edit Package',
    assignStaffLabel: 'Assign Groomer',
    deployServiceLabel: 'Publish Package',
    customerDesc: 'Manage pet parents, furry companions, breed notes, and repeat grooming visits.',
    bookingHeaderTitle: 'Pet Grooming Appointments',
    bookingHeaderDesc: 'Track in-salon spa sessions, doorstep home visits, pet sizes, and groomer assignments.',
    bookingAssignedLabel: 'Assigned Groomer',
    staffRolePlaceholder: 'e.g. Senior Dog Stylist, Cat Groomer, Bath Technician',
    staffNamePlaceholder: 'e.g. Karthik Groomer',
    staffEmailPlaceholder: 'e.g. groomer@pawsspa.com',
    serviceNamePlaceholder: 'e.g. Full Spa Grooming (Bath, Haircut & Nail Trim)',
    serviceFeePlaceholder: 'e.g. 799',
  },
  PassEntry: {
    staffIcon: 'User',
    feature1Label: 'Gate Scan & QR Validation',
    feature1Desc: 'Can scan digital tickets, validate PNR, and allow gate admittance.',
    feature2Label: 'Capacity & Pass Management',
    feature2Desc: 'Can monitor real-time passenger / visitor footfall and issue emergency passes.',
    bookingTitle: 'Tickets & Passes',
    bookingIcon: Calendar,
    servicesTitle: 'Routes & Schedules',
    servicesIcon: Clock,
    staffTitle: 'Gate / Crew Staff',
    kpiTotalBookings: 'Total Passes Issued',
    kpiNewBookings: 'Departures / Shows Today',
    quickActionNew: '+ Issue Ticket',
    liveWidgetTitle: 'Live Gate Scanning',
    drawerHeader: 'Pass & Boarding Details',
    assignedStaffLabel: 'Conductor / Gate Agent',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Gate Agent / Conductor',
    staffRosterLabel: 'Crew & Gate Roster',
    scanLabel: 'Scan Ticket QR / Barcode',
    customerDirLabel: 'Passenger / Attendee Roster',
    managementLabel: 'Gate & Fleet Ops',
    settingsLabel: 'Terminal Settings',
    themeClass: 'theme-pass',
    staffOnboardTitle: 'Onboard Crew Member',
    staffOnboardDesc: 'Onboard conductors, ticket checkers, and gate operators.',
    activeStaffLabel: 'Active Gate Staff',
    newShiftLabel: 'New Departure Slot',
    servicesDesc: 'Configure bus/train/flight routes, cinema showtimes, entry pass timings, and seat pricing.',
    servicesEmptyTitle: 'No Routes or Shows Scheduled',
    servicesEmptyDesc: 'Create timetable schedules to start issuing passes to customers.',
    staffEmptyTitle: 'No Gate Staff Found',
    staffEmptyDesc: 'Onboard gate operators or ticket controllers.',
    priceLabel: 'Ticket Fare',
    createServiceLabel: 'Create Departure / Show',
    editServiceLabel: 'Edit Schedule',
    assignStaffLabel: 'Assign Gate Attendant',
    deployServiceLabel: 'Publish Timetable',
  },
  FacilityHourly: {
    staffIcon: 'MonitorPlay',
    feature1Label: 'Pitch / Arena Allocations',
    feature1Desc: 'Can assign courts, manage equipment rentals, and record match results.',
    feature2Label: 'Slot Lock & Referee Roster',
    feature2Desc: 'Can oversee collision-safe hourly locks and assign match officials.',
    bookingTitle: 'Slot Bookings',
    bookingIcon: Calendar,
    servicesTitle: 'Arenas & Pitches',
    servicesIcon: MonitorPlay,
    staffTitle: 'Ground / Arena Staff',
    kpiTotalBookings: 'Total Booked Slots',
    kpiNewBookings: 'Matches Scheduled Today',
    quickActionNew: '+ Book Court Slot',
    liveWidgetTitle: 'Pitch Availability & Floodlights',
    drawerHeader: 'Court / Pitch Reservation',
    assignedStaffLabel: 'Referee / Slot Manager',
    hasHealthVitals: false,
    hasMatchNotes: true,
    staffRoleLabel: 'Ground Manager / Referee',
    staffRosterLabel: 'Field Crew Roster',
    scanLabel: 'Scan Booking Token',
    customerDirLabel: 'Teams & Player Directory',
    managementLabel: 'Pitch & Slot Manager',
    settingsLabel: 'Arena Settings',
    themeClass: 'theme-turf',
    staffOnboardTitle: 'Onboard Arena Staff',
    staffOnboardDesc: 'Onboard referees, pitch keepers, and shift managers.',
    activeStaffLabel: 'Active Ground Crew',
    newShiftLabel: 'New Hourly Slot',
    servicesDesc: 'Manage sports courts, studio spaces, turf pitches, and hourly meeting rooms.',
    servicesEmptyTitle: 'No Pitches or Arenas Configured',
    servicesEmptyDesc: 'Set hourly rates, floodlight surcharges, and peak slot timings.',
    staffEmptyTitle: 'No Ground Staff Found',
    staffEmptyDesc: 'Onboard referees and shift attendants.',
    priceLabel: 'Rate / Hour',
    createServiceLabel: 'Create Arena / Slot',
    editServiceLabel: 'Edit Slot',
    assignStaffLabel: 'Assign Referee / Manager',
    deployServiceLabel: 'Open Hourly Slots',
  },
  AssetRental: {
    staffIcon: 'Key',
    feature1Label: 'Asset Dispatch & Handover',
    feature1Desc: 'Can inspect vehicle/gear condition, check fuel/battery, and hand over keys.',
    feature2Label: 'Security Deposit & Return Log',
    feature2Desc: 'Can verify return status, odometer/damage inspection, and process deposit refunds.',
    bookingTitle: 'Rental Agreements',
    bookingIcon: Key,
    servicesTitle: 'Fleet & Inventory',
    servicesIcon: Briefcase,
    staffTitle: 'Fleet Managers',
    kpiTotalBookings: 'Total Rental Trips',
    kpiNewBookings: 'Active Rentals On Road',
    quickActionNew: '+ Dispatch Rental',
    liveWidgetTitle: 'Fleet Availability & Depot',
    drawerHeader: 'Rental Dispatch Details',
    assignedStaffLabel: 'Fleet Dispatcher',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Depot Fleet Lead',
    staffRosterLabel: 'Rental Crew Roster',
    scanLabel: 'Scan Vehicle / Gear Tag',
    customerDirLabel: 'Renter License Registry',
    managementLabel: 'Depot & Fleet Control',
    settingsLabel: 'Rental Agency Settings',
    themeClass: 'theme-rental',
    staffOnboardTitle: 'Onboard Dispatcher',
    staffOnboardDesc: 'Onboard mechanics, fleet dispatchers, and inspection coordinators.',
    activeStaffLabel: 'Active Fleet Staff',
    newShiftLabel: 'Add Fleet Asset',
    servicesDesc: 'Manage self-drive cars, bikes, cameras, and audiovisual rental inventory.',
    servicesEmptyTitle: 'No Fleet Inventory Found',
    servicesEmptyDesc: 'Add vehicles or equipment assets with daily tariff rates and security deposits.',
    staffEmptyTitle: 'No Fleet Staff Found',
    staffEmptyDesc: 'Onboard depot coordinators to verify customer licenses and dispatches.',
    priceLabel: 'Tariff / Day',
    createServiceLabel: 'Add Asset to Fleet',
    editServiceLabel: 'Edit Asset Details',
    assignStaffLabel: 'Assign Dispatcher',
    deployServiceLabel: 'Deploy Asset to Depot',
  },
  HomeCall: {
    staffIcon: 'Wrench',
    feature1Label: 'Dispatch & Work Orders',
    feature1Desc: 'Can route technicians to customer homes, view address GPS, and track on-site arrival.',
    feature2Label: 'Spare Parts & Billing Signoff',
    feature2Desc: 'Can log spare parts used, capture customer signoff OTP, and close service calls.',
    bookingTitle: 'Work Orders',
    bookingIcon: Clock,
    servicesTitle: 'Service Catalogue',
    servicesIcon: Wrench,
    staffTitle: 'Field Technicians',
    kpiTotalBookings: 'Total Work Orders',
    kpiNewBookings: 'Pending Visits Today',
    quickActionNew: '+ Dispatch Pro',
    liveWidgetTitle: 'Live Field Dispatch',
    drawerHeader: 'Work Order & Doorstep Visit',
    assignedStaffLabel: 'Assigned Pro / Technician',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Electrician / Plumber / Pro',
    staffRosterLabel: 'Field Pro Roster',
    scanLabel: 'Verify Job OTP',
    customerDirLabel: 'Client Address Book',
    managementLabel: 'Field Operations & Dispatch',
    settingsLabel: 'Service Provider Settings',
    themeClass: 'theme-service',
    staffOnboardTitle: 'Onboard Field Technician',
    staffOnboardDesc: 'Onboard electricians, plumbers, home cleaners, and caretakers.',
    activeStaffLabel: 'Active Field Technicians',
    newShiftLabel: 'New Service Package',
    servicesDesc: 'Manage home repair, cleaning, installation, and care services with doorstep SLAs.',
    servicesEmptyTitle: 'No Services Available',
    servicesEmptyDesc: 'Define doorstep consultation fees and hourly labor charges.',
    staffEmptyTitle: 'No Field Pros Found',
    staffEmptyDesc: 'Onboard certified technicians and service specialists.',
    priceLabel: 'Visit Charge',
    createServiceLabel: 'Create Service Package',
    editServiceLabel: 'Edit Package',
    assignStaffLabel: 'Assign Technician',
    deployServiceLabel: 'Publish Service Offering',
  },
  Studio: {
    staffIcon: 'User',
    bookingTitle: 'Studio Bookings',
    bookingIcon: Calendar,
    servicesTitle: 'Studio Floors',
    servicesIcon: MonitorPlay,
    staffTitle: 'Studio Crew',
    kpiTotalBookings: 'Total Sessions',
    kpiNewBookings: 'Upcoming Shoots',
    quickActionNew: '+ New Studio Booking',
    liveWidgetTitle: 'Active Floor Schedule',
    drawerHeader: 'Studio Lease Details',
    assignedStaffLabel: 'Floor Manager / Tech',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Studio Manager / Engineer',
    staffRosterLabel: 'Studio Crew Roster',
    scanLabel: 'Verify Studio Pass',
    customerDirLabel: 'Creators & Clients',
    customerDesc: 'Manage photography crews, dancers, podcasters, and repeat studio clients.',
    customerTierLabel: 'Tier',
    customerMetricsLabel: 'Sessions',
    customerSpendLabel: 'Total Spent',
    customerVolumeLabel: 'Total Revenue',
    managementLabel: 'Floor & Gear Schedule',
    settingsLabel: 'Studio Settings',
    themeClass: 'theme-service',
    staffOnboardTitle: 'Onboard Studio Crew',
    staffOnboardDesc: 'Add studio managers, sound engineers, and lighting assistants.',
    activeStaffLabel: 'Active Studio Team',
    newShiftLabel: 'New Floor',
    servicesDesc: 'Manage photography cycloramas, dance floors, podcast booths, and gear add-ons.',
    servicesEmptyTitle: 'No Studio Floors Defined',
    servicesEmptyDesc: 'Add your first studio floor or booth to start accepting hourly bookings.',
    staffEmptyTitle: 'No Studio Crew Found',
    staffEmptyDesc: 'Onboard floor managers or sound technicians.',
    priceLabel: 'Hourly Rate',
    createServiceLabel: 'Add Studio Floor',
    editServiceLabel: 'Edit Floor',
    assignStaffLabel: 'Assign Floor Tech',
    deployServiceLabel: 'Publish Floor',
  },
  Workspace: {
    staffIcon: 'User',
    bookingTitle: 'Desk & Room Bookings',
    bookingIcon: Calendar,
    servicesTitle: 'Spaces & Rooms',
    servicesIcon: Briefcase,
    staffTitle: 'Community Team',
    kpiTotalBookings: 'Total Bookings',
    kpiNewBookings: 'Active Passes',
    quickActionNew: '+ New Reservation',
    liveWidgetTitle: 'Live Desk Occupancy',
    drawerHeader: 'Workspace Booking Details',
    assignedStaffLabel: 'Community Manager',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Community / Ops Manager',
    staffRosterLabel: 'Community & Ops Roster',
    scanLabel: 'Verify Desk Pass',
    customerDirLabel: 'Members & Teams',
    customerDesc: 'Manage coworking members, corporate teams, and meeting room clients.',
    customerTierLabel: 'Plan Status',
    customerMetricsLabel: 'Bookings',
    customerSpendLabel: 'Total Spent',
    customerVolumeLabel: 'Total Revenue',
    managementLabel: 'Desks & Rooms',
    settingsLabel: 'Workspace Settings',
    themeClass: 'theme-service',
    staffOnboardTitle: 'Onboard Community Staff',
    staffOnboardDesc: 'Add front-desk receptionists, IT support, and community managers.',
    activeStaffLabel: 'Active Community Team',
    newShiftLabel: 'New Space / Room',
    servicesDesc: 'Manage hot desks, dedicated desks, private cabins, meeting rooms, and conference halls.',
    servicesEmptyTitle: 'No Spaces or Rooms Defined',
    servicesEmptyDesc: 'Add hot desks or meeting rooms to start accepting reservations.',
    staffEmptyTitle: 'No Community Staff Found',
    staffEmptyDesc: 'Onboard front-desk or operations staff.',
    priceLabel: 'Rate',
    createServiceLabel: 'Add Space / Room',
    editServiceLabel: 'Edit Space',
    assignStaffLabel: 'Assign Host',
    deployServiceLabel: 'Publish Workspace',
  },
  Dining: {
    staffIcon: 'User',
    feature1Label: 'Table & Seating Management',
    feature1Desc: 'Can assign tables, manage waitlist turns, and update dining floor availability.',
    feature2Label: 'Guest Covers & VIP Notes',
    feature2Desc: 'Can view dietary preferences, special occasion notes, and billing summaries.',
    bookingTitle: 'Table Reservations',
    bookingIcon: Calendar,
    servicesTitle: 'Tables & Dining Zones',
    servicesIcon: Briefcase,
    staffTitle: 'Floor & Host Team',
    kpiTotalBookings: 'Total Reservations',
    kpiNewBookings: 'Covers Today',
    quickActionNew: '+ New Table Booking',
    liveWidgetTitle: 'Live Floor & Table Status',
    drawerHeader: 'Table Reservation Details',
    assignedStaffLabel: 'Assigned Host / Captain',
    hasHealthVitals: false,
    hasMatchNotes: false,
    staffRoleLabel: 'Floor Host / Captain / Manager',
    staffRosterLabel: 'Floor & Host Roster',
    scanLabel: 'Verify Table Pass',
    customerDirLabel: 'Diners & Guests',
    customerDesc: 'Manage regular diners, VIP guests, and reservation history.',
    customerTierLabel: 'Diner Tier',
    customerMetricsLabel: 'Visits',
    customerSpendLabel: 'Total Spent',
    customerVolumeLabel: 'Total Revenue',
    managementLabel: 'Table & Floor Plan',
    settingsLabel: 'Restaurant Settings',
    themeClass: 'theme-service',
    staffOnboardTitle: 'Onboard Dining Staff',
    staffOnboardDesc: 'Add floor hosts, stewards, and restaurant managers.',
    activeStaffLabel: 'Active Floor Team',
    newShiftLabel: 'New Table / Zone',
    servicesDesc: 'Manage indoor dining tables, rooftop seating, private dining rooms, and cover capacities.',
    servicesEmptyTitle: 'No Tables or Zones Defined',
    servicesEmptyDesc: 'Add dining zones or table configurations to start accepting reservations.',
    staffEmptyTitle: 'No Floor Staff Found',
    staffEmptyDesc: 'Onboard hosts and captains to manage table reservations.',
    priceLabel: 'Cover / Min Spend',
    createServiceLabel: 'Add Table / Zone',
    editServiceLabel: 'Edit Table / Zone',
    assignStaffLabel: 'Assign Host',
    deployServiceLabel: 'Publish Dining Floor',
  }
};

export const getArchetypeConfig = (archetypeOrCategory?: string): ArchetypeConfig => {
  if (!archetypeOrCategory) return businessDictionary['Service'];

  // Direct match
  if (businessDictionary[archetypeOrCategory]) return businessDictionary[archetypeOrCategory];

  const lower = archetypeOrCategory.toLowerCase().trim();

  // Hostel specific check
  if (lower.includes('hostel') || lower.includes('pg') || lower.includes('dorm') || lower.includes('bunk')) {
    return businessDictionary['Hostel'];
  }

  // Camping specific check
  if (lower.includes('camp') || lower.includes('tent') || lower.includes('glamp')) {
    return businessDictionary['Camping'];
  }
  
  // Yoga and Gym specific check
  if (lower.includes('yoga') || lower.includes('meditation') || lower.includes('shala') || lower.includes('sadhana')) {
    return businessDictionary['Yoga'];
  }
  if (lower.includes('gym') || lower.includes('fitness') || lower.includes('workout') || lower.includes('crossfit')) {
    return businessDictionary['Gym'];
  }

  // Normalized Excel archetype aliases
  const aliasMap: Record<string, string> = {
    'OvernightStay': 'Accommodation',
    'TimeSlot': 'Service',
    'Rental': 'FacilityHourly',
    'RENTAL': 'FacilityHourly',
    'FACILITY_HOURLY': 'FacilityHourly',
    'ASSET_RENTAL': 'AssetRental',
    'Fitness': 'ResourceBooking',
    'Dining': 'Dining',
    'DINING': 'Dining',
    'PersonalCare': 'Beauty',
    'SportsFacility': 'FacilityHourly',
    'Sports': 'FacilityHourly',
    'CareServices': 'HomeCall',
    'Trade': 'HomeCall',
    'Workspace': 'Workspace',
    'Events': 'PassEntry',
    'Rentals': 'AssetRental',
    'EventSpace': 'FacilityHourly',
    'hostel-booking': 'Hostel',
    'hostel': 'Hostel',
    'camping-booking': 'Camping',
    'camping': 'Camping'
  };

  const resolved = aliasMap[archetypeOrCategory];
  if (resolved && businessDictionary[resolved]) {
    return businessDictionary[resolved];
  }

  // Pet Grooming specific check (before Beauty/Service so "grooming" never hits human salon)
  if (lower.includes('pet')) {
    return businessDictionary['PetGrooming'];
  }
  // Studio & Podcast specific check (before Beauty/Service)
  if (lower.includes('studio') || lower.includes('podcast') || lower.includes('jam room') || lower.includes('photography') || lower.includes('recording')) {
    return businessDictionary['Studio'];
  }
  // Coworking, Meeting Room, Conference & Training specific check (before Beauty so "space" never matches "spa")
  if (lower.includes('coworking') || lower.includes('co-working') || lower.includes('meeting room') || lower.includes('meeting-room') || lower.includes('conference') || lower.includes('training')) {
    return businessDictionary['Workspace'];
  }
  // Dining / Restaurant / Cafe specific check
  if (lower.includes('restaurant') || lower.includes('dining') || lower.includes('cafe') || lower.includes('restobar') || lower.includes('bistro') || lower.includes('club')) {
    return businessDictionary['Dining'];
  }
  // Pooja Slot specific override
  if (lower.includes('pooja')) {
    return {
      ...businessDictionary['PassEntry'],
      drawerHeader: 'Pooja Booking Details',
      assignedStaffLabel: 'Pooja Coordinator',
      customerDirLabel: 'Devotee Roster',
      staffRosterLabel: 'Purohit & Seva Roster',
    };
  }
  // Temple Darshan specific override
  if (lower.includes('darshan') || lower.includes('dharshan') || lower.includes('temple')) {
    return {
      ...businessDictionary['PassEntry'],
      drawerHeader: 'Darshan Pass Details',
      assignedStaffLabel: 'Gate Coordinator',
      customerDirLabel: 'Devotee Roster',
      staffRosterLabel: 'Seva & Gate Roster',
    };
  }
  // Cab / Taxi Booking specific override (before AssetRental)
  if (!lower.includes('rental') && /\b(cab|cabs|taxi)\b/i.test(lower)) {
    return {
      ...businessDictionary['AssetRental'],
      bookingTitle: 'Cab Trips',
      servicesTitle: 'Cab Fleet & Packages',
      servicesDesc: 'Manage sedans, SUVs, airport transfers, local hourly packages & outstation tariffs.',
      staffTitle: 'Chauffeur & Driver Roster',
      kpiTotalBookings: 'Cab Trips',
      quickActionNew: 'Dispatch Walk-in Cab',
      liveWidgetTitle: 'Live Fleet & Chauffeur Board',
      customerDirLabel: 'Passenger Directory',
      staffRosterLabel: 'Staff & Dispatcher Access',
      staffRoleLabel: 'Chauffeur / Driver',
      drawerHeader: 'Cab Dispatch Details',
      assignedStaffLabel: 'Assigned Chauffeur',
    };
  }
  // Asset Rental check (before Events so "Event Equipment Rental" never matches PassEntry)
  if (lower.includes('rental') || lower.includes('bike') || lower.includes('cycle') || lower.includes('camera') || lower.includes('sound') || lower.includes('car-rent') || lower.includes('equipment-rent') || lower.includes('gear')) {
    return businessDictionary['AssetRental'];
  }
  // Events / Movies / Workshops specific check
  if (lower.includes('movie') || lower.includes('cinema') || lower.includes('theatre') || lower.includes('concert') || lower.includes('event') || lower.includes('exhibition') || lower.includes('workshop') || lower.includes('nightlife')) {
    return businessDictionary['PassEntry'];
  }
  // Fuzzy check for other categories
  if (lower.includes('hotel') || lower.includes('resort') || lower.includes('villa') || lower.includes('homestay') || lower.includes('stay') || lower.includes('accommodation')) {
    return businessDictionary['Accommodation'];
  }
  if (lower.includes('turf') || lower.includes('ground') || lower.includes('football') || lower.includes('cricket') || lower.includes('sport') || lower.includes('court') || lower.includes('pitch') || lower.includes('arena')) {
    return businessDictionary['FacilityHourly'];
  }
  if (lower.includes('doctor') || lower.includes('clinic') || lower.includes('health')) {
    return businessDictionary['Healthcare'];
  }
  if (/\b(salon|spa|beauty|wellness)\b/i.test(lower)) {
    return businessDictionary['Beauty'];
  }
  if (lower.includes('clean') || lower.includes('electric') || lower.includes('plumb') || lower.includes('repair')) {
    return businessDictionary['HomeCall'];
  }

  return businessDictionary['Service']; // fallback
};
