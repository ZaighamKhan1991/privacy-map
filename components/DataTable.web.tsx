import type { CSSProperties } from 'react';
import { useWindowDimensions } from 'react-native';
import type { DataTableProps } from './DataTable';
import { colors, spacing, tableText } from './ui';

export default function DataTable({
  caption,
  columns,
  compactColumns,
  rows,
  testID,
}: DataTableProps) {
  const compact = useWindowDimensions().width < 720;
  const headers = compact ? compactColumns : columns;
  const cell: CSSProperties = {
    border: `1px solid ${colors.controlBorder}`,
    padding: spacing.sm,
    textAlign: 'left',
    verticalAlign: 'top',
    overflowWrap: 'anywhere',
    fontWeight: 'normal',
  };
  return (
    <div style={{ width: '100%', minWidth: 0, overflowX: 'auto' }}>
      <table
        data-testid={testID}
        style={{
          width: '100%',
          tableLayout: 'fixed',
          borderCollapse: 'collapse',
          backgroundColor: colors.card,
          color: colors.ink,
          fontSize: tableText.fontSize,
          lineHeight: `${tableText.lineHeight}px`,
          fontFamily: tableText.fontFamily,
        }}
      >
        <caption
          style={{
            captionSide: 'top',
            textAlign: 'left',
            color: colors.ink,
            paddingBottom: spacing.md,
            fontSize: 13,
            lineHeight: '20px',
            overflowWrap: 'anywhere',
          }}
        >
          {caption}
        </caption>
        <thead>
          <tr>
            {headers.map((header, index) => (
              <th
                key={header}
                scope="col"
                style={{
                  ...cell,
                  fontWeight: '600',
                  backgroundColor: colors.pale,
                  width: compact
                    ? index === 0
                      ? '46%'
                      : '54%'
                    : columns.length === 4
                      ? ['25%', '17%', '42%', '16%'][index]
                      : ['34%', '22%', '44%'][index],
                }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-testid={row.testID}>
              {(compact ? row.compactCells : row.cells).map((value, index) =>
                index === 0 ? (
                  <th key={index} scope="row" style={cell}>
                    {value}
                  </th>
                ) : (
                  <td key={index} style={cell}>
                    {value}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
