import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { colors, radius, spacing, typography } from '@/constants/theme';

export function Header({ title, subtitle, right, showBack = true }: { title: string; subtitle?: string; right?: React.ReactNode; showBack?: boolean }) {
  const router = useRouter();
  return (
    <View style={styles.header}>
      {showBack ? (
        <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={8}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
      ) : <View style={styles.backButton} />}
      <View style={styles.headerTextWrap}>
        <Text style={styles.headerTitle}>{title}</Text>
        {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function AppScreen({ children, scroll = true, padded = true, header }: { children: React.ReactNode; scroll?: boolean; padded?: boolean; header?: React.ReactNode }) {
  const content = <View style={[styles.appContent, padded && styles.padded]}>{children}</View>;
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {header}
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>{content}</ScrollView> : content}
    </SafeAreaView>
  );
}

export function Button({ title, onPress, variant = 'primary', disabled = false, loading = false, icon, style }: { title: string; onPress?: () => void; variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost'; disabled?: boolean; loading?: boolean; icon?: keyof typeof Ionicons.glyphMap; style?: StyleProp<ViewStyle> }) {
  const inactive = disabled || loading;
  if (variant === 'primary') {
    return (
      <Pressable onPress={onPress} disabled={inactive} style={({ pressed }) => [styles.buttonShadow, pressed && styles.pressed, style]}>
        <LinearGradient colors={inactive ? ['#9AA7B4', '#6E7B8A'] : ['#1D5C9E', '#0E3560']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.button}>
          {loading ? <Text style={styles.buttonText}>{title}...</Text> : <ButtonLabel title={title} icon={icon} />}
        </LinearGradient>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={onPress} disabled={inactive} style={({ pressed }) => [styles.buttonBase, variantStyles[variant], pressed && styles.pressed, inactive && styles.disabled, style]}>
      <ButtonLabel title={title} icon={icon} variant={variant} />
    </Pressable>
  );
}

function ButtonLabel({ title, icon, variant = 'primary' }: { title: string; icon?: keyof typeof Ionicons.glyphMap; variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' }) {
  const dark = variant === 'secondary' || variant === 'danger';
  return (
    <View style={styles.buttonInner}>
      {icon ? <Ionicons name={icon} size={18} color={variant === 'outline' || variant === 'ghost' ? colors.primary : colors.white} style={{ marginRight: 8 }} /> : null}
      <Text style={[styles.buttonText, variant === 'outline' || variant === 'ghost' ? { color: colors.primary } : dark ? { color: colors.white } : null]}>{title}</Text>
    </View>
  );
}

export type TextInputRef = React.ComponentRef<typeof TextInput>;

export const Input = React.forwardRef<TextInputRef, TextInputProps & { label?: string; error?: string; right?: React.ReactNode }>(function Input({ label, error, right, ...props }, ref) {
  return (
    <View style={styles.inputWrap}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <View style={[styles.inputBox, error ? styles.inputError : null]}>
        <TextInput ref={ref} placeholderTextColor={colors.muted} style={styles.input} {...props} />
        {right}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
});

export function PasswordInput({ label, error, ...props }: TextInputProps & { label?: string; error?: string }) {
  const [hidden, setHidden] = React.useState(true);
  return (
    <Input
      label={label}
      error={error}
      secureTextEntry={hidden}
      autoCapitalize="none"
      {...props}
      right={
        <Pressable onPress={() => setHidden((current) => !current)} hitSlop={10} style={styles.eyeButton} accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
          <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
        </Pressable>
      }
    />
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}>
      {icon ? <Ionicons name={icon} size={16} color={selected ? colors.white : colors.primary} /> : null}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
      {selected ? <Ionicons name="checkmark-circle" size={16} color={colors.white} /> : null}
    </Pressable>
  );
}

export function OptionSelect({ label, value, options, onSelect, placeholder, error }: { label?: string; value?: string; options: string[]; onSelect: (value: string) => void; placeholder?: string; error?: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <View style={styles.inputWrap}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <Pressable onPress={() => setOpen(true)} style={[styles.inputBox, styles.selectBox, error ? styles.inputError : null]}>
        <Text style={[styles.selectText, !value && { color: colors.muted }]}>{value || placeholder || 'Select'}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <OptionModal visible={open} options={options} selected={value} onClose={() => setOpen(false)} onSelect={(item) => { onSelect(item); setOpen(false); }} />
    </View>
  );
}

function OptionModal({ visible, options, selected, onClose, onSelect }: { visible: boolean; options: string[]; selected?: string; onClose: () => void; onSelect: (value: string) => void }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.modalSafe} edges={['bottom']}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.modalCard}>
        <ScrollView style={styles.modalScroll}>
          {options.map((option) => (
            <Pressable key={option} onPress={() => onSelect(option)} style={styles.optionRow}>
              <Text style={[styles.optionText, selected === option && { color: colors.primary, fontWeight: '800' }]}>{option}</Text>
              {selected === option ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
            </Pressable>
          ))}
        </ScrollView>
      </View>
      </SafeAreaView>
    </Modal>
  );
}

export function ProgressBar({ value, color = colors.primary }: { value: number; color?: string }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }]} />
    </View>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const palette = normalized.includes('complete') || normalized.includes('verified') || normalized.includes('accept') ? { bg: colors.successSoft, fg: colors.success } : normalized.includes('pend') ? { bg: colors.warningSoft, fg: colors.warning } : normalized.includes('cancel') || normalized.includes('reject') ? { bg: colors.dangerSoft, fg: colors.danger } : { bg: colors.secondarySoft, fg: colors.secondary };
  return <View style={[styles.badge, { backgroundColor: palette.bg }]}><Text style={[styles.badgeText, { color: palette.fg }]}>{status}</Text></View>;
}

export function EmptyState({ icon = 'file-tray-outline', title, subtitle }: { icon?: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}><Ionicons name={icon} size={34} color={colors.primary} /></View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.sm },
  backButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  headerTextWrap: { flex: 1 },
  headerTitle: { color: colors.text, fontSize: typography.h2, fontWeight: '800' },
  headerSubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  appContent: { flexGrow: 1 },
  padded: { paddingHorizontal: spacing.lg },
  scrollContent: { flexGrow: 1 },
  buttonShadow: { borderRadius: radius.pill, overflow: 'hidden' },
  buttonBase: { minHeight: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
  button: { minHeight: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
  buttonInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: colors.white, fontSize: typography.body, fontWeight: '800' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.55 },
  variantPrimary: {},
  variantSecondary: { backgroundColor: colors.secondary },
  variantOutline: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.white },
  variantDanger: { backgroundColor: colors.danger },
  variantGhost: { backgroundColor: 'transparent' },
  inputWrap: { marginBottom: spacing.lg },
  inputLabel: { color: colors.text, fontSize: typography.small, fontWeight: '700', marginBottom: spacing.sm },
  inputBox: { minHeight: 52, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, color: colors.text, fontSize: typography.body, paddingVertical: 0 },
  eyeButton: { padding: 4, marginLeft: spacing.sm },
  inputError: { borderColor: colors.danger },
  errorText: { color: colors.danger, fontSize: typography.tiny, marginTop: spacing.xs },
  selectBox: { justifyContent: 'space-between' },
  selectText: { color: colors.text, fontSize: typography.body, flex: 1 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginRight: spacing.sm, marginBottom: spacing.sm },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontWeight: '700', fontSize: typography.small },
  chipTextSelected: { color: colors.white },
  progressTrack: { height: 10, borderRadius: radius.pill, backgroundColor: colors.primarySoft, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: radius.pill },
  badge: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 4, alignSelf: 'flex-start' },
  badgeText: { fontSize: typography.tiny, fontWeight: '800', textTransform: 'capitalize' },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  emptyTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '800' },
  emptySubtitle: { color: colors.muted, fontSize: typography.small, textAlign: 'center', marginTop: spacing.xs },
  modalSafe: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.card, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: '70%', padding: spacing.lg },
  modalScroll: { flexGrow: 0 },
  optionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  optionText: { color: colors.text, fontSize: typography.body, fontWeight: '600' },
});

const variantStyles = {
  primary: styles.variantPrimary,
  secondary: styles.variantSecondary,
  outline: styles.variantOutline,
  danger: styles.variantDanger,
  ghost: styles.variantGhost,
};
