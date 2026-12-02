import { TeamMember } from './team.model';

export type ProjectStatus = 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED';

/**
 * Project summary & detail payload matching backend ProjectResponse.
 */
export interface Project {
  id: number;
  name: string;
  description: string;
  status: ProjectStatus;
  startDate: string;
  dueDate: string;
  color: string;
  progressPercentage: number;
  taskCount: number;
  completedTaskCount: number;
  owner: TeamMember | null;
  members: TeamMember[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
  status?: ProjectStatus;
  startDate?: string;
  dueDate?: string;
  color?: string;
  memberIds?: number[];
}

export interface UpdateProjectRequest {
  name: string;
  description?: string;
  status?: ProjectStatus;
  startDate?: string;
  dueDate?: string;
  color?: string;
  memberIds?: number[];
}
