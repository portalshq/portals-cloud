/**
 * Return each Dark Void boundary crossed between two scroll positions, in travel order.
 * @param {number} previousScrollY
 * @param {number} currentScrollY
 * @param {number} start
 * @param {number} end
 * @returns {{ position: number; active: boolean }[]}
 */
export function getDarkVoidBoundaryCrossings(previousScrollY, currentScrollY, start, end) {
  if (previousScrollY === currentScrollY) return [];

  const scrollingDown = currentScrollY > previousScrollY;
  const boundaries = scrollingDown
    ? [{ position: start, active: true }, { position: end, active: false }]
    : [{ position: end, active: true }, { position: start, active: false }];

  return boundaries
    .filter(({ position }) => scrollingDown
      ? position > previousScrollY && position <= currentScrollY
      : position > currentScrollY && position <= previousScrollY)
    .sort((left, right) => scrollingDown
      ? left.position - right.position
      : right.position - left.position);
}
