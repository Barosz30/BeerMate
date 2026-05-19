import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/src/lib/supabase';
import type { DiscoverCandidate, SwipeResult } from '@/src/types/database';

export function useDiscoverCandidates() {
  return useQuery({
    queryKey: ['discover'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_discover_candidates', {
        p_limit: 20,
      });
      if (error) throw error;
      return (data ?? []) as DiscoverCandidate[];
    },
  });
}

export function useRecordSwipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      swipedId,
      liked,
    }: {
      swipedId: string;
      liked: boolean;
    }) => {
      const { data, error } = await supabase.rpc('record_swipe', {
        p_swiped_id: swipedId,
        p_liked: liked,
      });
      if (error) throw error;
      return (typeof data === 'string' ? JSON.parse(data) : data) as SwipeResult;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discover'] });
      queryClient.invalidateQueries({ queryKey: ['matches'] });
    },
  });
}
