export type DomainEvent =
  | {
      type: 'booking.confirmed';
      bookingId: string;
      bookingReference: string;
      customerId?: string;
      totalPrice: number;
    }
  | {
      type: 'booking.cancelled';
      bookingId: string;
      bookingReference: string;
      customerId?: string;
      reason: string;
    }
  | {
      type: 'booking.expired';
      bookingId: string;
      bookingReference: string;
      customerId?: string;
    }
  | {
      type: 'trip.timeChanged';
      tripId: string;
      departureDateTime: Date;
    }
  | {
      type: 'trip.cancelled';
      tripId: string;
      reason: string;
      customerIds: string[];
      affectedBookings: number;
    };

type EventType = DomainEvent['type'];
type Handler = (event: DomainEvent) => Promise<void> | void;

const handlers = new Map<EventType, Handler[]>();

/** اشتراك مستمع في حدث داخلي (مثل booking.confirmed) — مع تضييق نوع الحدث */
export function onEvent<T extends EventType>(
  type: T,
  handler: (event: Extract<DomainEvent, { type: T }>) => Promise<void> | void,
): void {
  const list = handlers.get(type) ?? [];
  list.push(handler as Handler);
  handlers.set(type, list);
}

/** إطلاق حدث وانتظار المستمعين — يبقي الاستجابة متسقة مع الإشعارات */
export async function emitEvent(event: DomainEvent): Promise<void> {
  const list = handlers.get(event.type) ?? [];
  await Promise.all(list.map((handler) => handler(event)));
}
