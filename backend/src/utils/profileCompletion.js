// Mirrors src/utils/profile.ts calculateProfileCompletion on the frontend.
function calculateProfileCompletion(v) {
  const checks = [
    (v.fullName || '').trim().length > 1,
    (v.dateOfBirth || '').trim().length > 0,
    (v.mobileNumber || '').trim().length === 10,
    (v.emailAddress || '').includes('@'),
    Boolean(v.profilePhoto),
    (v.houseNumber || '').trim().length > 0,
    (v.street || '').trim().length > 0,
    (v.city || '').trim().length > 0,
    (v.state || '').trim().length > 0,
    /^\d{6}$/.test(v.pincode || ''),
    /^[A-Z]{5}[0-9]{4}[A-Z]$/.test((v.panNumber || '').toUpperCase()),
    Boolean(v.panDocument),
    /^\d{12}$/.test((v.aadhaarNumber || '').replace(/\s/g, '')),
    Boolean(v.aadhaarDocument),
    (v.accountHolderName || '').trim().length > 1,
    /^\d{9,18}$/.test((v.accountNumber || '').replace(/\s/g, '')),
    /^[A-Z]{4}0[A-Z0-9]{6}$/.test((v.ifscCode || '').toUpperCase()),
    (v.bankName || '').trim().length > 1,
    (v.workExperience || '').trim().length > 0,
    (v.skills || []).length > 0,
    (v.professionalDescription || '').trim().length > 10,
    (v.services || []).length > 0,
    (v.serviceAreas || []).length > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

module.exports = { calculateProfileCompletion };
