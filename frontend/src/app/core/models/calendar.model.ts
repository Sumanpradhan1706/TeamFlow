export type CalendarEventType = 'MILESTONE' | 'DEADLINE' | 'MEETING' | 'RELEASE';

/**
 * Calendar event or milestone matching backend CalendarEventResponse.
 */
export interface CalendarEvent {
  id: number;
  title: string;
  description: string;
  type: CalendarEventType;
  startDate: string;
  endDate: string | null;
  allDay: boolean;
  projectId: number | null;
  projectName: string | null;
  color: string;
}
