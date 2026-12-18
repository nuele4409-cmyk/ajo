import { Txt } from './ui';

/** Two-line headline: plain first line, bold second, as in Figma ("Set up the / pot."). */
export function Headline({ a, b }: { a: string; b: string }) {
  return (
    <Txt variant="display" accessibilityRole="header">
      {a}
      {'\n'}
      <Txt variant="largeTitle">{b}</Txt>
    </Txt>
  );
}
