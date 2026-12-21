import type { LanguageCode } from '@/types';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  shortCode: string;
  direction: 'ltr' | 'rtl';
}

export const languages: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', shortCode: 'EN', direction: 'ltr' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', shortCode: 'हि', direction: 'ltr' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', shortCode: 'ارد', direction: 'rtl' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', shortCode: 'म', direction: 'ltr' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', shortCode: 'বা', direction: 'ltr' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', shortCode: 'த', direction: 'ltr' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', shortCode: 'తె', direction: 'ltr' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', shortCode: 'ગુ', direction: 'ltr' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', shortCode: 'ਪੰ', direction: 'ltr' },
];

export const serviceCategories = [
  { id: 'carpenter', name: 'Carpenter', icon: 'hammer', color: '#164E8C', soft: '#E4ECF4' },
  { id: 'barber', name: 'Barber', icon: 'cut', color: '#0A2540', soft: '#E9EEF4' },
  { id: 'cleaning', name: 'Cleaning', icon: 'home', color: '#3E6C9E', soft: '#E7EEF5' },
  { id: 'electrician', name: 'Electrician', icon: 'bulb', color: '#6E87A3', soft: '#EEF1F5' },
  { id: 'plumber', name: 'Plumber', icon: 'water', color: '#1D5C9E', soft: '#E6EEF7' },
  { id: 'painter', name: 'Painter', icon: 'color-palette', color: '#274B73', soft: '#E9EEF5' },
  { id: 'ac-repair', name: 'AC Repair', icon: 'snow', color: '#52749C', soft: '#EDF1F6' },
  { id: 'beauty', name: 'Beauty Services', icon: 'sparkles', color: '#0E3560', soft: '#E7ECF2' },
] as const;

export const indianStates = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal', 'Delhi', 'Other',
];

export const indianCities = [
  'Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad',
  'Jaipur', 'Lucknow', 'Kanpur', 'Nagpur', 'Indore', 'Thane', 'Bhopal', 'Visakhapatnam',
  'Patna', 'Vadodara', 'Ghaziabad', 'Ludhiana', 'Other',
];
