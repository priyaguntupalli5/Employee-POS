import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Field, Icon, Notice } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { colors, fonts, radius, space, type, useLayout } from '@/theme';

export default function SignIn() {
  const { signIn } = useAuth();
  const insets = useSafeAreaInsets();
  const { wide } = useLayout();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!identifier.trim() || !password) return setError('Enter your POS username and password.');
    setBusy(true);
    setError('');
    try {
      await signIn(identifier, password);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const hero = (
    <View style={[styles.hero, wide && styles.heroWide, { paddingTop: wide ? space.xxxl : insets.top + space.xxl }]}>
      <View style={styles.logo}>
        <Icon name="camera-iris" size={34} color={colors.pine} />
      </View>
      <Text style={styles.brand}>Evergreen Staff</Text>
      <Text style={styles.tagline}>Snap it, tag it, shelve it.{'\n'}Your POS work from the shop floor.</Text>
      <View style={styles.perks}>
        {[
          ['barcode-scan', 'Scan any tag to open the item'],
          ['camera-outline', 'Shoot photos straight into the POS'],
          ['dolly', 'Move a whole case in one go'],
        ].map(([icon, text]) => (
          <View key={text} style={styles.perk}>
            <Icon name={icon as any} size={20} color={colors.lime} />
            <Text style={styles.perkText}>{text}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  const form = (
    <View style={[styles.form, wide && styles.formWide]}>
      <Text style={type.title}>Sign in</Text>
      <Text style={[type.body, { color: colors.muted, marginTop: -space.sm }]}>Use the same username and password as the POS website.</Text>
      {error ? <Notice text={error} /> : null}
      <Field
        label="Username or email"
        icon="account-outline"
        value={identifier}
        onChangeText={setIdentifier}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
      />
      <View>
        <Field
          label="Password"
          icon="lock-outline"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!show}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <Text onPress={() => setShow(!show)} style={styles.show} accessibilityRole="button">
          {show ? 'Hide' : 'Show'}
        </Text>
      </View>
      <Button label="Sign in" icon="login" size="lg" onPress={submit} loading={busy} />
      <Text style={[type.small, { color: colors.muted, textAlign: 'center' }]}>Forgot your password? Ask your manager to reset it in the POS.</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: wide ? colors.pine : colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[wide ? styles.wideWrap : { flexGrow: 1 }]} keyboardShouldPersistTaps="handled">
        {wide ? (
          <View style={styles.wideCard}>
            {hero}
            {form}
          </View>
        ) : (
          <>
            {hero}
            {form}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.pine, paddingHorizontal: space.xl, paddingBottom: space.xxxl + space.lg, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, gap: space.md },
  heroWide: { flex: 1, borderRadius: 0, justifyContent: 'center', padding: space.xxxl },
  logo: { width: 60, height: 60, borderRadius: 18, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  brand: { fontFamily: fonts.extrabold, fontSize: 30, color: colors.white, letterSpacing: -0.6 },
  tagline: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23, color: '#CFE0D7' },
  perks: { gap: space.sm, marginTop: space.sm },
  perk: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  perkText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  form: { backgroundColor: colors.surface, marginHorizontal: space.lg, marginTop: -space.xxl, borderRadius: radius.xl, padding: space.xl, gap: space.lg, marginBottom: space.xxl, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, width: '100%', maxWidth: 480, alignSelf: 'center' },
  formWide: { flex: 1, margin: 0, marginTop: 0, marginBottom: 0, borderRadius: 0, justifyContent: 'center', padding: space.xxxl, borderWidth: 0 },
  show: { position: 'absolute', right: space.md, bottom: 15, fontFamily: fonts.bold, color: colors.actionDark, padding: 4 },
  wideWrap: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxl },
  wideCard: { flexDirection: 'row', width: '100%', maxWidth: 980, minHeight: 540, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface },
});
