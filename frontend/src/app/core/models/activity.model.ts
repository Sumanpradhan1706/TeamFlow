export type ActivityType =
  | 'PROJECT_CREATED'
  | 'PROJECT_UPDATED'
  | 'TASK_CREATED'
  | 'TASK_STATUS_CHANGED'
  | 'TASK_COMPLETED'
  | 'MEMBER_JOINED';

/**
 * Activity feed entry matching backend ActivityResponse.
 */
export interface ActivityItem {
  id: number;
  actorName: string;
  actorInitials: string;
  actorColor: string;
  type: ActivityType;
  action: string;
  targetTitle: string;
  targetType: string;
  projectName: string | null;
  createdAt: string;
}
