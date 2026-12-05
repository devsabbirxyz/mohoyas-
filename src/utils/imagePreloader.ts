/**
 * Background image preloader using img.decode() and font readiness
 * to prevent any pop-in when transitioning between screens.
 */

export async function preloadAllAssets(urls: string[]): Promise<void> {
  const uniqueUrls = Array.from(new Set(urls));

  const imagePromises = uniqueUrls.map(
    (src) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        if (typeof img.decode === 'function') {
          img
            .decode()
            .then(() => resolve())
            .catch(() => resolve());
        } else {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        }
      })
  );

  const fontPromise =
    typeof document !== 'undefined' && 'fonts' in document
      ? document.fonts.ready.then(() => undefined).catch(() => undefined)
      : Promise.resolve();

  await Promise.all([...imagePromises, fontPromise]);
}
