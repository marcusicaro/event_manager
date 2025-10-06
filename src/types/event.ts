export interface Event {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  location: string;
  status: EventStatus;
  internalNotes?: string;
  createdBy?: string;
  updatedAt: string;
}

export enum EventStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  CANCELLED = 'CANCELLED'
}

export interface CreateEventRequest {
  title: string;
  startAt: string;
  endAt: string;
  location: string;
  status?: EventStatus;
  internalNotes?: string;
  createdBy?: string;
}

export interface UpdateEventRequest {
  status?: EventStatus;
  internalNotes?: string;
}

export interface PublicEvent {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  location: string;
  status: EventStatus;
  isUpcoming: boolean;
}

export interface EventsResponse {
  events: Event[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PublicEventsResponse {
  events: PublicEvent[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface EventQueryParams {
  dateFrom?: string;
  dateTo?: string;
  locations?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Array<{
      field: string;
      message: string;
    }>;
  };
}