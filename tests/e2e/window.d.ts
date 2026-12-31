// What the browser tests write in the page to look at later
interface Window {
  __notices: { beeps: number; permissionRequests: number; shown: number }
  __forcedPermission?: NotificationPermission
  __openings: number
  __clicks: number
  __sources: number
  __meters: Map<BaseAudioContext, AnalyserNode>
  __tones: number[]
  __violations: string[]
  __xss?: unknown
  __invaded?: unknown
}

// What a service worker has and a page does not, for the code the tests run inside it
interface WorkerClient {
  url: string
  focus: () => Promise<WorkerClient>
}
declare const WindowClient: { prototype: WorkerClient }
declare const NotificationEvent: new (type: string, init: { notification: Notification }) => Event
interface Window {
  registration: ServiceWorkerRegistration
}
