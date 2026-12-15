import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocations } from '@/lib/items';
import { colors, fonts, radius, space, type } from '@/theme';
import { Field, Icon, IconButton, Loading, Notice, tap } from './ui';

/** A sheet listing the store's cases, shelves and safes from the POS. */
export function LocationPicker({ visible, current, onPick, onClose }: { visible: boolean; current?: string | null; onPick: (location: string) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const locations = useLocations();
  const [filter, setFilter] = useState('');
  const shown = (locations.data ?? []).filter((l) => l.location.toLowerCase().includes(filter.trim().toLowerCase()));

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
        <View style={styles.handle} />
        <View style={styles.head}>
          <Text style={[type.title, { flex: 1 }]}>Move to…</Text>
          <IconButton icon="close" label="Close" onPress={onClose} />
        </View>
        <Field icon="magnify" placeholder="Find a case or shelf" value={filter} onChangeText={setFilter} autoCorrect={false} />
        {locations.error ? <Notice text={(locations.error as Error).message} /> : null}
        {locations.isLoading ? <Loading /> : null}
        <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 6, paddingTop: space.sm }}>
          {shown.map((l) => {
            const here = l.location === current;
            return (
              <Pressable
                key={l.location_id}
                onPress={() => {
                  tap();
                  onPick(l.location);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: here }}
                style={({ pressed }) => [styles.row, here && styles.rowOn, pressed && { backgroundColor: colors.sunken }]}
              >
                <View style={[styles.rowIcon, here && { backgroundColor: colors.lime }]}>
                  <Icon name={/safe/i.test(l.location) ? 'safe' : /warehouse|back/i.test(l.location) ? 'warehouse' : 'view-grid-outline'} size={20} color={colors.pine} />
                </View>
                <Text style={[styles.rowText]} numberOfLines={2}>
                  {l.location}
                </Text>
                {here ? <Text style={[type.small, { color: colors.actionDark }]}>Here now</Text> : <Icon name="chevron-right" color={colors.muted} />}
              </Pressable>
            );
          })}
          {locations.data && !shown.length ? <Text style={[type.body, { color: colors.muted, textAlign: 'center', padding: space.lg }]}>No location matches “{filter}”.</Text> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(6,40,30,0.45)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.lg, gap: space.md, width: '100%', maxWidth: 640, alignSelf: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.line, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  rowOn: { borderColor: colors.action, backgroundColor: colors.actionSoft },
  rowIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.sunken, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, fontFamily: fonts.bold, fontSize: 15, color: colors.ink },
});
