import type {
  FeedbackEvent,
  FeedbackState,
  PortableComponent,
  Semantics,
} from "@ilovecode33/ui-types";

/** Presentational reducer for one notification. */
export function feedbackReducer(state: FeedbackState, event: FeedbackEvent): FeedbackState {
  switch (event.type) {
    case "show":
      return {
        tone: event.tone,
        message: event.message,
        visible: true,
        actionLabel: event.actionLabel,
      };
    case "dismiss":
      return { ...state, visible: false };
  }
}

/** Map feedback state to an ARIA live role (`alert` for `danger`, `status` otherwise). */
export function feedbackSemantics(state: FeedbackState): Semantics {
  return { role: state.tone === "danger" ? "alert" : "status", label: state.message };
}

/** Portable definition of Toast/Banner: initial state, reducer, and role mapping. */
export const feedbackContract: PortableComponent<FeedbackState, FeedbackEvent> = {
  name: "Toast / Banner",
  swiftUI: "Overlay with accessibility announcement",
  initial: () => ({ tone: "info", message: "", visible: false }),
  reduce: feedbackReducer,
  semantics: feedbackSemantics,
};
