type RequestPresentation =
  | 'queued'
  | 'delayed'
  | 'deliveryUnknown'
  | 'received'
  | 'review'
  | 'contacted'
  | 'closed';

export function getStudentRequestPresentation(row: {
  status: string;
  deliveryStatus: string | null;
  deliveryReceiptRecorded: boolean;
}): RequestPresentation {
  if (row.status === 'CLOSED' || row.status === 'SPAM') return 'closed';
  if (row.deliveryStatus === 'NEEDS_REVIEW') return 'delayed';
  if (row.deliveryStatus === 'PENDING' || row.deliveryStatus === 'PROCESSING')
    return 'queued';
  if (
    row.deliveryStatus !== 'DELIVERED' ||
    row.deliveryReceiptRecorded !== true
  )
    return 'deliveryUnknown';
  if (row.status === 'IN_REVIEW') return 'review';
  if (row.status === 'CONTACTED') return 'contacted';
  return row.status === 'NEW' ? 'received' : 'deliveryUnknown';
}

export function hasStudentRequestDeliveryReceipt(
  delivery: {
    status: string;
    deliveredAt: Date | null;
    receiptId: string | null;
  } | null,
) {
  return (
    delivery?.status === 'DELIVERED' &&
    delivery.deliveredAt instanceof Date &&
    Number.isFinite(delivery.deliveredAt.getTime()) &&
    typeof delivery.receiptId === 'string' &&
    /^[1-9][0-9]{0,15}$/.test(delivery.receiptId)
  );
}
