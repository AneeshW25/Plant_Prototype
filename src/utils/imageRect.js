/**
 * Computes the rendered image rectangle inside a container box,
 * handling object-fit ('contain' or 'cover') letterboxing/cropping.
 */
export function computeRenderedImageRect(
  containerWidth,
  containerHeight,
  naturalWidth,
  naturalHeight,
  objectFit = 'contain'
) {
  if (!containerWidth || !containerHeight || !naturalWidth || !naturalHeight) {
    return null;
  }

  const scale =
    objectFit === 'cover'
      ? Math.max(containerWidth / naturalWidth, containerHeight / naturalHeight)
      : Math.min(containerWidth / naturalWidth, containerHeight / naturalHeight);

  const width = naturalWidth * scale;
  const height = naturalHeight * scale;
  const left = (containerWidth - width) / 2;
  const top = (containerHeight - height) / 2;

  return { left, top, width, height };
}

/**
 * Converts viewport pointer coordinates to percentage coordinates (0-100)
 * relative to the live rendered image DOMRect.
 */
export function clientPointToImagePercent(clientX, clientY, renderedDomRect) {
  if (!renderedDomRect || !renderedDomRect.width || !renderedDomRect.height) {
    return null;
  }
  const rawX = ((clientX - renderedDomRect.left) / renderedDomRect.width) * 100;
  const rawY = ((clientY - renderedDomRect.top) / renderedDomRect.height) * 100;
  return {
    x: Math.round(Math.min(100, Math.max(0, rawX)) * 100) / 100,
    y: Math.round(Math.min(100, Math.max(0, rawY)) * 100) / 100
  };
}

/**
 * Computes next zoom level (1 -> 2 -> 3 -> 1) and focal transform-origin (%)
 * when a user double-clicks a specimen image stage.
 */
export function getNextDoubleClickZoom(event, currentZoom, currentOrigin = { x: 50, y: 50 }) {
  if (currentZoom >= 2.9) {
    return { zoomLevel: 1, zoomOrigin: { x: 50, y: 50 } };
  }

  let nextOrigin = currentOrigin;
  if (currentZoom <= 1.05 && event?.currentTarget) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      nextOrigin = {
        x: Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100)),
        y: Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100))
      };
    }
  }

  const nextZoom = currentZoom < 1.9 ? 2 : 3;
  return { zoomLevel: nextZoom, zoomOrigin: nextOrigin };
}
