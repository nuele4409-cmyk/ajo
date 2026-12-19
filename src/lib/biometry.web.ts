// Browsers get the passcode only.
export type Biometry = { available: boolean; label: string };
const NONE: Biometry = { available: false, label: 'Passcode' };

export const biometry = async (): Promise<Biometry> => NONE;
export const authenticate = async (_prompt?: string) => false;
export const useBiometry = (): Biometry | undefined => NONE;
