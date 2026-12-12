const NOTIFICATIONS = {
  volunteer_submission: {
    title: 'New Volunteer Interest',
    body: 'Someone has submitted a volunteer interest form. Tap to view.',
    url: '/admin/volunteers'
  },
  membership_submission: {
    title: 'New Membership Application',
    body: 'A new membership application has been received. Tap to view.',
    url: '/admin/membership-applications'
  },
  blood_request_submission: {
    title: 'New Blood Request',
    body: 'A blood request has been received. Tap to view.',
    url: '/admin/blood-connect'
  },
  blood_donor_submission: {
    title: 'New Blood Donor Registration',
    body: 'Someone has registered as a blood donor. Tap to review.',
    url: '/admin/blood-connect'
  }
}

self.addEventListener('push', event => {
  let payload
  try {
    payload = event.data?.json()
  } catch {
    return
  }

  const notification = NOTIFICATIONS[payload?.type]
  if (!notification) return
  const applicantName = typeof payload.applicantName === 'string'
    ? payload.applicantName.trim().slice(0, 100)
    : ''
  const body = applicantName
    ? payload.type === 'volunteer_submission'
      ? `${applicantName} submitted a volunteer interest form. Tap to view.`
      : `${applicantName} submitted a membership application. Tap to view.`
    : notification.body

  event.waitUntil(self.registration.showNotification(notification.title, {
    body,
    icon: '/anbinum-logo.webp',
    badge: '/anbinum-logo.webp',
    data: { type: payload.type, url: notification.url },
    renotify: false
  }))
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const path = NOTIFICATIONS[event.notification.data?.type]?.url || event.notification.data?.url
  const destination = path === '/admin/volunteers' || path === '/admin/membership-applications' || path === '/admin/blood-connect' ? path : '/admin'
  const target = new URL(destination, self.location.origin).href

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const client of windows) {
      if (new URL(client.url).origin !== self.location.origin) continue
      if (typeof client.navigate === 'function') await client.navigate(target)
      return client.focus()
    }
    return self.clients.openWindow(target)
  })())
})
