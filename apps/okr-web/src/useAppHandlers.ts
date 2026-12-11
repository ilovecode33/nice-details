import type { Dispatch, SetStateAction } from "react";
import type { HistoryEntry, JournalEntry, Objective, OKRState } from "@ilovecode33/okr-shared";
import type { useToast } from "@ilovecode33/ui";
import { copyActiveOkrsForAi } from "./aiCopy";
import type { AiExportSelection } from "./components/AiExportSheet";
import type { AppConfirmation, AppToastAction } from "./components/AppOverlays";
import type { useOkrI18n } from "./i18n";
import type { useAppNavigation } from "./useAppNavigation";
import type { useOkrStore } from "./useOkrStore";

export interface AppHandlerDeps {
  store: ReturnType<typeof useOkrStore>;
  nav: ReturnType<typeof useAppNavigation>;
  toast: ReturnType<typeof useToast>;
  t: ReturnType<typeof useOkrI18n>["t"];
  intlLocale: string;
  appVersion: string;
  setEditing: Dispatch<SetStateAction<Objective | null | undefined>>;
  setSmartImportOpen: Dispatch<SetStateAction<boolean>>;
  setAiExportOpen: Dispatch<SetStateAction<boolean>>;
  setQuarterReviewOpen: Dispatch<SetStateAction<boolean>>;
  setToastAction: Dispatch<SetStateAction<AppToastAction | null>>;
  setConfirmation: Dispatch<SetStateAction<AppConfirmation | null>>;
}

/** Action handlers wiring store mutations to toasts, confirmations, and overlays. */
export function useAppHandlers(deps: AppHandlerDeps) {
  const {
    store,
    nav,
    toast,
    t,
    intlLocale,
    appVersion,
    setEditing,
    setSmartImportOpen,
    setAiExportOpen,
    setQuarterReviewOpen,
    setToastAction,
    setConfirmation,
  } = deps;

  function handleUpdateKeyResult(objectiveId: string, krId: string, current: number) {
    store.updateKeyResult(objectiveId, krId, current);
    toast.show(t("toast.progressSaved"), "success");
  }

  function handleSaveObjective(next: Objective) {
    store.saveObjective(next);
    setEditing(undefined);
    toast.show(t("toast.objectiveSaved"), "success");
  }

  function handleConfirmSmartImport(nextState: OKRState) {
    const before = store.state;
    store.replaceState(nextState, "smart_import");
    setSmartImportOpen(false);
    setToastAction(
      before
        ? {
            label: t("common.undo"),
            onAction: () => {
              store.replaceState(before, "restore");
              setToastAction(null);
              toast.show(t("toast.smartImportUndone"), "success");
            },
          }
        : null,
    );
    toast.show(t("toast.smartImportApplied"), "success");
  }

  function handleApplyQuarterReview(nextState: OKRState) {
    store.replaceState(nextState, "quarter_review");
    setQuarterReviewOpen(false);
    setToastAction(null);
    toast.show(t("toast.quarterReviewSaved"), "success");
  }

  function handleOpenJournal(entry: JournalEntry) {
    nav.openJournalEntry(entry.id);
  }

  function askToRestoreHistory(entry: HistoryEntry) {
    const time = new Date(entry.createdAt).toLocaleString(intlLocale);
    setConfirmation({
      title: t("confirm.restoreHistory.title"),
      message: t("confirm.restoreHistory.message", { time }),
      confirmLabel: t("common.restore"),
      onConfirm: () => {
        store.restoreHistory(entry);
        setToastAction(null);
        toast.show(t("toast.historyRestored"), "success");
      },
    });
  }

  function handleSaveJournalEntry(next: JournalEntry) {
    store.saveJournalEntry(next);
    nav.setJournalEditingId(null);
    toast.show(t("toast.journalSaved"), "success");
  }

  function handleSaveUserName(rawName: string): string {
    const result = store.saveUserName(rawName);
    if (result.changed) toast.show(t("toast.nameSaved"), "success");
    return result.normalized;
  }

  async function handleExportBackup() {
    const ok = await store.exportBackup(appVersion);
    toast.show(t(ok ? "backup.done" : "backup.failed"), ok ? "success" : "danger");
  }

  async function handleCopyActiveOkrs(selection: AiExportSelection) {
    const result = await copyActiveOkrsForAi(store.objectives, {
      ownerName: store.sharedName,
      locale: intlLocale,
      mode: selection.mode,
      journals: store.journals,
      journalDays: selection.journalDays,
      t,
    });
    setToastAction(null);
    if (result === "copied") {
      setAiExportOpen(false);
      toast.show(t("toast.activeOkrsCopied"), "success");
    } else if (result === "failed") {
      toast.show(t("toast.copyFailed"), "danger");
    }
  }

  function askToDeleteObjective(objective: Objective) {
    setConfirmation({
      title: t("confirm.deleteObjective.title"),
      message: t("confirm.deleteObjective.message", { title: objective.title }),
      confirmLabel: t("common.delete"),
      onConfirm: () => store.removeObjective(objective.id),
    });
  }

  function askToDeleteJournalEntry(entry: JournalEntry) {
    const label = entry.title.trim() || entry.date;
    setConfirmation({
      title: t("confirm.deleteJournal.title"),
      message: t("confirm.deleteJournal.message", { title: label }),
      confirmLabel: t("common.delete"),
      onConfirm: () => {
        store.removeJournalEntry(entry.id);
        if (nav.journalEditingId === entry.id) nav.setJournalEditingId(null);
      },
    });
  }

  function askToReset() {
    setConfirmation({
      title: t("confirm.reset.title"),
      message: t("confirm.reset.message"),
      confirmLabel: t("common.reset"),
      onConfirm: store.resetToSample,
    });
  }

  return {
    handleUpdateKeyResult,
    handleSaveObjective,
    handleConfirmSmartImport,
    handleApplyQuarterReview,
    handleOpenJournal,
    askToRestoreHistory,
    handleSaveJournalEntry,
    handleSaveUserName,
    handleExportBackup,
    handleCopyActiveOkrs,
    askToDeleteObjective,
    askToDeleteJournalEntry,
    askToReset,
  };
}
