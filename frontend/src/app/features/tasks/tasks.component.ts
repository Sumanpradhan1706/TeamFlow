import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize, forkJoin, switchMap } from 'rxjs';
import {
  ApiError,
  CreateTaskRequest,
  Project,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TeamMember,
  UpdateTaskRequest,
} from '../../core/models';
import {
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
  selector: 'app-tasks',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    ReactiveFormsModule,
    CdkDropListGroup,
    CdkDropList,
    CdkDrag,
    AvatarComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './tasks.component.html',
  styleUrl: './tasks.component.scss',
})
export class TasksComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly projectService = inject(ProjectService);
  private readonly teamService = inject(TeamService);
  private readonly toastService = inject(ToastService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly tasks = signal<TaskItem[]>([]);
  protected readonly projects = signal<Project[]>([]);
  protected readonly teamMembers = signal<TeamMember[]>([]);

  protected readonly viewMode = signal<'board' | 'list'>('board');
  protected readonly searchQuery = signal('');
  protected readonly statusFilter = signal<TaskStatus | ''>('');
  protected readonly priorityFilter = signal<TaskPriority | ''>('');
  protected readonly projectFilter = signal<number | null>(null);
  protected readonly assigneeFilter = signal<number | null>(null);

  protected readonly showCreateModal = signal(false);
  protected readonly selectedTask = signal<TaskItem | null>(null);
  protected readonly submitting = signal(false);

  protected readonly columns: { status: TaskStatus; label: string; accent: string }[] = [
    { status: 'TODO', label: 'To Do', accent: '#64748b' },
    { status: 'IN_PROGRESS', label: 'In Progress', accent: '#0ea5e9' },
    { status: 'IN_REVIEW', label: 'In Review', accent: '#f59e0b' },
    { status: 'DONE', label: 'Done', accent: '#10b981' },
  ];

  protected readonly filteredTasks = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();
    const priority = this.priorityFilter();
    const projectId = this.projectFilter();
    const assigneeId = this.assigneeFilter();

    return this.tasks().filter((task) => {
      if (status && task.status !== status) return false;
      if (priority && task.priority !== priority) return false;
      if (projectId && task.projectId !== projectId) return false;
      if (assigneeId && task.assignee?.id !== assigneeId) return false;
      if (!q) return true;
      return (
        task.title.toLowerCase().includes(q) ||
        (task.description || '').toLowerCase().includes(q) ||
        task.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  });

  protected readonly tasksByStatus = computed(() => {
    const grouped: Record<TaskStatus, TaskItem[]> = {
      TODO: [],
      IN_PROGRESS: [],
      IN_REVIEW: [],
      DONE: [],
    };
    for (const task of this.filteredTasks()) {
      grouped[task.status].push(task);
    }
    return grouped;
  });

  protected readonly createForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', [Validators.maxLength(2000)]],
    projectId: ['', [Validators.required]],
    status: ['TODO' as TaskStatus],
    priority: ['MEDIUM' as TaskPriority],
    assigneeId: [''],
    dueDate: [''],
    estimatedHours: [4, [Validators.min(1)]],
    tagsInput: [''],
  });

  protected readonly detailForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', [Validators.maxLength(2000)]],
    status: ['TODO' as TaskStatus],
    priority: ['MEDIUM' as TaskPriority],
    assigneeId: [''],
    dueDate: [''],
    estimatedHours: [4, [Validators.min(1)]],
  });

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const search = params.get('search');
      if (search !== null) {
        this.searchQuery.set(search);
      }
    });

    this.loadData();
  }

  protected loadData(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      tasks: this.taskService.getTasks(),
      projects: this.projectService.getProjects(),
      members: this.teamService.getTeamMembers(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: ({ tasks, projects, members }) => {
          this.tasks.set(tasks);
          this.projects.set(projects);
          this.teamMembers.set(members);
        },
        error: (err: ApiError) => {
          this.error.set(err.message || 'Unable to load tasks.');
        },
      });
  }

  protected onColumnDrop(event: CdkDragDrop<TaskItem[]>, targetStatus: TaskStatus): void {
    const task = event.item.data as TaskItem | undefined;
    if (!task || task.status === targetStatus) {
      return;
    }
    this.updateTaskStatus(task, targetStatus);
  }

  protected updateTaskStatus(task: TaskItem, nextStatus: TaskStatus): void {
    if (task.status === nextStatus) return;

    const previousStatus = task.status;
    this.tasks.update((list) =>
      list.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)),
    );

    const payload: UpdateTaskRequest = {
      title: task.title,
      description: task.description,
      status: nextStatus,
      priority: task.priority,
      projectId: task.projectId,
      assigneeId: task.assignee?.id ?? null,
      dueDate: task.dueDate,
      tags: task.tags,
      estimatedHours: task.estimatedHours,
    };

    this.taskService
      .updateTask(task.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.tasks.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
          this.toastService.success(
            'Task moved',
            `"${updated.title}" → ${nextStatus.replace('_', ' ')}`,
          );
        },
        error: (err: ApiError) => {
          this.tasks.update((list) =>
            list.map((t) => (t.id === task.id ? { ...t, status: previousStatus } : t)),
          );
          this.toastService.error('Could not move task', err.message);
        },
      });
  }

  protected openCreateModal(): void {
    const defaultProjectId = this.projects()[0]?.id ? String(this.projects()[0].id) : '';
    this.createForm.reset({
      title: '',
      description: '',
      projectId: defaultProjectId,
      status: 'TODO',
      priority: 'MEDIUM',
      assigneeId: '',
      dueDate: '',
      estimatedHours: 4,
      tagsInput: '',
    });
    this.showCreateModal.set(true);
  }

  protected submitCreateTask(): void {
    if (this.submitting()) return;
    this.createForm.markAllAsTouched();
    if (this.createForm.invalid) return;

    const raw = this.createForm.getRawValue();
    const tags = raw.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const payload: CreateTaskRequest = {
      title: raw.title.trim(),
      description: raw.description.trim() || undefined,
      projectId: Number(raw.projectId),
      status: raw.status,
      priority: raw.priority,
      assigneeId: raw.assigneeId ? Number(raw.assigneeId) : null,
      dueDate: raw.dueDate || null,
      estimatedHours: raw.estimatedHours || 4,
      tags,
    };

    this.submitting.set(true);
    this.taskService
      .createTask(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: (created) => {
          this.tasks.update((list) => [created, ...list]);
          this.showCreateModal.set(false);
          this.toastService.success('Task created', created.title);
        },
        error: (err: ApiError) => this.toastService.error('Creation failed', err.message),
      });
  }

  protected openTaskDetail(task: TaskItem): void {
    this.selectedTask.set(task);
    this.detailForm.reset({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      assigneeId: task.assignee?.id ? String(task.assignee.id) : '',
      dueDate: task.dueDate || '',
      estimatedHours: task.estimatedHours ?? 4,
    });
  }

  protected saveTaskDetail(): void {
    const current = this.selectedTask();
    if (!current || this.submitting()) return;
    this.detailForm.markAllAsTouched();
    if (this.detailForm.invalid) return;

    const raw = this.detailForm.getRawValue();
    const payload: UpdateTaskRequest = {
      title: raw.title.trim(),
      description: raw.description.trim() || undefined,
      status: raw.status,
      priority: raw.priority,
      projectId: current.projectId,
      assigneeId: raw.assigneeId ? Number(raw.assigneeId) : null,
      dueDate: raw.dueDate || null,
      estimatedHours: raw.estimatedHours || 4,
      tags: current.tags,
    };

    this.submitting.set(true);
    this.taskService
      .updateTask(current.id, payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.tasks.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
          this.selectedTask.set(null);
          this.toastService.success('Task updated', updated.title);
        },
        error: (err: ApiError) => this.toastService.error('Update failed', err.message),
      });
  }

  protected deleteSelectedTask(): void {
    const current = this.selectedTask();
    if (!current) return;

    this.confirmDialog
      .confirm({
        title: 'Delete task?',
        message: `Are you sure you want to permanently remove "${current.title}"?`,
        confirmLabel: 'Delete Task',
        tone: 'danger',
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap((confirmed) => {
          if (!confirmed) return [];
          return this.taskService.deleteTask(current.id);
        }),
      )
      .subscribe({
        next: () => {
          this.tasks.update((list) => list.filter((t) => t.id !== current.id));
          this.selectedTask.set(null);
          this.toastService.success('Task deleted', current.title);
        },
        error: (err: ApiError) => this.toastService.error('Delete failed', err.message),
      });
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('');
    this.priorityFilter.set('');
    this.projectFilter.set(null);
    this.assigneeFilter.set(null);
  }
}
