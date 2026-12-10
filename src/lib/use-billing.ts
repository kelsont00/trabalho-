import { useCallback, useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { checkBilling } from './billing.functions';

export function useBilling(userId?: string) {
  const check = useServerFn(checkBilling);
  const [billing, setBilling] = useState({ plan: 'starter', subscribed: false, subscriptionEnd: null as string | null, cancelling: false });
  const [billingError, setBillingError] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const refreshBilling = useCallback(async () => {
    if (!userId) return;
    setChecking(true);
    try {
      const result = await check();
      setBilling(result);
      setBillingError(result.billingWarning || '');
      setCheckedAt(new Date());
    } catch (error) {
      setBillingError(error instanceof Error ? error.message : 'Não foi possível verificar a assinatura.');
    } finally { setChecking(false); }
  }, [check, userId]);
  useEffect(() => {
    if (!userId) return;
    void refreshBilling();
    const timer = window.setInterval(() => { void refreshBilling(); }, 60000);
    const onFocus = () => { void refreshBilling(); };
    window.addEventListener('focus', onFocus);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', onFocus); };
  }, [userId, refreshBilling]);
  return { ...billing, billingError, checking, checkedAt, refreshBilling };
}