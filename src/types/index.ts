export type UserRole = 'admin' | 'member';
export type MembershipStatus = 'active' | 'suspended' | 'expired';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  membershipStatus: MembershipStatus;
  firebaseUid: string;
  createdAt: string;
  isPro?: boolean;
  photoURL?: string;
}

export interface Book {
  id: string;
  isbn: string;
  title: string;
  author: string;
  genre: string;
  totalCopies: number;
  availableCopies: number;
  description: string;
  coverUrl: string;
}

export interface Transaction {
  id: string;
  userId: string;
  bookId: string;
  issueDate: string;
  dueDate: string;
  expected_return?: string;
  borrowed_at?: string;
  original_due_date?: string;
  updated_due_date?: string;
  returnDate?: string;
  returned_at?: string;
  fineAmount: number;
  status: 'borrowed' | 'pending_return' | 'returned' | 'overdue';
  return_requested_at?: string;
  payment_amount?: number;
  payment_method?: 'cash' | 'upi' | 'card' | 'waived';
  approved_by?: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  senderId: string;
  senderName: string;
  senderRole: 'user' | 'admin';
  text: string;
  timestamp: string;
  read: boolean;
}

export interface ChatSession {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  status: 'open' | 'closed';
  lastMessage: string;
  lastMessageAt: string;
  unreadByAdmin: number;
  urgency: 'low' | 'medium' | 'high';
}

export interface Reservation {
  id: string;
  userId: string;
  bookId: string;
  reservationDate: string;
  status: 'pending' | 'ready' | 'fulfilled' | 'expired' | 'cancelled';
  pickupExpiresAt?: string;
  notifiedAt?: string;
  userName?: string;
  userEmail?: string;
  bookTitle?: string;
  bookCover?: string;
  isPro?: boolean;
  isAutomated?: boolean;
  markedReadyAt?: string;
  markedReadyBy?: string;
}

export interface ActivityLog {
  id: string;
  type: 'user' | 'admin' | 'system' | 'member' | 'chat';
  user?: {
    name: string;
    photoURL?: string;
  };
  action: string;
  details: string;
  metadata?: string;
  timestamp: string;
  status: 'SUCCESS' | 'WARNING' | 'INFO' | 'ERROR';
}
