import { useCallback, useEffect, useRef, useState } from "react";

export function useTransientIds(durationMs = 4200) {
  const [ids, setIds] = useState<ReadonlySet<string>>(() => new Set());
  const timersRef = useRef(
    new Map<string, ReturnType<typeof setTimeout>>(),
  );

  const mark = useCallback(
    (values: readonly string[]) => {
      if (values.length === 0) {
        return;
      }

      setIds((previous) => {
        const next = new Set(previous);
        for (const value of values) {
          next.add(value);
        }
        return next;
      });

      for (const value of values) {
        const existing = timersRef.current.get(value);
        if (existing) {
          clearTimeout(existing);
        }

        const timer = setTimeout(() => {
          timersRef.current.delete(value);
          setIds((previous) => {
            if (!previous.has(value)) {
              return previous;
            }
            const next = new Set(previous);
            next.delete(value);
            return next;
          });
        }, durationMs);

        timersRef.current.set(value, timer);
      }
    },
    [durationMs],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  return [ids, mark] as const;
}
