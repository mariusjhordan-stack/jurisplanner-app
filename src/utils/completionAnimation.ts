const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

/** Lo completado da un pequeño salto y suelta unas chispas desde su casilla. */
export function animateCompletion(element: HTMLElement | null): void {
  if (!element || typeof element.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  element.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.02)' }, { transform: 'scale(1)' }], { duration: 260, easing: EASE_OUT });

  const mark = (element.matches('button') ? element.firstElementChild : element.querySelector('button')) ?? element;
  const box = mark.getBoundingClientRect();
  for (let index = 0; index < 8; index += 1) {
    const spark = document.createElement('i');
    spark.className = 'spark';
    spark.dataset.tone = String(index % 2);
    spark.style.left = `${box.left + box.width / 2}px`;
    spark.style.top = `${box.top + box.height / 2}px`;
    document.body.append(spark);
    const angle = (index / 8) * Math.PI * 2 + 0.3;
    const reach = 26 + (index % 3) * 9;
    const animation = spark.animate([
      { transform: 'translate(-50%, -50%) scale(0.9)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * reach}px), calc(-50% + ${Math.sin(angle) * reach}px)) scale(0.4)`, opacity: 0 },
    ], { duration: 560, easing: EASE_OUT, fill: 'forwards' });
    animation.finished.then(() => spark.remove(), () => spark.remove());
  }
}
