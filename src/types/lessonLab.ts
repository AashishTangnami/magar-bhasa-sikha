import { UserStats } from '../types';

export interface LessonLabProps {
  userStats: UserStats;
  onCompleteLesson: (lessonId: string) => void;
  className?: string;
}
