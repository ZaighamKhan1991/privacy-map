import React from 'react';
import { View } from 'react-native';
import { Body, Button, Card, Heading, styles } from './ui';

// Catches descendant render failures. Bundle evaluation and event handlers are outside this boundary.
export default class PageErrorBoundary extends React.Component<
  {
    children: React.ReactNode;
    onOverview: () => void;
  },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Card>
        <Heading level={1}>This page could not be displayed</Heading>
        <Body>
          Your workspace has not been cleared. Try this page again or return to the overview.
        </Body>
        <View style={styles.row}>
          <Button label="Try this page again" onPress={() => this.setState({ failed: false })} />
          <Button
            label="Back to overview"
            onPress={() => {
              this.setState({ failed: false });
              this.props.onOverview();
            }}
          />
        </View>
      </Card>
    );
  }
}
