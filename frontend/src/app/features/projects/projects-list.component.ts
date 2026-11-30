import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  ApiError,
  CreateProjectRequest,
  Project,
  ProjectStatus,
  TeamMember,
} from '../../core/models';
import { ProjectService, TeamService, ToastService } from '../../core/services';
import {
  AvatarComponent,
  EmptyStateComponent,
  SkeletonLoaderComponent,
  StatusBadgeComponent,
} from '../../shared/components';

const PROJECT_COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4'];

@Component({
  selector: 'app-projects-list',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    AvatarComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './projects-list.component.html',
  styleUrl: './projects-list.component.scss',
})
export class ProjectsListComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly teamService = inject(TeamService);
  private readonly toastService = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly projects = signal<Project[]>([]);
  protected readonly teamMembers = signal<TeamMember[]>([]);

  protected readonly statusFilter = signal<ProjectStatus | ''>('');
  protected readonly searchQuery = signal('');
  protected readonly sortBy = signal<'dueDate' | 'progress' | 'name'>('dueDate');
  protected readonly viewMode = signal<'grid' | 'list'>('grid');

  protected readonly showCreateModal = signal(false);
  protected readonly submitting = signal(false);
  protected readonly selectedMemberIds = signal<number[]>([]);
  protected readonly colorPalette = PROJECT_COLORS;

  protected readonly statusOptions: { value: ProjectStatus | ''; label: string }[] = [
    { value: '', label: 'All' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'PLANNING', label: 'Planning' },
    { value: 'ON_HOLD', label: 'On Hold' },
    { value: 'COMPLETED', label: 'Completed' },
    { value: 'ARCHIVED', label: 'Archived' },
  ];

  protected readonly filteredProjects = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();
    const sort = this.sortBy();

    const list = this.projects().filter((project) => {
      if (status && project.status !== status) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        project.name.toLowerCase().includes(query) ||
        (project.description || '').toLowerCase().includes(query)
      );
    });

    return [...list].sort((a, b) => {
      if (sort === 'progress') {
        return b.progressPercentage - a.progressPercentage;
      }
      if (sort === 'name') {
        return a.name.localeCompare(b.name);
      }
      return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
    });
  });

  protected readonly createForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', [Validators.maxLength(2000)]],
    status: ['PLANNING' as ProjectStatus],
    startDate: [new Date().toISOString().slice(0, 10)],
    dueDate: [''],
    color: [PROJECT_COLORS[0]],
  });

  ngOnInit(): void {
    this.loadProjects();
    this.loadTeamMembers();
  }

  protected loadProjects(): void {
    this.loading.set(true);
    this.error.set(null);

    this.projectService
      .getProjects()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (data) => this.projects.set(data),
        error: (err: ApiError) =>
          this.error.set(err.message || 'Unable to load projects.'),
      });
  }

  private loadTeamMembers(): void {
    this.teamService
      .getTeamMembers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (members) => this.teamMembers.set(members),
        error: () => {
          // Non-blocking for project list
        },
      });
  }

  protected openCreateModal(): void {
    this.createForm.reset({
      name: '',
      description: '',
      status: 'PLANNING',
      startDate: new Date().toISOString().slice(0, 10),
      dueDate: '',
      color: PROJECT_COLORS[0],
    });
    this.selectedMemberIds.set([]);
    this.showCreateModal.set(true);
  }

  protected closeCreateModal(): void {
    if (!this.submitting()) {
      this.showCreateModal.set(false);
    }
  }

  protected toggleMemberSelection(memberId: number): void {
    this.selectedMemberIds.update((ids) =>
      ids.includes(memberId) ? ids.filter((id) => id !== memberId) : [...ids, memberId],
    );
  }

  protected submitCreateProject(): void {
    if (this.submitting()) {
      return;
    }
    this.createForm.markAllAsTouched();
    if (this.createForm.invalid) {
      return;
    }

    const raw = this.createForm.getRawValue();
    const payload: CreateProjectRequest = {
      name: raw.name.trim(),
      description: raw.description.trim() || undefined,
      status: raw.status,
      startDate: raw.startDate || undefined,
      dueDate: raw.dueDate || undefined,
      color: raw.color,
      memberIds: this.selectedMemberIds(),
    };

    this.submitting.set(true);
    this.projectService
      .createProject(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: (created) => {
          this.projects.update((list) => [created, ...list]);
          this.showCreateModal.set(false);
          this.toastService.success('Project created', `${created.name} is ready.`);
        },
        error: (err: ApiError) => {
          this.toastService.error('Could not create project', err.message);
        },
      });
  }

  protected getHealthLabel(project: Project): string {
    if (project.status === 'COMPLETED') return 'Delivered';
    if (project.status === 'ON_HOLD') return 'Paused';
    if (project.progressPercentage >= 60) return 'Healthy';
    return 'In Progress';
  }
}
