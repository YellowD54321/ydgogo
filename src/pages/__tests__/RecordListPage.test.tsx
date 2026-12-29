import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import RecordListPage from '../RecordListPage';
import { listRecords } from '@/services/api/recordsApi';
import {
  ListRecordsResponse,
  RecordListItem,
} from '@/types/apis/recordsApi.types';

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ token: 'test-token' }),
}));

const mockNavigate = jest.fn();
jest.mock('@tanstack/react-router', () => ({
  useRouter: () => ({ navigate: mockNavigate }),
}));

jest.mock('@/services/api/recordsApi', () => ({
  listRecords: jest.fn(),
  createRecord: jest.fn(),
  deleteRecord: jest.fn(),
}));

const mockListRecords = listRecords as jest.MockedFunction<typeof listRecords>;

function makeRecord(n: number): RecordListItem {
  return {
    recordId: `rec-${n}`,
    title: `Game ${n}`,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
}

function page(
  numbers: number[],
  nextCursor: string | null,
): ListRecordsResponse {
  return { records: numbers.map(makeRecord), nextCursor };
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <RecordListPage />
    </QueryClientProvider>,
  );
}

describe('RecordListPage pagination', () => {
  beforeEach(() => {
    mockListRecords.mockReset();
  });

  it('asks for the first page with a limit and no cursor', async () => {
    mockListRecords.mockResolvedValueOnce(page([1, 2], null));

    renderPage();

    expect(await screen.findByText('Game 1')).toBeInTheDocument();
    expect(mockListRecords).toHaveBeenCalledTimes(1);
    expect(mockListRecords).toHaveBeenCalledWith('test-token', {
      limit: 20,
      cursor: undefined,
    });
  });

  it('hides "Load more" when the server sends no cursor', async () => {
    mockListRecords.mockResolvedValueOnce(page([1], null));

    renderPage();

    await screen.findByText('Game 1');
    expect(
      screen.queryByRole('button', { name: 'Load more' }),
    ).not.toBeInTheDocument();
  });

  it('treats a missing nextCursor as the last page', async () => {
    mockListRecords.mockResolvedValueOnce({
      records: [makeRecord(1)],
    } as ListRecordsResponse);

    renderPage();

    await screen.findByText('Game 1');
    expect(
      screen.queryByRole('button', { name: 'Load more' }),
    ).not.toBeInTheDocument();
  });

  it('loads the next page with the cursor and keeps earlier games', async () => {
    mockListRecords
      .mockResolvedValueOnce(page([1, 2], 'cursor-1'))
      .mockResolvedValueOnce(page([3], null));

    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Load more' }));

    expect(await screen.findByText('Game 3')).toBeInTheDocument();
    expect(screen.getByText('Game 1')).toBeInTheDocument();
    expect(screen.getByText('Game 2')).toBeInTheDocument();
    expect(mockListRecords).toHaveBeenLastCalledWith('test-token', {
      limit: 20,
      cursor: 'cursor-1',
    });
    expect(
      screen.queryByRole('button', { name: 'Load more' }),
    ).not.toBeInTheDocument();
  });

  it('keeps fetching when a page is empty but more games exist', async () => {
    mockListRecords
      .mockResolvedValueOnce(page([], 'cursor-1'))
      .mockResolvedValueOnce(page([4], null));

    renderPage();

    expect(await screen.findByText('Game 4')).toBeInTheDocument();
    expect(mockListRecords).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(/No games yet/)).not.toBeInTheDocument();
  });

  it('shows the empty message only when there is nothing left', async () => {
    mockListRecords.mockResolvedValueOnce(page([], null));

    renderPage();

    expect(await screen.findByText(/No games yet/)).toBeInTheDocument();
  });

  it('shows an error and keeps the list when the next page fails', async () => {
    mockListRecords
      .mockResolvedValueOnce(page([1], 'cursor-1'))
      .mockRejectedValueOnce(new Error('network'));

    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Load more' }));

    expect(
      await screen.findByText("Couldn't load more games. Please try again."),
    ).toBeInTheDocument();
    expect(screen.getByText('Game 1')).toBeInTheDocument();
    expect(
      screen.queryByText("Couldn't load your games. Please try again later."),
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Load more' }),
      ).not.toBeDisabled(),
    );
  });
});
