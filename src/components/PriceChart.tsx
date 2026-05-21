import { View, Text, Dimensions } from 'react-native';
import { LineChart } from 'react-native-gifted-charts/dist/LineChart';

export type ChartSeries = {
  storeName: string;
  color: string;
  points: { value: number; label: string }[];
};

const COLORS = ['#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f'];

type Props = {
  series: ChartSeries[];
  height?: number;
};

export function PriceChart({ series, height = 220 }: Props) {
  const width = Dimensions.get('window').width - 48;
  const nonEmpty = series.filter((s) => s.points.length > 0);

  if (nonEmpty.length === 0) {
    return (
      <Text style={{ color: '#666', textAlign: 'center', padding: 24 }}>
        Нет данных для графика
      </Text>
    );
  }

  const primary = nonEmpty[0];
  const data = primary.points.map((p) => ({ value: p.value, label: p.label }));

  return (
    <View>
      <LineChart
        data={data}
        height={height}
        width={width}
        spacing={Math.max(40, width / Math.max(data.length, 2))}
        color={primary.color}
        thickness={2}
        dataPointsColor={primary.color}
        yAxisTextStyle={{ color: '#666', fontSize: 10 }}
        xAxisLabelTextStyle={{ color: '#666', fontSize: 9, width: 48 }}
        formatYLabel={(v) => `${Number(v).toFixed(0)}`}
        noOfSections={4}
        curved
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
        {nonEmpty.map((s, i) => (
          <View key={s.storeName} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View
              style={{
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: s.color || COLORS[i % COLORS.length],
              }}
            />
            <Text style={{ fontSize: 12, color: '#333' }}>{s.storeName}</Text>
          </View>
        ))}
      </View>
      {nonEmpty.length > 1 && (
        <Text style={{ fontSize: 11, color: '#888', marginTop: 8 }}>
          На графике первая серия; все цены — в таблице ниже.
        </Text>
      )}
    </View>
  );
}

export function buildChartSeries(
  history: {
    purchasedAt: string;
    storeName: string;
    unitPrice: number;
  }[]
): ChartSeries[] {
  const byStore = new Map<string, { value: number; label: string }[]>();
  for (const h of history) {
    const label = h.purchasedAt.slice(5, 10);
    if (!byStore.has(h.storeName)) byStore.set(h.storeName, []);
    byStore.get(h.storeName)!.push({ value: h.unitPrice, label });
  }
  let i = 0;
  return [...byStore.entries()].map(([storeName, points]) => ({
    storeName,
    color: COLORS[i++ % COLORS.length],
    points,
  }));
}
