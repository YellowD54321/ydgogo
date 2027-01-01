import { getContrastRatio } from '@mui/material/styles';
import { theme, PAGE_BACKGROUND, SURFACE_BACKGROUND } from '@/theme';

// WCAG AA minimum for normal text.
const AA_TEXT = 4.5;

describe('theme', () => {
  it('uses the dark palette with the page background', () => {
    expect(theme.palette.mode).toBe('dark');
    expect(theme.palette.background.default).toBe(PAGE_BACKGROUND);
    expect(theme.palette.background.paper).toBe(SURFACE_BACKGROUND);
  });

  it('keeps dialogs and other raised surfaces at the surface grey', () => {
    expect(theme.components?.MuiPaper?.styleOverrides?.root).toEqual({
      backgroundImage: 'none',
    });
  });

  it.each([PAGE_BACKGROUND, SURFACE_BACKGROUND])(
    'keeps text readable on %s',
    (background) => {
      const { text, action, primary, error } = theme.palette;
      expect(getContrastRatio(text.primary, background)).toBeGreaterThanOrEqual(
        AA_TEXT,
      );
      expect(
        getContrastRatio(text.secondary, background),
      ).toBeGreaterThanOrEqual(AA_TEXT);
      expect(
        getContrastRatio(action.active, background),
      ).toBeGreaterThanOrEqual(AA_TEXT);
      expect(getContrastRatio(primary.main, background)).toBeGreaterThanOrEqual(
        AA_TEXT,
      );
      expect(getContrastRatio(error.main, background)).toBeGreaterThanOrEqual(
        AA_TEXT,
      );
    },
  );
});
