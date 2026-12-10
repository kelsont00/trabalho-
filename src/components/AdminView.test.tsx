import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

const { saved } = vi.hoisted(() => ({ saved: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  const mutation = { eq: () => mutation, select: () => mutation, single: saved };
  return {
    select: () => ({ order: async () => ({ data: [{ user_id: 'owner', email: 'owner@example.com', plan: 'starter', created_at: '2026-11-23' }], error: null }) }),
    update: () => mutation,
  };
} } }));
import AdminView from './AdminView';

beforeEach(() => saved.mockReset());
it('refreshes the shared plan only after the administrator update reads back successfully', async () => {
  saved.mockResolvedValue({ data: { plan: 'pro' }, error: null });
  const onPlanChanged = vi.fn().mockResolvedValue(undefined);
  render(<AdminView onPlanChanged={onPlanChanged} />);
  const selector = await screen.findByRole('combobox');
  fireEvent.change(selector, { target: { value: 'pro' } });
  await waitFor(() => expect(onPlanChanged).toHaveBeenCalledTimes(1));
  expect(selector).toHaveValue('pro');
});
it('does not report a changed plan when no row was updated', async () => {
  saved.mockResolvedValue({ data: null, error: null });
  const onPlanChanged = vi.fn();
  render(<AdminView onPlanChanged={onPlanChanged} />);
  const selector = await screen.findByRole('combobox');
  fireEvent.change(selector, { target: { value: 'pro' } });
  await waitFor(() => expect(saved).toHaveBeenCalled());
  await waitFor(() => expect(selector).not.toBeDisabled());
  expect(selector).toHaveValue('starter');
  expect(onPlanChanged).not.toHaveBeenCalled();
});