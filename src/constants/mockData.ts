import type { Booking, EarningsTransaction, LanguageCode, PersistedState } from '@/types';

export const demoBookings: Booking[] = [
  {
    id: 'BK-1042',
    customerName: 'Aarav Sharma',
    service: 'Plumber',
    date: 'Today',
    time: '4:30 PM',
    status: 'pending',
    amount: 899,
    address: 'Andheri West, Mumbai',
    isNew: true,
  },
  {
    id: 'BK-1041',
    customerName: 'Priya Nair',
    service: 'Cleaning',
    date: 'Today',
    time: '2:00 PM',
    status: 'accepted',
    amount: 1499,
    address: 'Bandra East, Mumbai',
  },
  {
    id: 'BK-1038',
    customerName: 'Rahul Verma',
    service: 'AC Repair',
    date: 'Yesterday',
    time: '11:00 AM',
    status: 'completed',
    amount: 1299,
    address: 'Powai, Mumbai',
  },
  {
    id: 'BK-1035',
    customerName: 'Sneha Iyer',
    service: 'Beauty Services',
    date: 'Dec 14',
    time: '5:30 PM',
    status: 'completed',
    amount: 999,
    address: 'Juhu, Mumbai',
  },
  {
    id: 'BK-1031',
    customerName: 'Vikram Singh',
    service: 'Electrician',
    date: 'Dec 13',
    time: '9:00 AM',
    status: 'cancelled',
    amount: 749,
    address: 'Malad West, Mumbai',
  },
  {
    id: 'BK-1028',
    customerName: 'Ananya Rao',
    service: 'Barber',
    date: 'Dec 12',
    time: '6:00 PM',
    status: 'completed',
    amount: 499,
    address: 'Goregaon, Mumbai',
  },
];

export const demoEarningsTransactions: EarningsTransaction[] = [
  { id: 'TXN-901', title: 'AC Repair booking', date: 'Dec 14, 2026', amount: 1299, type: 'credit' },
  { id: 'TXN-902', title: 'Cleaning booking', date: 'Dec 13, 2026', amount: 1499, type: 'credit' },
  { id: 'TXN-903', title: 'Service kit purchase', date: 'Dec 12, 2026', amount: 450, type: 'debit' },
  { id: 'TXN-904', title: 'Barber booking', date: 'Dec 11, 2026', amount: 499, type: 'credit' },
  { id: 'TXN-905', title: 'Bank payout', date: 'Dec 10, 2026', amount: 3200, type: 'debit' },
];

export const demoNotifications = [
  {
    id: 'NTF-1',
    title: 'New booking request',
    body: 'Aarav Sharma requested a Plumber visit today at 4:30 PM.',
    createdAt: '10 minutes ago',
    read: false,
  },
  {
    id: 'NTF-2',
    title: 'Profile verification update',
    body: 'Your PAN document is being reviewed by the Swift Secretary team.',
    createdAt: '2 hours ago',
    read: false,
  },
  {
    id: 'NTF-3',
    title: 'Earnings credited',
    body: '₹1,299 has been credited for your completed AC Repair booking.',
    createdAt: 'Yesterday',
    read: true,
  },
  {
    id: 'NTF-4',
    title: 'Service area reminder',
    body: 'Keep your service radius updated to receive relevant nearby bookings.',
    createdAt: '2 days ago',
    read: true,
  },
];

export function createInitialState(language: LanguageCode = 'en'): PersistedState {
  return {
    hasCompletedOnboarding: false,
    selectedLanguage: language,
    isOnline: false,
    locationConsent: false,
    bookings: demoBookings,
    earningsTransactions: demoEarningsTransactions,
    notifications: demoNotifications,
  };
}
