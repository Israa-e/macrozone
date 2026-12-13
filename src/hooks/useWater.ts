import { getWaterToday, setWaterToday } from '@/storage/water';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/** Today's water glasses, reloaded whenever the screen gains focus (so it rolls over at midnight). */
export function useWater() {
  const [glasses, setGlasses] = useState(0);

  useFocusEffect(
    useCallback(() => {
      getWaterToday().then(setGlasses);
    }, []),
  );

  const change = useCallback(async (delta: number) => {
    const current = await getWaterToday();
    const next = await setWaterToday(current + delta);
    setGlasses(next);
  }, []);

  return { glasses, add: () => change(1), remove: () => change(-1) };
}
