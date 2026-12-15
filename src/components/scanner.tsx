import { CameraView, useCameraPermissions, type BarcodeType } from 'expo-camera';
import { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius, space, type } from '@/theme';
import { Button, Field, Icon, IconButton, tap } from './ui';

const BARCODES: BarcodeType[] = ['qr', 'code128', 'code39', 'code93', 'ean13', 'ean8', 'upc_a', 'upc_e', 'itf14', 'datamatrix'];

/**
 * Point the camera at an item tag or a product barcode. Typing the code always works too,
 * for worn tags or a phone without a camera.
 */
export function Scanner({
  onCode,
  busy,
  height = 300,
  hint = 'Point at the item tag or barcode',
  continuous = false,
}: {
  onCode: (code: string) => void;
  busy?: boolean;
  height?: number;
  hint?: string;
  /** Keep scanning after a read (bulk moves). Repeats of the same code are ignored for a few seconds. */
  continuous?: boolean;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [paused, setPaused] = useState(false);
  const [typed, setTyped] = useState('');
  const last = useRef<{ code: string; at: number }>({ code: '', at: 0 });

  const handle = (raw: string) => {
    const code = raw.trim();
    if (!code || busy) return;
    const now = Date.now();
    if (code === last.current.code && now - last.current.at < 3000) return;
    last.current = { code, at: now };
    tap();
    if (!continuous) setPaused(true);
    onCode(code);
  };

  const submitTyped = () => {
    if (!typed.trim()) return;
    last.current = { code: '', at: 0 };
    handle(typed);
    setTyped('');
  };

  const cameraArea = (() => {
    if (!permission) return <View style={[styles.camera, { height }]} />;
    if (!permission.granted) {
      return (
        <View style={[styles.camera, styles.ask, { height }]}>
          <Icon name="camera-outline" size={40} color={colors.lime} />
          <Text style={[type.heading, { color: colors.white, textAlign: 'center' }]}>Use the camera to scan tags</Text>
          <Text style={[type.small, { color: '#C7D3CD', textAlign: 'center' }]}>
            {permission.canAskAgain ? 'Allow camera access once and scanning is instant.' : 'Camera access is off. Turn it on in Settings, or type the code below.'}
          </Text>
          {permission.canAskAgain ? <Button label="Allow camera" icon="camera" onPress={requestPermission} /> : null}
        </View>
      );
    }
    return (
      <View style={[styles.camera, { height }]}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: BARCODES }}
          onBarcodeScanned={paused || busy ? undefined : (r) => handle(r.data)}
        />
        <View pointerEvents="none" style={styles.frameWrap}>
          <View style={styles.frame}>
            <View style={[styles.corner, styles.tl]} />
            <View style={[styles.corner, styles.tr]} />
            <View style={[styles.corner, styles.bl]} />
            <View style={[styles.corner, styles.br]} />
          </View>
          <Text style={styles.hint}>{busy ? 'Looking it up…' : paused ? 'Got it' : hint}</Text>
        </View>
        <View style={styles.cameraTools}>
          {Platform.OS !== 'web' ? (
            <IconButton icon={torch ? 'flashlight' : 'flashlight-off'} label={torch ? 'Turn light off' : 'Turn light on'} onPress={() => setTorch(!torch)} bg="rgba(0,0,0,0.45)" color={colors.white} />
          ) : null}
        </View>
        {paused && !busy ? (
          <Pressable style={styles.resume} onPress={() => setPaused(false)} accessibilityRole="button">
            <Icon name="barcode-scan" size={20} color={colors.pine} />
            <Text style={{ fontFamily: fonts.bold, color: colors.pine }}>Scan another</Text>
          </Pressable>
        ) : null}
      </View>
    );
  })();

  return (
    <View style={{ gap: space.md }}>
      {cameraArea}
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <Field
            icon="keyboard-outline"
            placeholder="Or type tag, serial or barcode"
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={submitTyped}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Item code"
          />
        </View>
        <Button label="Go" onPress={submitTyped} disabled={!typed.trim()} loading={busy} style={{ minHeight: 52, paddingHorizontal: space.xl }} />
      </View>
    </View>
  );
}

const C = 28;
const styles = StyleSheet.create({
  camera: { backgroundColor: colors.pineDeep, borderRadius: radius.xl, overflow: 'hidden' },
  ask: { alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xl },
  frameWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: space.md },
  frame: { width: '72%', maxWidth: 360, aspectRatio: 1.7 },
  corner: { position: 'absolute', width: C, height: C, borderColor: colors.lime },
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 12 },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 12 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 12 },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 12 },
  hint: { fontFamily: fonts.bold, color: colors.white, backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, overflow: 'hidden' },
  cameraTools: { position: 'absolute', top: space.md, right: space.md, gap: space.sm },
  resume: { position: 'absolute', bottom: space.lg, alignSelf: 'center', flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.lime, paddingHorizontal: space.lg, paddingVertical: 12, borderRadius: radius.pill },
});
