export type LanguageCode = 'en' | 'hi' | 'ur' | 'mr' | 'bn' | 'ta' | 'te' | 'gu' | 'pa';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface LocationSelection {
  id: string;
  label: string;
  city: string;
  state: string;
  locality: string;
  pincode: string;
  country: string;
  coordinates?: Coordinates;
  source: 'gps' | 'manual' | 'search';
}

export interface ServiceArea extends LocationSelection {
  radiusKm: number;
  isPrimary?: boolean;
}

export interface VendorDocument {
  name: string;
  uri?: string;
  referenceId?: string;
  uploadedAt: string;
  status: 'pending' | 'verified' | 'rejected';
}

export interface VendorProfile {
  fullName: string;
  dateOfBirth: string;
  mobileNumber: string;
  emailAddress: string;
  profilePhotoUri?: string;
  houseNumber: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  panNumber: string;
  panDocument?: VendorDocument;
  aadhaarNumber: string;
  aadhaarDocument?: VendorDocument;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  workExperience: string;
  skills: string[];
  previousWorkDetails: string;
  professionalDescription: string;
  services: string[];
  serviceAreas: ServiceArea[];
  profileCompletion: number;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  createdAt: string;
}

export type UserRole = 'vendor' | 'employee' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  mobile?: string;
  email?: string;
  role: UserRole;
  sessionToken: string;
  createdAt: string;
}

export type BookingStatus = 'pending' | 'accepted' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  customerName: string;
  service: string;
  date: string;
  time: string;
  status: BookingStatus;
  amount: number;
  address: string;
  isNew?: boolean;
}

export interface EarningsTransaction {
  id: string;
  title: string;
  date: string;
  amount: number;
  type: 'credit' | 'debit';
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface PersistedState {
  hasCompletedOnboarding: boolean;
  selectedLanguage: LanguageCode;
  selectedLocation?: LocationSelection;
  user?: AuthUser;
  vendor?: VendorProfile;
  isOnline: boolean;
  locationConsent: boolean;
  lastLocationUpdate?: string;
  lastKnownCoordinates?: Coordinates;
  bookings: Booking[];
  earningsTransactions: EarningsTransaction[];
  notifications: AppNotification[];
}
