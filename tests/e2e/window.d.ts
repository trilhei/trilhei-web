// O que os testes de navegador escrevem na página para olhar depois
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

// O que um service worker tem e uma página não, para o código que os testes rodam dentro dele
interface WorkerClient {
  url: string
  focus: () => Promise<WorkerClient>
}
declare const WindowClient: { prototype: WorkerClient }
declare const NotificationEvent: new (type: string, init: { notification: Notification }) => Event
interface Window {
  registration: ServiceWorkerRegistration
}
