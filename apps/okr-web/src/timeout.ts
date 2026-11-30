/**
 * Rejects when `promise` takes longer than `ms`, with `message` as the error.
 * Used to keep a cold storage open (slow disks, or a WebKit process that was
 * evicted while the app sat unused) from leaving the app on its loading state
 * forever; the caller can then offer a retry instead.
 */
export function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(message));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
