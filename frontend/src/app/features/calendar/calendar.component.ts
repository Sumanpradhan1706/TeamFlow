import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError, CalendarEvent, CalendarEventType } from '../../core/models';
import { CalendarService } from '../../core/services';
import {
  EmptyStateComponent,
  SkeletonLoaderComponent,
  StatusBadgeComponent,
} from '../../shared/components';

interface CalendarDayCell {
  date: Date;
  isoDate: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: CalendarEvent[];
}

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.scss',
})
export class CalendarComponent implements OnInit {
  private readonly calendarService = inject(CalendarService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly events = signal<CalendarEvent[]>([]);
  protected readonly selectedEvent = signal<CalendarEvent | null>(null);

  protected readonly viewMode = signal<'month' | 'list'>('month');
  protected readonly typeFilter = signal<CalendarEventType | ''>('');
  protected readonly currentMonth = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  protected readonly weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  protected readonly filteredEvents = computed(() => {
    const type = this.typeFilter();
    return this.events()
      .filter((e) => !type || e.type === type)
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  });

  protected readonly monthLabel = computed(() =>
    this.currentMonth().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
  );

  protected readonly calendarCells = computed<CalendarDayCell[]>(() => {
    const anchor = this.currentMonth();
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const gridStart = new Date(year, month, 1 - startOffset);
    const todayIso = new Date().toISOString().slice(0, 10);

    const eventsByDate = new Map<string, CalendarEvent[]>();
    for (const ev of this.filteredEvents()) {
      const dateKey = ev.startDate.slice(0, 10);
      const list = eventsByDate.get(dateKey) ?? [];
      list.push(ev);
      eventsByDate.set(dateKey, list);
    }

    const cells: CalendarDayCell[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      cells.push({
        date: d,
        isoDate,
        dayNumber: d.getDate(),
        isCurrentMonth: d.getMonth() === month,
        isToday: isoDate === todayIso,
        events: eventsByDate.get(isoDate) ?? [],
      });
    }
    return cells;
  });

  ngOnInit(): void {
    this.loadEvents();
  }

  protected loadEvents(): void {
    this.loading.set(true);
    this.error.set(null);

    this.calendarService
      .getCalendarEvents()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (data) => this.events.set(data),
        error: (err: ApiError) => this.error.set(err.message || 'Unable to load calendar events.'),
      });
  }

  protected previousMonth(): void {
    const m = this.currentMonth();
    this.currentMonth.set(new Date(m.getFullYear(), m.getMonth() - 1, 1));
  }

  protected nextMonth(): void {
    const m = this.currentMonth();
    this.currentMonth.set(new Date(m.getFullYear(), m.getMonth() + 1, 1));
  }

  protected goToday(): void {
    const now = new Date();
    this.currentMonth.set(new Date(now.getFullYear(), now.getMonth(), 1));
  }
}
