export interface NotificationService {
  notifyEventCreated(title: string): Promise<void>;
  notifyEventPublished(title: string): Promise<void>;
  notifyEventCancelled(title: string): Promise<void>;
}

export class ConsoleNotificationService implements NotificationService {
  async notifyEventCreated(title: string): Promise<void> {
    console.log(`New event created: ${title}`);
  }

  async notifyEventPublished(title: string): Promise<void> {
    console.log(`Event published: ${title}`);
  }

  async notifyEventCancelled(title: string): Promise<void> {
    console.log(`Event cancelled: ${title}`);
  }
}