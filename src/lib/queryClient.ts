import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes by default
      retry: 1, // Only retry once on failure to prevent infinite loops on 4xx
      refetchOnWindowFocus: false, // Don't spam API on every window focus
    },
  },
});
