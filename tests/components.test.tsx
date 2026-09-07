// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { demo } from '../lib/data/demo';
import AIPrivacy from '../app/ai';
import PageErrorBoundary from '../components/PageErrorBoundary';

vi.mock('expo-router', () => ({ router: { push: vi.fn() } }));
vi.mock('react-native-svg', () => ({ default: () => null, Path: () => null, Circle: () => null }));
vi.mock('../lib/workspace-context', () => ({
  useWorkspace: () => ({ mode: 'demo', data: { ...demo, assessments: [], findings: [] } }),
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it('renders a null AI sample score without a numeric denominator', () => {
  render(<AIPrivacy />);
  expect(screen.getByText('Not assessed')).toBeTruthy();
  expect(screen.queryByText(/Not assessed\s*\/\s*100/)).toBeNull();
});
it('offers recovery after a descendant render error without clearing the workspace', () => {
  const overview = vi.fn();
  let fail = true;
  function BrokenPage() {
    if (fail) throw new Error('Injected render failure');
    return <p>Recovered page</p>;
  }
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  render(
    <PageErrorBoundary onOverview={overview}>
      <BrokenPage />
    </PageErrorBoundary>,
  );
  expect(screen.getByRole('heading', { name: 'This page could not be displayed' })).toBeTruthy();
  expect(errors).toHaveBeenCalled();
  fail = false;
  fireEvent.click(screen.getByRole('button', { name: 'Try this page again' }));
  expect(screen.getByText('Recovered page')).toBeTruthy();
  expect(overview).not.toHaveBeenCalled();
});
