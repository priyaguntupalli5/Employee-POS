import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Icon, SectionLabel, tap, type IconName } from '@/components/ui';
import { recentItems, timeAgo, todayTotals, useActivity } from '@/lib/activity';
import { displayName, useAuth } from '@/lib/auth';
import { useCurrentStore, useNeedsPhotos } from '@/lib/items';
import { colors, fonts, maxWidth, radius, shadow, space, type, useLayout } from '@/theme';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

type Tile = { key: string; label: string; hint: string; icon: IconName; tint: string; bg: string; onPress: () => void; badge?: number };

export default function Home() {
  const insets = useSafeAreaInsets();
  const { employee } = useAuth();
  const store = useCurrentStore();
  const todo = useNeedsPhotos();
  const activity = useActivity();
  const totals = todayTotals(activity);
  const recent = recentItems(activity, 4);
  const { tileColumns, wide } = useLayout();

  const tiles: Tile[] = [
    { key: 'find', label: 'Find item', hint: 'Search by name, tag or serial', icon: 'magnify', tint: colors.blue, bg: colors.blueSoft, onPress: () => router.navigate({ pathname: '/scan', params: { focus: 'search' } }) },
    { key: 'todo', label: 'To shoot', hint: 'Items with no photos yet', icon: 'camera-outline', tint: colors.amber, bg: colors.amberSoft, onPress: () => router.navigate('/todo'), badge: todo.data?.length },
    { key: 'move', label: 'Move items', hint: 'Scan a case into a new spot', icon: 'dolly', tint: colors.actionDark, bg: colors.actionSoft, onPress: () => router.navigate('/move') },
    { key: 'quotes', label: 'Quote photos', hint: 'Buy, loan and quote items', icon: 'clipboard-text-outline', tint: colors.violet, bg: colors.violetSoft, onPress: () => router.push('/quotes') },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: space.xxxl }}>
      {/* Store header */}
      <View style={[styles.header, { paddingTop: (wide ? space.xxl : insets.top + space.lg) }]}>
        <View style={styles.column}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.hello}>
                {greeting()}, {displayName(employee)}
              </Text>
              <Pressable onPress={() => router.push('/stores')} accessibilityRole="button" accessibilityLabel="Change store" style={styles.storeChip}>
                <Icon name="storefront-outline" size={16} color={colors.lime} />
                <Text style={styles.storeName} numberOfLines={1}>
                  {store.data?.store_name ?? 'Loading store…'}
                </Text>
                <Icon name="chevron-down" size={16} color={colors.lime} />
              </Pressable>
            </View>
          </View>

          {/* Today at a glance */}
          <View style={styles.stats}>
            <Stat value={totals.photos} label="photos today" icon="camera-outline" />
            <View style={styles.statDivider} />
            <Stat value={totals.moved} label="items moved" icon="dolly" />
            <View style={styles.statDivider} />
            <Stat value={todo.data?.length ?? '–'} label="need photos" icon="camera-off-outline" warn={!!todo.data?.length} />
          </View>
        </View>
      </View>

      <View style={[styles.column, { paddingHorizontal: space.lg, gap: space.lg, marginTop: -space.xxl }]}>
        {/* The main job, one tap away */}
        <Pressable
          onPress={() => {
            tap();
            router.navigate({ pathname: '/scan', params: { then: 'photo' } });
          }}
          accessibilityRole="button"
          accessibilityLabel="Photograph an item. Scan its tag, then take photos."
          style={({ pressed }) => [styles.hero, pressed && { transform: [{ scale: 0.99 }], opacity: 0.95 }]}
        >
          <View style={styles.heroIcon}>
            <Icon name="camera-plus" size={34} color={colors.pine} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Photograph an item</Text>
            <Text style={styles.heroText}>Scan the tag and shoot. Photos go straight into the POS.</Text>
          </View>
          <Icon name="arrow-right" size={26} color={colors.white} />
        </Pressable>

        <View style={styles.grid}>
          {tiles.map((t) => (
            <Pressable
              key={t.key}
              onPress={() => {
                tap();
                t.onPress();
              }}
              accessibilityRole="button"
              accessibilityLabel={`${t.label}. ${t.hint}${t.badge ? `. ${t.badge} waiting` : ''}`}
              style={({ pressed }) => [styles.tile, { width: `${100 / tileColumns}%` as any }, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
            >
              <View style={styles.tileInner}>
                <View style={[styles.tileIcon, { backgroundColor: t.bg }]}>
                  <Icon name={t.icon} size={28} color={t.tint} />
                  {t.badge ? (
                    <View style={styles.tileBadge}>
                      <Text style={styles.tileBadgeText}>{t.badge > 99 ? '99+' : t.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={type.heading}>{t.label}</Text>
                <Text style={[type.small, { color: colors.muted }]} numberOfLines={2}>
                  {t.hint}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>

        {recent.length ? (
          <>
            <SectionLabel>Pick up where you left off</SectionLabel>
            <Card style={{ padding: 0 }}>
              {recent.map((a, i) => (
                <Pressable
                  key={a.itemId}
                  onPress={() => router.push({ pathname: '/item/[kind]/[id]', params: { kind: a.itemKind!, id: a.itemId! } })}
                  style={({ pressed }) => [styles.recent, i > 0 && styles.recentBorder, pressed && { backgroundColor: colors.sunken }]}
                  accessibilityRole="button"
                >
                  <View style={[styles.recentIcon, { backgroundColor: a.kind === 'photos' ? colors.actionSoft : colors.blueSoft }]}>
                    <Icon name={a.kind === 'photos' ? 'camera-outline' : 'dolly'} size={18} color={a.kind === 'photos' ? colors.actionDark : colors.blue} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={type.bodyStrong} numberOfLines={1}>
                      {a.title ?? a.itemId}
                    </Text>
                    <Text style={[type.small, { color: colors.muted }]} numberOfLines={1}>
                      {a.itemId} · {a.kind === 'photos' ? `${a.count} photo${a.count === 1 ? '' : 's'} added` : `moved to ${a.to}`} · {timeAgo(a.at)}
                    </Text>
                  </View>
                  <Icon name="chevron-right" color={colors.muted} />
                </Pressable>
              ))}
            </Card>
          </>
        ) : (
          <Card style={styles.tip}>
            <Icon name="lightbulb-on-outline" size={22} color={colors.amber} />
            <Text style={[type.small, { color: colors.inkSoft, flex: 1 }]}>
              Tip: good light and a plain background sell items faster. Take the front, back, any marks or stamps, and the serial number.
            </Text>
          </Card>
        )}
      </View>
    </ScrollView>
  );
}

function Stat({ value, label, icon, warn }: { value: number | string; label: string; icon: IconName; warn?: boolean }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }} accessible accessibilityLabel={`${value} ${label}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name={icon} size={16} color={warn ? '#FFC96B' : '#9FB8AC'} />
        <Text style={{ fontFamily: fonts.extrabold, fontSize: 22, color: colors.white }}>{value}</Text>
      </View>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: '#9FB8AC' }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: maxWidth + 200, alignSelf: 'center' },
  header: { backgroundColor: colors.pine, paddingHorizontal: space.lg, paddingBottom: space.xxl + space.xl, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl },
  hello: { fontFamily: fonts.extrabold, fontSize: 24, color: colors.white, letterSpacing: -0.4 },
  storeChip: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 6, paddingVertical: 4, maxWidth: '100%' },
  storeName: { fontFamily: fonts.bold, fontSize: 13, color: colors.lime, letterSpacing: 0.6, textTransform: 'uppercase', flexShrink: 1 },
  stats: { flexDirection: 'row', alignItems: 'center', marginTop: space.xl, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: radius.lg, paddingVertical: space.md },
  statDivider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.18)' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.lg, backgroundColor: colors.action, borderRadius: radius.xl, padding: space.xl, ...shadow },
  heroIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.white },
  heroText: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: '#E3FBEF', marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.sm / 2 },
  tile: { padding: space.sm / 2 },
  tileInner: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: 6, minHeight: 140, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, ...shadow },
  tileIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  tileBadge: { position: 'absolute', top: -6, right: -8, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 5, backgroundColor: colors.amber, borderWidth: 2, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  tileBadgeText: { fontFamily: fonts.extrabold, fontSize: 11, color: colors.white },
  recent: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  recentBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  recentIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tip: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start', backgroundColor: colors.amberSoft, borderColor: colors.amberSoft },
});
