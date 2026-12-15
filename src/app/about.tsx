import Constants from 'expo-constants';
import { Text, View } from 'react-native';
import { Card, Icon, Screen, SectionLabel, type IconName } from '@/components/ui';
import { POS_URL } from '@/lib/pos';
import { colors, space, type } from '@/theme';

const TIPS: [IconName, string, string][] = [
  ['white-balance-sunny', 'Light first', 'Shoot near a window or under the bright case lights. Turn the flash off for shiny jewellery.'],
  ['square-outline', 'Plain background', 'A white or grey card behind the item makes it pop on the website.'],
  ['rotate-3d-variant', 'Every side', 'Front, back, sides, then any stamps, hallmarks, serial numbers and damage.'],
  ['star-outline', 'Best photo first', 'The first photo on an item with none becomes its main photo everywhere.'],
];

export default function About() {
  return (
    <Screen title="About & tips">
      <SectionLabel>Great item photos</SectionLabel>
      <View style={{ gap: 10 }}>
        {TIPS.map(([icon, title, text]) => (
          <Card key={title} style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.actionSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={icon} color={colors.actionDark} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.bodyStrong}>{title}</Text>
              <Text style={[type.small, { color: colors.inkSoft }]}>{text}</Text>
            </View>
          </Card>
        ))}
      </View>

      <SectionLabel>This app</SectionLabel>
      <Card style={{ gap: 6 }}>
        <Text style={type.bodyStrong}>Evergreen Staff {Constants.expoConfig?.version ?? ''}</Text>
        <Text style={[type.small, { color: colors.inkSoft }]}>
          Works with the POS website: you sign in with your POS login, and every photo and move is saved in the POS under your name, in your store.
        </Text>
        <Text style={[type.small, { color: colors.muted }]}>Connected to {POS_URL}</Text>
      </Card>
    </Screen>
  );
}
