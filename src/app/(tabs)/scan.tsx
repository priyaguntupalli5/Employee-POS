import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Scanner } from '@/components/scanner';
import { Segmented } from '@/components/segmented';
import { Empty, Field, goToItem, ItemRow, Loading, Notice, Screen } from '@/components/ui';
import { findByCode, useItemSearch, type Item } from '@/lib/items';
import { storage } from '@/lib/storage';
import { colors, type } from '@/theme';

type Mode = 'scan' | 'search';
type Then = 'photo' | 'open';
const THEN_KEY = 'evergreen-staff.scanThen';

export default function Scan() {
  const params = useLocalSearchParams<{ then?: Then; focus?: string }>();
  const focused = useIsFocused();
  const [mode, setMode] = useState<Mode>('scan');
  const [then, setThen] = useState<Then>('photo');
  const [busy, setBusy] = useState(false);
  const [missed, setMissed] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const search = useItemSearch(query);

  useEffect(() => {
    storage.get(THEN_KEY).then((v) => v === 'open' && setThen('open'));
  }, []);
  // Home's buttons choose the mode: "Photograph an item" scans, "Find item" searches.
  useEffect(() => {
    if (params.focus === 'search') setMode('search');
    if (params.then === 'photo') {
      setMode('scan');
      setThen('photo');
    }
  }, [params.focus, params.then]);

  const chooseThen = (v: Then) => {
    setThen(v);
    storage.set(THEN_KEY, v);
  };

  const open = (item: Item) => {
    if (then === 'photo') router.push({ pathname: '/capture/[kind]/[id]', params: { kind: item._type, id: item.item_id } });
    else goToItem(item);
  };

  const onCode = async (code: string) => {
    setBusy(true);
    setMissed('');
    setError('');
    try {
      const item = await findByCode(code);
      if (item) open(item);
      else {
        setMissed(code);
        setQuery(code);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={mode === 'scan' ? 'Scan an item' : 'Find an item'} subtitle={mode === 'scan' ? 'Tag, serial number or product barcode' : 'Name, tag, serial or brand'} back={false}>
      <Segmented<Mode>
        value={mode}
        onChange={setMode}
        options={[
          { value: 'scan', label: 'Scan', icon: 'barcode-scan' },
          { value: 'search', label: 'Search', icon: 'magnify' },
        ]}
      />

      {mode === 'scan' ? (
        <>
          {/* The camera only runs while this tab is on screen. */}
          {focused ? <Scanner onCode={onCode} busy={busy} height={320} /> : <View style={{ height: 320 }} />}
          <View style={{ gap: 8 }}>
            <Text style={[type.small, { color: colors.muted }]}>After a scan</Text>
            <Segmented<Then>
              value={then}
              onChange={chooseThen}
              options={[
                { value: 'photo', label: 'Take photos', icon: 'camera-outline' },
                { value: 'open', label: 'Open item', icon: 'file-document-outline' },
              ]}
            />
          </View>
          {error ? <Notice text={error} /> : null}
          {missed ? (
            <>
              <Notice tone="warn" text={`No item has the code ${missed}. Close matches are below, or try the Search tab.`} />
              <Results items={search.data} loading={search.isFetching && !search.data} onPick={open} />
            </>
          ) : null}
        </>
      ) : (
        <>
          <Field icon="magnify" placeholder="e.g. 14k chain, R10234, iPhone 13" value={query} onChangeText={setQuery} autoFocus autoCorrect={false} returnKeyType="search" accessibilityLabel="Search items" />
          {search.error ? <Notice text={(search.error as Error).message} /> : null}
          {query.trim().length < 2 ? (
            <Empty icon="text-search" title="Search the store's stock" text="Type at least two letters. Results show if each item has photos yet." />
          ) : (
            <Results items={search.data} loading={search.isFetching && !search.data} onPick={goToItem} />
          )}
        </>
      )}
    </Screen>
  );
}

function Results({ items, loading, onPick }: { items?: Item[]; loading: boolean; onPick: (i: Item) => void }) {
  if (loading) return <Loading />;
  if (!items) return null;
  if (!items.length) return <Empty icon="magnify-close" title="Nothing found" text="Check the spelling, or try fewer words." />;
  return (
    <View style={{ gap: 10 }}>
      {items.map((item) => (
        <ItemRow key={`${item._type}-${item.item_id}`} item={item} onPress={() => onPick(item)} />
      ))}
    </View>
  );
}
