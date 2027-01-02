import {
  act,
  render,
  screen,
  fireEvent,
  waitFor,
} from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import RecordEditPage from '../RecordEditPage';
import { getRecord } from '@/services/api/recordsApi';
import { MoveTree } from '@/models/moveTree/MoveTree';
import { RecordDetail } from '@/types/apis/recordsApi.types';

jest.mock('@tanstack/react-router', () => ({
  useParams: () => ({ recordId: 'rec-1' }),
}));

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ token: 'test-token', user: { userId: 'user-1' } }),
}));

jest.mock('@/hooks/useSyncOnReconnect', () => ({
  useSyncOnReconnect: () => {},
}));

jest.mock('@/services/api/recordsApi', () => ({
  getRecord: jest.fn(),
}));

jest.mock('@/contexts/ServiceProvider', () => ({
  ServiceProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

jest.mock('@/contexts/MoveProvider', () => ({
  MoveProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

jest.mock('@/components/GoBoard', () => () => null);
jest.mock('@/components/ActionButtons', () => () => null);

// 只留標題輸入框，方便測試標題有沒有被重抓蓋掉
jest.mock(
  '@/components/RecordToolbar',
  () =>
    function RecordToolbar({
      title,
      onTitleChange,
    }: {
      title: string;
      onTitleChange: (title: string) => void;
    }) {
      return (
        <input
          aria-label='Game title'
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
        />
      );
    },
);

const mockGetRecord = getRecord as jest.MockedFunction<typeof getRecord>;

function makeRecord(title: string): RecordDetail {
  return {
    recordId: 'rec-1',
    title,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    gameTree: JSON.parse(new MoveTree().serialize()),
  };
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RecordEditPage />
    </QueryClientProvider>,
  );
  return queryClient;
}

describe('RecordEditPage', () => {
  beforeEach(() => {
    mockGetRecord.mockReset();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows the saved title after the first load', async () => {
    mockGetRecord.mockResolvedValue(makeRecord('Saved title'));
    renderPage();

    expect(await screen.findByLabelText('Game title')).toHaveValue(
      'Saved title',
    );
  });

  it('keeps the typed title when the record is fetched again', async () => {
    mockGetRecord.mockResolvedValueOnce(makeRecord('Saved title'));
    const queryClient = renderPage();

    const input = await screen.findByLabelText('Game title');
    fireEvent.change(input, { target: { value: 'My new title' } });

    mockGetRecord.mockResolvedValueOnce(makeRecord('Title from the server'));
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ['record', 'rec-1'] });
    });

    expect(mockGetRecord).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText('Game title')).toHaveValue('My new title');
  });

  it('does not refetch the record when the window regains focus', async () => {
    mockGetRecord.mockResolvedValue(makeRecord('Saved title'));
    const queryClient = renderPage();
    await screen.findByLabelText('Game title');

    const query = queryClient
      .getQueryCache()
      .find({ queryKey: ['record', 'rec-1'] });
    expect(query?.options).toEqual(
      expect.objectContaining({ refetchOnWindowFocus: false }),
    );
  });

  it('deserializes the game tree once per load, not per keystroke', async () => {
    const deserialize = jest.spyOn(MoveTree, 'deserialize');
    mockGetRecord.mockResolvedValue(makeRecord('Saved title'));
    renderPage();

    const input = await screen.findByLabelText('Game title');
    fireEvent.change(input, { target: { value: 'a' } });
    fireEvent.change(input, { target: { value: 'ab' } });
    fireEvent.change(input, { target: { value: 'abc' } });

    await waitFor(() => expect(input).toHaveValue('abc'));
    expect(deserialize).toHaveBeenCalledTimes(1);
  });

  it('shows an error when the record cannot be loaded', async () => {
    mockGetRecord.mockRejectedValue(new Error('network'));
    renderPage();

    expect(
      await screen.findByText(
        "Couldn't load this game. Please try again later.",
      ),
    ).toBeInTheDocument();
  });
});
