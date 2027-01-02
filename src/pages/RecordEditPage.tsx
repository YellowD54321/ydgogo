import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from '@tanstack/react-router';
import { CircularProgress, Alert } from '@mui/material';
import GoBoard from '@/components/GoBoard';
import ActionButtons from '@/components/ActionButtons';
import RecordToolbar from '@/components/RecordToolbar';
import { BOARD_CONFIG } from '@/constants/gameConfig';
import { MoveProvider } from '@/contexts/MoveProvider';
import { ServiceProvider } from '@/contexts/ServiceProvider';
import { useAuth } from '@/hooks/useAuth';
import { useSyncOnReconnect } from '@/hooks/useSyncOnReconnect';
import { getRecord } from '@/services/api/recordsApi';
import { MoveTree } from '@/models/moveTree/MoveTree';
import { RecordDetail } from '@/types/apis/recordsApi.types';

function RecordEditContent() {
  const { recordId } = useParams({ from: '/records/$recordId' });
  const auth = useAuth();
  const token = auth.token!;

  useSyncOnReconnect();

  const recordQuery = useQuery({
    queryKey: ['record', recordId],
    queryFn: () => getRecord(token, recordId),
    // 編輯器手上的才是最新版本；切回視窗時重抓會蓋掉正在打的標題
    refetchOnWindowFocus: false,
  });

  if (recordQuery.isPending) {
    return (
      <div className='flex justify-center items-center h-full'>
        <CircularProgress />
      </div>
    );
  }

  if (recordQuery.isError) {
    return (
      <div className='flex justify-center items-center px-4 h-full'>
        <Alert severity='error'>
          Couldn't load this game. Please try again later.
        </Alert>
      </div>
    );
  }

  // key 換棋譜就重新掛載，標題只從第一次載入的資料取
  return (
    <RecordEditor
      key={recordId}
      recordId={recordId}
      record={recordQuery.data}
      userId={auth.user?.userId}
    />
  );
}

interface RecordEditorProps {
  recordId: string;
  record: RecordDetail;
  userId?: string;
}

function RecordEditor({ recordId, record, userId }: RecordEditorProps) {
  // 之後重抓（例如儲存後）不會蓋掉使用者正在編輯的標題
  const [title, setTitle] = useState(record.title);

  // 每次載入只解析一次，不要每打一個字就解析
  const moveTree = useMemo(
    () => MoveTree.deserialize(JSON.stringify(record.gameTree)),
    [record.gameTree],
  );

  return (
    <div className='flex flex-col justify-center items-center pb-20 h-full'>
      <MoveProvider
        boardSize={BOARD_CONFIG.SIZE}
        initialMoveTree={moveTree}
        recordId={recordId}
        recordTitle={title}
        userId={userId}
      >
        <RecordToolbar
          recordId={recordId}
          title={title}
          onTitleChange={setTitle}
        />
        <GoBoard />
        <ActionButtons />
      </MoveProvider>
    </div>
  );
}

export default function RecordEditPage() {
  return (
    <ServiceProvider>
      <RecordEditContent />
    </ServiceProvider>
  );
}
