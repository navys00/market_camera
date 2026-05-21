import { View, Text, Dimensions } from 'react-native';
import { LineChart } from 'react-native-gifted-charts/dist/LineChart';
import type { ChartSeries } from './PriceChart';

type Props = {
  series: ChartSeries[];
  height?: number;
};

/** Multi-store line chart using gifted-charts dataSet */
export function MultiStoreChart({ series, height = 220 }: Props) {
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

  const dataSet = nonEmpty.slice(1).map((s) => ({
    data: s.points.map((p) => ({ value: p.value })),
    color: s.color,
  }));

  return (
    <View>
      <LineChart
        data={data}
        dataSet={dataSet.length > 0 ? dataSet : undefined}
        height={height}
        width={width}
        spacing={Math.max(40, width / Math.max(data.length, 2))}
        color={primary.color}
        thickness={2}
        yAxisTextStyle={{ color: '#666', fontSize: 10 }}
        xAxisLabelTextStyle={{ color: '#666', fontSize: 9 }}
        formatYLabel={(v) => `${Number(v).toFixed(0)}`}
        noOfSections={4}
        curved
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
        {nonEmpty.map((s) => (
          <View key={s.storeName} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View
              style={{
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: s.color,
              }}
            />
            <Text style={{ fontSize: 12 }}>{s.storeName}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
