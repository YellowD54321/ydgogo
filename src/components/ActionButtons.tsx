import {
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  Paper,
} from '@mui/material';
import { RestartAlt, ArrowBack, ArrowForward } from '@mui/icons-material';
import { useMove } from '@/hooks/useMove';
import { useState } from 'react';

const ActionButtons = () => {
  const { handleClear, handlePreviousStep, handleNextStep, buttonStates } =
    useMove();
  const { canClear, canPrevious, canNext } = buttonStates;
  const [openClearDialog, setOpenClearDialog] = useState(false);

  const handleClearClick = () => {
    setOpenClearDialog(true);
  };

  const handleCancelClear = () => {
    setOpenClearDialog(false);
  };

  const handleConfirmClear = () => {
    setOpenClearDialog(false);
    handleClear();
  };

  return (
    <>
      <Paper
        elevation={3}
        data-testid='move-controls'
        className='flex fixed bottom-4 left-1/2 z-10 gap-2 p-2 rounded-lg transform -translate-x-1/2'
      >
        <Tooltip title='Clear board'>
          <span>
            <IconButton
              aria-label='Clear board'
              onClick={handleClearClick}
              disabled={!canClear}
            >
              <RestartAlt />
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title='Previous move'>
          <span>
            <IconButton
              aria-label='Previous move'
              onClick={handlePreviousStep}
              disabled={!canPrevious}
            >
              <ArrowBack />
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title='Next move'>
          <span>
            <IconButton
              aria-label='Next move'
              onClick={handleNextStep}
              disabled={!canNext}
            >
              <ArrowForward />
            </IconButton>
          </span>
        </Tooltip>
      </Paper>

      <Dialog open={openClearDialog} onClose={handleCancelClear}>
        <DialogTitle>Clear board?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This removes every stone from the board.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelClear}>Cancel</Button>
          <Button onClick={handleConfirmClear} color='primary' autoFocus>
            Clear
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default ActionButtons;
