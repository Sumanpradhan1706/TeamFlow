import { ActivityItem } from './activity.model';
import { Project } from './project.model';
import { TaskItem } from './task.model';

/**
 * Dashboard overview payload matching backend DashboardResponse.
 */
export interface DashboardSummary {
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  teamMembersCount: number;
  unreadNotificationsCount: number;
  tasksByStatus: Record<string, number>;
  tasksByPriority: Record<string, number>;
  recentProjects: Project[];
  upcomingTasks: TaskItem[];
  recentActivity: ActivityItem[];
}
