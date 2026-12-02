import { UserRole } from './auth.model';

export type MemberPresenceStatus = 'ONLINE' | 'BUSY' | 'AWAY' | 'OFFLINE';

/**
 * Public team member representation matching backend TeamMemberResponse.
 */
export interface TeamMember {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  role: UserRole;
  jobTitle: string;
  department: string;
  avatarColor: string;
  initials: string;
  activeProjectsCount: number;
  assignedTasksCount: number;
  status: MemberPresenceStatus | string;
}
