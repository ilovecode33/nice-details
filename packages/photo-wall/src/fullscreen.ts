interface FullscreenCapableElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface FullscreenCapableDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

export function isFullscreen(): boolean {
  const doc = document as FullscreenCapableDocument;
  return Boolean(document.fullscreenElement ?? doc.webkitFullscreenElement);
}

/**
 * Enter true browser fullscreen (hides browser chrome) on the whole document.
 * Must be called synchronously from a user gesture, such as a click.
 * Rejections (browser policy, unsupported like iOS Safari) are swallowed:
 * callers fall back to their windowed presentation.
 */
export async function enterFullscreen(): Promise<void> {
  if (isFullscreen()) return;

  const element = document.documentElement as FullscreenCapableElement;
  try {
    if (element.requestFullscreen) {
      await element.requestFullscreen({ navigationUI: "hide" });
      return;
    }
    if (element.webkitRequestFullscreen) {
      await element.webkitRequestFullscreen();
    }
  } catch {
    // Silent: fullscreen is best-effort decoration for a wall display.
  }
}

export async function exitFullscreen(): Promise<void> {
  const doc = document as FullscreenCapableDocument;
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Silent, same rationale as enterFullscreen.
  }
}
