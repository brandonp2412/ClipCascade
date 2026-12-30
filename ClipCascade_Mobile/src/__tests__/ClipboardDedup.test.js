import {
  createClipboardDedup,
  DUPLICATE_WINDOW_MS,
  ECHO_WINDOW_MS,
} from '../ClipboardDedup';

const clock = () => {
  let t = 1000;
  const now = () => t;
  now.advance = ms => {
    t += ms;
  };
  return now;
};

test('a re-copy of the last sent text is sent again after the burst', () => {
  const now = clock();
  const dedup = createClipboardDedup(now);
  expect(dedup.shouldSend('todo')).toBe(true);
  now.advance(DUPLICATE_WINDOW_MS + 1);
  expect(dedup.shouldSend('todo')).toBe(true);
});

test('the duplicate event Android raises for one copy is sent once', () => {
  const now = clock();
  const dedup = createClipboardDedup(now);
  expect(dedup.shouldSend('a')).toBe(true);
  now.advance(150);
  expect(dedup.shouldSend('a')).toBe(false);
});

test('applying an inbound payload does not echo it back', () => {
  const now = clock();
  const dedup = createClipboardDedup(now);
  expect(dedup.shouldApply('glass')).toBe(true);
  now.advance(300);
  expect(dedup.shouldSend('glass')).toBe(false);
  now.advance(ECHO_WINDOW_MS);
  expect(dedup.shouldSend('glass')).toBe(true);
});

test('a repeat of the last received payload is applied again later', () => {
  const now = clock();
  const dedup = createClipboardDedup(now);
  expect(dedup.shouldApply('x')).toBe(true);
  now.advance(100);
  expect(dedup.shouldApply('x')).toBe(false);
  now.advance(DUPLICATE_WINDOW_MS);
  expect(dedup.shouldApply('x')).toBe(true);
});

test('our own payload coming straight back is not applied', () => {
  const now = clock();
  const dedup = createClipboardDedup(now);
  expect(dedup.shouldSend('mine')).toBe(true);
  now.advance(200);
  expect(dedup.shouldApply('mine')).toBe(false);
});
