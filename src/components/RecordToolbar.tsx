import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { IconButton, TextField, Snackbar, Alert, Tooltip } from '@mui/material';
import { Save, Check, Edit } from '@mui/icons-material';
import { useAuth } from '@/hooks/useAuth';
import { useMove } from '@/hooks/useMove';
import { updateRecord } from '@/services/api/recordsApi';
import { ISerializedMoveTree } from '@/models/serialize/types';
import {
  MAX_TITLE_LENGTH,
  isInvalidTitleError,
  normalizeTitle,
} from '@/utils/recordTitle';

interface RecordToolbarProps {
  recordId: string;
  title: string;
  onTitleChange: (title: string) => void;
}

export default function RecordToolbar({
  recordId,
  title,
  onTitleChange,
}: RecordToolbarProps) {
  const auth = useAuth();
  const { moveTree } = useMove();
  const queryClient = useQueryClient();
  const token = auth.token!;

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  // 開始編輯前的標題；確認時標題是空的就退回這個
  const [titleBeforeEdit, setTitleBeforeEdit] = useState(title);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    severity: 'success' | 'error';
    message: string;
  }>({ open: false, severity: 'success', message: '' });

  const saveMutation = useMutation({
    mutationFn: () => {
      const gameTree: ISerializedMoveTree = JSON.parse(moveTree.serialize());
      // 還在編輯時直接按儲存，也要送整理過的標題
      const safeTitle = normalizeTitle(title, titleBeforeEdit);
      return updateRecord(token, recordId, { title: safeTitle, gameTree });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['records'] });
      queryClient.invalidateQueries({ queryKey: ['record', recordId] });
      setSnackbar({ open: true, severity: 'success', message: 'Saved' });
    },
    onError: (error) => {
      setSnackbar({
        open: true,
        severity: 'error',
        message: isInvalidTitleError(error)
          ? 'Please enter a title.'
          : "Couldn't save. Please try again later.",
      });
    },
  });

  const handleTitleEditStart = () => {
    setTitleBeforeEdit(title);
    setIsEditingTitle(true);
  };

  const handleTitleConfirm = () => {
    const nextTitle = normalizeTitle(title, titleBeforeEdit);
    if (nextTitle !== title) {
      onTitleChange(nextTitle);
    }
    setIsEditingTitle(false);
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTitleConfirm();
    }
  };

  return (
    <>
      <div className='flex gap-2 items-center px-2 mb-2'>
        {isEditingTitle ? (
          <>
            <TextField
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              onKeyDown={handleTitleKeyDown}
              size='small'
              autoFocus
              variant='standard'
              slotProps={{
                htmlInput: {
                  'aria-label': 'Record title',
                  maxLength: MAX_TITLE_LENGTH,
                },
              }}
            />
            <IconButton
              size='small'
              aria-label='Done editing title'
              onClick={handleTitleConfirm}
            >
              <Check fontSize='small' />
            </IconButton>
          </>
        ) : (
          <>
            <span className='text-lg font-semibold'>{title}</span>
            <IconButton
              size='small'
              aria-label='Edit title'
              onClick={handleTitleEditStart}
            >
              <Edit fontSize='small' />
            </IconButton>
          </>
        )}

        <Tooltip title='Save to cloud'>
          <span>
            <IconButton
              aria-label='Save to cloud'
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
              color='primary'
            >
              <Save />
            </IconButton>
          </span>
        </Tooltip>
      </div>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
