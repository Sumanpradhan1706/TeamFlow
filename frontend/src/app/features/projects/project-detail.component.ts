import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, switchMap } from 'rxjs';
import {
  ActivityItem,
  ApiError,
  CreateTaskRequest,
  Project,
  ProjectStatus,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TeamMember,
  UpdateProjectRequest,
} from '../../core/models';
import {
  ActivityService,
  ConfirmDialogService,
  ProjectService,
  TaskService,
  TeamService,
  ToastService,
} from '../../core/services';
import {
  AvatarComponent,
  EmptyStateComponent,
  SkeletonLoaderComponent,
  StatusBadgeComponent,
} from '../../shared/components';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    AvatarComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './project-detail.component.html',
  styleUrl: './project-detail.component.scss',
})
export class ProjectDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly projectService = inject(ProjectService);
  private readonly taskService = inject(TaskService);
  private readonly activityService = inject(ActivityService);
  private readonly teamService = inject(TeamService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toastService = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly project = signal<Project | null>(null);
  protected readonly tasks = signal<TaskItem[]>([]);
  protected readonly activities = signal<ActivityItem[]>([]);
  protected readonly allMembers = signal<TeamMember[]>([]);

  protected readonly activeTab = signal<'overview' | 'tasks' | 'team' | 'activity'>('overview');
  protected readonly showEditModal = signal(false);
  protected readonly showTaskModal = signal(false);
  protected readonly saving = signal(false);

  protected readonly taskColumns: { status: TaskStatus; label: string }[] = [
    { status: 'TODO', label: 'To Do' },
    { status: 'IN_PROGRESS', label: 'In Progress' },
    { status: 'IN_REVIEW', label: 'In Review' },
    { status: 'DONE', label: 'Done' },
  ];

  protected readonly projectActivities = computed(() => {
    const proj = this.project();
    if (!proj) return [];
    return this.activities().filter(
      (a) => a.projectName === proj.name || a.targetTitle === proj.name,
    );
  });

  protected readonly tasksByColumn = computed(() => {
    const grouped: Record<TaskStatus, TaskItem[]> = {
      TODO: [],
      IN_PROGRESS: [],
      IN_REVIEW: [],
      DONE: [],
    };
    for (const task of this.tasks()) {
      grouped[task.status].push(task);
    }
    return grouped;
  });

  protected readonly editForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(2000)]],
    status: ['ACTIVE' as ProjectStatus],
    startDate: [''],
    dueDate: [''],
    color: ['#10b981'],
  });

  protected readonly taskForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', [Validators.maxLength(2000)]],
    status: ['TODO' as TaskStatus],
    priority: ['MEDIUM' as TaskPriority],
    assigneeId: [''],
    dueDate: [''],
    estimatedHours: [4, [Validators.min(1)]],
  });

  private projectId = 0;

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = Number(params.get('id'));
      if (!Number.isFinite(id) || id <= 0) {
        this.error.set('Invalid project ID.');
        this.loading.set(false);
        return;
      }
      this.projectId = id;
      this.loadProjectWorkspace();
    });
  }

  protected loadProjectWorkspace(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      project: this.projectService.getProjectById(this.projectId),
      tasks: this.taskService.getTasks({ projectId: this.projectId }),
      activity: this.activityService.getRecentActivity(30),
      members: this.teamService.getTeamMembers(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: ({ project, tasks, activity, members }) => {
          this.project.set(project);
          this.tasks.set(tasks);
          this.activities.set(activity);
          this.allMembers.set(members);
        },
        error: (err: ApiError) => {
          this.error.set(err.message || 'Unable to load project details.');
        },
      });
  }

  protected openEditModal(): void {
    const proj = this.project();
    if (!proj) return;

    this.editForm.reset({
      name: proj.name,
      description: proj.description || '',
      status: proj.status,
      startDate: proj.startDate || '',
      dueDate: proj.dueDate || '',
      color: proj.color || '#10b981',
    });
    this.showEditModal.set(true);
  }

  protected saveProjectEdit(): void {
    const proj = this.project();
    if (!proj || this.saving()) return;
    this.editForm.markAllAsTouched();
    if (this.editForm.invalid) return;

    const raw = this.editForm.getRawValue();
    const payload: UpdateProjectRequest = {
      name: raw.name.trim(),
      description: raw.description.trim() || undefined,
      status: raw.status,
      startDate: raw.startDate || undefined,
      dueDate: raw.dueDate || undefined,
      color: raw.color,
      memberIds: proj.members.map((m) => m.id),
    };

    this.saving.set(true);
    this.projectService
      .updateProject(proj.id, payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.project.set(updated);
          this.showEditModal.set(false);
          this.toastService.success('Project updated', `${updated.name} has been saved.`);
        },
        error: (err: ApiError) => this.toastService.error('Update failed', err.message),
      });
  }

  protected deleteProject(): void {
    const proj = this.project();
    if (!proj) return;

    this.confirmDialog
      .confirm({
        title: 'Delete project?',
        message: `Are you sure you want to delete "${proj.name}"? All tasks in this project will also be removed.`,
        confirmLabel: 'Delete Project',
        tone: 'danger',
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap((confirmed) => {
          if (!confirmed) {
            return [];
          }
          return this.projectService.deleteProject(proj.id);
        }),
      )
      .subscribe({
        next: () => {
          this.toastService.success('Project deleted', `${proj.name} was removed.`);
          void this.router.navigate(['/projects']);
        },
        error: (err: ApiError) => this.toastService.error('Delete failed', err.message),
      });
  }

  protected openCreateTaskModal(): void {
    this.taskForm.reset({
      title: '',
      description: '',
      status: 'TODO',
      priority: 'MEDIUM',
      assigneeId: '',
      dueDate: '',
      estimatedHours: 4,
    });
    this.showTaskModal.set(true);
  }

  protected submitCreateTask(): void {
    const proj = this.project();
    if (!proj || this.saving()) return;
    this.taskForm.markAllAsTouched();
    if (this.taskForm.invalid) return;

    const raw = this.taskForm.getRawValue();
    const payload: CreateTaskRequest = {
      title: raw.title.trim(),
      description: raw.description.trim() || undefined,
      status: raw.status,
      priority: raw.priority,
      projectId: proj.id,
      assigneeId: raw.assigneeId ? Number(raw.assigneeId) : null,
      dueDate: raw.dueDate || null,
      estimatedHours: raw.estimatedHours || 4,
    };

    this.saving.set(true);
    this.taskService
      .createTask(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (created) => {
          this.tasks.update((list) => [created, ...list]);
          this.showTaskModal.set(false);
          this.toastService.success('Task added', created.title);
          this.refreshProjectStats();
        },
        error: (err: ApiError) => this.toastService.error('Could not create task', err.message),
      });
  }

  protected changeTaskStatus(task: TaskItem, nextStatus: TaskStatus): void {
    if (task.status === nextStatus) return;

    this.taskService
      .updateTask(task.id, {
        title: task.title,
        description: task.description,
        status: nextStatus,
        priority: task.priority,
        projectId: task.projectId,
        assigneeId: task.assignee?.id ?? null,
        dueDate: task.dueDate,
        tags: task.tags,
        estimatedHours: task.estimatedHours,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.tasks.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
          this.toastService.success('Status updated', `${updated.title} → ${nextStatus.replace('_', ' ')}`);
          this.refreshProjectStats();
        },
        error: (err: ApiError) => this.toastService.error('Update failed', err.message),
      });
  }

  private refreshProjectStats(): void {
    this.projectService
      .getProjectById(this.projectId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => this.project.set(updated),
      });
  }

  protected getMemberTaskCount(memberId: number): number {
    return this.tasks().filter((t) => t.assignee?.id === memberId).length;
  }
}
