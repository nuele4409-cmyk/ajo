import { mask, naira } from '@/domain/format';
import { useStore } from './store';

/** Money formatter that respects Settings › Hide Amounts. */
export function useMoney() {
  const { data } = useStore();
  return (n: number, opts?: { sign?: boolean }) => (data.hideAmounts ? mask() : naira(n, opts));
}
