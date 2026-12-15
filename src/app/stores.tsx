import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Icon, Loading, Notice, Screen, tap } from '@/components/ui';
import { useStores, useSwitchStore } from '@/lib/items';
import { colors, space, type } from '@/theme';

/** Managers who cover several stores switch here. Everyone else sees their own store. */
export default function Stores() {
  const stores = useStores();
  const change = useSwitchStore();
  const [picked, setPicked] = useState<number | null>(null);

  const choose = async (id: number) => {
    setPicked(id);
    try {
      await change.mutateAsync(id);
      router.back();
    } catch {
      // shown below
    }
  };

  return (
    <Screen title="Change store" subtitle="Photos and moves are saved to the store you pick">
      {change.error ? <Notice text={(change.error as Error).message} /> : null}
      {stores.error ? <Notice text={(stores.error as Error).message} /> : null}
      {stores.isLoading ? <Loading /> : null}
      <Card style={{ padding: 0 }}>
        {(stores.data ?? []).map((s, i) => (
          <Pressable
            key={s.store_id}
            onPress={() => {
              tap();
              if (!s.is_current_store) choose(s.store_id);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: !!s.is_current_store }}
            style={({ pressed }) => [styles.row, i > 0 && styles.border, pressed && { backgroundColor: colors.sunken }]}
          >
            <View style={[styles.icon, s.is_current_store && { backgroundColor: colors.pine }]}>
              <Icon name="storefront-outline" size={22} color={s.is_current_store ? colors.lime : colors.pine} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={type.bodyStrong}>{s.store_name}</Text>
              {s.address ? (
                <Text style={[type.small, { color: colors.muted }]} numberOfLines={1}>
                  {s.address}
                </Text>
              ) : null}
            </View>
            {change.isPending && picked === s.store_id ? (
              <ActivityIndicator color={colors.action} />
            ) : s.is_current_store ? (
              <Icon name="check-circle" size={24} color={colors.action} />
            ) : (
              <Icon name="circle-outline" size={24} color={colors.line} />
            )}
          </Pressable>
        ))}
      </Card>
      <Text style={[type.small, { color: colors.muted, textAlign: 'center' }]}>Only managers and owners can switch. Your POS role decides which stores you can use.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  border: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.actionSoft, alignItems: 'center', justifyContent: 'center' },
});
