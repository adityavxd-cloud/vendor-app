import { Alert, Platform } from 'react-native';

interface DialogButton {
  text?: string;
  style?: 'cancel' | 'destructive' | 'default';
  onPress?: () => void;
}

// Cross-platform alert/confirm. Alert.alert is a no-op on react-native-web,
// so web uses window.alert / window.confirm instead.
export function appAlert(title: string, message?: string, buttons?: DialogButton[]) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons as Parameters<typeof Alert.alert>[2]);
    return;
  }
  const text = message ? `${title}\n\n${message}` : title;
  if (!buttons || buttons.length === 0) {
    window.alert(text);
    return;
  }
  if (buttons.length === 1) {
    window.alert(text);
    buttons[0].onPress?.();
    return;
  }
  const confirmButton = buttons.find((b) => b.style !== 'cancel');
  const cancelButton = buttons.find((b) => b.style === 'cancel');
  if (confirmButton && cancelButton) {
    if (window.confirm(text)) confirmButton.onPress?.();
    else cancelButton.onPress?.();
    return;
  }
  window.alert(text);
  (confirmButton ?? buttons[0]).onPress?.();
}
