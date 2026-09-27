import { router, Slot, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { WorkspaceProvider } from '../lib/workspace-context';
import { Shell } from '../components/Shell';
import WebStyles from '../components/WebStyles';
import PageErrorBoundary from '../components/PageErrorBoundary';
import { NavigationProvider } from '../lib/navigation-context';

export default function Layout() {
  const path = usePathname();
  return (
    <SafeAreaProvider>
      <WorkspaceProvider>
        <StatusBar style="dark" />
        <NavigationProvider>
          <WebStyles />
          <StatusBar style="dark" />
          <Shell>
            <PageErrorBoundary key={path} onOverview={() => router.replace('/overview')}>
              <Slot />
            </PageErrorBoundary>
          </Shell>
        </NavigationProvider>
      </WorkspaceProvider>
    </SafeAreaProvider>
  );
}
