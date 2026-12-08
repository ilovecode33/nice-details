import { Suspense, lazy, useState } from "react";
import { AlertDialog, Toast, type useToast } from "@ilovecode33/ui";
import type { JournalEntry, OKRState, Objective, RealtimeStatus } from "@ilovecode33/okr-shared";
import { useOkrI18n } from "../i18n";
import type { useOkrStore } from "../useOkrStore";
import type { AiExportSelection } from "./AiExportSheet";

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
const AiExportSheet = lazy(() =>
  import("./AiExportSheet").then((module) => ({
    default: module.AiExportSheet,
  })),
);
const QuarterReviewSheet = lazy(() =>
  import("./QuarterReviewSheet").then((module) => ({
    default: module.QuarterReviewSheet,
  })),
);
const QuickSearchSheet = lazy(() =>
  import("./QuickSearchSheet").then((module) => ({
    default: module.QuickSearchSheet,
  })),
);

export interface AppConfirmation {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export interface AppToastAction {
  label: string;
  onAction: () => void;
}

/** Tracks an open/close session key so a sheet mounts fresh on open and stays mounted while closing. */
function useSheetSession(open: boolean): number {
  const [session, setSession] = useState({ key: 0, wasOpen: false });
  if (open && !session.wasOpen) {
    setSession({ key: session.key + 1, wasOpen: true });
  } else if (!open && session.wasOpen) {
    setSession((prev) => ({ ...prev, wasOpen: false }));
  }
  return session.key;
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
  aiExportOpen = false,
  onCopyAiPrompt,
  onCloseAiExport,
  quarterReviewOpen = false,
  onApplyQuarterReview,
  onCloseQuarterReview,
  searchOpen = false,
  onSearchSelectObjective,
  onSearchSelectJournal,
  onCloseSearch,
  toast,
  toastAction,
  onToastExited,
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
  aiExportOpen?: boolean;
  onCopyAiPrompt?: (selection: AiExportSelection) => void;
  onCloseAiExport?: () => void;
  quarterReviewOpen?: boolean;
  onApplyQuarterReview?: (nextState: OKRState) => void;
  onCloseQuarterReview?: () => void;
  searchOpen?: boolean;
  onSearchSelectObjective?: (objective: Objective) => void;
  onSearchSelectJournal?: (entry: JournalEntry) => void;
  onCloseSearch?: () => void;
  toast: ReturnType<typeof useToast>;
  toastAction?: AppToastAction | null;
  onToastExited?: () => void;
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

  const smartImportKey = useSheetSession(smartImportOpen);
  const aiExportKey = useSheetSession(aiExportOpen);
  const quarterReviewKey = useSheetSession(quarterReviewOpen);
  const searchKey = useSheetSession(searchOpen);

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
            onRemoteState={(next) => store.replaceState(next, "sync")}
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

      {state && smartImportKey > 0 && (
        <Suspense fallback={null}>
          <SmartImportSheet
            key={smartImportKey}
            open={smartImportOpen}
            state={state}
            onConfirm={onConfirmSmartImport}
            onClose={onCloseSmartImport}
          />
        </Suspense>
      )}

      {state && aiExportKey > 0 && onCopyAiPrompt && onCloseAiExport && (
        <Suspense fallback={null}>
          <AiExportSheet
            key={aiExportKey}
            open={aiExportOpen}
            objectives={store.objectives}
            journals={store.journals}
            onCopy={onCopyAiPrompt}
            onClose={onCloseAiExport}
          />
        </Suspense>
      )}

      {state && quarterReviewKey > 0 && onApplyQuarterReview && onCloseQuarterReview && (
        <Suspense fallback={null}>
          <QuarterReviewSheet
            key={quarterReviewKey}
            open={quarterReviewOpen}
            state={state}
            initialPeriod={store.period}
            onApply={onApplyQuarterReview}
            onClose={onCloseQuarterReview}
          />
        </Suspense>
      )}

      {state &&
        searchKey > 0 &&
        onSearchSelectObjective &&
        onSearchSelectJournal &&
        onCloseSearch && (
          <Suspense fallback={null}>
            <QuickSearchSheet
              key={searchKey}
              open={searchOpen}
              objectives={store.objectives}
              journals={store.journals}
              onSelectObjective={onSearchSelectObjective}
              onSelectJournal={onSearchSelectJournal}
              onClose={onCloseSearch}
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
          actionLabel={toastAction?.label}
          onAction={toastAction?.onAction}
          onDismiss={toast.dismiss}
          onExited={() => {
            toast.handleExited();
            onToastExited?.();
          }}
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
