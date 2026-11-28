const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || 'http://192.168.10.77:4000/api/v1'
).replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 15_000;

let authToken: string | null = null;
let currentUser: ApiUser | null = null;

export type ApiUser = {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  role: string;
};

export type City = {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
};

export type Trip = {
  id: string;
  status: string;
  origin?: { id: string; name: string };
  destination?: { id: string; name: string };
  departureDateTime: string;
  arrivalDateTime: string;
  price: number;
  bus?: { busName?: string; busType?: string };
  availableSeats: number;
  totalSeats: number;
};

export type TripSeat = {
  seatId: string;
  seatNumber: string;
  rowNumber: number;
  columnPosition: string;
  seatType: string;
  state: 'AVAILABLE' | 'HELD' | 'BOOKED';
  heldByMe: boolean;
  isActive: boolean;
};

export type Booking = {
  id: string;
  bookingReference: string;
  status: string;
  paymentStatus: string;
  totalPrice: number;
  expiresAt?: string;
  createdAt?: string;
  trip?: {
    id: string;
    origin?: string;
    destination?: string;
    departureDateTime?: string;
  };
  seats: {
    seatNumber: string;
    passengerName: string;
    seatPrice: number;
  }[];
  passengers?: {
    seatId: string;
    seatNumber: string;
    passengerName: string;
    passengerPhone?: string;
    passengerDocument?: string;
    seatPrice: number;
  }[];
};

export type ApiNotification = {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

type ApiEnvelope<T> = {
  success?: boolean;
  data?: T;
  error?: { message?: string };
  message?: string | string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    authenticated?: boolean;
  } = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers: Record<string, string> = {};

  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.authenticated !== false && authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      signal: controller.signal,
    });
  } catch {
    if (controller.signal.aborted) {
      throw new Error('انتهت مهلة الاتصال بالخادم. تحقق من الشبكة وحاول مجدداً.');
    }
    throw new Error('تعذر الاتصال بالخادم. تحقق من عنوان API ومن تشغيل الخادم على الشبكة.');
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 204) return undefined as T;

  let envelope: ApiEnvelope<T>;
  try {
    const body: unknown = await response.json();
    if (!isRecord(body)) throw new Error('Invalid response');
    envelope = body as ApiEnvelope<T>;
  } catch {
    throw new Error(`استجابة غير صالحة من الخادم (${response.status}).`);
  }

  if (!response.ok || envelope.success === false) {
    const message = envelope.error?.message
      ?? (Array.isArray(envelope.message) ? envelope.message.join('، ') : envelope.message);
    throw new Error(message || `فشل الطلب (${response.status})`);
  }

  return (envelope.data !== undefined ? envelope.data : envelope) as T;
}

function requireToken(): void {
  if (!authToken) throw new Error('يرجى تسجيل الدخول أولاً.');
}

export const api = {
  getToken: () => authToken,
  getCachedUser: () => currentUser,
  setToken: (token: string | null) => {
    authToken = token;
    if (!token) currentUser = null;
  },

  async login(phone: string, password: string) {
    const session = await request<{ token: string; user: ApiUser }>('/auth/login', {
      method: 'POST',
      body: { phone, password },
      authenticated: false,
    });
    authToken = session.token;
    currentUser = session.user;
    return { success: true as const, token: session.token, user: session.user };
  },

  async register(payload: { fullName: string; phone: string; password: string }) {
    const session = await request<{ token: string; user: ApiUser }>('/auth/register', {
      method: 'POST',
      body: payload,
      authenticated: false,
    });
    authToken = session.token;
    currentUser = session.user;
    return { success: true as const, token: session.token, user: session.user };
  },

  async getCurrentUser() {
    requireToken();
    currentUser = await request<ApiUser>('/auth/me');
    return currentUser;
  },

  getCities: () => request<City[]>('/cities', { authenticated: false }),

  searchTrips: (originCityId?: string, destinationCityId?: string, date?: string) => {
    const query = new URLSearchParams();
    if (originCityId) query.set('originCityId', originCityId);
    if (destinationCityId) query.set('destinationCityId', destinationCityId);
    if (date) query.set('date', date);
    const queryString = query.toString();
    return request<Trip[]>(`/trips/search${queryString ? `?${queryString}` : ''}`, {
      authenticated: false,
    });
  },

  getTripById: (tripId: string) =>
    request<Trip>(`/trips/${encodeURIComponent(tripId)}`, { authenticated: false }),

  getTripSeats: (tripId: string) =>
    request<{ tripId: string; totalSeats: number; seats: TripSeat[] }>(
      `/trips/${encodeURIComponent(tripId)}/seats`,
      { authenticated: false },
    ),

  createHold: (tripId: string, seatIds: string[]) => {
    requireToken();
    return request<{ holdId: string; tripId: string; seatIds: string[]; expiresAt: string }>(
      '/holds',
      { method: 'POST', body: { tripId, seatIds } },
    );
  },

  releaseHold: (holdId: string) =>
    request<{ released: boolean }>(`/holds/${encodeURIComponent(holdId)}`, {
      method: 'DELETE',
    }),

  createBooking: (payload: {
    tripId: string;
    holdId: string;
    passengers: {
      seatId: string;
      passengerName: string;
      passengerPhone?: string;
      passengerDocument?: string;
    }[];
  }) => request<Booking>('/bookings', { method: 'POST', body: payload }),

  getMyBookings: () => {
    requireToken();
    return request<Booking[]>('/bookings/my');
  },

  getBooking: (bookingId: string) =>
    request<Booking>(`/bookings/${encodeURIComponent(bookingId)}`),

  cancelBooking: (bookingId: string, reason: string, confirm: boolean) =>
    request<{ allowed: boolean; refundAmount: number; refundPercent: number; cancelled?: boolean }>(
      `/bookings/${encodeURIComponent(bookingId)}/cancel`,
      { method: 'POST', body: { reason, confirm } },
    ),

  getTicket: (bookingId: string) =>
    request<{
      bookingId: string;
      bookingReference: string;
      qrPayload: string;
      status: string;
      trip?: Booking['trip'];
      passengers: Booking['passengers'];
    }>(`/bookings/${encodeURIComponent(bookingId)}/ticket`),

  createCheckoutSession: (bookingId: string) =>
    request<{ url: string; sessionId: string }>(
      `/bookings/${encodeURIComponent(bookingId)}/checkout`,
      { method: 'POST' },
    ),

  confirmStripePayment: (bookingId: string, sessionId: string) =>
    request<Booking>(`/bookings/${encodeURIComponent(bookingId)}/stripe/confirm`, {
      method: 'POST',
      body: { sessionId },
    }),

  getNotifications: (unread = false) =>
    request<ApiNotification[]>(`/notifications${unread ? '?unread=true' : ''}`),

  markNotificationRead: (notificationId: string) =>
    request<ApiNotification>(`/notifications/${encodeURIComponent(notificationId)}/read`, {
      method: 'PATCH',
    }),

  markAllNotificationsRead: () =>
    request<{ updated: number }>('/notifications/read-all', { method: 'PATCH' }),
};
