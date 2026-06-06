export function useSwipe(onLeft: () => void, onRight: () => void, threshold = 50) {
  let startX = 0;

  function onTouchStart(e: React.TouchEvent) {
    startX = e.touches[0].clientX;
  }

  function onTouchEnd(e: React.TouchEvent) {
    const endX = e.changedTouches[0].clientX;
    const deltaX = endX - startX;
    if (Math.abs(deltaX) > threshold) {
      if (deltaX > 0) {
        onRight();
      } else {
        onLeft();
      }
    }
  }

  return { onTouchStart, onTouchEnd };
}
