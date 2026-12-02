import { Suspense, lazy } from "react";
import { AlertDialog, Toast, type useToast } from "@ilovecode33/ui";
import type { OKRState, Objective, RealtimeStatus } from "@ilovecode33/okr-shared";
import { useOkrI18n } from "../i18n";
import type { useOkrStore } from "../useOkrStore";

const ObjectiveEditor = lazy(() =>
  import("./ObjectiveEditor").then((module) => ({
    default: module.ObjectiveEditor,
  })),
);
const SyncPanel = lazy(() =>
  import("./SyncPanel").then((module) => ({
    default: module.SyncPanel,
  })),
);

export interface AppConfirmation {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

/** Lazy sync/editor sheets, toast notifications, and destructive confirmation dialogs. */
export function AppOverlays({
  store,
  syncOpen,
  syncLink,
  onCloseSync,
  onDisconnectSync,
  onSyncStatusChange,
  editing,
  onSaveObjective,
  onCloseEditor,
  toast,
  confirmation,
  onCloseConfirmation,
}: {
  store: ReturnType<typeof useOkrStore>;
  syncOpen: boolean;
  syncLink: string;
  onCloseSync: () => void;
  onDisconnectSync: () => void;
  onSyncStatusChange: (status: RealtimeStatus | "idle") => void;
  editing: Objective | null | undefined;
  onSaveObjective: (objective: Objective) => void;
  onCloseEditor: () => void;
  toast: ReturnType<typeof useToast>;
  confirmation: AppConfirmation | null;
  onCloseConfirmation: () => void;
}) {
  const { t } = useOkrI18n();
  const state: OKRState | null = store.state;

  return (
    <>
      {state && (
        <Suspense fallback={null}>
          <SyncPanel
            key={syncLink || "sync-manual"}
            open={syncOpen}
            onClose={onCloseSync}
            onDisconnect={onDisconnectSync}
            state={state}
            initialRoom={syncLink}
            onStatusChange={onSyncStatusChange}
            loadStoredRoom={store.loadStoredRoom}
            saveStoredRoom={store.saveStoredRoom}
            clearStoredRoom={store.clearStoredRoom}
            loadStoredDeviceName={store.loadStoredDeviceName}
            saveStoredDeviceName={store.saveStoredDeviceName}
            onRemoteState={store.replaceState}
          />
        </Suspense>
      )}

      {state && editing !== undefined && (
        <Suspense fallback={null}>
          <ObjectiveEditor
            key={editing?.id ?? "new"}
            objective={editing}
            onSave={onSaveObjective}
            onClose={onCloseEditor}
          />
        </Suspense>
      )}

      {toast.toast && (
        <Toast
          key={toast.toast.id}
          tone={toast.toast.tone}
          message={
            toast.toast.count > 1
              ? t("toast.repeat", { message: toast.toast.message, count: toast.toast.count })
              : toast.toast.message
          }
          visible={toast.visible}
          onDismiss={toast.dismiss}
          onExited={toast.handleExited}
          dismissLabel={t("common.close")}
        />
      )}

      {confirmation && (
        <AlertDialog
          open
          onClose={onCloseConfirmation}
          title={confirmation.title}
          message={confirmation.message}
          confirmLabel={confirmation.confirmLabel}
          cancelLabel={t("common.cancel")}
          destructive
          onConfirm={confirmation.onConfirm}
        />
      )}
    </>
  );
}
