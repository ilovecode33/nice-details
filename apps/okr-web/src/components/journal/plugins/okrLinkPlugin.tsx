import { useEffect } from "react";
import { reactReferencePlugin, useReferenceActions } from "@ilovecode33/editor-core/react";
import { Button } from "@ilovecode33/ui";
import { Link2 } from "lucide-react";
import { useOkrI18n } from "../../../i18n";
import { OkrLinkPicker } from "../OkrLinkPicker";
import { resolveReferenceLabel, toEditorReference } from "../journalLinks";
import type { JournalEditorPlugin, JournalPluginContext } from "./types";

const OKR_LINK_OVERLAY_ID = "okr-link";

function OkrLinkToolbarButton({ ctx }: { ctx: JournalPluginContext }) {
  const { t } = useOkrI18n();
  return (
    <Button
      variant="plain"
      size="compact"
      icon={<Link2 size={16} />}
      disabled={ctx.readonly}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => ctx.setOpenOverlayId(OKR_LINK_OVERLAY_ID)}
    >
      {t("journal.editor.linkOkr")}
    </Button>
  );
}

function OkrLinkOverlay({ ctx }: { ctx: JournalPluginContext }) {
  const { insertReference, focus } = useReferenceActions();
  return (
    <OkrLinkPicker
      open={ctx.openOverlayId === OKR_LINK_OVERLAY_ID}
      objectives={ctx.objectives}
      onClose={() => ctx.setOpenOverlayId(null)}
      onSelect={(link, label) => {
        insertReference(toEditorReference(link, label));
        focus();
      }}
    />
  );
}

function OkrReferenceLabelSync({ ctx }: { ctx: JournalPluginContext }) {
  const { updateReferenceLabels } = useReferenceActions();

  useEffect(() => {
    updateReferenceLabels((ref) => resolveReferenceLabel(ref, ctx.objectives));
  }, [ctx.objectives, updateReferenceLabels]);

  return null;
}

/**
 * Journal editor plugin that lets users pick an Objective or Key Result and
 * insert it as an atomic inline `DecoratorNode` chip inside the editor.
 */
export const okrLinkPlugin: JournalEditorPlugin = {
  id: "okrLink",
  editorPlugin: reactReferencePlugin,
  renderToolbarControl: (ctx) => <OkrLinkToolbarButton key="okrLink" ctx={ctx} />,
  renderOverlay: (ctx) => <OkrLinkOverlay key="okrLink-picker" ctx={ctx} />,
  renderEffect: (ctx) => <OkrReferenceLabelSync key="okrLink-sync" ctx={ctx} />,
};
