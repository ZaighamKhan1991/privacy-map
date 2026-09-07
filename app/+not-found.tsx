import { router } from 'expo-router';
import { View } from 'react-native';
import { Body, Button, Heading, styles } from '../components/ui';
export default function NotFound() {
  return (
    <View style={styles.stack}>
      <Heading level={1}>This page isn’t here.</Heading>
      <Body>Return to your workspace to continue.</Body>
      <Button label="Go to welcome" onPress={() => router.replace('/')} />
    </View>
  );
}
