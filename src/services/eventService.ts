import { v4 as uuidv4 } from 'uuid';
import { Event, EventStatus, CreateEventRequest, UpdateEventRequest, EventQueryParams, PublicEvent } from '../types/event';
import { NotificationService } from './notificationService';

export class EventService {
  private events: Map<string, Event> = new Map();
  private notificationService: NotificationService;

  constructor(notificationService: NotificationService) {
    this.notificationService = notificationService;
  }

  async createEvent(eventData: CreateEventRequest): Promise<Event> {
    const now = new Date().toISOString();
    const event: Event = {
      id: uuidv4(),
      title: eventData.title,
      startAt: eventData.startAt,
      endAt: eventData.endAt,
      location: eventData.location,
      status: eventData.status || EventStatus.DRAFT,
      internalNotes: eventData.internalNotes || '',
      createdBy: eventData.createdBy || '',
      updatedAt: now
    };

    this.events.set(event.id, event);
    
    await this.notificationService.notifyEventCreated(event.title);
    
    return event;
  }

  async updateEvent(id: string, updateData: UpdateEventRequest): Promise<Event | null> {
    const event = this.events.get(id);
    if (!event) {
      return null;
    }

    const currentStatus = event.status;
    const newStatus = updateData.status;

    if (newStatus && !this.isValidStatusTransition(currentStatus, newStatus)) {
      throw new Error(`Invalid status transition from ${currentStatus} to ${newStatus}`);
    }

    const updatedEvent: Event = {
      ...event,
      ...(updateData.status && { status: updateData.status }),
      ...(updateData.internalNotes !== undefined && { internalNotes: updateData.internalNotes }),
      updatedAt: new Date().toISOString()
    };

    this.events.set(id, updatedEvent);

    if (newStatus && newStatus !== currentStatus) {
      if (currentStatus === EventStatus.DRAFT && newStatus === EventStatus.PUBLISHED) {
        await this.notificationService.notifyEventPublished(updatedEvent.title);
      } else if (newStatus === EventStatus.CANCELLED) {
        await this.notificationService.notifyEventCancelled(updatedEvent.title);
      }
    }

    return updatedEvent;
  }

  getEvents(params: EventQueryParams): { events: Event[]; total: number } {
    let filteredEvents = Array.from(this.events.values());

    if (params.dateFrom || params.dateTo) {
      filteredEvents = filteredEvents.filter(event => {
        const eventDate = new Date(event.startAt).toISOString().split('T')[0];
        if (params.dateFrom && eventDate < params.dateFrom) return false;
        if (params.dateTo && eventDate > params.dateTo) return false;
        return true;
      });
    }

    if (params.locations) {
      const locationFilters = params.locations.toLowerCase().split(',').map(loc => loc.trim());
      filteredEvents = filteredEvents.filter(event =>
        locationFilters.some(filter => event.location.toLowerCase().includes(filter))
      );
    }

    if (params.status) {
      const statusFilters = params.status.split(',').map(s => s.trim());
      filteredEvents = filteredEvents.filter(event =>
        statusFilters.includes(event.status)
      );
    }

    const total = filteredEvents.length;
    const page = params.page || 1;
    const limit = params.limit || 20;
    const offset = (page - 1) * limit;

    const paginatedEvents = filteredEvents.slice(offset, offset + limit);

    return { events: paginatedEvents, total };
  }

  getPublicEvents(params: EventQueryParams): { events: PublicEvent[]; total: number } {
    const publicStatuses = [EventStatus.PUBLISHED, EventStatus.CANCELLED];
    const publicParams = { ...params, status: publicStatuses.join(',') };
    
    const { events, total } = this.getEvents(publicParams);
    
    const publicEvents: PublicEvent[] = events.map(event => ({
      id: event.id,
      title: event.title,
      startAt: event.startAt,
      endAt: event.endAt,
      location: event.location,
      status: event.status,
      isUpcoming: new Date(event.startAt) > new Date()
    }));

    return { events: publicEvents, total };
  }

  getEventById(id: string): Event | null {
    return this.events.get(id) || null;
  }

  getPublicEventById(id: string): PublicEvent | null {
    const event = this.events.get(id);
    if (!event || ![EventStatus.PUBLISHED, EventStatus.CANCELLED].includes(event.status)) {
      return null;
    }

    return {
      id: event.id,
      title: event.title,
      startAt: event.startAt,
      endAt: event.endAt,
      location: event.location,
      status: event.status,
      isUpcoming: new Date(event.startAt) > new Date()
    };
  }

  private isValidStatusTransition(from: EventStatus, to: EventStatus): boolean {
    const validTransitions: Record<EventStatus, EventStatus[]> = {
      [EventStatus.DRAFT]: [EventStatus.PUBLISHED, EventStatus.CANCELLED],
      [EventStatus.PUBLISHED]: [EventStatus.CANCELLED],
      [EventStatus.CANCELLED]: []
    };

    return validTransitions[from].includes(to);
  }
}