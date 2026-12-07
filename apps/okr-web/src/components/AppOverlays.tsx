import { Suspense, lazy, useState } from "react";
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
const SmartImportSheet = lazy(() =>
  import("./SmartImportSheet").then((module) => ({
    default: module.SmartImportSheet,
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
  smartImportOpen,
  onConfirmSmartImport,
  onCloseSmartImport,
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
  smartImportOpen: boolean;
  onConfirmSmartImport: (nextState: OKRState) => void;
  onCloseSmartImport: () => void;
  toast: ReturnType<typeof useToast>;
  confirmation: AppConfirmation | null;
  onCloseConfirmation: () => void;
}) {
  const { t } = useOkrI18n();
  const state: OKRState | null = store.state;

  // Preserve the last mounted overlay props across `open: true -> false` so mobile close
  // transitions animate smoothly instead of unmounting immediately.
  const editorOpen = editing !== undefined;
  const [editorSession, setEditorSession] = useState<{
    key: number;
    objective: Objective | null;
    wasOpen: boolean;
  }>({ key: 0, objective: null, wasOpen: false });
  if (editorOpen && (!editorSession.wasOpen || editorSession.objective !== editing)) {
    setEditorSession({
      key: editorSession.key + 1,
      objective: editing,
      wasOpen: true,
    });
  } else if (!editorOpen && editorSession.wasOpen) {
    setEditorSession((prev) => ({ ...prev, wasOpen: false }));
  }

  const [smartImportSession, setSmartImportSession] = useState({ key: 0, wasOpen: false });
  if (smartImportOpen && !smartImportSession.wasOpen) {
    setSmartImportSession({ key: smartImportSession.key + 1, wasOpen: true });
  } else if (!smartImportOpen && smartImportSession.wasOpen) {
    setSmartImportSession((prev) => ({ ...prev, wasOpen: false }));
  }

  const [lastConfirmation, setLastConfirmation] = useState<AppConfirmation | null>(null);
  if (confirmation && confirmation !== lastConfirmation) {
    setLastConfirmation(confirmation);
  }
  const activeConfirmation = confirmation ?? lastConfirmation;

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

      {state && editorSession.key > 0 && (
        <Suspense fallback={null}>
          <ObjectiveEditor
            key={editorSession.key}
            open={editorOpen}
            objective={editorSession.objective}
            onSave={onSaveObjective}
            onClose={onCloseEditor}
          />
        </Suspense>
      )}

      {state && smartImportSession.key > 0 && (
        <Suspense fallback={null}>
          <SmartImportSheet
            key={smartImportSession.key}
            open={smartImportOpen}
            state={state}
            onConfirm={onConfirmSmartImport}
            onClose={onCloseSmartImport}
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

      {activeConfirmation && (
        <AlertDialog
          open={confirmation !== null}
          onClose={onCloseConfirmation}
          title={activeConfirmation.title}
          message={activeConfirmation.message}
          confirmLabel={activeConfirmation.confirmLabel}
          cancelLabel={t("common.cancel")}
          destructive
          onConfirm={activeConfirmation.onConfirm}
        />
      )}
    </>
  );
}
