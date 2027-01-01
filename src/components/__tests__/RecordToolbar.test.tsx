import { useState } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import RecordToolbar from '../RecordToolbar';
import { updateRecord } from '@/services/api/recordsApi';

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ token: 'test-token' }),
}));

jest.mock('@/hooks/useMove', () => ({
  useMove: () => ({
    moveTree: { serialize: () => JSON.stringify({ nodes: {} }) },
  }),
}));

jest.mock('@/services/api/recordsApi', () => ({
  updateRecord: jest.fn(),
}));

// apiClient 用到 import.meta.env，jest 編不過，這裡換成只有 ApiError 的替身
jest.mock('@/services/api/common/apiClient', () => ({
  ApiError: class ApiError extends Error {
    constructor(
      public status: number,
      message: string,
    ) {
      super(message);
      this.name = 'ApiError';
    }
  },
}));

const mockUpdateRecord = updateRecord as jest.Mock;

function Harness({ initialTitle }: { initialTitle: string }) {
  const [title, setTitle] = useState(initialTitle);
  return (
    <RecordToolbar recordId='rec-1' title={title} onTitleChange={setTitle} />
  );
}

function renderToolbar(initialTitle = 'Old title') {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <Harness initialTitle={initialTitle} />
    </QueryClientProvider>,
  );
}

function startEditing() {
  fireEvent.click(screen.getByRole('button', { name: 'Edit title' }));
  return screen.getByRole('textbox', { name: 'Record title' });
}

describe('RecordToolbar title editing', () => {
  beforeEach(() => {
    mockUpdateRecord.mockReset();
  });

  it('limits the title field to 100 characters', () => {
    renderToolbar();
    expect(startEditing()).toHaveAttribute('maxLength', '100');
  });

  it('trims the title when editing is confirmed', () => {
    renderToolbar();
    const input = startEditing();
    fireEvent.change(input, { target: { value: '  New title  ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByText('New title')).toBeInTheDocument();
  });

  it('goes back to the previous title when the field is left empty', () => {
    renderToolbar();
    const input = startEditing();
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Done editing title' }));
    expect(screen.getByText('Old title')).toBeInTheDocument();
  });

  it('saves the previous title if Save is pressed while the field is empty', async () => {
    mockUpdateRecord.mockResolvedValue({});
    renderToolbar();
    const input = startEditing();
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save to cloud' }));
    await waitFor(() => expect(mockUpdateRecord).toHaveBeenCalled());
    expect(mockUpdateRecord.mock.calls[0][2].title).toBe('Old title');
  });

  it('shows a clear message when the server rejects the title', async () => {
    const { ApiError } = jest.requireMock('@/services/api/common/apiClient');
    mockUpdateRecord.mockRejectedValue(
      new ApiError(400, 'Missing or invalid title'),
    );
    renderToolbar();
    fireEvent.click(screen.getByRole('button', { name: 'Save to cloud' }));
    expect(await screen.findByText('Please enter a title.')).toBeInTheDocument();
  });

  it('keeps the generic message for other save errors', async () => {
    mockUpdateRecord.mockRejectedValue(new Error('network'));
    renderToolbar();
    fireEvent.click(screen.getByRole('button', { name: 'Save to cloud' }));
    expect(
      await screen.findByText("Couldn't save. Please try again later."),
    ).toBeInTheDocument();
  });
});
