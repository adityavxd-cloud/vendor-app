import type { VendorProfile } from '@/types';

export function emptyVendorProfile(): VendorProfile {
  return {
    fullName: '',
    dateOfBirth: '',
    mobileNumber: '',
    emailAddress: '',
    profilePhotoUri: undefined,
    houseNumber: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    panNumber: '',
    panDocument: undefined,
    aadhaarNumber: '',
    aadhaarDocument: undefined,
    accountHolderName: '',
    accountNumber: '',
    ifscCode: '',
    bankName: '',
    workExperience: '',
    skills: [],
    previousWorkDetails: '',
    professionalDescription: '',
    services: [],
    serviceAreas: [],
    profileCompletion: 0,
    verificationStatus: 'pending',
    createdAt: new Date().toISOString(),
  };
}

export function calculateProfileCompletion(vendor: VendorProfile): number {
  const checks = [
    vendor.fullName.trim().length > 1,
    vendor.dateOfBirth.trim().length > 0,
    vendor.mobileNumber.trim().length === 10,
    vendor.emailAddress.includes('@'),
    Boolean(vendor.profilePhotoUri),
    vendor.houseNumber.trim().length > 0,
    vendor.street.trim().length > 0,
    vendor.city.trim().length > 0,
    vendor.state.trim().length > 0,
    /^\d{6}$/.test(vendor.pincode),
    /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(vendor.panNumber.toUpperCase()),
    Boolean(vendor.panDocument?.uri),
    /^\d{12}$/.test(vendor.aadhaarNumber.replace(/\s/g, '')),
    Boolean(vendor.aadhaarDocument?.uri),
    vendor.accountHolderName.trim().length > 1,
    /^\d{9,18}$/.test(vendor.accountNumber.replace(/\s/g, '')),
    /^[A-Z]{4}0[A-Z0-9]{6}$/.test(vendor.ifscCode.toUpperCase()),
    vendor.bankName.trim().length > 1,
    vendor.workExperience.trim().length > 0,
    vendor.skills.length > 0,
    vendor.professionalDescription.trim().length > 10,
    vendor.services.length > 0,
    vendor.serviceAreas.length > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
