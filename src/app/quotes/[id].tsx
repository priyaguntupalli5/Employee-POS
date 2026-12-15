import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { Card, Empty, Icon, ItemRow, Loading, Notice, Screen } from '@/components/ui';
import { imagesOf, useQuoteItems, type Item, type ItemKind } from '@/lib/items';
import { colors, space, type } from '@/theme';

export default function QuoteDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const items = useQuoteItems(id);

  const rows: Item[] = (items.data ?? []).map((q) => ({
    _type: (q.inventory_type === 'HG' ? 'hardgoods' : 'jewelry') as ItemKind,
    item_id: q.item_id,
    short_desc: q.short_desc ?? q.description,
    long_desc: q.long_desc,
    images: q.images,
    item_price: q.item_price,
  }));
  const missing = rows.filter((r) => !imagesOf(r).length).length;

  return (
    <Screen title={`Quote ${id}`} subtitle={items.data ? `${rows.length} item${rows.length === 1 ? '' : 's'}` : undefined}>
      {items.error ? <Notice text={(items.error as Error).message} /> : null}
      {items.isLoading ? <Loading /> : null}
      {items.data ? (
        missing ? (
          <Notice tone="warn" text={`${missing} item${missing === 1 ? ' needs' : 's need'} photos. Tap one to open the camera.`} />
        ) : rows.length ? (
          <Notice tone="good" text="Every item on this quote has photos." />
        ) : null
      ) : null}
      {items.data && !rows.length ? <Empty icon="clipboard-outline" title="No items on this quote" /> : null}
      <View style={{ gap: 10 }}>
        {rows.map((r) => (
          <ItemRow
            key={r.item_id}
            item={r}
            sub={r.item_price ? `$${Number(r.item_price).toFixed(2)}` : undefined}
            onPress={() => router.push({ pathname: '/capture/[kind]/[id]', params: { kind: r._type, id: r.item_id } })}
            right={
              <View style={{ backgroundColor: imagesOf(r).length ? colors.sunken : colors.action, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="camera-plus" size={20} color={imagesOf(r).length ? colors.pine : colors.white} />
              </View>
            }
          />
        ))}
      </View>
      <Card style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
        <Icon name="information-outline" color={colors.blue} />
        <Text style={[type.small, { color: colors.inkSoft, flex: 1 }]}>Prices and terms are set on the POS website. Photos added here show on the quote there straight away.</Text>
      </Card>
    </Screen>
  );
}
