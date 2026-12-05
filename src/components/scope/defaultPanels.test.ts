import { describe, expect, it } from 'vitest';

import { defaultPanels } from '@/components/scope/defaultPanels';

describe('default panels', () => {
  it('shows reference and measured response above the control signal in STEP', () => {
    expect(defaultPanels('STEP').map((panel) => panel.signals)).toEqual([['ref', 'y'], ['u']]);
  });

  it('shows reference and measured response above the error in TRACKING', () => {
    expect(defaultPanels('TRACKING').map((panel) => panel.signals)).toEqual([['ref', 'y'], ['e']]);
  });
});
