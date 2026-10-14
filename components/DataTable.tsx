import type { ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { colors, spacing, styles } from './ui';

export type DataRow = {
  id: string;
  cells:
    | readonly [ReactNode, ReactNode, ReactNode]
    | readonly [ReactNode, ReactNode, ReactNode, ReactNode];
  compactCells: readonly [ReactNode, ReactNode];
  testID?: string;
};
export type DataTableProps = {
  caption: ReactNode;
  columns: readonly [string, string, string] | readonly [string, string, string, string];
  compactColumns: readonly [string, string];
  rows: DataRow[];
  testID?: string;
};

export default function DataTable({
  caption,
  columns,
  compactColumns,
  rows,
  testID,
}: DataTableProps) {
  const compact = useWindowDimensions().width < 720;
  const headers = compact ? compactColumns : columns;
  const content = (value: ReactNode) =>
    typeof value === 'string' || typeof value === 'number' ? (
      <Text style={styles.body}>{value}</Text>
    ) : (
      value
    );
  return (
    <View testID={testID} style={{ gap: spacing.sm }}>
      <View>{content(caption)}</View>
      <View style={{ flexDirection: 'row', backgroundColor: colors.pale }}>
        {headers.map((header) => (
          <Text
            key={header}
            style={[
              styles.small,
              { color: colors.ink, flex: 1, padding: spacing.sm, fontWeight: '600' },
            ]}
          >
            {header}
          </Text>
        ))}
      </View>
      {rows.map((row) => (
        <View
          key={row.id}
          testID={row.testID}
          style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: colors.controlBorder }}
        >
          {(compact ? row.compactCells : row.cells).map((cell, index) => (
            <View key={index} style={{ flex: 1, minWidth: 0, padding: spacing.sm }}>
              {content(cell)}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
