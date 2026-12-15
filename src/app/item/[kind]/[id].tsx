import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { LocationPicker } from '@/components/location-picker';
import { Button, Card, Empty, Icon, IconButton, Loading, Notice, Pill, Screen, SectionLabel } from '@/components/ui';
import { recordActivity } from '@/lib/activity';
import { useAuth } from '@/lib/auth';
import { imagesOf, kindLabel, moveItem, priceOf, titleOf, useItem, type ItemKind } from '@/lib/items';
import { imageUrl } from '@/lib/pos';
import { colors, radius, space, type, useLayout } from '@/theme';

const money = (n: number) => n.toLocaleString(undefined, { style: 'currency', currency: 'CAD', maximumFractionDigits: 2 });

export default function ItemPage() {
  const { kind, id } = useLocalSearchParams<{ kind: ItemKind; id: string }>();
  const item = useItem(kind, id);
  const { employee } = useAuth();
  const qc = useQueryClient();
  const { width } = useLayout();
  const [viewer, setViewer] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [moving, setMoving] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);

  const photos = imagesOf(item.data);
  const main = photos.find((p) => p.isPrimary) ?? photos[0];
  const price = priceOf(item.data);
  const shoot = () => router.push({ pathname: '/capture/[kind]/[id]', params: { kind, id } });

  const move = async (to: string) => {
    setPicking(false);
    if (!item.data || !employee) return;
    setMoving(true);
    setNotice(null);
    try {
      await moveItem(item.data, to, employee.id);
      recordActivity({ kind: 'move', count: 1, itemId: id, itemKind: kind, title: titleOf(item.data), to });
      await qc.invalidateQueries({ queryKey: ['item', kind, id] });
      setNotice({ tone: 'good', text: `Moved to ${to}.` });
    } catch (e) {
      setNotice({ tone: 'bad', text: (e as Error).message });
    } finally {
      setMoving(false);
    }
  };

  const gridSize = Math.min(width, 760) > 520 ? '23.5%' : '31.5%';

  return (
    <Screen
      title={item.data ? titleOf(item.data) : 'Item'}
      subtitle={`${id} · ${kindLabel(kind)}`}
      right={<IconButton icon="refresh" label="Refresh" onPress={() => item.refetch()} />}
      footer={
        item.data ? (
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button label="Move" icon="dolly" variant="secondary" onPress={() => setPicking(true)} loading={moving} style={{ flex: 1 }} />
            <Button label={photos.length ? 'Add photos' : 'Take photos'} icon="camera-plus" size="lg" onPress={shoot} style={{ flex: 2 }} />
          </View>
        ) : undefined
      }
    >
      {item.isLoading ? <Loading label="Opening item…" /> : null}
      {item.error ? <Notice text={(item.error as Error).message} /> : null}
      {notice ? <Notice tone={notice.tone} text={notice.text} /> : null}

      {item.data ? (
        <>
          {main ? (
            <Pressable onPress={() => setViewer(main.url)} accessibilityRole="imagebutton" accessibilityLabel="Open main photo">
              <Image source={{ uri: imageUrl(main.url) }} style={styles.hero} contentFit="cover" transition={200} />
              <View style={styles.count}>
                <Icon name="image-multiple-outline" size={14} color={colors.white} />
                <Text style={[type.small, { color: colors.white }]}>{photos.length}</Text>
              </View>
            </Pressable>
          ) : (
            <Card style={{ padding: 0 }}>
              <Empty icon="camera-plus-outline" title="No photos yet" text="Items with photos sell faster online and are easier to find in the POS." action={<Button label="Take photos" icon="camera" onPress={shoot} />} />
            </Card>
          )}

          {photos.length > 1 ? (
            <View style={styles.grid}>
              {photos.map((p, i) => (
                <Pressable key={p.url + i} onPress={() => setViewer(p.url)} style={{ width: gridSize as any }} accessibilityRole="imagebutton" accessibilityLabel={`Photo ${i + 1}`}>
                  <Image source={{ uri: imageUrl(p.url) }} style={styles.gridImg} contentFit="cover" />
                  {p.isPrimary ? (
                    <View style={styles.mainTag}>
                      <Text style={styles.mainTagText}>MAIN</Text>
                    </View>
                  ) : null}
                </Pressable>
              ))}
            </View>
          ) : null}

          <SectionLabel>Details</SectionLabel>
          <Card style={{ gap: 0, padding: 0 }}>
            <Row icon="tag-outline" label="Tag" value={id} />
            <Row icon="map-marker-outline" label="Location" value={item.data.location || 'Not set'} muted={!item.data.location} onPress={() => setPicking(true)} />
            <Row icon="shape-outline" label="Category" value={item.data.category_name || item.data.category || '—'} />
            <Row icon="cash" label="Price" value={price ? money(price) : '—'} />
            {item.data.serial_number ? <Row icon="barcode" label="Serial" value={item.data.serial_number} /> : null}
            <View style={styles.pills}>
              {item.data.status ? <Pill label={String(item.data.status).replace(/_/g, ' ').toLowerCase()} /> : null}
              {item.data.sellable_status ? (
                <Pill tone={item.data.sellable_status === 'SELLABLE' ? 'good' : 'warn'} label={String(item.data.sellable_status).replace(/_/g, ' ').toLowerCase()} />
              ) : null}
            </View>
          </Card>
          {item.data.long_desc && item.data.long_desc !== item.data.short_desc ? (
            <Card>
              <Text style={[type.body, { color: colors.inkSoft }]}>{item.data.long_desc}</Text>
            </Card>
          ) : null}
          <Text style={[type.small, { color: colors.muted, textAlign: 'center' }]}>To change the main photo or remove one, open the item on the POS website.</Text>
        </>
      ) : null}

      <LocationPicker visible={picking} current={item.data?.location} onPick={move} onClose={() => setPicking(false)} />

      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <Pressable style={styles.viewer} onPress={() => setViewer(null)} accessibilityLabel="Close photo">
          {viewer ? <Image source={{ uri: imageUrl(viewer) }} style={{ width: '100%', height: '80%' }} contentFit="contain" /> : null}
          <Text style={[type.small, { color: colors.white }]}>Tap anywhere to close</Text>
        </Pressable>
      </Modal>
    </Screen>
  );
}

function Row({ icon, label, value, muted, onPress }: { icon: any; label: string; value: string; muted?: boolean; onPress?: () => void }) {
  const body = (
    <View style={styles.row}>
      <Icon name={icon} size={20} color={colors.muted} />
      <Text style={[type.small, { color: colors.muted, width: 84 }]}>{label}</Text>
      <Text style={[type.bodyStrong, { flex: 1, color: muted ? colors.muted : colors.ink }]} numberOfLines={2}>
        {value}
      </Text>
      {onPress ? <Text style={[type.small, { color: colors.actionDark }]}>Change</Text> : null}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => pressed && { backgroundColor: colors.sunken }}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

const styles = StyleSheet.create({
  hero: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.xl, backgroundColor: colors.sunken },
  count: { position: 'absolute', right: space.md, bottom: space.md, flexDirection: 'row', gap: 4, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridImg: { width: '100%', aspectRatio: 1, borderRadius: radius.md, backgroundColor: colors.sunken },
  mainTag: { position: 'absolute', left: 6, top: 6, backgroundColor: colors.lime, borderRadius: 4, paddingHorizontal: 5 },
  mainTagText: { fontWeight: '800', fontSize: 9, color: colors.pine },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  pills: { flexDirection: 'row', gap: 6, padding: space.lg, flexWrap: 'wrap' },
  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.lg },
});
