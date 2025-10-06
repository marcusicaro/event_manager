import crypto from 'crypto';
import { PublicEvent } from '../types/event';

export interface SummaryCache {
  get(key: string): string | null;
  set(key: string, value: string): void;
  delete(key: string): void;
}

export class InMemorySummaryCache implements SummaryCache {
  private cache: Map<string, string> = new Map();

  get(key: string): string | null {
    return this.cache.get(key) || null;
  }

  set(key: string, value: string): void {
    this.cache.set(key, value);
  }

  delete(key: string): void {
    this.cache.delete(key);
  }
}

export class AISummaryService {
  private cache: SummaryCache;

  constructor(cache: SummaryCache) {
    this.cache = cache;
  }

  generateCacheKey(event: PublicEvent): string {
    const data = `${event.title}-${event.location}-${event.startAt}-${event.endAt}`;
    return crypto.createHash('md5').update(data).digest('hex');
  }

  getCachedSummary(event: PublicEvent): string | null {
    const key = this.generateCacheKey(event);
    return this.cache.get(key);
  }

  async generateSummary(event: PublicEvent): Promise<{ summary: string; cacheHit: boolean }> {
    const cacheKey = this.generateCacheKey(event);
    const cached = this.cache.get(cacheKey);

    if (cached) {
      return { summary: cached, cacheHit: true };
    }

    const summary = this.createMockSummary(event);
    this.cache.set(cacheKey, summary);

    return { summary, cacheHit: false };
  }

  invalidateCache(event: PublicEvent): void {
    const key = this.generateCacheKey(event);
    this.cache.delete(key);
  }

  async *streamSummary(event: PublicEvent): AsyncGenerator<{ chunk: string; cacheHit: boolean; isComplete: boolean }> {
    const { summary, cacheHit } = await this.generateSummary(event);
    
    if (cacheHit) {
      yield { chunk: summary, cacheHit: true, isComplete: true };
      return;
    }

    const words = summary.split(' ');
    const chunkSize = Math.max(2, Math.floor(words.length / 15));
    
    for (let i = 0; i < words.length; i += chunkSize) {
      const chunk = words.slice(i, i + chunkSize).join(' ');
      const isComplete = i + chunkSize >= words.length;
      
      yield { 
        chunk: chunk + (isComplete ? '' : ' '), 
        cacheHit: false, 
        isComplete 
      };
      
      if (!isComplete) {
        await this.delay(150 + Math.random() * 100);
      }
    }
  }

  private createMockSummary(event: PublicEvent): string {
    const eventDate = new Date(event.startAt);
    const dayOfWeek = eventDate.toLocaleDateString('en-US', { weekday: 'long' });
    const formattedDate = eventDate.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });
    const time = eventDate.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit' 
    });

    const summaries = [
      `Join us for "${event.title}" on ${dayOfWeek}, ${formattedDate} at ${time} in ${event.location}. This exciting event promises to deliver an unforgettable experience with activities, networking opportunities, and valuable insights. Don't miss out on this chance to connect with like-minded individuals and expand your horizons. Reserve your spot today and be part of something special!`,
      
      `Experience the magic of "${event.title}" happening ${formattedDate} at ${time} in the heart of ${event.location}. This carefully curated event brings together innovation, community, and inspiration in one remarkable gathering. Whether you're looking to learn, network, or simply enjoy great company, this event has something for everyone. Mark your calendar and prepare for an enriching experience!`,
      
      `"${event.title}" is your gateway to an exceptional ${dayOfWeek} on ${formattedDate} starting at ${time}. Located in ${event.location}, this event combines knowledge sharing with meaningful connections. Attendees will discover new perspectives, engage with industry leaders, and participate in interactive sessions designed to inspire and educate. Join us for this transformative experience!`
    ];

    const hash = parseInt(this.generateCacheKey(event).substring(0, 8), 16);
    return summaries[hash % summaries.length];
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}