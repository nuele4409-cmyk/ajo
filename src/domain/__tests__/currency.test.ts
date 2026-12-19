import { mask, naira, setCurrency } from '../format';
import { guides } from '../guides';

afterEach(() => setCurrency('NGN'));

test('amounts use the chosen symbol and never convert', () => {
  expect(naira(30000)).toBe('₦30,000');
  setCurrency('KES');
  expect(naira(30000)).toBe('KSh 30,000');
  expect(naira(-400000)).toBe('−KSh 400,000');
  setCurrency('GHS');
  expect(naira(1500, { sign: true })).toBe('+GH₵1,500');
  setCurrency('ZAR');
  expect(mask()).toBe('R •••••');
  setCurrency(undefined);
  expect(naira(5)).toBe('₦5');
});

test('guides follow the currency and the phone', () => {
  setCurrency('USD');
  expect(guides('ios')[0].sections[0].body).toContain('$30,000 every Friday. The pot is $300,000.');
  expect(guides('android')[3].intro).toContain('Google Drive');
  expect(guides('ios')[3].sections[2].body).toBe('Backups never come to us. Only your Apple ID can open them.');
});
