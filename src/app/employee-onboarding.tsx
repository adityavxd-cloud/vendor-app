import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, CircularLogo } from '@/components/Brand';
import { Button, Chip, Header, Input, ProgressBar } from '@/components/Controls';
import { MicButton, SpeakerButton, VoiceTextButton } from '@/components/VoiceControls';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { DOCUMENT_TYPES, employeeApi, type CustomQuestion, type EmployeeDocumentItem, type EmployeeMediaItem } from '@/services/api/employeeApi';
import i18n from '@/i18n';
import { appAlert } from '@/utils/dialog';

type Form = Record<string, any>;

// Current A–K section, provided to every AnswerField so voice answers are
// always linked to the right section + question on the backend.
const OnboardingSectionContext = React.createContext('A');

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'field';
}

const STEP_KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'review'] as const;

const EMPTY: Form = {
  fullName: '', email: '', dateOfBirth: '', gender: '',
  currentAddress: { line1: '', line2: '', city: '', state: '', pincode: '' },
  permanentAddress: { line1: '', line2: '', city: '', state: '', pincode: '' },
  sameAddress: false,
  emergencyContact: { name: '', relation: '', mobile: '' },
  heightCm: '', weightKg: '', identifyingMarks: '',
  age: '', complexion: '', hasTattoo: '', tattooDetails: '', hasBirthmark: '', birthmarkDetails: '',
  bank: { accountHolderName: '', bankName: '', accountNumber: '', confirmAccountNumber: '', ifsc: '', upiId: '' },
  categories: [], profileTags: '', religion: '', caste: '', subCaste: '',
  skills: { highestEducation: '', computerKnowledge: '', computerLevel: '', drivingSkills: '', hasDrivingLicense: false, firstAid: false, makeoverGrooming: false, personalityEtiquette: false, eventTravelMgmt: false, shoppingAssistance: false, photographyReels: false, customSkills: '', languages: [], hobbies: [] },
  personality: { communicationTags: [], clientAttitude: [], clientIntroText: '', clientIntroVisible: false },
  food: { foodType: '', staplePreference: '', favouriteDishes: ['', '', ''], breakfast: '', lunch: '', dinner: '', starters: '', fastFood: '', streetFood: '', desserts: '', beverages: '', allergies: '', foodPrecautions: '', foodAllergy: { has: false, details: '' }, medicineAllergy: { has: false, details: '' }, motionSickness: { has: false, details: '' } },
  lifestyle: { alcohol: '', smoking: '', otherHabits: [], otherDetails: '' },
  dressing: [], tourAttirePreference: '',
  shifts: [], workLocations: [], internationalTravelReady: false, availabilityConfirmed: false,
  training: { modes: [], interviewDate: '', preferredJoiningDate: '' },
  englishProficiency: '', interestedInEnglishTraining: false,
  passport: { available: false, passportNumber: '', expiryDate: '', expectedApplicationDate: '', expectedMonthYear: '', interestedInPassportAssistance: false },
  interestedInPersonalityClasses: false,
  customAnswers: {},
};

// Module-level cache so section remounts don't refetch the question list.
let questionsCache: Promise<CustomQuestion[]> | null = null;
function fetchQuestions(): Promise<CustomQuestion[]> {
  if (!questionsCache) {
    questionsCache = employeeApi.listQuestions().then((res) => (res.success && res.data ? res.data : [])).catch(() => [] as CustomQuestion[]);
  }
  return questionsCache;
}

// Admin-managed extra questions for the current A–K section. Answers are
// stored under form.customAnswers[questionId] and saved with the draft.
function CustomQuestions({ section, form, set, language }: { section: string; form: Form; set: (path: string, value: unknown) => void; language: string }) {
  const { t, i18n } = useTranslation();
  const [questions, setQuestions] = useState<CustomQuestion[]>([]);
  useEffect(() => {
    let cancelled = false;
    void fetchQuestions().then((all) => {
      if (!cancelled) setQuestions(all.filter((q) => q.section === section));
    });
    return () => { cancelled = true; };
  }, [section]);
  if (!questions.length) return null;
  const isHi = i18n.language?.startsWith('hi');
  return (
    <View style={{ marginTop: spacing.lg }}>
      <Text style={styles.groupLabel}>{t('additionalQuestions')}</Text>
      {questions.map((q) => {
        const label = isHi && q.textHi ? q.textHi : q.textEn;
        const value = String((form.customAnswers as Record<string, unknown> | undefined)?.[q.id] ?? '');
        const qid = `custom.${q.id}`;
        if (q.type === 'choice') {
          return (
            <View key={q.id} style={{ marginBottom: spacing.sm }}>
              <View style={styles.fieldRow}>
                <View style={styles.fieldMain}><Text style={styles.fieldLabel}>{label}{q.mandatory ? ' *' : ''}</Text></View>
                <View style={styles.fieldIcons}><SpeakerButton text={label} language={language} /></View>
              </View>
              <ChipGroup language={language} values={value ? [value] : []} onToggle={(v) => set(`customAnswers.${q.id}`, value === v ? '' : v)} options={q.options.map((o) => ({ value: o, label: o }))} />
            </View>
          );
        }
        return (
          <AnswerField
            key={q.id}
            label={`${label}${q.mandatory ? ' *' : ''}`}
            questionId={qid}
            section={section}
            value={value}
            onChange={(v) => set(`customAnswers.${q.id}`, v)}
            multiline={q.type === 'multiline'}
            keyboardType={q.type === 'number' ? 'numeric' : 'default'}
            language={language}
          />
        );
      })}
    </View>
  );
}

function setPath(obj: Form, path: string, value: unknown): Form {
  const next = JSON.parse(JSON.stringify(obj));
  const parts = path.split('.');
  let cur = next;
  for (let i = 0; i < parts.length - 1; i++) {
    if (typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
  return next;
}

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

// Label row with speaker (TTS) + optional mic for voice answers.
function AnswerField({ label, questionId, section, value, onChange, placeholder, multiline, language, keyboardType }: {
  label: string; questionId?: string; section?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; multiline?: boolean; language: string; keyboardType?: 'default' | 'numeric' | 'phone-pad';
}) {
  const ctxSection = React.useContext(OnboardingSectionContext);
  const speakText = `${label}. ${value || placeholder || ''}`;
  const effectiveSection = section ?? ctxSection;
  const effectiveQuestionId = questionId ?? `${effectiveSection.toLowerCase()}.${slugify(label)}`;
  return (
    <View style={styles.fieldRow}>
      <View style={styles.fieldMain}>
        <Input label={label} value={value} onChangeText={onChange} placeholder={placeholder} multiline={multiline} keyboardType={keyboardType} />
      </View>
      <View style={styles.fieldIcons}>
        <SpeakerButton text={speakText} language={language} />
        <VoiceTextButton value={value} onChange={onChange} language={language} questionId={effectiveQuestionId} section={effectiveSection} />
        <MicButton questionId={effectiveQuestionId} section={effectiveSection} label={label} language={language} />
      </View>
    </View>
  );
}

function ChipGroup({ options, values, onToggle, language }: { options: { value: string; label: string }[]; values: string[]; onToggle: (v: string) => void; language: string }) {
  return (
    <View style={styles.chipWrap}>
      {options.map((opt) => (
        <Chip key={opt.value} label={opt.label} selected={values.includes(opt.value)} onPress={() => onToggle(opt.value)} />
      ))}
    </View>
  );
}

const DOC_LABELS: Record<string, string> = {
  aadhaar_front: 'Aadhaar Front', aadhaar_back: 'Aadhaar Back', pan: 'PAN Card', pcc: 'Police Clearance Certificate',
  medical: 'Medical Fitness Certificate', license: 'Driving License', passport: 'Passport', other: 'Other Document',
};

export default function EmployeeOnboardingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user } = useApp();
  const language = i18n.language || 'en';

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [documents, setDocuments] = useState<EmployeeDocumentItem[]>([]);
  const [media, setMedia] = useState<EmployeeMediaItem[]>([]);
  const [status, setStatus] = useState<string>('draft');
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const set = useCallback((path: string, value: unknown) => setForm((f) => setPath(f, path, value)), []);

  useEffect(() => {
    if (!user || loaded) return;
    let cancelled = false;
    void (async () => {
      const profile = await employeeApi.getProfile();
      if (cancelled) return;
      setLoaded(true);
      if (profile.success && profile.data) {
        const { status: s, documents: docs, media: m, ...rest } = profile.data as any;
        setStatus(s);
        setDocuments((docs as EmployeeDocumentItem[]) ?? []);
        setMedia((m as EmployeeMediaItem[]) ?? []);
        const merged = { ...EMPTY };
        for (const key of Object.keys(EMPTY)) {
          if (rest[key] !== undefined && rest[key] !== null) merged[key] = rest[key];
        }
        // Deep-merge one level so newly added nested fields keep their defaults
        // for profiles saved before those fields existed.
        for (const key of ['currentAddress', 'permanentAddress', 'emergencyContact', 'bank', 'skills', 'personality', 'food', 'lifestyle', 'training', 'passport'] as const) {
          merged[key] = { ...(EMPTY[key] as object), ...((merged[key] as object) ?? {}) } as never;
        }
        for (const key of ['foodAllergy', 'medicineAllergy', 'motionSickness'] as const) {
          merged.food[key] = { has: false, details: '', ...((merged.food[key] as object) ?? {}) };
        }
        if (Array.isArray(merged.profileTags)) merged.profileTags = (merged.profileTags as unknown as string[]).join(', ');
        setForm(merged);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, loaded]);

  const progress = useMemo(() => Math.round(((step + 1) / STEP_KEYS.length) * 100), [step]);
  const stepTitle = t(`empStep${STEP_KEYS[step]}`);

  const saveDraft = async (): Promise<boolean> => {
    setLoading(true);
    const payload = {
      ...form,
      profileTags: form.profileTags.split(',').map((s: string) => s.trim()).filter(Boolean),
    } as unknown as Form;
    delete (payload as Record<string, unknown>).sameAddress;
    const bank = { ...(payload.bank as Record<string, unknown>) };
    delete bank.confirmAccountNumber;
    (payload as Record<string, unknown>).bank = bank;
    const result = await employeeApi.saveDraft(payload);
    setLoading(false);
    if (!result.success) {
      appAlert(t('error'), result.message ?? t('error'));
      return false;
    }
    return true;
  };

  const next = async () => {
    if (!(await saveDraft())) return;
    if (step < STEP_KEYS.length - 1) setStep(step + 1);
  };

  const back = () => (step > 0 ? setStep(step - 1) : router.back());

  const submit = async () => {
    // Mandatory admin-managed questions must be answered before submit.
    const allQuestions = await fetchQuestions();
    const answers = (form.customAnswers ?? {}) as Record<string, unknown>;
    const missing = allQuestions.filter((q) => q.mandatory && !String(answers[q.id] ?? '').trim());
    if (missing.length) {
      appAlert(t('error'), `${t('requiredFieldsMissing')}: ${missing.length}`);
      return;
    }
    if (!(await saveDraft())) return;
    setLoading(true);
    const result = await employeeApi.submit();
    setLoading(false);
    if (result.success) {
      setStatus('pending');
      appAlert(t('success'), t('empSubmitted'));
      router.replace('/employee-home');
    } else {
      appAlert(t('error'), result.message ?? t('error'));
    }
  };

  const uploadDocument = async (type: string) => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const up = await employeeApi.uploadDocument(asset.uri, type, DOC_LABELS[type]);
    if (up.success) {
      const list = await employeeApi.listDocuments();
      if (list.success && list.data) setDocuments(list.data);
      appAlert(t('success'), t('documentUploaded'));
    } else {
      appAlert(t('error'), up.message ?? t('error'));
    }
  };

  const pickMedia = async (type: string) => {
    let uri: string | undefined;
    let durationSec: number | undefined;
    if (type === 'intro_video') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) { appAlert(t('error'), 'Camera permission is required for video recording'); return; }
      const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['videos'], videoMaxDuration: 120, quality: 0.7 });
      if (res.canceled || !res.assets?.[0]) return;
      uri = res.assets[0].uri;
      durationSec = res.assets[0].duration ? Math.round(res.assets[0].duration / 1000) : undefined;
      if (durationSec !== undefined && durationSec < 15) {
        appAlert(t('error'), t('videoTooShort'));
        return;
      }
    } else if (type === 'selfie') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) { appAlert(t('error'), 'Camera permission is required for selfie'); return; }
      const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [1, 1] });
      if (res.canceled || !res.assets?.[0]) return;
      uri = res.assets[0].uri;
    } else {
      // Portfolio photo slots — gallery or camera
      const choice = await new Promise<'gallery' | 'camera' | 'cancel'>((resolve) => {
        appAlert(t('addPhoto'), undefined, [
          { text: t('chooseFromGallery'), onPress: () => resolve('gallery') },
          { text: t('takePhoto'), onPress: () => resolve('camera') },
          { text: t('cancel'), style: 'cancel', onPress: () => resolve('cancel') },
        ]);
      });
      if (choice === 'cancel') return;
      const res = choice === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [4, 3] })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [4, 3] });
      if (res.canceled || !res.assets?.[0]) return;
      uri = res.assets[0].uri;
    }
    const up = await employeeApi.uploadMedia(uri, type as any, { durationSec, consentGiven: true, visibleToClient: false, visibility: 'private' });
    if (up.success) {
      const list = await employeeApi.listMedia();
      if (list.success && list.data) setMedia(list.data);
      appAlert(t('success'), t('mediaUploaded'));
    } else {
      appAlert(t('error'), up.message ?? t('error'));
    }
  };

  if (hydrated && user && status === 'active') return <Redirect href="/employee-home" />;
  if (hydrated && !user) return <Redirect href="/welcome" />;

  const isReview = step === STEP_KEYS.length - 1;

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.content}>
        <View style={styles.brandRow}><CircularLogo size={56} /></View>
        <Header title={stepTitle} subtitle={`${t('step')} ${step + 1}/${STEP_KEYS.length}`} showBack={false} />
        <View style={styles.progressWrap}><ProgressBar value={progress} /></View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Card style={styles.card}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>{stepTitle}</Text>
              <SpeakerButton text={`${stepTitle}. ${t(`empStep${STEP_KEYS[step]}Desc`)}`} language={language} />
            </View>

            <OnboardingSectionContext.Provider value={STEP_KEYS[step] === 'review' ? 'A' : STEP_KEYS[step]}>
            {step === 0 && <StepA form={form} set={set} documents={documents} onUploadDoc={uploadDocument} language={language} />}
            {step === 1 && <StepB form={form} set={set} language={language} />}
            {step === 2 && <StepC form={form} set={set} language={language} />}
            {step === 3 && <StepD media={media} onPick={pickMedia} onSetVisibility={async (id: string, v: string) => { await employeeApi.updateMedia(id, v as any); const list = await employeeApi.listMedia(); if (list.data) setMedia(list.data); }} language={language} />}
            {step === 4 && <StepE form={form} set={set} documents={documents} onUploadDoc={uploadDocument} language={language} />}
            {step === 5 && <StepF form={form} set={set} language={language} />}
            {step === 6 && <StepG form={form} set={set} language={language} />}
            {step === 7 && <StepH form={form} set={set} language={language} />}
            {step === 8 && <StepI form={form} set={set} language={language} />}
            {step === 9 && <StepJ form={form} set={set} language={language} />}
            {step === 10 && <StepK form={form} set={set} language={language} />}
            {step < STEP_KEYS.length - 1 ? <CustomQuestions section={String(STEP_KEYS[step])} form={form} set={set} language={language} /> : null}
            </OnboardingSectionContext.Provider>
            {isReview && (
              <View>
                <Text style={styles.reviewText}>{t('empReviewHint')}</Text>
                <Text style={styles.statusLine}>{t('status')}: {t(`empStatus_${status}`)}</Text>
              </View>
            )}
          </Card>
        </ScrollView>
        <View style={styles.footer}>
          <Button title={t('back')} variant="outline" onPress={back} style={styles.footerBtn} />
          <Button title={t('saveDraft')} variant="secondary" onPress={() => void saveDraft()} loading={loading} style={styles.footerBtn} />
          {isReview ? (
            <Button title={t('finalSubmit')} onPress={() => void submit()} loading={loading} style={styles.footerBtn} />
          ) : (
            <Button title={t('continue')} onPress={() => void next()} loading={loading} style={styles.footerBtn} />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

/* ---------------- Section components ---------------- */

function StepA({ form, set, documents, onUploadDoc, language }: any) {
  const { t } = useTranslation();
  return (
    <View>
      <AnswerField label={t('fullName')} value={form.fullName} onChange={(v) => set('fullName', v)} placeholder="Full name" language={language} />
      <AnswerField label={t('dateOfBirth')} value={form.dateOfBirth} onChange={(v) => set('dateOfBirth', v)} placeholder="YYYY-MM-DD" language={language} keyboardType="numeric" />
      <Text style={styles.groupLabel}>{t('gender')}</Text>
      <ChipGroup language={language} values={form.gender ? [form.gender] : []} onToggle={(v) => set('gender', form.gender === v ? '' : v)} options={[
        { value: 'male', label: t('male') }, { value: 'female', label: t('female') }, { value: 'other', label: t('other') }, { value: 'prefer_not_to_say', label: t('preferNotSay') },
      ]} />
      <AnswerField label={t('emailId')} value={form.email} onChange={(v) => set('email', v)} placeholder="name@example.com" language={language} />
      <AnswerField label={t('currentAddress')} value={form.currentAddress.line1} onChange={(v) => set('currentAddress.line1', v)} placeholder="House no, street" language={language} />
      <AnswerField label={t('city')} value={form.currentAddress.city} onChange={(v) => set('currentAddress.city', v)} language={language} />
      <AnswerField label={t('state')} value={form.currentAddress.state} onChange={(v) => set('currentAddress.state', v)} language={language} />
      <AnswerField label={t('pincode')} value={form.currentAddress.pincode} onChange={(v) => set('currentAddress.pincode', v)} language={language} keyboardType="numeric" />
      <Pressable onPress={() => set('sameAddress', !form.sameAddress)} style={styles.checkRow}>
        <Ionicons name={form.sameAddress ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
        <Text style={styles.checkText}>{t('sameAsCurrent')}</Text>
      </Pressable>
      {!form.sameAddress && (
        <>
          <AnswerField label={t('permanentAddress')} value={form.permanentAddress.line1} onChange={(v) => set('permanentAddress.line1', v)} placeholder="House no, street" language={language} />
          <AnswerField label={t('city')} value={form.permanentAddress.city} onChange={(v) => set('permanentAddress.city', v)} language={language} />
          <AnswerField label={t('state')} value={form.permanentAddress.state} onChange={(v) => set('permanentAddress.state', v)} language={language} />
          <AnswerField label={t('pincode')} value={form.permanentAddress.pincode} onChange={(v) => set('permanentAddress.pincode', v)} language={language} keyboardType="numeric" />
        </>
      )}
      <AnswerField label={t('emergencyContactName')} value={form.emergencyContact.name} onChange={(v) => set('emergencyContact.name', v)} language={language} />
      <AnswerField label={t('relation')} value={form.emergencyContact.relation} onChange={(v) => set('emergencyContact.relation', v)} language={language} />
      <AnswerField label={t('mobileNumber')} value={form.emergencyContact.mobile} onChange={(v) => set('emergencyContact.mobile', v)} language={language} keyboardType="phone-pad" />
      <AnswerField label={t('heightCm')} value={String(form.heightCm ?? '')} onChange={(v) => set('heightCm', v)} language={language} keyboardType="numeric" />
      <AnswerField label={t('weightKg')} value={String(form.weightKg ?? '')} onChange={(v) => set('weightKg', v)} language={language} keyboardType="numeric" />
      <AnswerField label={t('identifyingMarks')} value={form.identifyingMarks} onChange={(v) => set('identifyingMarks', v)} language={language} />
      <AnswerField label={t('age')} value={String(form.age ?? '')} onChange={(v) => set('age', v)} language={language} keyboardType="numeric" />
      <AnswerField label={t('complexion')} value={form.complexion} onChange={(v) => set('complexion', v)} language={language} />
      <Text style={styles.groupLabel}>{t('physicalAttributes')}</Text>
      <Text style={styles.hint}>{t('voluntaryNote')}</Text>
      <Text style={styles.fieldLabel}>{t('visibleTattoo')}</Text>
      <ChipGroup language={language} values={form.hasTattoo ? [form.hasTattoo] : []} onToggle={(v) => set('hasTattoo', form.hasTattoo === v ? '' : v)} options={[{ value: 'yes', label: t('yes') }, { value: 'no', label: t('no') }]} />
      {form.hasTattoo === 'yes' && <AnswerField label={t('tattooDetails')} value={form.tattooDetails} onChange={(v) => set('tattooDetails', v)} language={language} />}
      <Text style={styles.fieldLabel}>{t('birthmark')}</Text>
      <ChipGroup language={language} values={form.hasBirthmark ? [form.hasBirthmark] : []} onToggle={(v) => set('hasBirthmark', form.hasBirthmark === v ? '' : v)} options={[{ value: 'yes', label: t('yes') }, { value: 'no', label: t('no') }]} />
      {form.hasBirthmark === 'yes' && <AnswerField label={t('birthmarkDetails')} value={form.birthmarkDetails} onChange={(v) => set('birthmarkDetails', v)} language={language} />}
      <Text style={styles.groupLabel}>{t('kycDocuments')}</Text>
      <View style={styles.docGrid}>
        {DOCUMENT_TYPES.map((type) => {
          const doc = documents.find((d: EmployeeDocumentItem) => d.type === type);
          return (
            <Pressable key={type} onPress={() => void onUploadDoc(type)} style={[styles.docBtn, doc && styles.docBtnDone]}>
              <Ionicons name={doc ? 'checkmark-circle' : 'cloud-upload-outline'} size={18} color={doc ? colors.success : colors.primary} />
              <Text style={styles.docBtnText}>{DOC_LABELS[type]}</Text>
              {doc ? <Text style={styles.docStatus}>{t(`docStatus_${doc.status}`)}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function StepB({ form, set, language }: any) {
  const { t } = useTranslation();
  return (
    <View>
      <AnswerField label={t('accountHolderName')} value={form.bank.accountHolderName} onChange={(v) => set('bank.accountHolderName', v)} language={language} />
      <AnswerField label={t('bankName')} value={form.bank.bankName} onChange={(v) => set('bank.bankName', v)} language={language} />
      <AnswerField label={t('accountNumber')} value={form.bank.accountNumber} onChange={(v) => set('bank.accountNumber', v)} language={language} keyboardType="numeric" />
      <AnswerField label={t('confirmAccountNumber')} value={form.bank.confirmAccountNumber} onChange={(v) => set('bank.confirmAccountNumber', v)} language={language} keyboardType="numeric" />
      {form.bank.confirmAccountNumber && form.bank.accountNumber !== form.bank.confirmAccountNumber ? (
        <Text style={styles.errorText}>{t('accountMismatch')}</Text>
      ) : null}
      <AnswerField label="IFSC" value={form.bank.ifsc} onChange={(v) => set('bank.ifsc', v.toUpperCase())} placeholder="HDFC0001234" language={language} />
      <AnswerField label="UPI ID" value={form.bank.upiId} onChange={(v) => set('bank.upiId', v.toLowerCase())} placeholder="name@upi" language={language} />
    </View>
  );
}

function StepC({ form, set, language }: any) {
  const { t } = useTranslation();
  const categories = ['standard', 'executive_bold', 'star_vip'];
  const religions = ['hindu', 'muslim', 'sikh', 'christian', 'jain', 'buddhist', 'other'];
  return (
    <View>
      <Text style={styles.groupLabel}>{t('empCategories')}</Text>
      <Text style={styles.hint}>{t('categoryNote')}</Text>
      <ChipGroup language={language} values={form.categories} onToggle={(v) => set('categories', toggle(form.categories, v))} options={categories.map((c) => ({ value: c, label: t(`cat_${c}`) }))} />
      <AnswerField label={t('profileTags')} value={form.profileTags} onChange={(v) => set('profileTags', v)} placeholder="tag1, tag2" language={language} />
      <Text style={styles.groupLabel}>{t('religionCaste')}</Text>
      <Text style={styles.hint}>{t('voluntaryNote')}</Text>
      <Text style={styles.fieldLabel}>{t('religion')}</Text>
      <ChipGroup language={language} values={form.religion ? [form.religion] : []} onToggle={(v) => set('religion', form.religion === v ? '' : v)} options={religions.map((r) => ({ value: r, label: t(`rel_${r}`) }))} />
      <AnswerField label={t('caste')} value={form.caste} onChange={(v) => set('caste', v)} language={language} />
      <AnswerField label={t('subCaste')} value={form.subCaste} onChange={(v) => set('subCaste', v)} language={language} />
    </View>
  );
}

function StepD({ media, onPick, onSetVisibility, language }: any) {
  const { t } = useTranslation();
  const slots = ['short_dress', 'long_dress', 'bold_look', 'attractive_look', 'elegant_look', 'natural_look'];
  const visOptions = ['private', 'all_users', 'vip_clients'];
  const findMedia = (type: string) => media.find((m: EmployeeMediaItem) => m.type === type);
  return (
    <View>
      <Text style={styles.groupLabel}>{t('photoPortfolio')}</Text>
      <Text style={styles.hint}>{t('photoPortfolioHint')}</Text>
      <View style={styles.slotGrid}>
        {slots.map((slot) => {
          const item = findMedia(slot);
          return (
            <View key={slot} style={styles.slotCard}>
              <Ionicons name={item ? 'image' : 'image-outline'} size={22} color={item ? colors.success : colors.muted} />
              <Text style={styles.slotLabel}>{t(`slot_${slot}`)}</Text>
              {item ? <Text style={styles.docStatus}>{t(`docStatus_${item.status}`)}</Text> : null}
              <Button
                title={item ? t('replace') : t('upload')}
                variant="outline"
                onPress={() => void onPick(slot)}
                style={styles.slotBtn}
              />
            </View>
          );
        })}
      </View>
      <Text style={styles.groupLabel}>{t('liveSelfie')}</Text>
      <Text style={styles.hint}>{t('selfieHint')}</Text>
      <Button title={t('takeSelfie')} variant="outline" icon="camera" onPress={() => void onPick('selfie')} />
      {findMedia('selfie') ? <Text style={styles.docStatus}>{t(`docStatus_${findMedia('selfie').status}`)}</Text> : null}
      <Text style={styles.groupLabel}>{t('introVideo')}</Text>
      <Text style={styles.hint}>{t('introVideoHint')}</Text>
      <Button title={t('recordVideo')} variant="outline" icon="videocam" onPress={() => void onPick('intro_video')} />
      {media.length > 0 && (
        <View style={styles.mediaList}>
          {media.map((m: EmployeeMediaItem) => (
            <View key={m.id} style={styles.mediaItem}>
              <Ionicons name={m.type === 'intro_video' ? 'videocam' : 'image'} size={18} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.mediaName}>{t(`slot_${m.type}`, { defaultValue: m.type })} • {t(`docStatus_${m.status}`)}</Text>
                <Text style={styles.hint}>{t('visibility')}</Text>
                <View style={styles.chipWrap}>
                  {visOptions.map((v) => (
                    <Chip key={v} label={t(`vis_${v}`)} selected={(m.visibility ?? 'private') === v} onPress={() => void onSetVisibility(m.id, v)} />
                  ))}
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function StepE({ form, set, documents, onUploadDoc, language }: any) {
  const { t } = useTranslation();
  const sk = form.skills;
  const setSkill = (path: string, v: unknown) => set(`skills.${path}`, v);
  const skillBoxes: [string, string][] = [
    ['makeoverGrooming', 'skill_makeover'], ['personalityEtiquette', 'skill_etiquette'],
    ['eventTravelMgmt', 'skill_eventTravel'], ['shoppingAssistance', 'skill_shopping'],
    ['photographyReels', 'skill_photography'], ['firstAid', 'firstAidKnowledge'],
  ];
  const presetLangs = ['hindi', 'english', 'punjabi', 'haryanvi', 'bengali', 'other'];
  const addPresetLang = (lang: string) => {
    const list = [...(sk.languages ?? [])];
    if (!list.some((l: any) => l.language?.toLowerCase() === lang)) list.push({ language: lang, fluency: 'basic' });
    setSkill('languages', list);
  };
  const licenseDoc = documents?.find((d: EmployeeDocumentItem) => d.type === 'license');
  return (
    <View>
      <AnswerField label={t('highestEducation')} value={sk.highestEducation} onChange={(v) => setSkill('highestEducation', v)} language={language} />
      <Text style={styles.groupLabel}>{t('computerKnowledge')}</Text>
      <ChipGroup language={language} values={sk.computerKnowledge ? [sk.computerKnowledge] : []} onToggle={(v) => setSkill('computerKnowledge', sk.computerKnowledge === v ? '' : v)} options={['yes', 'no'].map((v) => ({ value: v, label: t(v === 'yes' ? 'yes' : 'no') }))} />
      {sk.computerKnowledge === 'yes' && (
        <>
          <Text style={styles.fieldLabel}>{t('computerLevel')}</Text>
          <ChipGroup language={language} values={sk.computerLevel ? [sk.computerLevel] : []} onToggle={(v) => setSkill('computerLevel', sk.computerLevel === v ? '' : v)} options={['basic', 'office', 'travel_booking'].map((v) => ({ value: v, label: t(`clevel_${v}`) }))} />
        </>
      )}
      <Text style={styles.groupLabel}>{t('drivingSkills')}</Text>
      <Text style={styles.hint}>{t('drivingSkillsHint')}</Text>
      <ChipGroup language={language} values={sk.drivingSkills ? [sk.drivingSkills] : []} onToggle={(v) => setSkill('drivingSkills', sk.drivingSkills === v ? '' : v)} options={['none', 'two_wheeler', 'four_wheeler', 'both'].map((v) => ({ value: v, label: t(`drive_${v}`) }))} />
      <Pressable onPress={() => setSkill('hasDrivingLicense', !sk.hasDrivingLicense)} style={styles.checkRow}>
        <Ionicons name={sk.hasDrivingLicense ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
        <Text style={styles.checkText}>{t('hasDrivingLicense')}</Text>
      </Pressable>
      {sk.hasDrivingLicense && onUploadDoc ? (
        <Pressable onPress={() => void onUploadDoc('license')} style={[styles.docBtn, licenseDoc && styles.docBtnDone, { alignSelf: 'flex-start' }]}>
          <Ionicons name={licenseDoc ? 'checkmark-circle' : 'cloud-upload-outline'} size={18} color={licenseDoc ? colors.success : colors.primary} />
          <Text style={styles.docBtnText}>{t('uploadDrivingLicense')}{licenseDoc ? ` • ${t(`docStatus_${licenseDoc.status}`)}` : ''}</Text>
        </Pressable>
      ) : null}
      <Text style={styles.groupLabel}>{t('additionalSkills')}</Text>
      {skillBoxes.map(([key, labelKey]) => (
        <Pressable key={key} onPress={() => setSkill(key, !sk[key])} style={styles.checkRow}>
          <Ionicons name={sk[key] ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
          <Text style={styles.checkText}>{t(labelKey)}</Text>
        </Pressable>
      ))}
      <AnswerField label={t('customSkills')} questionId="sectionE.customSkills" section="E" value={sk.customSkills ?? ''} onChange={(v) => setSkill('customSkills', v)} language={language} multiline />
      <Text style={styles.groupLabel}>{t('languagesFluency')}</Text>
      <View style={styles.chipWrap}>
        {presetLangs.map((lang) => (
          <Chip key={lang} label={t(`lang_${lang}`)} selected={(sk.languages ?? []).some((l: any) => l.language?.toLowerCase() === lang)} onPress={() => addPresetLang(lang)} />
        ))}
      </View>
      {(sk.languages ?? []).map((lang: any, i: number) => (
        <View key={i} style={styles.langRow}>
          <View style={{ flex: 1 }}><Input label={t('language')} value={lang.language} onChangeText={(v) => { const l = [...sk.languages]; l[i] = { ...l[i], language: v }; setSkill('languages', l); }} /></View>
          <View style={{ flex: 1 }}>
            <ChipGroup language={language} values={[lang.fluency]} onToggle={(v) => { const l = [...sk.languages]; l[i] = { ...l[i], fluency: v }; setSkill('languages', l); }} options={['basic', 'intermediate', 'fluent', 'native'].map((v) => ({ value: v, label: t(`fluency_${v}`) }))} />
          </View>
          <Pressable onPress={() => setSkill('languages', sk.languages.filter((_: any, j: number) => j !== i))} style={styles.delBtn}><Ionicons name="trash-outline" size={16} color={colors.danger} /></Pressable>
        </View>
      ))}
      <Button title={t('addLanguage')} variant="outline" icon="add" onPress={() => setSkill('languages', [...(sk.languages ?? []), { language: '', fluency: 'basic' }])} style={styles.addBtn} />
      <AnswerField label={t('hobbiesInterests')} value={(sk.hobbies ?? []).join(', ')} onChange={(v) => setSkill('hobbies', v.split(',').map((s: string) => s.trim()).filter(Boolean))} placeholder="reading, cricket, cooking" language={language} />
    </View>
  );
}

function StepF({ form, set, language }: any) {
  const { t } = useTranslation();
  const tags = ['frank', 'calm_polite', 'talkative', 'caring', 'jolly', 'professional_serious', 'energetic', 'respectful'];
  const attitudes = ['attitude_mood', 'attitude_comfort', 'attitude_flexible', 'attitude_respect'];
  const selected = form.personality.clientAttitude ?? [];
  return (
    <View>
      <Text style={styles.groupLabel}>{t('natureTags')}</Text>
      <ChipGroup language={language} values={form.personality.communicationTags} onToggle={(v) => set('personality.communicationTags', toggle(form.personality.communicationTags, v))} options={tags.map((v) => ({ value: v, label: t(`tag_${v}`) }))} />
      <Text style={styles.groupLabel}>{t('clientAttitude')}</Text>
      {attitudes.map((key) => {
        const on = selected.includes(key);
        return (
          <Pressable key={key} onPress={() => set('personality.clientAttitude', on ? selected.filter((x: string) => x !== key) : [...selected, key])} style={styles.checkRow}>
            <Ionicons name={on ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
            <Text style={styles.checkText}>{t(key)}</Text>
          </Pressable>
        );
      })}
      <AnswerField label={t('clientIntro')} questionId="sectionF.clientIntro" section="F" value={form.personality.clientIntroText} onChange={(v) => set('personality.clientIntroText', v)} placeholder={t('clientIntroPlaceholder')} multiline language={language} />
      <Pressable onPress={() => set('personality.clientIntroVisible', !form.personality.clientIntroVisible)} style={styles.checkRow}>
        <Ionicons name={form.personality.clientIntroVisible ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
        <Text style={styles.checkText}>{t('showIntroToClients')}</Text>
      </Pressable>
    </View>
  );
}

function StepG({ form, set, language }: any) {
  const { t } = useTranslation();
  const food = form.food;
  const setFood = (path: string, v: unknown) => set(`food.${path}`, v);
  const foodFields: [string, string][] = [
    ['staplePreference', 'staplePreference'], ['breakfast', 'breakfast'], ['lunch', 'lunch'], ['dinner', 'dinner'],
    ['starters', 'starters'], ['fastFood', 'fastFood'], ['streetFood', 'streetFood'], ['desserts', 'desserts'], ['beverages', 'beverages'],
    ['allergies', 'foodAllergies'], ['foodPrecautions', 'foodPrecautions'],
  ];
  return (
    <View>
      <Text style={styles.sensitive}>{t('sensitiveInfo')}</Text>
      <Text style={styles.groupLabel}>{t('foodType')}</Text>
      <ChipGroup language={language} values={food.foodType ? [food.foodType] : []} onToggle={(v) => setFood('foodType', food.foodType === v ? '' : v)} options={['veg', 'non_veg', 'eggetarian', 'vegan'].map((v) => ({ value: v, label: t(`food_${v}`) }))} />
      <Text style={styles.fieldLabel}>{t('mainStaple')}</Text>
      <ChipGroup language={language} values={food.staplePreference ? [food.staplePreference] : []} onToggle={(v) => setFood('staplePreference', food.staplePreference === v ? '' : v)} options={['roti', 'rice', 'both'].map((v) => ({ value: v, label: t(`staple_${v}`) }))} />
      {foodFields.filter(([p]) => p !== 'staplePreference').map(([path, key]) => (
        <AnswerField key={path} label={t(key)} questionId={`sectionG.${path}`} section="G" value={food[path] ?? ''} onChange={(v) => setFood(path, v)} language={language} />
      ))}
      {[0, 1, 2].map((i) => (
        <AnswerField key={i} label={`${t('favouriteDish')} ${i + 1}`} value={food.favouriteDishes?.[i] ?? ''} onChange={(v) => { const d = [...(food.favouriteDishes ?? ['', '', ''])]; d[i] = v; setFood('favouriteDishes', d); }} language={language} />
      ))}
      <Text style={styles.groupLabel}>{t('healthPrecautions')}</Text>
      {(['foodAllergy', 'medicineAllergy', 'motionSickness'] as const).map((key) => {
        const val = food[key] ?? { has: false, details: '' };
        return (
          <View key={key} style={{ marginBottom: spacing.sm }}>
            <Text style={styles.fieldLabel}>{t(`prec_${key}`)}</Text>
            <ChipGroup language={language} values={val.has ? ['yes'] : ['no']} onToggle={(v) => setFood(key, { ...val, has: v === 'yes' })} options={[{ value: 'yes', label: t('yes') }, { value: 'no', label: t('no') }]} />
            {val.has ? <AnswerField label={t('allergyDetails')} questionId={`sectionG.${key}`} section="G" value={val.details ?? ''} onChange={(v) => setFood(key, { ...val, details: v })} language={language} /> : null}
          </View>
        );
      })}
    </View>
  );
}

function StepH({ form, set, language }: any) {
  const { t } = useTranslation();
  const opts = ['never', 'occasionally', 'regular', 'prefer_not_to_say'];
  return (
    <View>
      <Text style={styles.sensitive}>{t('sensitiveInfo')}</Text>
      <Text style={styles.groupLabel}>{t('alcoholPreference')}</Text>
      <ChipGroup language={language} values={form.lifestyle.alcohol ? [form.lifestyle.alcohol] : []} onToggle={(v) => set('lifestyle.alcohol', form.lifestyle.alcohol === v ? '' : v)} options={opts.map((v) => ({ value: v, label: t(`habit_${v}`) }))} />
      <Text style={styles.groupLabel}>{t('smokingPreference')}</Text>
      <ChipGroup language={language} values={form.lifestyle.smoking ? [form.lifestyle.smoking] : []} onToggle={(v) => set('lifestyle.smoking', form.lifestyle.smoking === v ? '' : v)} options={opts.map((v) => ({ value: v, label: t(`habit_${v}`) }))} />
      <Text style={styles.groupLabel}>{t('otherHabits')}</Text>
      <ChipGroup language={language} values={form.lifestyle.otherHabits ?? []} onToggle={(v) => set('lifestyle.otherHabits', toggle(form.lifestyle.otherHabits ?? [], v))} options={['pan_masala', 'tobacco', 'other'].map((v) => ({ value: v, label: t(`ohabit_${v}`) }))} />
      <AnswerField label={t('otherLifestyle')} questionId="sectionH.other" section="H" value={form.lifestyle.otherDetails} onChange={(v) => set('lifestyle.otherDetails', v)} language={language} multiline />
    </View>
  );
}

function StepI({ form, set, language }: any) {
  const { t } = useTranslation();
  const opts = ['western', 'traditional', 'formal_corporate', 'casual', 'modern_trendy', 'outstation_tour'];
  return (
    <View>
      <Text style={styles.groupLabel}>{t('dressingPreferences')}</Text>
      <ChipGroup language={language} values={form.dressing} onToggle={(v) => set('dressing', toggle(form.dressing, v))} options={opts.map((v) => ({ value: v, label: t(`dress_${v}`) }))} />
      <AnswerField label={t('tourAttire')} value={form.tourAttirePreference} onChange={(v) => set('tourAttirePreference', v)} language={language} />
    </View>
  );
}

function StepJ({ form, set, language }: any) {
  const { t } = useTranslation();
  const tr = form.training;
  return (
    <View>
      <Text style={styles.groupLabel}>{t('shiftPreference')}</Text>
      <ChipGroup language={language} values={form.shifts} onToggle={(v) => set('shifts', toggle(form.shifts, v))} options={['day', 'night', 'both', 'flexible'].map((v) => ({ value: v, label: t(`shift_${v}`) }))} />
      <Text style={styles.groupLabel}>{t('workLocation')}</Text>
      <ChipGroup language={language} values={form.workLocations} onToggle={(v) => set('workLocations', toggle(form.workLocations, v))} options={['delhi_ncr', 'all_india', 'international'].map((v) => ({ value: v, label: t(`loc_${v}`) }))} />
      <Pressable onPress={() => set('internationalTravelReady', !form.internationalTravelReady)} style={styles.checkRow}>
        <Ionicons name={form.internationalTravelReady ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
        <Text style={styles.checkText}>{t('internationalTravelReady')}</Text>
      </Pressable>
      <Text style={styles.groupLabel}>{t('trainingMode')}</Text>
      <ChipGroup language={language} values={tr.modes} onToggle={(v) => set('training.modes', toggle(tr.modes, v))} options={['online', 'offline'].map((v) => ({ value: v, label: t(`train_${v}`) }))} />
      <AnswerField label={t('interviewDate')} value={tr.interviewDate} onChange={(v) => set('training.interviewDate', v)} placeholder="YYYY-MM-DD" language={language} keyboardType="numeric" />
      <AnswerField label={t('preferredJoining')} value={tr.preferredJoiningDate} onChange={(v) => set('training.preferredJoiningDate', v)} placeholder="YYYY-MM-DD" language={language} keyboardType="numeric" />
      <Pressable onPress={() => set('availabilityConfirmed', !form.availabilityConfirmed)} style={styles.checkRow}>
        <Ionicons name={form.availabilityConfirmed ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
        <Text style={styles.checkText}>{t('availabilityConfirmed')}</Text>
      </Pressable>
    </View>
  );
}

function StepK({ form, set, language }: any) {
  const { t } = useTranslation();
  return (
    <View>
      <Text style={styles.groupLabel}>{t('englishProficiency')}</Text>
      <ChipGroup language={language} values={form.englishProficiency ? [form.englishProficiency] : []} onToggle={(v) => set('englishProficiency', form.englishProficiency === v ? '' : v)} options={['yes', 'a_little', 'no'].map((v) => ({ value: v, label: t(`eng_${v}`) }))} />
      <Pressable onPress={() => set('interestedInEnglishTraining', !form.interestedInEnglishTraining)} style={styles.checkRow}>
        <Ionicons name={form.interestedInEnglishTraining ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
        <Text style={styles.checkText}>{t('interestedEnglishTraining')}</Text>
      </Pressable>
      <Text style={styles.groupLabel}>{t('passportDetails')}</Text>
      <Pressable onPress={() => set('passport.available', !form.passport.available)} style={styles.checkRow}>
        <Ionicons name={form.passport.available ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
        <Text style={styles.checkText}>{t('passportAvailable')}</Text>
      </Pressable>
      {form.passport.available && (
        <>
          <AnswerField label={t('passportNumber')} value={form.passport.passportNumber} onChange={(v) => set('passport.passportNumber', v)} language={language} />
          <AnswerField label={t('passportExpiry')} value={form.passport.expiryDate} onChange={(v) => set('passport.expiryDate', v)} placeholder="YYYY-MM-DD" language={language} keyboardType="numeric" />
          <AnswerField label={t('expectedMonthYear')} value={form.passport.expectedMonthYear} onChange={(v) => set('passport.expectedMonthYear', v)} placeholder="MM/YYYY" language={language} />
          <AnswerField label={t('passportApplicationDate')} value={form.passport.expectedApplicationDate} onChange={(v) => set('passport.expectedApplicationDate', v)} placeholder="YYYY-MM-DD" language={language} keyboardType="numeric" />
          <Pressable onPress={() => set('passport.interestedInPassportAssistance', !form.passport.interestedInPassportAssistance)} style={styles.checkRow}>
            <Ionicons name={form.passport.interestedInPassportAssistance ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
            <Text style={styles.checkText}>{t('passportAssistance')}</Text>
          </Pressable>
        </>
      )}
      <Pressable onPress={() => set('interestedInPersonalityClasses', !form.interestedInPersonalityClasses)} style={styles.checkRow}>
        <Ionicons name={form.interestedInPersonalityClasses ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
        <Text style={styles.checkText}>{t('interestedPersonalityClasses')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1, padding: spacing.lg },
  brandRow: { alignItems: 'center', marginBottom: spacing.sm },
  progressWrap: { marginBottom: spacing.sm },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: spacing.lg },
  card: { padding: spacing.lg },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  title: { color: colors.text, fontSize: typography.h2, fontWeight: '900', flex: 1 },
  fieldRow: { flexDirection: 'row', alignItems: 'flex-start' },
  fieldMain: { flex: 1 },
  fieldIcons: { flexDirection: 'row', alignItems: 'center', paddingTop: 30 },
  groupLabel: { color: colors.text, fontSize: typography.small, fontWeight: '800', marginTop: spacing.md, marginBottom: spacing.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.sm },
  checkText: { color: colors.text, fontSize: typography.small, fontWeight: '700' },
  docGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  docBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.sm, backgroundColor: colors.white, minWidth: '45%' },
  docBtnDone: { borderColor: colors.success },
  docBtnText: { color: colors.text, fontSize: typography.tiny, fontWeight: '700', flex: 1 },
  docStatus: { color: colors.success, fontSize: 10, fontWeight: '800' },
  mediaRow: { flexDirection: 'row', gap: spacing.sm },
  mediaBtn: { flex: 1 },
  hint: { color: colors.muted, fontSize: typography.tiny, marginBottom: spacing.sm },
  mediaList: { marginTop: spacing.md, gap: spacing.sm },
  mediaItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.background, borderRadius: radius.md, padding: spacing.sm },
  mediaName: { color: colors.text, fontSize: typography.tiny, fontWeight: '700' },
  mediaToggle: { color: colors.primary, fontSize: typography.tiny, fontWeight: '800', marginTop: 2 },
  fieldLabel: { color: colors.text, fontSize: typography.small, fontWeight: '700', marginTop: spacing.sm, marginBottom: 4 },
  errorText: { color: colors.danger, fontSize: typography.tiny, fontWeight: '700', marginBottom: spacing.xs },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slotCard: { width: '31%', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.sm, backgroundColor: colors.white, gap: 4 },
  slotLabel: { color: colors.text, fontSize: 10, fontWeight: '800', textAlign: 'center' },
  slotBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  langRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  delBtn: { padding: spacing.sm },
  addBtn: { marginTop: spacing.sm },
  sensitive: { color: colors.warning, fontSize: typography.tiny, fontWeight: '700', marginBottom: spacing.xs },
  reviewText: { color: colors.muted, fontSize: typography.small, marginBottom: spacing.sm },
  statusLine: { color: colors.text, fontSize: typography.small, fontWeight: '800' },
  footer: { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.sm },
  footerBtn: { flex: 1, paddingHorizontal: spacing.sm },
});
