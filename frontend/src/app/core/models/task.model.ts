import { TeamMember } from './team.model';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

/**
 * Task item matching backend TaskResponse.
 */
export interface TaskItem {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  projectId: number;
  projectName: string;
  assignee: TeamMember | null;
  dueDate: string | null;
  tags: string[];
  estimatedHours: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority: TaskPriority;
  projectId: number;
  assigneeId?: number | null;
  dueDate?: string | null;
  tags?: string[];
  estimatedHours?: number | null;
}

export interface UpdateTaskRequest {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  projectId?: number;
  assigneeId?: number | null;
  dueDate?: string | null;
  tags?: string[];
  estimatedHours?: number | null;
}
