import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, IconButton, tap } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { imagesOf, titleOf, useAddPhotos, useItem, useNeedsPhotos, type ItemKind, type Shot } from '@/lib/items';
import { pickFromLibrary, prepare } from '@/lib/photos';
import { colors, fonts, radius, space, type } from '@/theme';

/** The POS takes up to 10 photos in one upload. */
const MAX = 10;

/** Gentle prompts for a complete set of photos; they move along as photos are taken. */
const GUIDE = ['Front', 'Back', 'Side', 'Marks & stamps', 'Serial / model', 'Any damage'];

export default function Capture() {
  const { kind, id, from } = useLocalSearchParams<{ kind: ItemKind; id: string; from?: string }>();
  const insets = useSafeAreaInsets();
  const { employee } = useAuth();
  const item = useItem(kind, id);
  const todo = useNeedsPhotos();
  const upload = useAddPhotos(kind, id, employee?.id);
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [flash, setFlash] = useState<'off' | 'on' | 'auto'>('auto');
  const [taking, setTaking] = useState(false);
  const [flashFx, setFlashFx] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const [error, setError] = useState('');

  const existing = imagesOf(item.data).length;
  const room = MAX - shots.length;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const shoot = async () => {
    if (!camera.current || taking || room <= 0) return;
    setTaking(true);
    tap();
    setFlashFx(true);
    setTimeout(() => setFlashFx(false), 120);
    try {
      const pic = await camera.current.takePictureAsync({ quality: 0.9, skipProcessing: Platform.OS === 'android' });
      if (pic?.uri) setShots((s) => [...s, { uri: pic.uri, width: pic.width, height: pic.height }]);
    } catch (e) {
      setError('The camera did not take that photo. Try again.');
    } finally {
      setTaking(false);
    }
  };

  const addFromLibrary = async () => {
    const picked = await pickFromLibrary(room);
    if (picked.length) setShots((s) => [...s, ...picked].slice(0, MAX));
  };

  const save = async () => {
    if (!shots.length) return;
    setError('');
    try {
      const ready = await Promise.all(shots.map(prepare));
      await upload.mutateAsync({ shots: ready, before: existing });
      setSaved(shots.length);
      setShots([]);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  // Next item on the "To shoot" list, so a whole case can be done without going back each time.
  const nextTodo = todo.data?.find((i) => i.item_id !== id);

  if (saved !== null) {
    return (
      <View style={[styles.done, { paddingTop: insets.top + space.xxxl, paddingBottom: insets.bottom + space.xl }]}>
        <View style={styles.doneIcon}>
          <Icon name="check-bold" size={44} color={colors.pine} />
        </View>
        <Text style={styles.doneTitle}>
          {saved} photo{saved === 1 ? '' : 's'} saved
        </Text>
        <Text style={styles.doneText}>
          {titleOf(item.data)} · {id}
          {'\n'}They are on the item in the POS now.
        </Text>
        <View style={{ width: '100%', maxWidth: 420, gap: space.md, marginTop: space.xl }}>
          {from === 'todo' && nextTodo ? (
            <Button
              label={`Next: ${titleOf(nextTodo)}`}
              icon="camera-plus"
              size="lg"
              onPress={() => router.replace({ pathname: '/capture/[kind]/[id]', params: { kind: nextTodo._type, id: nextTodo.item_id, from: 'todo' } })}
            />
          ) : (
            <Button label="Scan the next item" icon="barcode-scan" size="lg" onPress={() => router.dismissTo({ pathname: '/scan', params: { then: 'photo' } })} />
          )}
          <Button label="Add more to this item" icon="camera-outline" variant="secondary" onPress={() => setSaved(null)} />
          <Button label="View item" variant="ghost" onPress={() => router.replace({ pathname: '/item/[kind]/[id]', params: { kind, id } })} style={{ borderColor: 'transparent' }} />
        </View>
      </View>
    );
  }

  const guide = GUIDE[Math.min(shots.length + existing, GUIDE.length - 1)];

  return (
    <View style={styles.page}>
      {/* Camera */}
      <View style={StyleSheet.absoluteFill}>
        {permission?.granted ? (
          <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" flash={flash} animateShutter={false} />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.ask]}>
            <Icon name="camera-outline" size={48} color={colors.lime} />
            <Text style={[type.title, { color: colors.white, textAlign: 'center' }]}>Allow the camera</Text>
            <Text style={[type.body, { color: '#C7D3CD', textAlign: 'center', maxWidth: 320 }]}>
              {permission && !permission.canAskAgain
                ? 'Camera access is off for this app. Turn it on in Settings, or add photos you already took.'
                : 'Photos go straight onto the item in the POS.'}
            </Text>
            {permission?.canAskAgain !== false ? <Button label="Allow camera" icon="camera" onPress={requestPermission} /> : null}
            <Button label="Choose from photos" icon="image-multiple-outline" variant="secondary" onPress={addFromLibrary} />
          </View>
        )}
        {flashFx ? <View style={[StyleSheet.absoluteFill, { backgroundColor: 'white', opacity: 0.7 }]} /> : null}
      </View>

      {/* Top bar: what we're shooting */}
      <View style={[styles.top, { paddingTop: insets.top + space.sm }]}>
        <IconButton icon="close" label="Close camera" onPress={close} bg="rgba(0,0,0,0.5)" color={colors.white} />
        <View style={styles.itemChip}>
          <Text style={styles.itemTitle} numberOfLines={1}>
            {item.data ? titleOf(item.data) : 'Loading item…'}
          </Text>
          <Text style={styles.itemSub} numberOfLines={1}>
            {id} · {existing} photo{existing === 1 ? '' : 's'} on file
          </Text>
        </View>
        {Platform.OS !== 'web' ? (
          <IconButton
            icon={flash === 'on' ? 'flash' : flash === 'off' ? 'flash-off' : 'flash-auto'}
            label={`Flash ${flash}`}
            onPress={() => setFlash(flash === 'auto' ? 'on' : flash === 'on' ? 'off' : 'auto')}
            bg="rgba(0,0,0,0.5)"
            color={colors.white}
          />
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>

      {/* Framing guide */}
      {permission?.granted ? (
        <View pointerEvents="none" style={styles.guideWrap}>
          <View style={styles.guideFrame} />
          <View style={styles.guideChip}>
            <Icon name="lightbulb-on-outline" size={16} color={colors.pine} />
            <Text style={styles.guideText}>{room > 0 ? `Next shot: ${guide}` : 'That is 10 photos. Save them to add more.'}</Text>
          </View>
        </View>
      ) : null}

      {/* Bottom: tray + shutter */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + space.lg }]}>
        {error ? (
          <View style={styles.error} accessibilityRole="alert">
            <Icon name="alert-circle-outline" size={18} color={colors.white} />
            <Text style={[type.small, { color: colors.white, flex: 1 }]}>{error}</Text>
          </View>
        ) : null}
        {shots.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tray}>
            {shots.map((s, i) => (
              <View key={s.uri + i}>
                <Image source={{ uri: s.uri }} style={styles.thumb} contentFit="cover" />
                {i === 0 && existing === 0 ? (
                  <View style={styles.mainTag}>
                    <Text style={styles.mainTagText}>MAIN</Text>
                  </View>
                ) : null}
                <Pressable onPress={() => setShots((all) => all.filter((_, j) => j !== i))} style={styles.remove} accessibilityRole="button" accessibilityLabel={`Remove photo ${i + 1}`} hitSlop={8}>
                  <Icon name="close" size={14} color={colors.white} />
                </Pressable>
              </View>
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.controls}>
          <Pressable onPress={addFromLibrary} style={styles.side} accessibilityRole="button" accessibilityLabel="Add from photo library" disabled={room <= 0}>
            <Icon name="image-multiple-outline" size={26} color={colors.white} />
            <Text style={styles.sideText}>Library</Text>
          </Pressable>

          <Pressable onPress={shoot} disabled={!permission?.granted || room <= 0} accessibilityRole="button" accessibilityLabel="Take photo" style={({ pressed }) => [styles.shutter, (!permission?.granted || room <= 0) && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.93 }] }]}>
            <View style={styles.shutterInner}>{taking ? <ActivityIndicator color={colors.pine} /> : null}</View>
          </Pressable>

          <Pressable onPress={save} disabled={!shots.length || upload.isPending} style={[styles.side, styles.save, !shots.length && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel={`Save ${shots.length} photos to the POS`}>
            {upload.isPending ? <ActivityIndicator color={colors.pine} /> : <Icon name="cloud-upload" size={24} color={colors.pine} />}
            <Text style={[styles.sideText, { color: colors.pine }]}>{upload.isPending ? 'Saving' : `Save ${shots.length || ''}`.trim()}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#000' },
  ask: { alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.xl, backgroundColor: colors.pineDeep },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg },
  itemChip: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: 6 },
  itemTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  itemSub: { fontFamily: fonts.semibold, fontSize: 12, color: '#C7D3CD' },
  guideWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: space.md, paddingBottom: 160 },
  guideFrame: { width: '78%', maxWidth: 440, aspectRatio: 1, borderRadius: radius.xl, borderWidth: 2, borderColor: 'rgba(201,242,107,0.85)', borderStyle: 'dashed' },
  guideChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.lime, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  guideText: { fontFamily: fonts.bold, fontSize: 13, color: colors.pine },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: space.md, gap: space.md, backgroundColor: 'rgba(0,0,0,0.55)' },
  error: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.red, marginHorizontal: space.lg, padding: space.md, borderRadius: radius.md },
  tray: { paddingHorizontal: space.lg, gap: space.sm },
  thumb: { width: 64, height: 64, borderRadius: radius.md, borderWidth: 2, borderColor: colors.white },
  mainTag: { position: 'absolute', left: 4, bottom: 4, backgroundColor: colors.lime, borderRadius: 4, paddingHorizontal: 4 },
  mainTagText: { fontFamily: fonts.extrabold, fontSize: 9, color: colors.pine },
  remove: { position: 'absolute', top: -6, right: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: space.lg, maxWidth: 520, width: '100%', alignSelf: 'center' },
  side: { width: 84, height: 64, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: 2 },
  sideText: { fontFamily: fonts.bold, fontSize: 12, color: colors.white },
  save: { backgroundColor: colors.lime },
  shutter: { width: 84, height: 84, borderRadius: 42, borderWidth: 5, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  shutterInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  done: { flex: 1, backgroundColor: colors.pine, alignItems: 'center', paddingHorizontal: space.xl, gap: space.md },
  doneIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
  doneTitle: { fontFamily: fonts.extrabold, fontSize: 28, color: colors.white, textAlign: 'center' },
  doneText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, color: '#CFE0D7', textAlign: 'center' },
});
