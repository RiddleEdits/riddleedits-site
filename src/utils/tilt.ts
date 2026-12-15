import type React from 'react';

export function handleTiltMove(e: React.MouseEvent<HTMLElement>): void {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const nx = (e.clientX - rect.left) / rect.width;
  const ny = (e.clientY - rect.top) / rect.height;
  const maxTilt = Number(el.dataset.tilt || 10);
  el.style.setProperty('--rx', `${(0.5 - ny) * -maxTilt}deg`);
  el.style.setProperty('--ry', `${(nx - 0.5) * -maxTilt}deg`);
  el.style.setProperty('--mx', `${nx * 100}%`);
  el.style.setProperty('--my', `${ny * 100}%`);
  el.dataset.pressed = 'true';
}

export function handleTiltLeave(e: React.MouseEvent<HTMLElement>): void {
  const el = e.currentTarget;
  el.style.setProperty('--rx', '0deg');
  el.style.setProperty('--ry', '0deg');
  delete el.dataset.pressed;
}
