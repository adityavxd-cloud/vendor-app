import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Redirect, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Button, Header, Input, OptionSelect, ProgressBar } from '@/components/Controls';
import { DocumentPicker } from '@/components/DocumentPicker';
import { indianCities, indianStates, serviceCategories } from '@/constants/data';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { profileApi } from '@/services/api/profileApi';
import { servicesApi } from '@/services/api/servicesApi';
import { vendorApi } from '@/services/api/vendorApi';
import type { VendorProfile } from '@/types';
import { emptyVendorProfile } from '@/utils/profile';
import { validAadhaar, validAccountNumber, validAge, validEmail, validIfsc, validMobile, validPan, validPincode } from '@/utils/validation';
import { appAlert } from '@/utils/dialog';

const steps = [
  { key: 'personalInformation', icon: 'person' },
  { key: 'addressInformation', icon: 'business' },
  { key: 'identityVerification', icon: 'shield-checkmark' },
  { key: 'bankInformation', icon: 'card' },
  { key: 'professionalInformation', icon: 'briefcase' },
  { key: 'servicesSelection', icon: 'grid' },
] as const;

export default function VendorRegistrationScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { vendor, user, hydrated, saveVendor } = useApp();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<VendorProfile>(() => ({ ...(vendor ?? emptyVendorProfile()), mobileNumber: vendor?.mobileNumber || user?.mobile || '', emailAddress: vendor?.emailAddress || user?.email || '', fullName: vendor?.fullName || user?.name || '' }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [skillsInput, setSkillsInput] = useState(draft.skills.join(', '));
  const [saving, setSaving] = useState(false);

  const progress = useMemo(() => ((step + 1) / steps.length) * 100, [step]);

  const update = (patch: Partial<VendorProfile>) => setDraft((current) => ({ ...current, ...patch }));

  const validateStep = () => {
    const next: Record<string, string> = {};
    if (step === 0) {
      if (draft.fullName.trim().length < 2) next.fullName = t('required');
      const dob = validAge(draft.dateOfBirth);
      if (dob !== true) next.dateOfBirth = t(dob === 'invalidDob' ? 'invalidDob' : 'invalidAge');
      const mobile = validMobile(draft.mobileNumber);
      if (mobile !== true) next.mobileNumber = t(mobile);
      const email = validEmail(draft.emailAddress);
      if (email !== true) next.emailAddress = t(email);
      if (!draft.profilePhotoUri) next.profilePhotoUri = t('required');
    }
    if (step === 1) {
      if (!draft.houseNumber.trim()) next.houseNumber = t('required');
      if (!draft.street.trim()) next.street = t('required');
      if (!draft.city.trim()) next.city = t('required');
      if (!draft.state.trim()) next.state = t('required');
      const pincode = validPincode(draft.pincode);
      if (pincode !== true) next.pincode = t(pincode);
    }
    if (step === 2) {
      const pan = validPan(draft.panNumber);
      if (pan !== true) next.panNumber = t(pan);
      const aadhaar = validAadhaar(draft.aadhaarNumber);
      if (aadhaar !== true) next.aadhaarNumber = t(aadhaar);
      if (!draft.panDocument?.uri) next.panDocument = t('required');
      if (!draft.aadhaarDocument?.uri) next.aadhaarDocument = t('required');
    }
    if (step === 3) {
      if (draft.accountHolderName.trim().length < 2) next.accountHolderName = t('required');
      const account = validAccountNumber(draft.accountNumber);
      if (account !== true) next.accountNumber = t(account);
      const ifsc = validIfsc(draft.ifscCode);
      if (ifsc !== true) next.ifscCode = t(ifsc);
      if (!draft.bankName.trim()) next.bankName = t('required');
    }
    if (step === 4) {
      if (!draft.workExperience.trim()) next.workExperience = t('required');
      if (draft.skills.length === 0) next.skills = t('selectAtLeastOne');
      if (draft.professionalDescription.trim().length < 10) next.professionalDescription = t('enterValid');
    }
    if (step === 5 && draft.services.length === 0) next.services = t('selectAtLeastOne');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const next = async () => {
    if (!validateStep()) return;
    if (step < steps.length - 1) {
      setStep((current) => current + 1);
      return;
    }
    setSaving(true);
    const skills = skillsInput.split(',').map((item) => item.trim()).filter(Boolean);
    let profilePhotoUri = draft.profilePhotoUri;
    // Upload the profile photo to the backend when it's a local file.
    if (profilePhotoUri && !profilePhotoUri.startsWith('http')) {
      const upload = await profileApi.uploadPhoto(profilePhotoUri);
      if (upload.success && upload.data?.profilePhotoUri) profilePhotoUri = upload.data.profilePhotoUri;
    }
    const payload = { ...draft, skills, profilePhotoUri };
    // Sync with the backend; if the server is unreachable the profile is still
    // persisted locally so the vendor can continue working offline.
    try {
      await vendorApi.updateProfile(payload);
    } catch {
      // Local persistence below is the source of truth for the demo device.
    }
    await saveVendor(payload);
    setSaving(false);
    router.replace('/home');
  };

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      appAlert('Permission required', 'Photo library permission is needed for your profile photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!result.canceled && result.assets[0]?.uri) update({ profilePhotoUri: result.assets[0].uri });
  };

  const toggleService = (serviceId: string) => {
    const exists = draft.services.includes(serviceId);
    update({ services: exists ? draft.services.filter((item) => item !== serviceId) : [...draft.services, serviceId] });
  };

  if (hydrated && !user) return <Redirect href="/welcome" />;

  return (
    <AppScreen header={<Header title={t('completeProfile')} subtitle={t('stepOf', { current: step + 1, total: steps.length })} />}>
      <View style={styles.progressWrap}>
        <ProgressBar value={progress} />
        <View style={styles.stepDots}>
          {steps.map((item, index) => (
            <View key={item.key} style={[styles.stepDot, index <= step && styles.stepDotActive]}>
              <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={13} color={index <= step ? colors.white : colors.muted} />
            </View>
          ))}
        </View>
      </View>

      <Card style={styles.card}>
        <Text style={styles.stepTitle}>{t(steps[step].key)}</Text>
        {step === 0 ? <PersonalStep draft={draft} update={update} errors={errors} onPickPhoto={() => void pickPhoto()} /> : null}
        {step === 1 ? <AddressStep draft={draft} update={update} errors={errors} /> : null}
        {step === 2 ? <IdentityStep draft={draft} update={update} errors={errors} /> : null}
        {step === 3 ? <BankStep draft={draft} update={update} errors={errors} /> : null}
        {step === 4 ? <ProfessionalStep draft={draft} update={update} errors={errors} skillsInput={skillsInput} setSkillsInput={setSkillsInput} /> : null}
        {step === 5 ? <ServicesStep draft={draft} errors={errors} onToggle={toggleService} /> : null}
      </Card>

      <View style={styles.actions}>
        {step > 0 ? <Button title={t('back')} variant="outline" onPress={() => { setStep((current) => current - 1); setErrors({}); }} style={styles.backButton} /> : null}
        <Button title={step === steps.length - 1 ? t('continueToDashboard') : t('saveContinue')} onPress={() => void next()} loading={saving} icon={step === steps.length - 1 ? 'checkmark' : 'arrow-forward'} />
      </View>
    </AppScreen>
  );
}

function PersonalStep({ draft, update, errors, onPickPhoto }: { draft: VendorProfile; update: (patch: Partial<VendorProfile>) => void; errors: Record<string, string>; onPickPhoto: () => void }) {
  const { t } = useTranslation();
  return (
    <View>
      <Pressable onPress={onPickPhoto} style={styles.photoPicker}>
        {draft.profilePhotoUri ? <Image source={{ uri: draft.profilePhotoUri }} style={styles.photo} /> : <Ionicons name="camera" size={30} color={colors.primary} />}
        <Text style={styles.photoText}>{draft.profilePhotoUri ? t('edit') : t('uploadPhoto')}</Text>
      </Pressable>
      {errors.profilePhotoUri ? <Text style={styles.error}>{errors.profilePhotoUri}</Text> : null}
      <Input label={t('fullName')} value={draft.fullName} onChangeText={(value) => update({ fullName: value })} error={errors.fullName} />
      <Input label={t('dateOfBirth')} value={draft.dateOfBirth} onChangeText={(value) => update({ dateOfBirth: value })} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" error={errors.dateOfBirth} />
      <Input label={t('mobileNumber')} value={draft.mobileNumber} onChangeText={(value) => update({ mobileNumber: value.replace(/\D/g, '').slice(0, 10) })} keyboardType="phone-pad" maxLength={10} error={errors.mobileNumber} />
      <Input label={t('emailAddress')} value={draft.emailAddress} onChangeText={(value) => update({ emailAddress: value })} keyboardType="email-address" autoCapitalize="none" error={errors.emailAddress} />
    </View>
  );
}

function AddressStep({ draft, update, errors }: { draft: VendorProfile; update: (patch: Partial<VendorProfile>) => void; errors: Record<string, string> }) {
  const { t } = useTranslation();
  return (
    <View>
      <Input label={t('houseNumber')} value={draft.houseNumber} onChangeText={(value) => update({ houseNumber: value })} error={errors.houseNumber} />
      <Input label={t('street')} value={draft.street} onChangeText={(value) => update({ street: value })} error={errors.street} />
      <OptionSelect label={t('city')} value={draft.city || undefined} options={indianCities} onSelect={(value) => update({ city: value })} />
      <OptionSelect label={t('state')} value={draft.state || undefined} options={indianStates} onSelect={(value) => update({ state: value })} />
      <Input label={t('pincode')} value={draft.pincode} onChangeText={(value) => update({ pincode: value.replace(/\D/g, '').slice(0, 6) })} keyboardType="number-pad" maxLength={6} error={errors.pincode} />
    </View>
  );
}

function IdentityStep({ draft, update, errors }: { draft: VendorProfile; update: (patch: Partial<VendorProfile>) => void; errors: Record<string, string> }) {
  const { t } = useTranslation();
  return (
    <View>
      <Input label={t('panNumber')} value={draft.panNumber.toUpperCase()} onChangeText={(value) => update({ panNumber: value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) })} autoCapitalize="characters" placeholder={t('panFormatHint')} error={errors.panNumber} />
      <DocumentPicker label={t('panDocument')} documentType="pan" value={draft.panDocument?.uri} hint="PAN card photo or PDF" onChange={(uri, referenceId) => update({ panDocument: { name: 'PAN Document', uri, referenceId, uploadedAt: new Date().toISOString(), status: 'pending' } })} />
      {errors.panDocument ? <Text style={styles.error}>{errors.panDocument}</Text> : null}
      <Input label={t('aadhaarNumber')} value={draft.aadhaarNumber} onChangeText={(value) => update({ aadhaarNumber: value.replace(/\D/g, '').slice(0, 12) })} keyboardType="number-pad" maxLength={12} placeholder={t('aadhaarFormatHint')} error={errors.aadhaarNumber} />
      <DocumentPicker label={t('aadhaarDocument')} documentType="aadhaar" value={draft.aadhaarDocument?.uri} hint="Aadhaar card photo" onChange={(uri, referenceId) => update({ aadhaarDocument: { name: 'Aadhaar Document', uri, referenceId, uploadedAt: new Date().toISOString(), status: 'pending' } })} />
      {errors.aadhaarDocument ? <Text style={styles.error}>{errors.aadhaarDocument}</Text> : null}
      <Text style={styles.secureNote}>{t('sensitiveDataNote')}</Text>
    </View>
  );
}

function BankStep({ draft, update, errors }: { draft: VendorProfile; update: (patch: Partial<VendorProfile>) => void; errors: Record<string, string> }) {
  const { t } = useTranslation();
  return (
    <View>
      <Input label={t('accountHolderName')} value={draft.accountHolderName} onChangeText={(value) => update({ accountHolderName: value })} error={errors.accountHolderName} />
      <Input label={t('bankAccountNumber')} value={draft.accountNumber} onChangeText={(value) => update({ accountNumber: value.replace(/\D/g, '').slice(0, 18) })} keyboardType="number-pad" maxLength={18} secureTextEntry error={errors.accountNumber} />
      <Input label={t('ifscCode')} value={draft.ifscCode.toUpperCase()} onChangeText={(value) => update({ ifscCode: value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11) })} autoCapitalize="characters" placeholder={t('ifscFormatHint')} error={errors.ifscCode} />
      <Input label={t('bankName')} value={draft.bankName} onChangeText={(value) => update({ bankName: value })} error={errors.bankName} />
      <Text style={styles.secureNote}>{t('secureBankNote')}</Text>
    </View>
  );
}

function ProfessionalStep({ draft, update, errors, skillsInput, setSkillsInput }: { draft: VendorProfile; update: (patch: Partial<VendorProfile>) => void; errors: Record<string, string>; skillsInput: string; setSkillsInput: (value: string) => void }) {
  const { t } = useTranslation();
  return (
    <View>
      <Input label={t('workExperience')} value={draft.workExperience} onChangeText={(value) => update({ workExperience: value })} placeholder="e.g. 3 years" error={errors.workExperience} />
      <Input label={t('skills')} value={skillsInput} onChangeText={(value) => { setSkillsInput(value); update({ skills: value.split(',').map((item) => item.trim()).filter(Boolean) }); }} placeholder="Electrical wiring, Repairs" error={errors.skills} />
      <Input label={t('previousWorkDetails')} value={draft.previousWorkDetails} onChangeText={(value) => update({ previousWorkDetails: value })} multiline numberOfLines={3} placeholder="Companies, projects or clients" />
      <Input label={t('professionalDescription')} value={draft.professionalDescription} onChangeText={(value) => update({ professionalDescription: value })} multiline numberOfLines={4} placeholder="Tell customers about your expertise" error={errors.professionalDescription} />
    </View>
  );
}

function ServicesStep({ draft, errors, onToggle }: { draft: VendorProfile; errors: Record<string, string>; onToggle: (id: string) => void }) {
  const { t } = useTranslation();
  const [apiServices, setApiServices] = useState<{ id: string; name: string; description?: string; price?: number; ratingAvg?: number; reviewCount?: number }[]>([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await servicesApi.list();
      if (!cancelled && res.success && res.data?.length) setApiServices(res.data);
    })();
    return () => { cancelled = true; };
  }, []);

  // Prefer the admin-managed catalog; fall back to the bundled list offline.
  const items = apiServices.length
    ? apiServices.map((s) => ({ id: s.id, name: s.name, icon: 'grid-outline' as const, color: colors.primary, soft: colors.primarySoft, price: s.price, ratingAvg: s.ratingAvg, reviewCount: s.reviewCount }))
    : serviceCategories;

  return (
    <View>
      <Text style={styles.helper}>{t('servicesHelp')}</Text>
      <Text style={styles.selectedCount}>{t('servicesSelected', { count: draft.services.length })}</Text>
      <View style={styles.serviceGrid}>
        {items.map((service: any) => {
          const selected = draft.services.includes(service.id);
          return (
            <Pressable key={service.id} onPress={() => onToggle(service.id)} style={[styles.serviceCard, selected && { borderColor: service.color, backgroundColor: service.soft }]}>
              <Ionicons name={service.icon as keyof typeof Ionicons.glyphMap} size={24} color={selected ? service.color : colors.muted} />
              <Text style={[styles.serviceName, selected && { color: service.color }]}>{service.name}</Text>
              {service.price ? <Text style={styles.servicePrice}>₹{service.price}</Text> : null}
              {service.ratingAvg ? <Text style={styles.serviceRating}>★ {service.ratingAvg}{service.reviewCount ? ` (${service.reviewCount})` : ''}</Text> : null}
              {selected ? <Ionicons name="checkmark-circle" size={18} color={service.color} style={styles.serviceCheck} /> : null}
            </Pressable>
          );
        })}
      </View>
      {errors.services ? <Text style={styles.error}>{errors.services}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  progressWrap: { marginBottom: spacing.lg },
  stepDots: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  stepDot: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { backgroundColor: colors.primary },
  card: { minHeight: 430 },
  stepTitle: { color: colors.text, fontSize: typography.h2, fontWeight: '900', marginBottom: spacing.lg },
  photoPicker: { height: 92, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.primary, borderStyle: 'dashed', backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  photo: { width: 64, height: 64, borderRadius: 32 },
  photoText: { color: colors.primary, fontWeight: '800' },
  error: { color: colors.danger, fontSize: typography.tiny, fontWeight: '700', marginTop: -spacing.sm, marginBottom: spacing.sm },
  secureNote: { color: colors.muted, fontSize: typography.tiny, marginTop: -spacing.sm, marginBottom: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  backButton: { flex: 0.35 },
  helper: { color: colors.muted, fontSize: typography.small, marginBottom: spacing.sm },
  selectedCount: { color: colors.primary, fontSize: typography.small, fontWeight: '900', marginBottom: spacing.md },
  serviceGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  serviceCard: { width: '48.5%', minHeight: 92, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, padding: spacing.md, marginBottom: spacing.md, justifyContent: 'center' },
  serviceName: { color: colors.text, fontSize: typography.small, fontWeight: '800', marginTop: spacing.sm },
  servicePrice: { color: colors.primary, fontSize: typography.tiny, fontWeight: '800', marginTop: 2 },
  serviceRating: { color: colors.warning, fontSize: typography.tiny, fontWeight: '700', marginTop: 2 },
  serviceCheck: { position: 'absolute', top: spacing.sm, right: spacing.sm },
});
