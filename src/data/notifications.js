// Sample notifications until there is a real source. `type` picks the icon and colour.
export const sampleNotifications = [
  {
    id: 'data-loaded',
    type: 'success',
    title: 'FY2025 data loaded',
    text: '13,696 EPA contract transactions are ready in the Spend dashboard.',
    time: '2026-12-07T09:15:00',
    read: false,
  },
  {
    id: 'negative-rows',
    type: 'warning',
    title: 'De-obligations in the data',
    text: '2,584 rows have negative amounts. Totals show net spend.',
    time: '2026-12-07T08:40:00',
    read: false,
  },
  {
    id: 'new-pages',
    type: 'info',
    title: 'New pages in Spend',
    text: 'Suppliers, Categories and Data dictionary are now available.',
    time: '2026-12-06T16:05:00',
    read: false,
  },
  {
    id: 'archive-update',
    type: 'info',
    title: 'Award Data Archive updated',
    text: 'USAspending refreshed its files on 6 Nov 2026.',
    time: '2026-11-07T10:00:00',
    read: true,
  },
]
