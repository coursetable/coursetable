import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { formatSeasonOption } from './ResultsItemCommon';
import type { Season } from '../../queries/graphql-types';

describe('formatSeasonOption', () => {
  it('shows the season icon and full term name in the menu', () => {
    const option = { value: '202701' as Season, label: 'Spring 2027' };
    const menuLabel = renderToStaticMarkup(
      formatSeasonOption(option, { context: 'menu' }),
    );

    expect(menuLabel).toContain('<svg');
    expect(menuLabel).toContain('</svg></span>Spring 2027');
    expect(formatSeasonOption(option, { context: 'value' })).toBe(
      'Spring 2027',
    );
  });
});
