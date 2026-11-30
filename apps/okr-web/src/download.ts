/**
 * Saves an in-memory file through a temporary object URL and an `<a download>`
 * click, then releases the URL. Kept apart so the backup flow stays testable.
 */
export function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // Safari needs the URL alive until the download starts.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
