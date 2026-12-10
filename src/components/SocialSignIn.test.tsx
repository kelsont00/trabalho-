import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const { signInWithOAuth } = vi.hoisted(() => ({ signInWithOAuth: vi.fn().mockResolvedValue({ redirected: true }) }));
vi.mock('@/integrations/lovable', () => ({ lovable: { auth: { signInWithOAuth } } }));
import SocialSignIn from './SocialSignIn';

afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe('social account access', () => {
  it.each(['google', 'apple'] as const)('starts %s sign-in through the managed helper with a public return URL', async (provider) => {
    render(<SocialSignIn />);
    fireEvent.click(screen.getByRole('button', { name: provider === 'google' ? 'Continuar com Google' : 'Continuar com Apple' }));
    await waitFor(() => expect(signInWithOAuth).toHaveBeenCalledWith(provider, { redirect_uri: window.location.origin }));
  });
});