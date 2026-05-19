export type Profile = {
  id: string;
  display_name: string;
  bio: string;
  avatar_path: string | null;
  birth_date: string;
  search_radius_km: number;
  is_discoverable: boolean;
  created_at: string;
  updated_at: string;
};

export type DiscoverCandidate = {
  id: string;
  display_name: string;
  bio: string;
  avatar_path: string | null;
  birth_date: string;
  distance_m: number;
  avg_rating: number;
  review_count: number;
};

export type MatchRow = {
  id: string;
  user_a: string;
  user_b: string;
  created_at: string;
  other_user: {
    id: string;
    display_name: string;
    avatar_path: string | null;
  };
  last_message?: {
    body: string;
    created_at: string;
  } | null;
};

export type Message = {
  id: string;
  match_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export type Review = {
  id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string;
  created_at: string;
  reviewer?: {
    display_name: string;
    avatar_path: string | null;
  };
};

export type SwipeResult = {
  matched: boolean;
  match_id?: string;
};
