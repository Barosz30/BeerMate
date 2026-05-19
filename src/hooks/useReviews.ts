import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/src/contexts/AuthContext';
import { supabase } from '@/src/lib/supabase';
import type { Review } from '@/src/types/database';

export function useReviews(userId: string) {
  return useQuery({
    queryKey: ['reviews', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data: reviews, error } = await supabase
        .from('reviews')
        .select('id, reviewer_id, reviewee_id, rating, comment, created_at')
        .eq('reviewee_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (!reviews?.length) return [];

      const reviewerIds = [...new Set(reviews.map((r) => r.reviewer_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_path')
        .in('id', reviewerIds);

      const profileMap = new Map(profiles?.map((p) => [p.id, p]) ?? []);

      return reviews.map((r) => ({
        ...r,
        reviewer: profileMap.get(r.reviewer_id) ?? undefined,
      })) as Review[];
    },
  });
}

export function useSubmitReview(revieweeId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      rating,
      comment,
    }: {
      rating: number;
      comment: string;
    }) => {
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('reviews')
        .insert({
          reviewer_id: user.id,
          reviewee_id: revieweeId,
          rating,
          comment: comment.trim(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', revieweeId] });
      queryClient.invalidateQueries({ queryKey: ['discover'] });
    },
  });
}

export function useHasReviewed(revieweeId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['has-reviewed', user?.id, revieweeId],
    enabled: !!user?.id && !!revieweeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select('id')
        .eq('reviewer_id', user!.id)
        .eq('reviewee_id', revieweeId)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    },
  });
}

export function useHasMatch(otherUserId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['has-match', user?.id, otherUserId],
    enabled: !!user?.id && !!otherUserId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('matches')
        .select('id')
        .or(
          `and(user_a.eq.${user!.id},user_b.eq.${otherUserId}),and(user_a.eq.${otherUserId},user_b.eq.${user!.id})`
        )
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    },
  });
}
