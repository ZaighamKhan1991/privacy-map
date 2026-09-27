import { Text, View } from 'react-native';
import { HoldingInference, holdingLabels } from '../lib/domain/holdings';
import DataTable, { DataRow } from './DataTable';
import { colors, spacing, styles } from './ui';
import { INFERENCE_CAPTION } from '../lib/presentation/holdings';
export { INFERENCE_CAPTION } from '../lib/presentation/holdings';
export function Confidence({ children }: { children: string }) {
  return (
    <View
      style={{
        backgroundColor: colors.amberBg,
        borderColor: colors.controlBorder,
        borderWidth: 1,
        borderRadius: 4,
        padding: spacing.xs,
        alignSelf: 'flex-start',
        maxWidth: '100%',
      }}
    >
      <Text style={[styles.small, { color: colors.amber, fontWeight: '600' }]}>{children}</Text>
    </View>
  );
}
export default function HoldingsTable({
  inferences,
  caption = INFERENCE_CAPTION,
}: {
  inferences: HoldingInference[];
  caption?: string;
}) {
  const rows: DataRow[] = inferences.map((item) => {
    const label = `${item.confidence === 'LIKELY' ? 'Likely holds' : 'May hold'}: ${holdingLabels[item.holding]}`;
    const confidence = (
      <Confidence>{item.confidence === 'LIKELY' ? 'Likely' : 'Possible'}</Confidence>
    );
    return {
      id: item.holding,
      testID: 'holding-inference',
      cells: [label, confidence, item.basis],
      compactCells: [
        <View key={item.holding} style={{ gap: spacing.sm }}>
          <Text style={[styles.small, { color: colors.ink }]}>{label}</Text>
          {confidence}
        </View>,
        item.basis,
      ],
    };
  });
  return (
    <DataTable
      testID="holdings-table"
      caption={caption}
      columns={['May hold', 'Confidence', 'Why']}
      compactColumns={['May hold · Confidence', 'Why']}
      rows={rows}
    />
  );
}
