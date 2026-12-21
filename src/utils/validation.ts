export type ValidationResult = true | string;

export const required = (value: string) => (value.trim().length > 0 ? true : 'required');

export const validEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? true : 'invalidEmail';

export const validMobile = (value: string) =>
  /^[6-9]\d{9}$/.test(value.replace(/\s/g, '')) ? true : 'invalidMobile';

export const validPan = (value: string) =>
  /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value.trim().toUpperCase()) ? true : 'invalidPan';

export const validAadhaar = (value: string) =>
  /^\d{12}$/.test(value.replace(/\s/g, '')) ? true : 'invalidAadhaar';

export const validIfsc = (value: string) =>
  /^[A-Z]{4}0[A-Z0-9]{6}$/.test(value.trim().toUpperCase()) ? true : 'invalidIfsc';

export const validPincode = (value: string) =>
  /^\d{6}$/.test(value.trim()) ? true : 'invalidPincode';

export const validAccountNumber = (value: string) =>
  /^\d{9,18}$/.test(value.replace(/\s/g, '')) ? true : 'invalidAccount';

export const validPassword = (value: string) =>
  value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value) ? true : 'weakPassword';

export const validAge = (dob: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return 'invalidDob' as ValidationResult;
  const birth = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return 'invalidDob';
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age >= 18 && age <= 80 ? true : 'invalidAge';
};

export const maskPan = (value: string) => {
  const clean = value.trim().toUpperCase();
  if (clean.length !== 10) return clean;
  return `${clean.slice(0, 2)}****${clean.slice(7)}`;
};

export const maskAadhaar = (value: string) => {
  const clean = value.replace(/\s/g, '');
  if (clean.length !== 12) return clean;
  return `XXXX XXXX ${clean.slice(8, 10)}XX`;
};

export const maskAccount = (value: string) => {
  const clean = value.replace(/\s/g, '');
  if (clean.length < 4) return clean;
  return `XXXXXX${clean.slice(-4)}`;
};

export const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
