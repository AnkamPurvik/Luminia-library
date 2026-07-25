import { db, logActivity } from '../lib/firebase';
import { collection, query, where, getDocs, updateDoc, doc, addDoc, getDoc } from 'firebase/firestore';

/**
 * Automates marking next-in-line pending reservations as "ready for pickup"
 * when copies of a book become available (e.g. upon return approval or stock addition).
 * 
 * FIFO queue processing, giving priority to Pro members.
 * Processes up to `availableCount` reservations.
 */
export async function processPendingReservationsForBook(bookId: string, availableCount: number = 1): Promise<number> {
  if (!bookId || availableCount <= 0) return 0;

  try {
    // 1. Fetch book details for notification context
    const bookRef = doc(db, 'books', bookId);
    const bookSnap = await getDoc(bookRef);
    const bookTitle = bookSnap.exists() ? (bookSnap.data().title || 'Book') : 'Book';

    // 2. Fetch pending reservations for this book
    const qPending = query(
      collection(db, 'reservations'),
      where('bookId', '==', bookId),
      where('status', '==', 'pending')
    );
    const snap = await getDocs(qPending);

    if (snap.empty) return 0;

    // 3. Sort pending queue: Pro members first, then FIFO by reservationDate
    const pendingList = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    })) as Array<{
      id: string;
      userId: string;
      bookId: string;
      reservationDate: string;
      isPro?: boolean;
      bookTitle?: string;
    }>;

    pendingList.sort((a, b) => {
      if (a.isPro && !b.isPro) return -1;
      if (!a.isPro && b.isPro) return 1;
      return new Date(a.reservationDate).getTime() - new Date(b.reservationDate).getTime();
    });

    // 4. Take up to availableCount reservations
    const toProcess = pendingList.slice(0, availableCount);
    let processedCount = 0;

    for (const res of toProcess) {
      const nowIso = new Date().toISOString();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 48);
      const expireIso = expiresAt.toISOString();

      // Update reservation record with automation flag
      await updateDoc(doc(db, 'reservations', res.id), {
        status: 'ready',
        pickupExpiresAt: expireIso,
        notifiedAt: nowIso,
        markedReadyAt: nowIso,
        markedReadyBy: 'auto',
        isAutomated: true
      });

      // Dispatch availability notification to user
      await addDoc(collection(db, 'notifications'), {
        userId: res.userId,
        bookId: res.bookId,
        bookTitle: res.bookTitle || bookTitle,
        message: `Your reserved book "${res.bookTitle || bookTitle}" is ready for pickup! Please collect it at the library desk within 48 hours.`,
        type: 'availability',
        priority: 'high',
        read: false,
        createdAt: nowIso,
        expiresAt: expireIso,
        canOneClickBorrow: true,
        reservationId: res.id
      });

      // Log system audit activity
      await logActivity({
        type: 'system',
        user: { name: 'Automated Reservation Engine' },
        action: `Auto-marked reservation ready for pickup: "${res.bookTitle || bookTitle}"`,
        details: `Member ID: ${res.userId} | Reservation ID: ${res.id}`,
        status: 'SUCCESS'
      });

      processedCount++;
    }

    return processedCount;
  } catch (err) {
    console.error('Failed to auto-process pending reservations:', err);
    return 0;
  }
}
