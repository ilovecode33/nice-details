/**
 * Imports the views behind `React.lazy` during idle time. Dynamic imports are
 * idempotent, so doing this after first paint removes the later route delay
 * without changing which bundle renders the view.
 */
export function prefetchLazyViews(): void {
  void import('@ilovecode33/editor-core');
  void import('./components/ObjectiveCard');
  void import('./components/ObjectiveEditor');
  void import('./components/SyncPanel');
  void import('./components/QrCode');
  void import('./components/QrScanner');
}
