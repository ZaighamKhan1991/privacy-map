import { router } from 'expo-router';
import { Platform, Text, useWindowDimensions, View } from 'react-native';
import { useWorkspace } from '../lib/workspace-context';
import {
  Badge,
  Body,
  Button,
  Card,
  colors,
  Heading,
  Icon,
  MiniMap,
  Small,
  styles,
} from '../components/ui';

export default function Welcome() {
  const { dispatch, state, remember } = useWorkspace();
  const wide = useWindowDimensions().width > 800;
  return (
    <View style={{ gap: 32, paddingVertical: wide ? 32 : 4 }}>
      <View style={{ gap: 16, maxWidth: 600 }}>
        <Text style={styles.eyebrow}>A little clarity, at your own pace</Text>
        <Heading level={1}>Understand your digital footprint.</Heading>
        <Body muted>
          Explore an example, or add companies you use to review their privacy practices.
        </Body>
      </View>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 24 }}>
        <Card style={{ flex: 1, backgroundColor: '#EDF2E9' }}>
          <Badge demo>Demo — fictional data</Badge>
          <MiniMap />
          <Heading>A map you can explore</Heading>
          <Body muted>
            See how companies, policy evidence, and sample exposure findings fit together. Try every
            step with fictional data.
          </Body>
          <Button
            label="Explore demo"
            icon="arrow"
            variant="primary"
            onPress={() => {
              dispatch({ type: 'MODE', mode: 'demo' });
              router.push('/overview');
            }}
          />
        </Card>
        <Card style={{ flex: wide ? 1 : undefined, justifyContent: 'space-between' }}>
          <View style={{ gap: 20 }}>
            <Icon name="leaf" size={32} />
            <Heading>Start with your own records</Heading>
            <Body muted>
              Import a mail export to find traces of companies, review the suggestions, and add your
              selection to your map. You can also add companies from our reviewed catalog.
            </Body>
            <View style={{ gap: 16, paddingVertical: 16 }}>
              {[
                Platform.OS === 'web'
                  ? 'Import mail and review the domains found'
                  : 'Choose from a small company catalog',
                'See the source behind each statement',
                'Keep your progress on your terms',
              ].map((text, i) => (
                <View key={text} style={[styles.row, { flexWrap: 'nowrap' }]}>
                  <Badge>{`0${i + 1}`}</Badge>
                  <View style={styles.grow}>
                    <Body>{text}</Body>
                  </View>
                </View>
              ))}
            </View>
          </View>
          <View style={styles.stack}>
            {Platform.OS === 'web' && (
              <Button
                label="Import mail export"
                variant="primary"
                onPress={() => {
                  dispatch({ type: 'MODE', mode: 'personal' });
                  router.push('/import');
                }}
              />
            )}
            <Button
              label="Add a reviewed company"
              variant={Platform.OS === 'web' ? 'secondary' : 'primary'}
              onPress={() => {
                dispatch({ type: 'MODE', mode: 'personal' });
                router.push('/setup');
              }}
            />
            {Platform.OS !== 'web' && <Small>Mail import is available in the web app.</Small>}
          </View>
        </Card>
      </View>
      {remember && state.personal.companyIds.length > 0 && (
        <Button
          label="Continue saved personal workspace"
          onPress={() => {
            dispatch({ type: 'MODE', mode: 'personal' });
            router.push('/overview');
          }}
        />
      )}
      <Small>
        No signup. Optional Gmail header access with your permission. Your company selections stay
        in your browser session unless you choose to remember them.
      </Small>
      <Text style={{ color: colors.muted, fontSize: 12 }}>PRIVACY MAP / V0.4.1</Text>
    </View>
  );
}
