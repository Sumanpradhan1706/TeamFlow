export type NotificationType =
  | 'TASK_ASSIGNED'
  | 'TASK_COMPLETED'
  | 'PROJECT_UPDATED'
  | 'DEADLINE_REMINDER'
  | 'TEAM_MENTION';

/**
 * Notification item matching backend NotificationResponse.
 */
export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  referenceId: number | null;
  referenceType: string | null;
  createdAt: string;
}
