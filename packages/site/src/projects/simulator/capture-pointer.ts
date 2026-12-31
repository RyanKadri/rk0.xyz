/**
 * Keeps sending a pointer's events to an element, even if it wanders off. Browsers refuse if the pointer isn't real,
 * which happens when somebody uses the simulator from inside of the simulator.
 */
export function capturePointer(element: Element, pointerId: number) {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    // The simulated mouse can't leave the screen anyway
  }
}
