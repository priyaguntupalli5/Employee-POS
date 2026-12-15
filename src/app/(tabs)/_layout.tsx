import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, tap, type IconName } from '@/components/ui';
import { displayName, useAuth } from '@/lib/auth';
import { useCurrentStore, useNeedsPhotos } from '@/lib/items';
import { colors, fonts, radius, space, useLayout } from '@/theme';

const TABS: Record<string, { label: string; icon: IconName; active: IconName }> = {
  index: { label: 'Home', icon: 'home-outline', active: 'home' },
  todo: { label: 'To shoot', icon: 'camera-outline', active: 'camera' },
  scan: { label: 'Scan', icon: 'barcode-scan', active: 'barcode-scan' },
  move: { label: 'Move', icon: 'dolly', active: 'dolly' },
  menu: { label: 'More', icon: 'dots-grid', active: 'dots-grid' },
};

function TabBar(props: BottomTabBarProps) {
  const { wide } = useLayout();
  return wide ? <SideBar {...props} /> : <BottomBar {...props} />;
}

function useBadge(route: string) {
  const todo = useNeedsPhotos();
  if (route !== 'todo') return 0;
  return todo.data?.length ?? 0;
}

/** Phones: four tabs with a big raised Scan button in the middle, where the thumb rests. */
function BottomBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const todoCount = useBadge('todo');
  return (
    <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, space.sm) }]}>
      {state.routes.map((route, i) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === i;
        const go = () => {
          tap();
          if (!focused) navigateToTab(route.key);
        };
        if (route.name === 'scan') {
          return (
            <Pressable key={route.key} onPress={go} accessibilityRole="tab" accessibilityLabel="Scan" accessibilityState={{ selected: focused }} style={styles.fabSlot}>
              {({ pressed }) => (
                <>
                  <View style={[styles.fab, pressed && { transform: [{ scale: 0.94 }] }]}>
                    <Icon name="barcode-scan" size={30} color={colors.pine} />
                  </View>
                  <Text style={[styles.label, { color: focused ? colors.pine : colors.muted }]}>Scan</Text>
                </>
              )}
            </Pressable>
          );
        }
        const badge = route.name === 'todo' ? todoCount : 0;
        return (
          <Pressable key={route.key} onPress={go} accessibilityRole="tab" accessibilityLabel={badge ? `${tab.label}, ${badge} items` : tab.label} accessibilityState={{ selected: focused }} style={styles.tab}>
            <View style={[styles.iconWrap, focused && styles.iconWrapOn]}>
              <Icon name={focused ? tab.active : tab.icon} size={24} color={focused ? colors.pine : colors.muted} />
              {badge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, { color: focused ? colors.pine : colors.muted }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Tablets in landscape and laptops: a dark side menu with the store and the employee. */
function SideBar({ state, navigateToTab }: BottomTabBarProps) {
  const { employee } = useAuth();
  const store = useCurrentStore();
  const todoCount = useBadge('todo');
  const order = ['index', 'scan', 'todo', 'move', 'menu'];
  const routes = [...state.routes].sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  return (
    <View style={styles.side}>
      <View style={styles.sideBrand}>
        <View style={styles.sideLogo}>
          <Icon name="camera-iris" size={22} color={colors.pine} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sideTitle}>Evergreen Staff</Text>
          <Text style={styles.sideStore} numberOfLines={1}>
            {store.data?.store_name ?? ' '}
          </Text>
        </View>
      </View>
      {routes.map((route) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.routes[state.index]?.key === route.key;
        const badge = route.name === 'todo' ? todoCount : 0;
        return (
          <Pressable
            key={route.key}
            onPress={() => !focused && navigateToTab(route.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            style={({ pressed, hovered }: any) => [styles.sideItem, focused && styles.sideItemOn, (pressed || hovered) && !focused && { backgroundColor: 'rgba(255,255,255,0.06)' }]}
          >
            <Icon name={focused ? tab.active : tab.icon} size={22} color={focused ? colors.pine : '#CFE0D7'} />
            <Text style={[styles.sideLabel, focused && { color: colors.pine }]}>{route.name === 'menu' ? 'More' : tab.label}</Text>
            {badge ? (
              <View style={[styles.badge, styles.sideBadge]}>
                <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
      <View style={{ flex: 1 }} />
      <View style={styles.sideUser}>
        <View style={styles.avatar}>
          <Text style={{ fontFamily: fonts.extrabold, color: colors.pine }}>{displayName(employee).slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.sideLabel} numberOfLines={1}>
            {displayName(employee)}
          </Text>
          <Text style={[styles.sideStore, { textTransform: 'capitalize' }]}>{employee?.role ?? ''}</Text>
        </View>
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { wide } = useLayout();
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, tabBarPosition: wide ? 'left' : 'bottom' }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="todo" />
      <Tabs.Screen name="scan" />
      <Tabs.Screen name="move" />
      <Tabs.Screen name="menu" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bottom: { flexDirection: 'row', backgroundColor: colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 2 },
  iconWrap: { width: 52, height: 30, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  iconWrapOn: { backgroundColor: colors.actionSoft },
  label: { fontFamily: fonts.bold, fontSize: 11 },
  fabSlot: { flex: 1, alignItems: 'center', gap: 2 },
  fab: { width: 62, height: 62, borderRadius: 31, marginTop: -26, backgroundColor: colors.lime, borderWidth: 4, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center', shadowColor: colors.pine, shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  badge: { position: 'absolute', top: -4, right: 2, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 10, color: colors.white },
  side: { width: 248, backgroundColor: colors.pine, paddingVertical: space.xl, paddingHorizontal: space.md, gap: 4 },
  sideBrand: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.sm, marginBottom: space.xl },
  sideLogo: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  sideTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.white },
  sideStore: { fontFamily: fonts.semibold, fontSize: 12, color: '#9FB8AC' },
  sideItem: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: 12, borderRadius: radius.md },
  sideItemOn: { backgroundColor: colors.lime },
  sideLabel: { fontFamily: fonts.bold, fontSize: 15, color: colors.white, flex: 1 },
  sideBadge: { position: 'relative', top: 0, right: 0 },
  sideUser: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.15)', paddingTop: space.lg },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
});
