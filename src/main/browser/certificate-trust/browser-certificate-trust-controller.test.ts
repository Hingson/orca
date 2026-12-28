import { expect, it, vi } from 'vitest'
import type { BrowserCertificateFailure } from '../../../shared/browser/workspaces/browser-workspace-types'
import { BrowserCertificateTrustController } from './browser-certificate-trust-controller'

function makeCert(body: string): Electron.Certificate {
  // Valid base64 payload wrapped as PEM so SHA-256 leaf pinning runs normally.
  const b64 = Buffer.from(body).toString('base64')
  return {
    data: `-----BEGIN CERTIFICATE-----\n${b64}\n-----END CERTIFICATE-----\n`
  } as Electron.Certificate
}

function makeController(options?: { shouldIgnoreCertificateErrors?: () => boolean }) {
  const session = {} as Electron.Session
  const loadURL = vi.fn().mockResolvedValue(undefined)
  const webContents = {
    id: 1,
    session,
    isDestroyed: () => false,
    loadURL
  } as unknown as Electron.WebContents
  const failures: (BrowserCertificateFailure | null)[] = []
  const controller = new BrowserCertificateTrustController({
    resolveManagedGuestContext: (id) =>
      id === 1
        ? {
            browserPageId: 'page-1',
            worktreeId: 'wt-1',
            sessionProfileId: 'default',
            owner: 'desktop-webview'
          }
        : null,
    resolveWebContentsIdForPage: (pageId) => (pageId === 'page-1' ? 1 : null),
    resolveWebContents: (id) => (id === 1 ? webContents : null),
    onFailureChanged: (_id, failure) => {
      failures.push(failure)
    },
    createChallengeId: () => 'challenge-1',
    shouldIgnoreCertificateErrors: options?.shouldIgnoreCertificateErrors
  })
  // Register session directly without installing Electron webRequest listeners in unit test.
  ;(controller as unknown as { sessions: Set<Electron.Session> }).sessions.add(session)
  return { controller, webContents, failures, loadURL }
}

it('offers pinned manual proceed for private LAN IPs and keeps public hosts blocked when toggle is off', () => {
  const { controller, webContents, failures, loadURL } = makeController()
  const certA = makeCert('lan-device-cert-a')
  const certB = makeCert('lan-device-cert-b')

  const publicCb = vi.fn()
  controller.handleCertificateError({
    event: { preventDefault: vi.fn() },
    webContents,
    url: 'https://example.com/',
    error: 'net::ERR_CERT_AUTHORITY_INVALID',
    certificate: certA,
    callback: publicCb,
    isMainFrame: true
  })
  expect(publicCb).toHaveBeenCalledWith(false)
  expect(controller.getFailure('page-1')).toBeNull()

  const lanCb = vi.fn()
  controller.handleCertificateError({
    event: { preventDefault: vi.fn() },
    webContents,
    url: 'https://192.168.0.1/',
    error: 'net::ERR_CERT_AUTHORITY_INVALID',
    certificate: certA,
    callback: lanCb,
    isMainFrame: true
  })
  // Always denies until the user explicitly clicks Proceed.
  expect(lanCb).toHaveBeenCalledWith(false)
  const challenge = controller.getFailure('page-1')
  expect(challenge?.canProceed).toBe(true)
  expect(challenge?.origin).toBe('https://192.168.0.1')

  expect(controller.proceed('page-1', 'challenge-1')).toEqual({ ok: true })
  expect(loadURL).toHaveBeenCalledWith('https://192.168.0.1/')

  // Same endpoint + same leaf certificate is now trusted in this session.
  const preventDefault = vi.fn()
  const retryCb = vi.fn()
  controller.handleCertificateError({
    event: { preventDefault },
    webContents,
    url: 'https://192.168.0.1/status',
    error: 'net::ERR_CERT_AUTHORITY_INVALID',
    certificate: certA,
    callback: retryCb,
    isMainFrame: true
  })
  expect(preventDefault).toHaveBeenCalled()
  expect(retryCb).toHaveBeenCalledWith(true)

  // Different leaf certificate on the same endpoint is still rejected.
  const swappedCb = vi.fn()
  controller.handleCertificateError({
    event: { preventDefault: vi.fn() },
    webContents,
    url: 'https://192.168.0.1/',
    error: 'net::ERR_CERT_AUTHORITY_INVALID',
    certificate: certB,
    callback: swappedCb,
    isMainFrame: true
  })
  expect(swappedCb).toHaveBeenCalledWith(false)
  expect(failures.length).toBeGreaterThan(0)
})

it('automatically trusts all hosts and certificate errors while ignore toggle is enabled, and restores strict mode when turned off', () => {
  let ignoreEnabled = true
  const { controller, webContents } = makeController({
    shouldIgnoreCertificateErrors: () => ignoreEnabled
  })
  const certA = makeCert('any-cert-a')
  const certB = makeCert('any-cert-b')

  for (const [url, error, cert] of [
    ['https://192.168.0.1/', 'net::ERR_CERT_AUTHORITY_INVALID', certA],
    ['https://192.168.0.1/', 'net::ERR_CERT_AUTHORITY_INVALID', certB],
    ['https://10.20.30.40:8443/', 'net::ERR_CERT_DATE_INVALID', certA],
    ['https://example.com/', 'net::ERR_CERT_COMMON_NAME_INVALID', certB]
  ] as const) {
    const preventDefault = vi.fn()
    const cb = vi.fn()
    controller.handleCertificateError({
      event: { preventDefault },
      webContents,
      url,
      error,
      certificate: cert,
      callback: cb,
      isMainFrame: true
    })
    expect(preventDefault).toHaveBeenCalled()
    expect(cb).toHaveBeenCalledWith(true)
    expect(controller.getFailure('page-1')).toBeNull()
  }

  ignoreEnabled = false
  const deniedCb = vi.fn()
  controller.handleCertificateError({
    event: { preventDefault: vi.fn() },
    webContents,
    url: 'https://example.com/',
    error: 'net::ERR_CERT_AUTHORITY_INVALID',
    certificate: certB,
    callback: deniedCb,
    isMainFrame: true
  })
  expect(deniedCb).toHaveBeenCalledWith(false)
})
