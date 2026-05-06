export interface UpdateScoreInterface {
  userId: string;
  eventId: string;
  actionType: string;
  scoreChange: number;
}

export interface ProfileCacheInterface {
  username: string;
  avatar: string;
  totalScore: string;
}
