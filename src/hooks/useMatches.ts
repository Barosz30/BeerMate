import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/src/contexts/AuthContext';
import { supabase } from '@/src/lib/supabase';
import type { MatchRow } from '@/src/types/database';

export function useMatches() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['matches', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data: matches, error } = await supabase
        .from('matches')
        .select('id, user_a, user_b, created_at')
        .or(`user_a.eq.${user!.id},user_b.eq.${user!.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const enriched: MatchRow[] = await Promise.all(
        (matches ?? []).map(async (match) => {
          const otherId = match.user_a === user!.id ? match.user_b : match.user_a;

          const [{ data: otherProfile }, { data: lastMessages }] = await Promise.all([
            supabase
              .from('profiles')
              .select('id, display_name, avatar_path')
              .eq('id', otherId)
              .single(),
            supabase
              .from('messages')
              .select('body, created_at')
              .eq('match_id', match.id)
              .order('created_at', { ascending: false })
              .limit(1),
          ]);

          return {
            ...match,
            other_user: otherProfile ?? {
              id: otherId,
              display_name: 'Nieznany',
              avatar_path: null,
            },
            last_message: lastMessages?.[0] ?? null,
          };
        })
      );

      return enriched;
    },
  });
}
