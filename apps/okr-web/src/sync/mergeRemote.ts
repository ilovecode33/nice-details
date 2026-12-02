import {
  canonicalJson,
  createSampleState,
  mergeStates,
  parseState,
  type OKRState,
} from "@ilovecode33/okr-shared";

/** Sample objectives are placeholders. A shared name does not make them real data. */
function withoutProfile(state: OKRState): OKRState {
  if (state.profile === undefined) return state;
  const { profile: _profile, ...rest } = state;
  return rest;
}

export type RemoteMergeResult =
  | { ok: true; next: OKRState; skipSend: boolean }
  | { ok: false; errorKey: "sync.newerVersion" | "sync.invalidState" };

/**
 * Parses and merges a remote state frame with local data.
 * A pristine first-run sample adopts the room's objectives rather than pushing sample data back.
 */
export function resolveRemoteState(
  localState: OKRState,
  rawRemote: unknown,
  adoptIfSample: boolean,
): RemoteMergeResult {
  const parsed = parseState(rawRemote);
  if (parsed.status === "newer") {
    return { ok: false, errorKey: "sync.newerVersion" };
  }
  if (parsed.status === "invalid") {
    return { ok: false, errorKey: "sync.invalidState" };
  }

  const remoteState = parsed.state;
  const pristineSample =
    canonicalJson(withoutProfile(localState)) === canonicalJson(createSampleState());
  const adopt = adoptIfSample && pristineSample;

  // Adopting keeps a locally configured profile name so the remote peer receives it too.
  const next = adopt
    ? mergeStates(
        localState.profile ? { ...remoteState, profile: localState.profile } : remoteState,
        remoteState,
      )
    : mergeStates(localState, remoteState);

  return {
    ok: true,
    next,
    skipSend: canonicalJson(next) === canonicalJson(remoteState),
  };
}
