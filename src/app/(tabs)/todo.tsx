import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Segmented } from '@/components/segmented';
import { Button, Empty, Field, Icon, IconButton, ItemRow, Loading, Notice, Screen } from '@/components/ui';
import { titleOf, useNeedsPhotos, type Item } from '@/lib/items';
import { colors, space, type } from '@/theme';

type Kind = 'all' | 'jewelry' | 'hardgoods';

/** Every item on hand that still has no photo, newest first. Work down the list without leaving the camera. */
export default function ToShoot() {
  const todo = useNeedsPhotos();
  const [filter, setFilter] = useState('');
  const [kind, setKind] = useState<Kind>('all');

  const f = filter.trim().toLowerCase();
  const list = (todo.data ?? []).filter(
    (i) => (kind === 'all' || i._type === kind) && (!f || titleOf(i).toLowerCase().includes(f) || i.item_id.toLowerCase().includes(f)),
  );

  const shoot = (item: Item) => router.push({ pathname: '/capture/[kind]/[id]', params: { kind: item._type, id: item.item_id, from: 'todo' } });

  return (
    <Screen
      title="To shoot"
      subtitle={todo.data ? `${todo.data.length} item${todo.data.length === 1 ? '' : 's'} with no photos` : 'Checking stock…'}
      back={false}
      right={<IconButton icon="refresh" label="Refresh list" onPress={() => todo.refetch()} />}
      footer={list.length ? <Button label={`Start shooting · ${list.length} to go`} icon="camera-outline" size="lg" onPress={() => shoot(list[0])} /> : undefined}
    >
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', backgroundColor: colors.amberSoft, padding: space.md, borderRadius: 12 }}>
        <Icon name="information-outline" color={colors.amber} size={20} />
        <Text style={[type.small, { color: colors.amber, flex: 1 }]}>After each item is saved, the camera goes straight to the next one on this list.</Text>
      </View>
      <Field icon="magnify" placeholder="Filter by name or tag" value={filter} onChangeText={setFilter} autoCorrect={false} />
      <Segmented<Kind>
        value={kind}
        onChange={setKind}
        options={[
          { value: 'all', label: 'All' },
          { value: 'jewelry', label: 'Jewellery', icon: 'diamond-stone' },
          { value: 'hardgoods', label: 'Merchandise', icon: 'cube-outline' },
        ]}
      />
      {todo.error ? <Notice text={(todo.error as Error).message} /> : null}
      {todo.isLoading ? <Loading label="Finding items without photos…" /> : null}
      {todo.data && !list.length ? (
        <Empty icon="check-decagram" title={f || kind !== 'all' ? 'Nothing matches' : 'Every item has photos'} text={f || kind !== 'all' ? 'Try another filter.' : 'Nice work. New stock without photos will show up here.'} />
      ) : null}
      <View style={{ gap: 10 }}>
        {list.map((item) => (
          <ItemRow
            key={`${item._type}-${item.item_id}`}
            item={item}
            onPress={() => shoot(item)}
            right={
              <View style={{ backgroundColor: colors.action, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="camera-plus" size={20} color={colors.white} />
              </View>
            }
          />
        ))}
      </View>
    </Screen>
  );
}
