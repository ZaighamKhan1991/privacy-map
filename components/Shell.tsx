import React, { useEffect, useRef } from 'react';
import { router, usePathname } from 'expo-router';
import { Platform, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useWorkspace } from '../lib/workspace-context';
import { useNavigationGuard } from '../lib/navigation-context';
import { Badge, Body, Button, colors, Icon, IconName, Small, styles } from './ui';

const destinations: { label: string; path: '/overview' | '/map' | '/actions'; icon: IconName }[] = [
  { label: 'Overview', path: '/overview', icon: 'overview' },
  { label: 'Map', path: '/map', icon: 'map' },
  { label: 'Actions', path: '/actions', icon: 'actions' },
];
export function Shell({ children }: { children: React.ReactNode }) {
  const { mode, remember, rememberImports, ready, storageError } = useWorkspace();
  const { requestNavigation } = useNavigationGuard();
  const path = usePathname();
  const { width } = useWindowDimensions();
  const mobile = width < 720;
  const welcome = path === '/';
  const scroll = useRef<ScrollView>(null);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (Platform.OS === 'web') {
      document.title = `Privacy Map · ${path === '/' ? 'Welcome' : path.split('/')[1]}`;
      const id = requestAnimationFrame(() => {
        const heading = document.querySelector<HTMLElement>('[aria-level="1"]');
        if (heading) {
          heading.setAttribute('tabindex', '-1');
          heading.focus({ preventScroll: true });
        }
      });
      return () => cancelAnimationFrame(id);
    }
  }, [path]);
  const navigation = (
    <View
      role="navigation"
      accessibilityLabel="Main navigation"
      style={[
        styles.row,
        { gap: mobile ? 4 : 12, justifyContent: mobile ? 'space-around' : 'flex-start' },
      ]}
    >
      {destinations.map((d) => (
        <Button
          key={d.path}
          label={d.label}
          icon={d.icon}
          variant="quiet"
          current={path === d.path}
          onPress={() => requestNavigation(() => router.push(d.path))}
        />
      ))}
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View
        style={{
          borderBottomWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.bg,
          paddingHorizontal: mobile ? 16 : 32,
          paddingVertical: 12,
        }}
      >
        <View
          style={[
            styles.row,
            {
              width: '100%',
              maxWidth: 1120,
              alignSelf: 'center',
              justifyContent: 'space-between',
              gap: 8,
            },
          ]}
        >
          <View style={[styles.row, { gap: 8 }]}>
            <Icon name="map" size={27} />
            <Text
              style={{ color: colors.ink, fontSize: 19, fontWeight: '700', letterSpacing: -0.5 }}
            >
              Privacy Map
            </Text>
          </View>
          {!mobile && !welcome && (
            <Badge demo={mode === 'demo'}>
              {mode === 'demo' ? 'Demo — fictional data' : 'Personal workspace'}
            </Badge>
          )}
          <Button
            label="Settings"
            icon="settings"
            variant="quiet"
            onPress={() => requestNavigation(() => router.push('/settings'))}
          />
        </View>
        {mobile && !welcome && (
          <View style={{ marginTop: 8 }}>
            <Badge demo={mode === 'demo'}>
              {mode === 'demo' ? 'Demo — fictional data' : 'Personal workspace'}
            </Badge>
          </View>
        )}
        {!mobile && !welcome && (
          <View style={{ width: '100%', maxWidth: 1120, alignSelf: 'center', marginTop: 8 }}>
            {navigation}
          </View>
        )}
      </View>
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: mobile ? 16 : 32,
          paddingTop: mobile ? 28 : 40,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ width: '100%', maxWidth: 1060, alignSelf: 'center', gap: 24 }}>
          <View
            aria-live="assertive"
            aria-atomic
            role={storageError ? 'alert' : undefined}
            style={
              storageError
                ? { backgroundColor: colors.amberBg, borderRadius: 12, padding: 16 }
                : undefined
            }
          >
            {storageError ? <Body>{storageError}</Body> : null}
          </View>
          {ready ? children : <Body>Loading your workspace…</Body>}
          {!welcome && (
            <View style={{ paddingTop: 8 }}>
              <Small>
                {mode === 'demo'
                  ? 'All demo companies, findings, dates, scores, and actions are fictional examples.'
                  : remember
                    ? rememberImports
                      ? 'Selections and confirmed import details saved on this device'
                      : 'Manual selections saved · Import details session-only'
                    : 'Session only · Personal exposure not checked'}
              </Small>
            </View>
          )}
        </View>
      </ScrollView>
      {mobile && !welcome && (
        <View
          style={{
            paddingHorizontal: 8,
            paddingVertical: 8,
            borderTopWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.bg,
          }}
        >
          {navigation}
        </View>
      )}
    </SafeAreaView>
  );
}
