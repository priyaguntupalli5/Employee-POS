import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/theme';
import { Icon, tap, type IconName } from './ui';

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  dark,
}: {
  value: T;
  options: { value: T; label: string; icon?: IconName }[];
  onChange: (v: T) => void;
  dark?: boolean;
}) {
  return (
    <View style={[styles.wrap, dark && { backgroundColor: 'rgba(255,255,255,0.1)' }]} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        const fg = on ? colors.pine : dark ? '#CFE0D7' : colors.inkSoft;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              tap();
              onChange(o.value);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.option, on && (dark ? { backgroundColor: colors.lime } : styles.on)]}
          >
            {o.icon ? <Icon name={o.icon} size={18} color={fg} /> : null}
            <Text style={[styles.text, { color: fg }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', backgroundColor: colors.sunken, borderRadius: radius.md, padding: 4, gap: 4 },
  option: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: radius.sm },
  on: { backgroundColor: colors.surface, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  text: { fontFamily: fonts.bold, fontSize: 14 },
});
