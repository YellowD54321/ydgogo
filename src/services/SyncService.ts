import { DraftService } from './DraftService';
import { updateRecord } from './api/recordsApi';
import { isUnauthorizedError } from './api/common/apiClient';
import { ISerializedMoveTree } from '@/models/serialize/types';

export class SyncService {
  static async syncPendingToServer(
    draftService: DraftService,
    token: string,
  ): Promise<{ synced: number; failed: number }> {
    const pendingDrafts = await draftService.getPendingDrafts();
    let synced = 0;
    let failed = 0;

    for (const draft of pendingDrafts) {
      if (!draft.userId) continue;

      try {
        const result = await updateRecord(token, draft.id, {
          title: draft.title,
          gameTree: draft.gameTree as ISerializedMoveTree,
        });

        await draftService.updateSyncStatus(
          draft.id,
          'synced',
          result.updatedAt,
        );
        synced++;
      } catch (error) {
        failed++;
        // 登入已失效：其餘草稿也會失敗，保留為 pending 等重新登入後再同步
        if (isUnauthorizedError(error)) break;
      }
    }

    return { synced, failed };
  }
}
