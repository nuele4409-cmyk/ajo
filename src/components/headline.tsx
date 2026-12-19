import { Txt } from './ui';

/**
 * Two-part headline: plain words, then bold ones, as in Figma ("Set up the / pot.").
 * `inline` lets both parts wrap as one sentence ("How rounds **work.**").
 */
export function Headline({ a, b, center, inline }: { a: string; b: string; center?: boolean; inline?: boolean }) {
  return (
    <Txt variant="display" accessibilityRole="header" align={center ? 'center' : undefined}>
      {a}
      {inline ? ' ' : '\n'}
      <Txt variant="largeTitle">{b}</Txt>
    </Txt>
  );
}
