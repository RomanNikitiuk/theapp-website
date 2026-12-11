// WCAG 2.2 AA contrast for the colour pairs the design actually uses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/assets/css/site.css', 'utf8');
const token = (name) => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`token --${name} not found`);
  return m[1];
};

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const pairs = [
  // [foreground, background, minimum, where]
  ['text', 'bg', 4.5, 'body text'],
  ['text-2', 'bg', 4.5, 'nav links'],
  ['muted', 'bg', 4.5, 'lead / card text on white'],
  ['muted-strong', 'surface', 4.5, 'footer text'],
  ['text', 'surface', 4.5, 'footer titles'],
  ['primary-hover', 'bg', 4.5, 'eyebrow, “learn more” links'],
  ['primary-hover', 'surface', 4.5, 'footer link hover'],
  ['bg', 'primary', 4.5, 'white text on primary button'],
  ['bg', 'primary-hover', 4.5, 'white text on hovered primary button'],
  ['bg', 'dark', 4.5, 'white text on dark sections'],
  ['primary', 'bg', 3, 'focus ring and icons (non-text)'],
];

for (const [fg, bg, min, where] of pairs) {
  test(`contrast ${fg} on ${bg} ≥ ${min} (${where})`, () => {
    const r = ratio(token(fg), token(bg));
    assert.ok(r >= min, `${r.toFixed(2)}:1 < ${min}:1`);
  });
}
