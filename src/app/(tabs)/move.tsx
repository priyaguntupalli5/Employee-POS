import { useIsFocused } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { LocationPicker } from '@/components/location-picker';
import { Scanner } from '@/components/scanner';
import { Button, Card, Icon, IconButton, Notice, Screen, SectionLabel, Thumb, tap } from '@/components/ui';
import { recordActivity } from '@/lib/activity';
import { useAuth } from '@/lib/auth';
import { findByCode, moveItem, titleOf, type Item } from '@/lib/items';
import { pos } from '@/lib/pos';
import { colors, fonts, radius, space, type } from '@/theme';

type Line = { item: Item; state: 'ready' | 'moving' | 'done' | 'failed'; error?: string };

/** Bulk move: pick where the items are going, scan them one after another, then move them all at once. */
export default function Move() {
  const focused = useIsFocused();
  const { employee } = useAuth();
  const qc = useQueryClient();
  const [to, setTo] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [looking, setLooking] = useState(false);
  const [message, setMessage] = useState<{ tone: 'good' | 'bad' | 'warn'; text: string } | null>(null);
  const [running, setRunning] = useState(false);

  const ready = lines.filter((l) => l.state === 'ready' || l.state === 'failed');
  const done = lines.filter((l) => l.state === 'done').length;
  const finished = done > 0 && !ready.length;

  const onCode = async (code: string) => {
    setLooking(true);
    setMessage(null);
    try {
      const found = await findByCode(code);
      if (!found) return setMessage({ tone: 'warn', text: `No item has the code ${code}.` });
      if (lines.some((l) => l.item.item_id === found.item_id && l.state !== 'done'))
        return setMessage({ tone: 'warn', text: `${found.item_id} is already in the list.` });
      setLines((all) => [{ item: found, state: 'ready' }, ...all.filter((l) => l.item.item_id !== found.item_id)]);
      setMessage({ tone: 'good', text: `Added ${titleOf(found)}` });
    } catch (e) {
      setMessage({ tone: 'bad', text: (e as Error).message });
    } finally {
      setLooking(false);
    }
  };

  const moveAll = async () => {
    if (!to || !employee) return;
    setRunning(true);
    setMessage(null);
    let moved = 0;
    for (const line of lines) {
      if (line.state === 'done') continue;
      setLines((all) => all.map((l) => (l.item.item_id === line.item.item_id ? { ...l, state: 'moving', error: undefined } : l)));
      try {
        // Read the item's current spot so its history says where it came from.
        const full = await pos<Item>(`/${line.item._type}/${encodeURIComponent(line.item.item_id)}`).catch(() => line.item);
        await moveItem({ ...line.item, location: full.location }, to, employee.id);
        moved++;
        setLines((all) => all.map((l) => (l.item.item_id === line.item.item_id ? { ...l, state: 'done' } : l)));
        qc.invalidateQueries({ queryKey: ['item', line.item._type, line.item.item_id] });
      } catch (e) {
        setLines((all) => all.map((l) => (l.item.item_id === line.item.item_id ? { ...l, state: 'failed', error: (e as Error).message } : l)));
      }
    }
    if (moved) recordActivity({ kind: 'move', count: moved, to });
    setRunning(false);
    setMessage(moved ? { tone: 'good', text: `Moved ${moved} item${moved === 1 ? '' : 's'} to ${to}.` } : { tone: 'bad', text: 'Nothing was moved. See the reasons below.' });
  };

  const reset = () => {
    setLines([]);
    setMessage(null);
  };

  return (
    <Screen
      title="Move items"
      subtitle="Scan a case of items into a new spot"
      back={false}
      right={lines.length ? <IconButton icon="broom" label="Clear list" onPress={reset} /> : undefined}
      footer={
        lines.length ? (
          ready.length ? (
            <Button
              label={to ? `Move ${ready.length} item${ready.length === 1 ? '' : 's'} to ${to}` : 'Choose where they go first'}
              icon="dolly"
              size="lg"
              onPress={to ? moveAll : () => setPicking(true)}
              loading={running}
              variant={to ? 'primary' : 'dark'}
            />
          ) : (
            <Button label="Start a new move" icon="restart" size="lg" variant="dark" onPress={reset} />
          )
        ) : undefined
      }
    >
      {/* Step 1: destination */}
      <Pressable
        onPress={() => {
          tap();
          setPicking(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={to ? `Moving to ${to}. Change` : 'Choose where the items are going'}
        style={({ pressed }) => [styles.dest, !to && styles.destEmpty, pressed && { opacity: 0.9 }]}
      >
        <View style={[styles.step, to && { backgroundColor: colors.lime }]}>
          <Text style={[styles.stepText, to && { color: colors.pine }]}>1</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[type.label, { color: to ? '#9FB8AC' : colors.muted }]}>Moving to</Text>
          <Text style={[styles.destName, !to && { color: colors.ink }]} numberOfLines={1}>
            {to ?? 'Choose a case or shelf'}
          </Text>
        </View>
        <Text style={{ fontFamily: fonts.bold, color: to ? colors.lime : colors.actionDark }}>{to ? 'Change' : 'Choose'}</Text>
      </Pressable>

      {/* Step 2: scan */}
      <SectionLabel right={<Text style={[type.small, { color: colors.muted }]}>{lines.length ? `${lines.length} in list` : ''}</Text>}>{finished ? 'Moved' : '2 · Scan each item'}</SectionLabel>
      {finished ? (
        <Notice tone="good" text={`Done. All ${done} item${done === 1 ? ' is' : 's are'} in ${to} in the POS.`} />
      ) : focused ? (
        <Scanner onCode={onCode} busy={looking} continuous height={220} hint="Scan tags one after another" />
      ) : (
        <View style={{ height: 220 }} />
      )}
      {message && !finished ? <Notice tone={message.tone} text={message.text} /> : null}

      {/* The basket */}
      {lines.length ? (
        <Card style={{ padding: 0 }}>
          {lines.map((l, i) => (
            <View key={l.item.item_id} style={[styles.line, i > 0 && styles.lineBorder]}>
              <Thumb item={l.item} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={type.bodyStrong} numberOfLines={1}>
                  {titleOf(l.item)}
                </Text>
                <Text style={[type.small, { color: l.state === 'failed' ? colors.red : colors.muted }]} numberOfLines={2}>
                  {l.state === 'failed' ? l.error : l.state === 'done' ? `${l.item.item_id} · moved` : l.item.item_id}
                </Text>
              </View>
              {l.state === 'moving' ? (
                <ActivityIndicator color={colors.action} />
              ) : l.state === 'done' ? (
                <Icon name="check-circle" color={colors.action} size={26} />
              ) : (
                <IconButton icon="close" label={`Remove ${l.item.item_id}`} size={36} onPress={() => setLines((all) => all.filter((x) => x.item.item_id !== l.item.item_id))} />
              )}
            </View>
          ))}
        </Card>
      ) : (
        <Text style={[type.small, { color: colors.muted, textAlign: 'center' }]}>Scanned items line up here. Nothing moves until you press Move.</Text>
      )}

      <LocationPicker
        visible={picking}
        current={to}
        onPick={(l) => {
          setTo(l);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  dest: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.pine, borderRadius: radius.lg, padding: space.lg },
  destEmpty: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.action, borderStyle: 'dashed' },
  destName: { fontFamily: fonts.extrabold, fontSize: 19, color: colors.white },
  step: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.actionSoft, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontFamily: fonts.extrabold, color: colors.actionDark, fontSize: 15 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  lineBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
});
