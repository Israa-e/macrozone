import { useMemo } from 'react';
import { useScanLang } from '@/components/scan/ScanLang';
import type { SummaryLabels } from '@/utils/macros';

/** Daily-summary text labels in the current app language. */
export function useSummaryLabels(): SummaryLabels {
  const { ta } = useScanLang();
  return useMemo(
    () => ({
      title: ta('summary.title'),
      calories: ta('summary.calories'),
      protein: ta('summary.protein'),
      carbs: ta('summary.carbs'),
      fat: ta('summary.fat'),
      meals: (n: number) => ta('summary.meals', { n }),
      g: ta('common.g'),
    }),
    [ta],
  );
}
