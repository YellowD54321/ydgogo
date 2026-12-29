import { useEffect, useState } from 'react';
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import {
  Button,
  CircularProgress,
  Alert,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from '@mui/material';
import { Delete, Add } from '@mui/icons-material';
import { useAuth } from '@/hooks/useAuth';
import {
  listRecords,
  createRecord,
  deleteRecord,
} from '@/services/api/recordsApi';
import { RecordListItem } from '@/types/apis/recordsApi.types';
import { MoveTree } from '@/models/moveTree/MoveTree';
import { DEFAULT_RECORD_TITLE } from '@/constants/gameConfig';

// How many games to ask the server for at a time.
const RECORDS_PAGE_SIZE = 20;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function RecordListPage() {
  const auth = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = auth.token!;

  const [deleteTarget, setDeleteTarget] = useState<RecordListItem | null>(null);

  const recordsQuery = useInfiniteQuery({
    queryKey: ['records'],
    queryFn: ({ pageParam }) =>
      listRecords(token, { limit: RECORDS_PAGE_SIZE, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  const records =
    recordsQuery.data?.pages.flatMap((page) => page.records) ?? [];
  const {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = recordsQuery;

  // The server filters out deleted games after it applies the limit, so a page
  // can come back empty while more games exist. If nothing is showing yet,
  // keep asking until there is something to show or nothing left.
  useEffect(() => {
    if (
      recordsQuery.isSuccess &&
      records.length === 0 &&
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError
    ) {
      fetchNextPage();
    }
  }, [
    recordsQuery.isSuccess,
    records.length,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  ]);

  const createMutation = useMutation({
    mutationFn: () => {
      const emptyTree = new MoveTree();
      const gameTree = JSON.parse(emptyTree.serialize());
      return createRecord(token, { title: DEFAULT_RECORD_TITLE, gameTree });
    },
    onSuccess: (data) => {
      router.navigate({
        to: '/records/$recordId',
        params: { recordId: data.recordId },
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (recordId: string) => deleteRecord(token, recordId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['records'] });
      setDeleteTarget(null);
    },
  });

  const handleDeleteClick = (e: React.MouseEvent, record: RecordListItem) => {
    e.stopPropagation();
    setDeleteTarget(record);
  };

  const handleConfirmDelete = () => {
    if (deleteTarget) {
      deleteMutation.mutate(deleteTarget.recordId);
    }
  };

  return (
    <div className='flex flex-col items-center px-4 py-6 mx-auto max-w-lg'>
      <div className='flex justify-between items-center mb-4 w-full'>
        <h1 className='text-xl font-bold'>My Games</h1>
        <Button
          variant='contained'
          startIcon={<Add />}
          onClick={() => createMutation.mutate()}
          disabled={createMutation.isPending}
        >
          New Game
        </Button>
      </div>

      {recordsQuery.isPending && <CircularProgress className='mt-8' />}

      {recordsQuery.isError && !isFetchNextPageError && (
        <Alert severity='error' className='w-full'>
          Couldn't load your games. Please try again later.
        </Alert>
      )}

      {createMutation.isError && (
        <Alert severity='error' className='mb-2 w-full'>
          Couldn't create a game. Please try again later.
        </Alert>
      )}

      {recordsQuery.isSuccess && records.length === 0 && !hasNextPage && (
        <p className='mt-8 text-neutral-500'>
          No games yet. Click &quot;New Game&quot; to start.
        </p>
      )}

      {records.length > 0 && (
        <List className='w-full'>
          {records.map((record) => (
            <ListItem
              key={record.recordId}
              disablePadding
              secondaryAction={
                <IconButton
                  edge='end'
                  aria-label={`Delete ${record.title}`}
                  onClick={(e) => handleDeleteClick(e, record)}
                  disabled={deleteMutation.isPending}
                >
                  <Delete />
                </IconButton>
              }
            >
              <ListItemButton
                onClick={() =>
                  router.navigate({
                    to: '/records/$recordId',
                    params: { recordId: record.recordId },
                  })
                }
              >
                <ListItemText
                  primary={record.title}
                  secondary={formatDate(record.updatedAt)}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      )}

      {isFetchNextPageError && (
        <Alert severity='error' className='mt-2 w-full'>
          Couldn't load more games. Please try again.
        </Alert>
      )}

      {hasNextPage && records.length > 0 && (
        <Button
          variant='outlined'
          className='mt-2'
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
        >
          {isFetchingNextPage ? 'Loading...' : 'Load more'}
        </Button>
      )}

      {isFetchingNextPage && records.length === 0 && (
        <CircularProgress className='mt-8' />
      )}

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Delete game?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Delete &quot;{deleteTarget?.title}&quot;? This can&apos;t be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button
            onClick={handleConfirmDelete}
            color='error'
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
