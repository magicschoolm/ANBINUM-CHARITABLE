import { useEffect, useRef, useState } from 'react'
import { BellRing } from 'lucide-react'
import { API_BASE_URL } from '../../services/api'

const permissionAttemptKey = 'anbinum-admin-push-permission-requested-v1'

function applicationServerKey(value: string) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4)
  const binary = window.atob(padded)
  return Uint8Array.from(binary, character => character.charCodeAt(0))
}

async function removeSubscription(endpoint: string) {
  await fetch(`${API_BASE_URL}/api/admin/push-subscriptions`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint })
  })
}

export function AdminPushNotifications() {
  const [status, setStatus] = useState('Notifications are used only to alert admins about new volunteer and membership submissions.')
  const setupStarted = useRef(false)

  useEffect(() => {
    if (setupStarted.current) return
    setupStarted.current = true
    let active = true
    let removePromptListeners: () => void = () => {}
    const update = (message: string) => { if (active) setStatus(message) }

    const synchronizeSubscription = async () => {
      if (!('Notification' in window) || !('PushManager' in window) || !('serviceWorker' in navigator) || !window.isSecureContext) {
        update('Push notifications are not supported in this browser or context.')
        return
      }

      const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim()
      if (!publicKey) {
        update('Notifications will be available after the VAPID public key is configured for this deployment.')
        return
      }

      let permission = Notification.permission
      if (permission === 'default') {
        let wasAsked = false
        try { wasAsked = localStorage.getItem(permissionAttemptKey) === 'true' } catch { /* Keep permission handling available if storage is disabled. */ }
        if (wasAsked) {
          update('Notifications have not been enabled. You can change this site’s permission in your browser settings.')
          return
        }
        update('Notifications are used only for new volunteer and membership submissions. Your browser will ask once after you interact with the admin app.')
        permission = await new Promise<NotificationPermission>((resolve) => {
          let requested = false
          const removeListeners = () => {
            document.removeEventListener('pointerdown', requestOnGesture)
            document.removeEventListener('keydown', requestOnGesture)
            document.removeEventListener('click', requestOnGesture)
          }
          const requestOnGesture = () => {
            if (requested) return
            requested = true
            removeListeners()
            try { localStorage.setItem(permissionAttemptKey, 'true') } catch { /* This flag only prevents repeated prompts. */ }
            Notification.requestPermission().then(resolve).catch(() => resolve('denied'))
          }
          document.addEventListener('pointerdown', requestOnGesture, { once: true })
          document.addEventListener('keydown', requestOnGesture, { once: true })
          document.addEventListener('click', requestOnGesture, { once: true })
          removePromptListeners = removeListeners
        })
        if (!active) return
      }

      if (!active) return
      if (permission === 'denied') {
        update('Notifications are blocked in browser settings. The admin panel will not ask again.')
        try {
          const registration = await navigator.serviceWorker.ready
          const current = await registration.pushManager.getSubscription()
          if (current) {
            await removeSubscription(current.endpoint).catch(() => undefined)
            await current.unsubscribe().catch(() => undefined)
          }
        } catch { /* Permission state is still reported even if stale subscription cleanup fails. */ }
        return
      }
      if (permission !== 'granted') {
        update('Notification permission was not granted.')
        return
      }

      try {
        const registration = await navigator.serviceWorker.register('/service-worker.js', { scope: '/' })
        await navigator.serviceWorker.ready
        let subscription = await registration.pushManager.getSubscription()
        const expectedKey = applicationServerKey(publicKey)
        if (subscription) {
          const existingKey = subscription.options.applicationServerKey
          if (existingKey) {
            const existingBytes = new Uint8Array(existingKey)
            const keyMatches = existingBytes.length === expectedKey.length && existingBytes.every((byte, index) => byte === expectedKey[index])
            if (!keyMatches) {
              await removeSubscription(subscription.endpoint)
              await subscription.unsubscribe()
              subscription = null
            }
          }
        }
        subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: expectedKey })

        const serialized = subscription.toJSON()
        if (!serialized.endpoint || !serialized.keys?.p256dh || !serialized.keys.auth) {
          throw new Error('The browser returned an incomplete push subscription.')
        }
        const response = await fetch(`${API_BASE_URL}/api/admin/push-subscriptions`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            endpoint: serialized.endpoint,
            p256dh: serialized.keys.p256dh,
            auth: serialized.keys.auth
          })
        })
        const result = await response.json().catch(() => null) as { message?: string } | null
        if (!response.ok) throw new Error(result?.message ?? 'Could not register this device for notifications.')
        update('This device is registered for new volunteer and membership notifications.')
      } catch (issue) {
        update(issue instanceof TypeError
          ? 'Could not connect to the notification service. The admin panel will continue to work.'
          : issue instanceof Error
            ? `${issue.message} The admin panel will continue to work.`
            : 'Notifications could not be set up. The admin panel will continue to work.')
      }
    }

    void synchronizeSubscription()
    return () => { active = false; removePromptListeners() }
  }, [])

  return <aside className="admin-push-notice" aria-live="polite">
    <BellRing size={17} aria-hidden="true"/>
    <p><strong>Admin notifications</strong><span>{status}</span></p>
  </aside>
}
