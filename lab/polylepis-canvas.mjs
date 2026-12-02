// Intermediate textures can live on the UI thread or in the drawing worker.
export function makeCanvas() {
  return typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
}

export async function loadTexture(url) {
  if (typeof Image === 'function') {
    const image = new Image();
    image.src = url.href;
    await image.decode();
    return image;
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error('Bark texture unavailable');
  return createImageBitmap(await response.blob());
}
