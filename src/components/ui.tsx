import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { imageUrl } from '@/lib/pos';
import { imagesOf, kindLabel, titleOf, type Item } from '@/lib/items';
import { colors, fonts, maxWidth, radius, shadow, space, type, useLayout } from '@/theme';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Icon({ name, size = 22, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

// ---------- Page layout ----------

/** A page with the app bar on top. Content is centred and capped in width on big screens. */
export function Screen({
  title,
  subtitle,
  back = true,
  right,
  children,
  scroll = true,
  footer,
  padded = true,
}: {
  title?: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
  padded?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { wide } = useLayout();
  const body = <View style={[styles.column, padded && styles.padded]}>{children}</View>;
  return (
    <View style={styles.page}>
      {title !== undefined && (
        <View style={[styles.appBar, { paddingTop: insets.top + space.sm }]}>
          <View style={styles.appBarInner}>
            {back && !wide ? (
              <IconButton icon="arrow-left" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
            ) : back && wide && router.canGoBack() ? (
              <IconButton icon="arrow-left" label="Back" onPress={() => router.back()} />
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={styles.appBarTitle} numberOfLines={1} accessibilityRole="header">
                {title}
              </Text>
              {subtitle ? (
                <Text style={styles.appBarSubtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {right}
          </View>
        </View>
      )}
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + (footer ? 110 : 32) }}
          keyboardShouldPersistTaps="handled"
        >
          {body}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{body}</View>
      )}
      {footer ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>
          <View style={styles.footerInner}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  color = colors.ink,
  bg = colors.sunken,
  size = 44,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  bg?: string;
  size?: number;
}) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' },
        pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] },
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} color={color} />
    </Pressable>
  );
}

// ---------- Buttons ----------

type ButtonProps = {
  label: string;
  onPress?: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';
  size?: 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, icon, variant = 'primary', size = 'md', loading, disabled, style }: ButtonProps) {
  const palette = {
    primary: { bg: colors.action, fg: colors.white, border: colors.action },
    dark: { bg: colors.pine, fg: colors.white, border: colors.pine },
    secondary: { bg: colors.surface, fg: colors.ink, border: colors.line },
    ghost: { bg: 'transparent', fg: colors.actionDark, border: 'transparent' },
    danger: { bg: colors.redSoft, fg: colors.red, border: colors.redSoft },
  }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      onPress={() => {
        if (off) return;
        tap();
        onPress?.();
      }}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      style={({ pressed }) => [
        styles.button,
        size === 'lg' && styles.buttonLg,
        { backgroundColor: palette.bg, borderColor: palette.border },
        off && { opacity: 0.5 },
        pressed && !off && { opacity: 0.85, transform: [{ scale: 0.985 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={size === 'lg' ? 22 : 20} color={palette.fg} /> : null}
          <Text style={[styles.buttonText, size === 'lg' && { fontSize: 17 }, { color: palette.fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

// ---------- Content ----------

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, style, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}
    >
      {children}
    </Pressable>
  );
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.sectionLabel}>
      <Text style={[type.label, { color: colors.muted, flex: 1 }]}>{children}</Text>
      {right}
    </View>
  );
}

export function Pill({ label, tone = 'neutral', icon }: { label: string; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info'; icon?: IconName }) {
  const t = {
    neutral: [colors.sunken, colors.inkSoft],
    good: [colors.actionSoft, colors.actionDark],
    warn: [colors.amberSoft, colors.amber],
    bad: [colors.redSoft, colors.red],
    info: [colors.blueSoft, colors.blue],
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t[0] }]}>
      {icon ? <Icon name={icon} size={13} color={t[1]} /> : null}
      <Text style={[styles.pillText, { color: t[1] }]}>{label}</Text>
    </View>
  );
}

export function Notice({ tone = 'bad', text, action }: { tone?: 'bad' | 'warn' | 'good' | 'info'; text: string; action?: ReactNode }) {
  const t = {
    bad: [colors.redSoft, colors.red, 'alert-circle-outline'],
    warn: [colors.amberSoft, colors.amber, 'alert-outline'],
    good: [colors.actionSoft, colors.actionDark, 'check-circle-outline'],
    info: [colors.blueSoft, colors.blue, 'information-outline'],
  }[tone] as [string, string, IconName];
  return (
    <View style={[styles.notice, { backgroundColor: t[0] }]} accessibilityRole="alert">
      <Icon name={t[2]} size={20} color={t[1]} />
      <Text style={[type.small, { color: t[1], flex: 1 }]}>{text}</Text>
      {action}
    </View>
  );
}

export function Empty({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={34} color={colors.action} />
      </View>
      <Text style={[type.heading, { textAlign: 'center' }]}>{title}</Text>
      {text ? <Text style={[type.body, { color: colors.muted, textAlign: 'center', maxWidth: 340 }]}>{text}</Text> : null}
      {action}
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  return (
    <View style={{ paddingVertical: space.xxxl, alignItems: 'center', gap: space.md }}>
      <ActivityIndicator color={colors.action} size="large" />
      {label ? <Text style={[type.small, { color: colors.muted }]}>{label}</Text> : null}
    </View>
  );
}

export function Field({ label, icon, ...props }: TextInputProps & { label?: string; icon?: IconName }) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={[type.small, { color: colors.inkSoft }]}>{label}</Text> : null}
      <View style={styles.field}>
        {icon ? <Icon name={icon} size={20} color={colors.muted} /> : null}
        <TextInput placeholderTextColor={colors.muted} style={styles.fieldInput} {...props} />
      </View>
    </View>
  );
}

// ---------- Items ----------

/** The item's main photo, or a camera placeholder that tells the employee it still needs one. */
export function Thumb({ item, size = 56 }: { item: Pick<Item, 'images' | '_type'>; size?: number }) {
  const imgs = imagesOf(item);
  const main = imgs.find((i) => i.isPrimary) ?? imgs[0];
  if (main) {
    return (
      <Image
        source={{ uri: imageUrl(main.url) }}
        style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: colors.sunken }}
        contentFit="cover"
        transition={150}
        accessibilityLabel="Item photo"
      />
    );
  }
  return (
    <View
      style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: colors.amberSoft, alignItems: 'center', justifyContent: 'center' }}
      accessibilityLabel="No photo yet"
    >
      <Icon name="camera-plus-outline" size={Math.round(size * 0.42)} color={colors.amber} />
    </View>
  );
}

export function ItemRow({ item, onPress, right, sub }: { item: Item; onPress?: () => void; right?: ReactNode; sub?: string }) {
  const count = imagesOf(item).length;
  return (
    <Card onPress={onPress} style={styles.itemRow}>
      <Thumb item={item} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={type.bodyStrong} numberOfLines={1}>
          {titleOf(item)}
        </Text>
        <Text style={[type.small, { color: colors.muted }]} numberOfLines={1}>
          {item.item_id} · {sub ?? kindLabel(item._type)}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
          {count ? <Pill tone="good" icon="image-multiple-outline" label={`${count} photo${count === 1 ? '' : 's'}`} /> : <Pill tone="warn" icon="camera-off-outline" label="No photos" />}
          {item.status ? <Pill label={String(item.status).replace(/_/g, ' ').toLowerCase()} /> : null}
        </View>
      </View>
      {right ?? (onPress ? <Icon name="chevron-right" color={colors.muted} /> : null)}
    </Card>
  );
}

export function goToItem(item: Pick<Item, '_type' | 'item_id'>) {
  router.push({ pathname: '/item/[kind]/[id]', params: { kind: item._type, id: item.item_id } });
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  column: { width: '100%', maxWidth, alignSelf: 'center' },
  padded: { padding: space.lg, gap: space.lg },
  appBar: { backgroundColor: colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, paddingBottom: space.md },
  appBarInner: { width: '100%', maxWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg },
  appBarTitle: { ...type.title },
  appBarSubtitle: { ...type.small, color: colors.muted },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: space.md, paddingHorizontal: space.lg },
  footerInner: { width: '100%', maxWidth: maxWidth - space.lg * 2, alignSelf: 'center', gap: space.sm },
  button: { minHeight: 50, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  buttonLg: { minHeight: 58, borderRadius: radius.lg },
  buttonText: { fontFamily: fonts.bold, fontSize: 15 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, ...shadow },
  sectionLabel: { flexDirection: 'row', alignItems: 'center', marginTop: space.sm },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start' },
  pillText: { fontFamily: fonts.bold, fontSize: 11, textTransform: 'capitalize' },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md },
  empty: { alignItems: 'center', gap: space.md, paddingVertical: space.xxxl, paddingHorizontal: space.lg },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.actionSoft, alignItems: 'center', justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: space.md, minHeight: 52 },
  fieldInput: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.ink, paddingVertical: 12, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
});
