// Sensitive fields are stored in full but NEVER returned unmasked by the API.
function maskPan(pan) {
  if (!pan || typeof pan !== 'string') return pan;
  const clean = pan.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length !== 10) return '*****';
  return `${clean.slice(0, 5)}****${clean.slice(9)}`;
}

function maskAadhaar(aadhaar) {
  if (!aadhaar || typeof aadhaar !== 'string') return aadhaar;
  const digits = aadhaar.replace(/\D/g, '');
  if (digits.length !== 12) return '************';
  return `XXXX XXXX ${digits.slice(8)}`;
}

function maskAccountNumber(account) {
  if (!account || typeof account !== 'string') return account;
  const digits = account.replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `XXXX${digits.slice(-4)}`;
}

function maskMobile(mobile) {
  if (!mobile || typeof mobile !== 'string') return mobile;
  const digits = mobile.replace(/\D/g, '');
  if (digits.length !== 10) return mobile;
  return `${digits.slice(0, 2)}******${digits.slice(-2)}`;
}

function maskEmail(email) {
  if (!email || typeof email !== 'string' || !email.includes('@')) return email;
  const [name, domain] = email.split('@');
  const visible = name.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(name.length - 2, 1))}@${domain}`;
}

module.exports = { maskPan, maskAadhaar, maskAccountNumber, maskMobile, maskEmail };
