import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppHeader } from '../components/AppHeader';
import { Screen } from '../components/Screen';
import { colors } from '../constants/colors';
import { teamContacts } from '../constants/mockData';
import { radius } from '../constants/spacing';
import { useApp } from '../context/AppContext';

export function HelpAboutScreen() {
  const navigation = useNavigation<any>();
  const { session, logout, showToast } = useApp();
  const [aboutVisible, setAboutVisible] = useState(false);
  const menu = [
    ['person', 'Edit Profile', () => showToast('Profile editing is ready for backend integration')],
    ['accessibility', 'Accessibility Preferences', () => navigation.navigate('Settings')],
    ['medkit', 'Emergency Contacts', () => showToast('Emergency contacts are ready for backend integration')],
    ['information-circle', 'About Smart Vision Aid', () => setAboutVisible(true)],
    ['help-circle', 'Help & Support', () => showToast('Support integration placeholder opened')],
    ['settings', 'Settings', () => navigation.navigate('Settings')],
  ] as const;

  return (
    <Screen>
      <AppHeader title="Profile & About" back={false} right={<Ionicons name="settings-outline" size={22} color={colors.text} onPress={() => navigation.navigate('Settings')} />} />
      <View style={styles.hero}>
        <Image source={require('../../assets/logo-dark.png')} style={styles.logo} accessibilityLabel="Smart Vision Aid logo" />
        <Text style={styles.appName}>Smart Vision Aid</Text>
        <Text style={styles.version}>Version 1.0.0 · Expo mobile prototype</Text>
        <Text style={styles.email}>{session?.email}</Text>
      </View>
      <View style={styles.menu}>
        {menu.map(([icon, label, action]) => (
          <TouchableOpacity key={label} style={styles.row} onPress={action} accessibilityLabel={label}>
            <View style={styles.icon}><Ionicons name={icon} size={21} color={label === 'Emergency Contacts' ? colors.danger : colors.primary} /></View>
            <Text style={styles.label}>{label}</Text><Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.row} onPress={logout} accessibilityLabel="Logout">
          <View style={[styles.icon, styles.logoutIcon]}><Ionicons name="log-out" size={21} color={colors.danger} /></View>
          <Text style={[styles.label, styles.logout]}>Logout</Text><Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </TouchableOpacity>
      </View>
      <View style={styles.powered}><Text style={styles.tech}>Technology ecosystem</Text><Text style={styles.poweredTitle}>Powered by Huawei MindSpore | CANN | ModelArts</Text><Text style={styles.poweredBody}>Google is used only for authentication. Huawei technologies support the planned AI deployment stack.</Text></View>

      <Modal visible={aboutVisible} transparent animationType="slide" onRequestClose={() => setAboutVisible(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modal}>
            <TouchableOpacity style={styles.close} onPress={() => setAboutVisible(false)} accessibilityLabel="Close about Smart Vision Aid"><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalKicker}>Project architecture</Text>
              <Text style={styles.modalTitle}>Privacy-first, safety-first vision assistance</Text>
              <Text style={styles.modalBody}>The proposal combines smartphone perception, on-device MindSpore Lite inference, GPS and hazard fusion, and priority-ordered audio through Bluetooth earphones.</Text>
              <Image source={require('../../assets/system-architecture.png')} style={styles.architecture} resizeMode="contain" accessibilityLabel="Four-layer Smart Vision Aid system architecture" />
              <Text style={styles.teamTitle}>Competition team</Text>
              <Text style={styles.teamText}>{teamContacts.university}{'\n'}Team {teamContacts.team}{'\n'}Teacher: {teamContacts.teacher}</Text>
              {teamContacts.emails.map((email) => <Text style={styles.teamEmail} key={email}>{email}</Text>)}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', marginBottom: 16 },
  logo: { width: 78, height: 78, borderRadius: 22 },
  appName: { color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 11 },
  version: { color: colors.textSecondary, fontSize: 10, marginTop: 3 },
  email: { color: colors.textSecondary, fontSize: 9, marginTop: 8, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: '#EEE8DF' },
  menu: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' },
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  icon: { width: 37, height: 37, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blueSoft },
  label: { flex: 1, color: colors.text, fontSize: 11, fontWeight: '700' },
  logoutIcon: { backgroundColor: colors.redSoft },
  logout: { color: colors.danger },
  powered: { alignItems: 'center', borderRadius: radius.md, backgroundColor: colors.surface, padding: 14, marginTop: 14 },
  tech: { color: colors.textSecondary, fontSize: 8, textTransform: 'uppercase', letterSpacing: 1 },
  poweredTitle: { color: colors.text, fontSize: 10, fontWeight: '700', marginTop: 5, textAlign: 'center' },
  poweredBody: { color: colors.textSecondary, fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 6 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  modal: { maxHeight: '90%', borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.background, padding: 20 },
  close: { position: 'absolute', zIndex: 2, right: 12, top: 12, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  modalKicker: { color: colors.primary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginTop: 8 },
  modalTitle: { color: colors.text, fontSize: 22, lineHeight: 28, fontWeight: '700', marginTop: 7, paddingRight: 35 },
  modalBody: { color: colors.textSecondary, fontSize: 12, lineHeight: 19, marginTop: 9 },
  architecture: { width: '100%', height: 470, marginTop: 12, borderRadius: radius.md },
  teamTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 10 },
  teamText: { color: colors.textSecondary, fontSize: 11, lineHeight: 18, marginTop: 7 },
  teamEmail: { color: colors.primary, fontSize: 9, marginTop: 5 },
});
