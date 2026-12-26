import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer } from 'expo-audio';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { colors, radius, spacing, typography } from '@/constants/theme';
import { employeeApi } from '@/services/api/employeeApi';
import { speak, stopSpeaking, useVoiceRecorder, useVoiceToText } from '@/services/voice';
import { appAlert } from '@/utils/dialog';

// Speaker button — reads the question aloud in the selected app language.
export function SpeakerButton({ text, language }: { text: string; language: string }) {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState(false);
  return (
    <Pressable
      onPress={() => {
        if (playing) {
          stopSpeaking();
          setPlaying(false);
        } else {
          setPlaying(true);
          speak(text, language);
          setTimeout(() => setPlaying(false), Math.min(15000, text.length * 80));
        }
      }}
      hitSlop={8}
      style={styles.iconButton}
      accessibilityLabel={t('listenQuestion')}
    >
      <Ionicons name={playing ? 'volume-high' : 'volume-medium-outline'} size={18} color={colors.primary} />
    </Pressable>
  );
}

// Mic button + recording flow for free-text answers.
// Records real audio (expo-audio), asks consent, uploads to the backend and
// stores it linked to questionId + section.
export function MicButton({ questionId, section, label, language }: { questionId: string; section: string; label: string; language: string }) {
  const { t } = useTranslation();
  const [consent, setConsent] = useState(false);
  const [modal, setModal] = useState(false);
  const [takeUri, setTakeUri] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const recorder = useVoiceRecorder();
  const player = useAudioPlayer(takeUri ?? undefined);

  useEffect(() => {
    if (takeUri) {
      try {
        player.replace(takeUri);
      } catch {
        // source already set or unavailable
      }
    }
  }, [takeUri, player]);

  const resetTake = () => {
    setTakeUri(null);
    recorder.reset();
  };

  const uploadTake = async (uri: string) => {
    if (!consent) {
      appAlert(t('consentRequired'), t('recordingConsentBody'), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('iAgree'), onPress: () => setConsent(true) },
      ]);
      return;
    }
    const result = await employeeApi.uploadAudio(uri, questionId, section, {
      durationSec: recorder.durationSec,
      consentGiven: true,
      transcript: undefined,
    });
    if (result.success) {
      appAlert(t('success'), t('recordingSaved'));
      resetTake();
      setModal(false);
    } else {
      appAlert(t('error'), result.message ?? t('error'));
    }
  };

  const togglePlayback = async () => {
    if (!takeUri) return;
    if (playing) {
      player.pause();
      setPlaying(false);
      return;
    }
    try {
      await player.seekTo(0);
      player.play();
      setPlaying(true);
      setTimeout(() => setPlaying(false), Math.max(3000, (recorder.durationSec ?? 5) * 1000));
    } catch {
      setPlaying(false);
    }
  };

  const onPress = async () => {
    if (recorder.state === 'recording') {
      const uri = await recorder.stop();
      setTakeUri(uri);
      return;
    }
    speak(label, language);
    setModal(true);
  };

  const closeModal = () => {
    player.pause();
    setPlaying(false);
    resetTake();
    setModal(false);
  };

  return (
    <>
      <Pressable onPress={() => void onPress()} hitSlop={8} style={[styles.iconButton, recorder.state === 'recording' && styles.recording]} accessibilityLabel={t('voiceAnswer')}>
        <Ionicons name={recorder.state === 'recording' ? 'mic' : 'mic-outline'} size={18} color={recorder.state === 'recording' ? colors.danger : colors.primary} />
      </Pressable>
      <Modal visible={modal} transparent animationType="fade" onRequestClose={closeModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{label}</Text>
            <Text style={styles.modalHint}>{t('tapMicToAnswer')}</Text>
            {recorder.state === 'recording' ? (
              <Text style={styles.timer}>{Math.floor((recorder.durationSec ?? 0) / 60)}:{String((recorder.durationSec ?? 0) % 60).padStart(2, '0')}</Text>
            ) : null}
            {!consent ? (
              <Pressable onPress={() => setConsent(true)} style={styles.consentRow}>
                <Ionicons name={consent ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
                <Text style={styles.consentText}>{t('recordingConsent')}</Text>
              </Pressable>
            ) : (
              <Text style={styles.consentOk}>{t('consentGiven')}</Text>
            )}
            {takeUri ? (
              <View style={styles.takeActions}>
                <Pressable onPress={() => void togglePlayback()} style={styles.takeBtn}>
                  <Ionicons name={playing ? 'pause' : 'play'} size={16} color={colors.primary} />
                  <Text style={styles.takeBtnText}>{playing ? t('pause') : t('play')}</Text>
                </Pressable>
                <Pressable onPress={() => void uploadTake(takeUri)} style={styles.takeBtn}>
                  <Ionicons name="cloud-upload-outline" size={16} color={colors.primary} />
                  <Text style={styles.takeBtnText}>{t('saveRecording')}</Text>
                </Pressable>
                <Pressable onPress={resetTake} style={styles.takeBtn}>
                  <Ionicons name="refresh" size={16} color={colors.primary} />
                  <Text style={styles.takeBtnText}>{t('reRecord')}</Text>
                </Pressable>
              </View>
            ) : null}
            <View style={styles.modalActions}>
              {recorder.state !== 'recording' && !takeUri ? (
                <Pressable onPress={async () => { if (await recorder.start()) setModal(true); }} style={styles.modalBtn}>
                  <Text style={styles.modalBtnText}>{t('startRecording')}</Text>
                </Pressable>
              ) : null}
              {recorder.state === 'recording' ? (
                <Pressable onPress={async () => { const uri = await recorder.stop(); setTakeUri(uri); }} style={styles.modalBtn}>
                  <Text style={styles.modalBtnText}>{t('stopSave')}</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={closeModal} style={styles.modalBtnSecondary}>
                <Text style={styles.modalBtnSecondaryText}>{t('cancel')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

// Voice-to-text button — listens and fills the input field with the transcript.
// When questionId+section are provided, the original voice clip is recorded at
// the same time and uploaded with the transcript (dev build required).
export function VoiceTextButton({ value, onChange, language, questionId, section }: { value: string; onChange: (text: string) => void; language: string; questionId?: string; section?: string }) {
  const { t } = useTranslation();
  const v2t = useVoiceToText(language);
  const [consent, setConsent] = useState(false);

  const onPress = () => {
    if (v2t.listening) {
      v2t.stop();
      return;
    }
    const wantsAudio = Boolean(questionId && section);
    if (wantsAudio && !consent) {
      appAlert(t('consentRequired'), t('recordingConsentBody'), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('iAgree'), onPress: () => { setConsent(true); void begin(); } },
      ]);
      return;
    }
    void begin();
  };

  const begin = async () => {
    await v2t.start(value, onChange, questionId && section
      ? (uri, transcript) => {
          void employeeApi.uploadAudio(uri, questionId, section, { consentGiven: true, transcript });
        }
      : undefined);
  };

  return (
    <Pressable
      onPress={onPress}
      onLongPress={v2t.listening ? v2t.cancel : undefined}
      hitSlop={8}
      style={[styles.iconButton, v2t.listening && styles.recording]}
      accessibilityLabel={t('voiceToText')}
    >
      <Ionicons name={v2t.listening ? 'chatbox-ellipses' : 'chatbox-ellipses-outline'} size={18} color={v2t.listening ? colors.danger : colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  iconButton: { padding: 6 },
  recording: { backgroundColor: colors.dangerSoft, borderRadius: radius.pill },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(4,12,24,0.6)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  modalCard: { backgroundColor: colors.card, borderRadius: radius.xl, padding: spacing.xl, width: '100%', maxWidth: 420 },
  modalTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '800' },
  modalHint: { color: colors.muted, fontSize: typography.small, marginTop: spacing.xs },
  timer: { color: colors.danger, fontSize: typography.h2, fontWeight: '900', textAlign: 'center', marginVertical: spacing.md },
  consentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  consentText: { color: colors.text, fontSize: typography.small, flex: 1 },
  consentOk: { color: colors.success, fontSize: typography.small, fontWeight: '700', marginTop: spacing.md },
  modalActions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
  modalBtn: { flex: 1, backgroundColor: colors.primary, borderRadius: radius.pill, paddingVertical: spacing.md, alignItems: 'center' },
  modalBtnText: { color: colors.white, fontWeight: '800', fontSize: typography.small },
  modalBtnSecondary: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingVertical: spacing.md, alignItems: 'center' },
  modalBtnSecondaryText: { color: colors.muted, fontWeight: '800', fontSize: typography.small },
  takeActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' },
  takeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.primary, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  takeBtnText: { color: colors.primary, fontWeight: '700', fontSize: typography.small },
});
