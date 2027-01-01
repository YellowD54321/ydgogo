import { createTheme } from '@mui/material/styles';

// Page background from src/index.css. MUI surfaces (dialogs, the move
// controls) use a slightly lighter grey so they stand out from the page.
export const PAGE_BACKGROUND = '#242424';
export const SURFACE_BACKGROUND = '#2e2e2e';

// MUI's dark red (#f44336) is below 4.5:1 on these greys, and it is the text
// color of the Delete button in the delete dialog. This lighter red passes.
const ERROR_RED = '#f28b82';

// The page is dark, so MUI must use its dark palette too. Without this every
// MUI component falls back to the light palette and draws dark text and icons
// on the dark page.
export const theme = createTheme({
  palette: {
    mode: 'dark',
    background: {
      default: PAGE_BACKGROUND,
      paper: SURFACE_BACKGROUND,
    },
    error: {
      main: ERROR_RED,
    },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        // In dark mode MUI lightens raised surfaces with a white overlay
        // (dialogs get much lighter), which lowers text contrast. Keep every
        // surface at SURFACE_BACKGROUND; the shadow still lifts it off the page.
        root: { backgroundImage: 'none' },
      },
    },
  },
});
