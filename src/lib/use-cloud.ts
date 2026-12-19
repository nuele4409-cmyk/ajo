import { useEffect, useState } from 'react';

import { cloudName, cloudState, type CloudState } from './cloud';

/** Why backups can't run yet, in the organiser's words. */
export function cloudProblem(state: CloudState | undefined): string | null {
  switch (state) {
    case 'needs-build':
      return `Backups to ${cloudName} need the full Ajo app. They don’t work in Expo Go.`;
    case 'needs-setup':
      return 'Google Drive backups aren’t set up in this version of Ajo yet.';
    case 'no-account':
      return 'Sign in to iCloud and turn on iCloud Drive in the Settings app, then come back.';
    case 'web':
      return 'Backups work in the Ajo phone app.';
    default:
      return null;
  }
}

export function useCloudState() {
  const [state, setState] = useState<CloudState | undefined>();
  const refresh = () => cloudState().then(setState, () => setState('needs-build'));
  useEffect(() => {
    let live = true;
    cloudState().then(
      (s) => live && setState(s),
      () => live && setState('needs-build'),
    );
    return () => {
      live = false;
    };
  }, []);
  return [state, refresh] as const;
}

