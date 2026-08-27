import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { processSyncQueue } from '../lib/offlineSync';
import { dbOperations } from '../lib/db';
import { supabase } from '../lib/supabase';

export function useSyncManager() {
  const queryClient = useQueryClient();
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const refreshCount = async () => {
    const { data: session } = await supabase.auth.getSession();
    if (session?.session?.user) {
      const items = await dbOperations.getAllQueueItems(session.session.user.id);
      setPendingCount(items.length);
    }
  };

  const triggerSync = async () => {
    if (isSyncing || !navigator.onLine) return;
    try {
      setIsSyncing(true);
      await processSyncQueue(queryClient);
      await refreshCount();
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    refreshCount();
    const handleOnline = () => triggerSync();
    
    // Poll the db occasionally to update pending count if other tabs added items
    const interval = setInterval(refreshCount, 5000);

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
      clearInterval(interval);
    };
  }, []);

  return { isSyncing, pendingCount, triggerSync };
}
