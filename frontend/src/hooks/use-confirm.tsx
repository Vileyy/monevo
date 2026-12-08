import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { IconName } from '@/lib/categories';
import { useTranslation } from '@/i18n';

/** After this long, the dialog stops being a dead end and can be dismissed. */
export const DEFAULT_CONFIRM_TIMEOUT_MS = 15_000;

export interface ConfirmOptions {
  title: string;
  message?: string;
  /** Defaults to `common.confirm`. */
  confirmLabel?: string;
  /** Defaults to `common.cancel`. */
  cancelLabel?: string;
  /** Danger palette for destructive actions. */
  destructive?: boolean;
  icon?: IconName;
  /**
   * How long the action may block the dialog before cancel is enabled again.
   * `0` disables the safety timeout. Defaults to 15s.
   */
  timeoutMs?: number;
  /** Runs while the dialog is in its loading state. */
  onConfirm: () => void | Promise<void>;
  /** Called when `onConfirm` rejects; the dialog always closes first. */
  onError?: (error: unknown) => void;
}

interface PendingConfirm extends ConfirmOptions {
  confirmLabel: string;
  cancelLabel: string;
}

/**
 * Themed confirmation dialog shared by every destructive flow.
 *
 * ```tsx
 * const { confirm, confirmDialog } = useConfirm();
 * confirm({ title, message, destructive: true, onConfirm: remove });
 * return <>{confirmDialog}</>;
 * ```
 *
 * The dialog is mounted by the screen that owns the action (not at the root):
 * a second root-level `Modal` cannot reliably present over an already open
 * sheet on iOS.
 *
 * If the async action never settles, the dialog can be cancelled after
 * `timeoutMs`; the request keeps running, but its late result is ignored.
 */
export function useConfirm() {
  const { t } = useTranslation();
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const [loading, setLoading] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const pendingRef = useRef<PendingConfirm | null>(null);
  /** Id of the action currently in flight, `null` when the dialog is idle. */
  const busyRef = useRef<number | null>(null);
  const timedOutRef = useRef(false);
  const runSeqRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimer();
    };
  }, [clearTimer]);

  const close = useCallback(() => {
    // A running action owns the dialog until it settles or times out.
    if (busyRef.current !== null && !timedOutRef.current) return;

    clearTimer();
    // Free the UI so another confirmation can start; a late result from the
    // abandoned action is discarded because its run id no longer matches.
    busyRef.current = null;
    timedOutRef.current = false;
    pendingRef.current = null;
    if (!mountedRef.current) return;
    setTimedOut(false);
    setLoading(false);
    setPending(null);
  }, [clearTimer]);

  const startTimeout = useCallback(
    (runId: number, timeoutMs: number) => {
      clearTimer();
      if (timeoutMs <= 0) return;
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        if (!mountedRef.current || busyRef.current !== runId) return;
        timedOutRef.current = true;
        setTimedOut(true);
      }, timeoutMs);
    },
    [clearTimer],
  );

  const confirm = useCallback(
    (options: ConfirmOptions) => {
      // One dialog at a time; a second request while one is open is ignored.
      if (pendingRef.current || busyRef.current !== null) return;

      const next: PendingConfirm = {
        ...options,
        confirmLabel: options.confirmLabel ?? t('common.confirm'),
        cancelLabel: options.cancelLabel ?? t('common.cancel'),
      };
      pendingRef.current = next;
      timedOutRef.current = false;
      setPending(next);
      setLoading(false);
      setTimedOut(false);
    },
    [t],
  );

  const handleConfirm = useCallback(async () => {
    // Synchronous guard: two rapid taps must never start the action twice.
    if (busyRef.current !== null) return;
    const current = pendingRef.current;
    if (!current) return;

    const runId = runSeqRef.current + 1;
    runSeqRef.current = runId;
    busyRef.current = runId;
    setLoading(true);
    startTimeout(runId, current.timeoutMs ?? DEFAULT_CONFIRM_TIMEOUT_MS);

    try {
      await current.onConfirm();
    } catch (error) {
      current.onError?.(error);
    } finally {
      // Ignore results from an action the user walked away from.
      if (busyRef.current === runId) {
        busyRef.current = null;
        clearTimer();
        if (mountedRef.current) {
          timedOutRef.current = false;
          setTimedOut(false);
          setLoading(false);
          pendingRef.current = null;
          setPending(null);
        }
      }
    }
  }, [clearTimer, startTimeout]);

  const confirmDialog: React.ReactElement | null = pending ? (
    <ConfirmDialog
      visible
      title={pending.title}
      message={pending.message}
      confirmLabel={pending.confirmLabel}
      cancelLabel={pending.cancelLabel}
      destructive={pending.destructive}
      loading={loading}
      dismissible={!loading || timedOut}
      icon={pending.icon}
      onConfirm={() => {
        void handleConfirm();
      }}
      onCancel={close}
    />
  ) : null;

  return { confirm, confirmDialog };
}
