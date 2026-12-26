import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';
import { profileApi } from '@/services/api/profileApi';
import { appAlert } from '@/utils/dialog';

interface DocumentPickerProps {
  label: string;
  value?: string;
  onChange: (uri: string, referenceId: string) => void;
  documentType: 'pan' | 'aadhaar';
  hint?: string;
}

export function DocumentPicker({ label, value, onChange, documentType, hint }: DocumentPickerProps) {
  const [uploading, setUploading] = useState(false);

  const pickImage = async (source: 'camera' | 'library') => {
    try {
      const permission = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        appAlert('Permission required', 'Please allow photo access to upload this document.');
        return;
      }
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (result.canceled || !result.assets[0]?.uri) return;
      setUploading(true);
      const upload = await profileApi.uploadDocument(documentType, result.assets[0].uri);
      setUploading(false);
      if (upload.success) onChange(result.assets[0].uri, upload.data?.referenceId ?? `${documentType}_${Date.now()}`);
    } catch {
      setUploading(false);
      appAlert('Upload failed', 'Unable to select or upload the document. Please try again.');
    }
  };

  const chooseSource = () => {
    appAlert(label, 'Choose a source', [
      { text: 'Camera', onPress: () => void pickImage('camera') },
      { text: 'Photo Library', onPress: () => void pickImage('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      {value ? (
        <View style={styles.previewCard}>
          <Image source={{ uri: value }} style={styles.preview} />
          <View style={styles.previewInfo}>
            <Ionicons name="shield-checkmark" size={20} color={colors.success} />
            <Text style={styles.previewText}>Encrypted document reference saved</Text>
          </View>
          <Pressable onPress={chooseSource}><Text style={styles.replace}>Replace</Text></Pressable>
        </View>
      ) : (
        <Pressable onPress={chooseSource} style={({ pressed }) => [styles.dropZone, pressed && { opacity: 0.8 }]}>
          <Ionicons name={uploading ? 'cloud-upload-outline' : 'cloud-upload'} size={30} color={colors.primary} />
          <Text style={styles.dropTitle}>{uploading ? 'Uploading securely...' : 'Tap to upload document'}</Text>
          <Text style={styles.dropSubtitle}>{hint ?? 'Camera or photo library'}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  label: { color: colors.text, fontSize: typography.small, fontWeight: '700', marginBottom: spacing.sm },
  dropZone: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: radius.lg, backgroundColor: colors.primarySoft, padding: spacing.xl, alignItems: 'center' },
  dropTitle: { color: colors.text, fontSize: typography.body, fontWeight: '800', marginTop: spacing.sm },
  dropSubtitle: { color: colors.muted, fontSize: typography.tiny, marginTop: 4 },
  previewCard: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, backgroundColor: colors.card, padding: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  preview: { width: 58, height: 58, borderRadius: radius.md, backgroundColor: colors.border },
  previewInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  previewText: { flex: 1, color: colors.success, fontSize: typography.tiny, fontWeight: '700' },
  replace: { color: colors.primary, fontSize: typography.small, fontWeight: '800' },
});
