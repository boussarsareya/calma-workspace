export interface NotificationItem {
  id: number;
  reservationId: number | null;
  title: string;
  message: string;
  type: string;
  channel: 'IN_APP' | 'EMAIL';
  status: 'PENDING' | 'PROCESSING' | 'SENT' | 'FAILED' | 'CANCELLED';
  read: boolean;
  scheduledAt: string;
  sentAt: string | null;
  createdAt: string;
  retryCount: number;
  errorMessage: string | null;
  recipient: string | null;
}

export interface NotificationPreferences {
  confirmationInApp: boolean;
  confirmationEmail: boolean;
  reminderInApp: boolean;
  reminderEmail: boolean;
  reminder24h: boolean;
  reminder2h: boolean;
  reminder30m: boolean;
  pushEnabled: boolean;
}

export interface NotificationStats {
  confirmationsSent: number;
  remindersSent: number;
  failures: number;
  pending: number;
}
