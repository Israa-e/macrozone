import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

/**
 * Runs `load` whenever the screen gains focus, like `useFocusEffect`, but also guarantees it runs once after mount.
 * On a real device, a tab screen that mounted right after the signed-out -> app switch (e.g. "Continue as guest") never
 * got its first focus event, so screens that load only on focus stayed on their loading view until another tab was
 * opened. The fallback only fires when no focus event arrived shortly after mount, so normal loads are not doubled.
 * Pass a stable (`useCallback`) function.
 */
export function useFocusLoad(load: () => void) {
  const ran = useRef(false);

  useFocusEffect(
    useCallback(() => {
      ran.current = true;
      load();
    }, [load]),
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (ran.current) return;
      ran.current = true;
      load();
    }, 400);
    return () => clearTimeout(timer);
  }, [load]);
}
