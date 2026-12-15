import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Card, Empty, Field, Icon, Loading, Notice, Pill, Screen } from '@/components/ui';
import { useQuotes, type Quote } from '@/lib/items';
import { colors, space, type } from '@/theme';

const TYPE: Record<string, { label: string; tone: 'info' | 'good' | 'warn' | 'neutral' }> = {
  pawn: { label: 'Loan', tone: 'info' },
  buy: { label: 'Buy', tone: 'good' },
  sale: { label: 'Sale', tone: 'neutral' },
  trade: { label: 'Trade', tone: 'warn' },
};

/**
 * Buy, loan and sale quotes started on the POS website. Staff at the counter write the quote;
 * whoever has the phone adds the item photos here, so the quote is complete when the customer comes back.
 */
export default function Quotes() {
  const [search, setSearch] = useState('');
  const quotes = useQuotes(search);

  return (
    <Screen title="Quote photos" subtitle="Buy, loan and quote items">
      <Field icon="magnify" placeholder="Customer name, phone or quote #" value={search} onChangeText={setSearch} autoCorrect={false} />
      {quotes.error ? <Notice text={(quotes.error as Error).message} /> : null}
      {quotes.isLoading ? <Loading /> : null}
      {quotes.data && !quotes.data.rows.length ? <Empty icon="clipboard-search-outline" title="No quotes found" text={search ? 'Try another name or number.' : 'Quotes made on the POS website show up here.'} /> : null}
      <View style={{ gap: 10 }}>
        {(quotes.data?.rows ?? []).map((q) => (
          <QuoteRow key={q.quote_id} quote={q} />
        ))}
      </View>
    </Screen>
  );
}

function QuoteRow({ quote }: { quote: Quote }) {
  const t = TYPE[quote.quote_type ?? 'pawn'] ?? TYPE.pawn;
  const days = quote.days_remaining;
  const total = Number(quote.total_amount);
  return (
    <Card onPress={() => router.push({ pathname: '/quotes/[id]', params: { id: quote.quote_id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.violetSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="clipboard-text-outline" color={colors.violet} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={type.bodyStrong} numberOfLines={1}>
          {quote.customer_name?.trim() || 'Walk-in customer'}
        </Text>
        <Text style={[type.small, { color: colors.muted }]} numberOfLines={1}>
          {quote.quote_id}
          {Number.isFinite(total) && total > 0 ? ` · $${total.toFixed(2)}` : ''}
          {quote.employee_name ? ` · by ${quote.employee_name}` : ''}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
          <Pill tone={t.tone} label={t.label} />
          {days != null ? <Pill tone={days <= 3 ? 'bad' : 'neutral'} icon="clock-outline" label={days <= 0 ? 'expired' : `${days} days left`} /> : null}
        </View>
      </View>
      <Icon name="chevron-right" color={colors.muted} />
    </Card>
  );
}
