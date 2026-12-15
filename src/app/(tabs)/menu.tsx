import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Icon, Screen, SectionLabel, tap, type IconName } from '@/components/ui';
import { displayName, useAuth } from '@/lib/auth';
import { useCurrentStore } from '@/lib/items';
import { colors, fonts, space, type } from '@/theme';

export default function Menu() {
  const { employee, signOut } = useAuth();
  const store = useCurrentStore();
  const [confirm, setConfirm] = useState(false);

  return (
    <Screen title="More" back={false}>
      <Card style={styles.me}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{displayName(employee).slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={type.heading}>{[employee?.firstName, employee?.lastName].filter(Boolean).join(' ') || employee?.username}</Text>
          <Text style={[type.small, { color: colors.muted, textTransform: 'capitalize' }]}>
            {employee?.role} · {employee?.username}
          </Text>
        </View>
      </Card>

      <SectionLabel>Work</SectionLabel>
      <Card style={{ padding: 0 }}>
        <Row icon="storefront-outline" label="Change store" hint={store.data?.store_name} onPress={() => router.push('/stores')} />
        <Row icon="clipboard-text-outline" label="Quote photos" hint="Add photos to buy, loan and quote items" onPress={() => router.push('/quotes')} />
        <Row icon="magnify" label="Find item" onPress={() => router.navigate({ pathname: '/scan', params: { focus: 'search' } })} />
        <Row icon="camera-outline" label="To shoot" onPress={() => router.navigate('/todo')} />
        <Row icon="dolly" label="Move items" onPress={() => router.navigate('/move')} last />
      </Card>

      <SectionLabel>App</SectionLabel>
      <Card style={{ padding: 0 }}>
        <Row icon="information-outline" label="About & tips" onPress={() => router.push('/about')} last />
      </Card>

      {confirm ? (
        <Card style={{ gap: space.md }}>
          <Text style={type.bodyStrong}>Sign out of Evergreen Staff?</Text>
          <Text style={[type.small, { color: colors.muted }]}>Photos already saved stay in the POS.</Text>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button label="Cancel" variant="secondary" onPress={() => setConfirm(false)} style={{ flex: 1 }} />
            <Button label="Sign out" variant="danger" icon="logout" onPress={signOut} style={{ flex: 1 }} />
          </View>
        </Card>
      ) : (
        <Button label="Sign out" variant="danger" icon="logout" onPress={() => setConfirm(true)} />
      )}
    </Screen>
  );
}

function Row({ icon, label, hint, onPress, last }: { icon: IconName; label: string; hint?: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, !last && styles.rowBorder, pressed && { backgroundColor: colors.sunken }]}
    >
      <View style={styles.rowIcon}>
        <Icon name={icon} size={20} color={colors.pine} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={type.bodyStrong}>{label}</Text>
        {hint ? (
          <Text style={[type.small, { color: colors.muted }]} numberOfLines={1}>
            {hint}
          </Text>
        ) : null}
      </View>
      <Icon name="chevron-right" color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  me: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.pine, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.extrabold, fontSize: 22, color: colors.lime },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 60 },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  rowIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.actionSoft, alignItems: 'center', justifyContent: 'center' },
});
