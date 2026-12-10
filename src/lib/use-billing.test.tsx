import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
const { check } = vi.hoisted(() => ({ check: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: () => check }));
vi.mock('./billing.functions', () => ({ checkBilling: vi.fn() }));
import { useBilling } from './use-billing';

beforeEach(() => { check.mockReset(); });
it('refresh reads back the newly assigned plan and records successful verification', async () => {
  check.mockResolvedValue({ plan: 'starter', subscribed: false, subscriptionEnd: null, cancelling: false });
  const { result, unmount } = renderHook(() => useBilling('owner'));
  await waitFor(() => expect(result.current.checkedAt).not.toBeNull());
  check.mockResolvedValue({ plan: 'pro', subscribed: false, subscriptionEnd: null, cancelling: false });
  await act(async () => { await result.current.refreshBilling(); });
  expect(result.current.plan).toBe('pro');
  expect(result.current.checking).toBe(false);
  expect(check).toHaveBeenCalledTimes(2);
  unmount();
});
it('failed verification preserves the last confirmed plan and exposes the error', async () => {
  check.mockResolvedValue({ plan: 'pro', subscribed: false, subscriptionEnd: null, cancelling: false });
  const { result, unmount } = renderHook(() => useBilling('owner'));
  await waitFor(() => expect(result.current.plan).toBe('pro'));
  check.mockRejectedValue(new Error('Stripe indisponível'));
  await act(async () => { await result.current.refreshBilling(); });
  expect(result.current.plan).toBe('pro');
  expect(result.current.billingError).toBe('Stripe indisponível');
  expect(result.current.checking).toBe(false);
  unmount();
});