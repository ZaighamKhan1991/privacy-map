import React, { useMemo, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { graphLayout, GraphNode } from '../lib/domain/graph';
import { Mode } from '../lib/domain/models';
import { knowledgeStroke } from '../lib/presentation/knowledge';
import { Badge, Button, colors, Small, styles } from './ui';

export default function Graph({
  nodes,
  mode,
  onSelect,
  onReset,
}: {
  nodes: GraphNode[];
  mode: Mode;
  onSelect: (node: GraphNode) => void;
  onReset: () => void;
}) {
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [nodeHeights, setNodeHeights] = useState<Record<string, number>>({});
  const nodeHeight = Math.max(70, ...nodes.map((node) => nodeHeights[node.id] ?? 70));
  const { height, nodeWidth, subjectDiameter, subjectX, side, trackStart, trackLength } =
    graphLayout(width, nodes.length, nodeHeight);
  const positioned = nodes.map((n) => ({
    ...n,
    x: n.x < 350 ? side : width - side,
    y: trackStart + n.y * trackLength,
  }));
  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 6,
        onPanResponderMove: (_, g) =>
          setPan({
            x: Math.max(-width, Math.min(width, pan.x + g.dx)),
            y: Math.max(-height, Math.min(height, pan.y + g.dy)),
          }),
      }),
    [pan.x, pan.y, width, height],
  );
  const fit = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };
  return (
    <View style={{ gap: 12 }}>
      <View
        testID="graph-canvas"
        style={{
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 16,
          backgroundColor: '#F1F5EF',
          height,
        }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width - 2)}
        {...responder.panHandlers}
      >
        {width > 0 && (
          <View
            testID="graph-scene"
            style={{
              width: '100%',
              height,
              transform: [{ translateX: pan.x }, { translateY: pan.y }, { scale: zoom }],
            }}
          >
            <Svg width={width} height={height} style={{ position: 'absolute' }} aria-hidden>
              {positioned.map((n) => (
                <Line
                  key={n.id}
                  x1={subjectX}
                  y1={height / 2}
                  x2={n.x}
                  y2={n.y}
                  stroke={n.imported ? '#375F8A' : '#6F8A7C'}
                  strokeWidth={mode === 'demo' ? 1.4 : knowledgeStroke(n.knowledgeUnits ?? 0)}
                  strokeDasharray={mode === 'demo' ? '6 5' : n.imported ? '2 4' : undefined}
                />
              ))}
            </Svg>
            <View
              testID="graph-subject"
              accessibilityLabel={
                mode === 'demo' ? 'Fictional sample subject' : 'Your selected company list'
              }
              style={{
                position: 'absolute',
                left: subjectX - subjectDiameter / 2,
                top: (height - subjectDiameter) / 2,
                width: subjectDiameter,
                height: subjectDiameter,
                borderRadius: subjectDiameter / 2,
                backgroundColor: colors.teal,
                alignItems: 'center',
                justifyContent: 'center',
                padding: 6,
              }}
            >
              <Text
                style={{
                  color: '#FFF',
                  fontSize: 13,
                  fontWeight: '600',
                  textAlign: 'center',
                  lineHeight: 19,
                }}
              >
                {mode === 'demo' ? 'Demo' : 'You'}
              </Text>
            </View>
            {positioned.map((node) => (
              <View
                key={node.id}
                testID={`graph-node-${node.id}`}
                onLayout={(event) => {
                  const measured = event.nativeEvent.layout.height;
                  setNodeHeights((previous) =>
                    previous[node.id] === measured
                      ? previous
                      : { ...previous, [node.id]: measured },
                  );
                }}
                style={{
                  position: 'absolute',
                  width: nodeWidth,
                  left: node.x - nodeWidth / 2,
                  top: node.y - (nodeHeights[node.id] ?? 70) / 2,
                  borderWidth: node.breached ? 2 : 0,
                  borderColor: '#9C633E',
                  borderRadius: 12,
                }}
              >
                <Button
                  label={node.company ? node.label : `${node.label} · ${node.count}`}
                  onPress={() => onSelect(node)}
                />
                {node.breached && <Small>◇ Breach report</Small>}
              </View>
            ))}
          </View>
        )}
      </View>
      <View style={styles.row}>
        <Button
          label="Zoom in"
          onPress={() => setZoom((z) => Math.min(1.8, z + 0.2))}
          disabled={zoom >= 1.8}
        />
        <Button
          label="Zoom out"
          onPress={() => setZoom((z) => Math.max(0.6, z - 0.2))}
          disabled={zoom <= 0.6}
        />
        <Button label="Fit to view" onPress={fit} />
        <Button
          label="Reset map"
          onPress={() => {
            fit();
            onReset();
          }}
        />
        <Badge>{Math.round(zoom * 100)}%</Badge>
      </View>
      <Small>
        Drag empty space to pan. Use zoom buttons to adjust the view. Select a group to expand it,
        or a company to focus. Every relationship is also available in the list below.
      </Small>
    </View>
  );
}
