import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError, TaskItem, TeamMember, UserRole } from '../../core/models';
import { TaskService, TeamService } from '../../core/services';
import {
  AvatarComponent,
  EmptyStateComponent,
  SkeletonLoaderComponent,
  StatusBadgeComponent,
} from '../../shared/components';

@Component({
  selector: 'app-teams',
  standalone: true,
  imports: [
    FormsModule,
    AvatarComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './teams.component.html',
  styleUrl: './teams.component.scss',
})
export class TeamsComponent implements OnInit {
  private readonly teamService = inject(TeamService);
  private readonly taskService = inject(TaskService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly members = signal<TeamMember[]>([]);
  protected readonly selectedMember = signal<TeamMember | null>(null);
  protected readonly memberTasks = signal<TaskItem[]>([]);
  protected readonly loadingMemberTasks = signal(false);

  protected readonly searchQuery = signal('');
  protected readonly roleFilter = signal<UserRole | ''>('');
  protected readonly departmentFilter = signal('');

  protected readonly departments = computed(() => {
    const unique = new Set(this.members().map((m) => m.department).filter(Boolean));
    return Array.from(unique).sort();
  });

  protected readonly filteredMembers = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const role = this.roleFilter();
    const dept = this.departmentFilter();

    return this.members().filter((m) => {
      if (role && m.role !== role) return false;
      if (dept && m.department !== dept) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.jobTitle.toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.loadMembers();
  }

  protected loadMembers(): void {
    this.loading.set(true);
    this.error.set(null);

    this.teamService
      .getTeamMembers()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (data) => this.members.set(data),
        error: (err: ApiError) => this.error.set(err.message || 'Unable to load team members.'),
      });
  }

  protected openMemberProfile(member: TeamMember): void {
    this.selectedMember.set(member);
    this.loadingMemberTasks.set(true);
    this.memberTasks.set([]);

    this.taskService
      .getTasks({ assigneeId: member.id })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loadingMemberTasks.set(false)),
      )
      .subscribe({
        next: (tasks) => this.memberTasks.set(tasks),
        error: () => this.memberTasks.set([]),
      });
  }
}
