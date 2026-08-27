import { dbOperations, SyncQueueItem } from './db';
import { supabase } from './supabase';
import { QueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

const SYNC_LOCK_NAME = 'dgi-sync-queue-lock';

export async function processSyncQueue(queryClient: QueryClient): Promise<void> {
  if (!navigator.onLine) {
    return;
  }

  // Use Web Locks API to prevent multi-tab concurrency
  if (navigator.locks) {
    await navigator.locks.request(SYNC_LOCK_NAME, { ifAvailable: true }, async (lock) => {
      if (!lock) {
        console.log('Sync already in progress in another tab.');
        return;
      }
      await drainQueue(queryClient);
    });
  } else {
    // Fallback if Web Locks API is not available
    await drainQueue(queryClient);
  }
}

async function drainQueue(queryClient: QueryClient) {
  const { data: session } = await supabase.auth.getSession();
  if (!session?.session?.user) {
    return;
  }

  const userId = session.session.user.id;
  const items = await dbOperations.getAllQueueItems(userId);

  if (items.length === 0) return;

  console.log(`Processing ${items.length} items from sync queue...`);

  for (const item of items) {
    if (!navigator.onLine) break;

    try {
      await processItem(item);
      // Success, remove from queue
      await dbOperations.dequeue(item.id);
    } catch (error: any) {
      console.error(`Failed to process item ${item.id}:`, error);

      // Check if it's a network error (typically fetch fails to reach server)
      // If it's a 4xx or 5xx or Postgres exception, it usually has an error message or code.
      // If error is network related, we break and retry later.
      const isNetworkError = error instanceof TypeError && error.message.includes('Failed to fetch');
      
      if (isNetworkError) {
        console.log('Network error detected, halting sync queue processing.');
        break; // Stop processing, leave remaining items in queue
      } else {
        // Validation error, 4xx, 5xx, or RPC exception. Move to dead letter queue.
        const errorMsg = error?.message || JSON.stringify(error);
        await dbOperations.moveToDeadLetter(item, errorMsg);
      }
    }
  }

  // Invalidate queries so the UI reconciles with the server
  queryClient.invalidateQueries({ queryKey: ['activePlan'] });
  queryClient.invalidateQueries({ queryKey: ['todayTasks'] });
}

async function processItem(item: SyncQueueItem) {
  switch (item.type) {
    case 'skip_daily_task':
      await api.skipDailyTask(item.payload.taskId);
      break;
    case 'submit_practice_attempt':
      await api.submitPracticeAttempt(item.payload, item.id);
      break;
    default:
      throw new Error(`Unknown task type: ${item.type}`);
  }
}
