import { describe, expect, it } from 'vitest'
import { isEligibleLocalCertificateHost, normalizeBrowserNavigationUrl } from './browser-url'
import { isEligibleCertificateTrustHost } from '../certificate-trust/eligible-certificate-trust-host'

describe('internal addresses with paths or query params', () => {
  it.each([
    ['24/7', 'https://www.google.com/search?q=24%2F7'],
    ['10/2.5', 'https://www.google.com/search?q=10%2F2.5'],
    ['2.5/10', 'https://www.google.com/search?q=2.5%2F10'],
    ['1./2.', 'https://www.google.com/search?q=1.%2F2.'],
    ['127.1/24', 'http://127.0.0.1/24'],
    ['10:30', 'https://www.google.com/search?q=10%3A30'],
    ['00:30', 'https://www.google.com/search?q=00%3A30'],
    ['0:3000', 'http://0.0.0.0:3000/'],
    ['3:1', 'https://www.google.com/search?q=3%3A1'],
    ['8080:80', 'https://www.google.com/search?q=8080%3A80'],
    ['1000000:1', 'https://www.google.com/search?q=1000000%3A1'],
    ['2.5', 'https://www.google.com/search?q=2.5'],
    ['3.14', 'https://www.google.com/search?q=3.14'],
    ['10.5', 'https://www.google.com/search?q=10.5'],
    ['1.2.3', 'https://www.google.com/search?q=1.2.3'],
    ['0.4.2', 'https://www.google.com/search?q=0.4.2'],
    ['192.168.1', 'https://www.google.com/search?q=192.168.1'],
    ['127.1', 'http://127.0.0.1/'],
    ['127.0.1', 'http://127.0.0.1/'],
    ['10.0.0.5', 'http://10.0.0.5/'],
    ['192.168.1.1:8080', 'http://192.168.1.1:8080/'],
    ['10.5:3000', 'http://10.0.0.5:3000/'],
    ['1.2.3/x', 'https://1.2.0.3/x'],
    ['example.com', 'https://example.com/'],
    ['localhost', 'http://localhost/'],
    ['localhost:443/login', 'https://localhost/login'],
    ['192.168.1.20/Team Docs', 'http://192.168.1.20/Team%20Docs'],
    ['http://2.5', 'http://2.0.0.5/'],
    ['private!.dev?token=sample', 'https://private!.dev/?token=sample'],
    ['my_service:3000/health?x=1', 'http://my_service:3000/health?x=1'],
    ['my_app.local:3000', 'http://my_app.local:3000/'],
    ['my_app.local:443/health', 'https://my_app.local/health'],
    ['example@my-app.local:443/x', 'https://example@my-app.local/x'],
    ['my_app.local/x', 'https://my_app.local/x'],
    ['my_app.corp/x', 'https://my_app.corp/x'],
    ['münchen.de', 'https://xn--mnchen-3ya.de/'],
    ['ex%61mple.com', 'https://example.com/']
  ])('resolves %s from the address bar', (input, url) => {
    expect(normalizeBrowserNavigationUrl(input, 'google')).toBe(url)
  })

  it.each([
    ['site:github.com', 'site%3Agithub.com'],
    ['site:github.com/stablyai', 'site%3Agithub.com%2Fstablyai'],
    ['related:foo.com', 'related%3Afoo.com'],
    ['from:alice@example.com', 'from%3Aalice%40example.com'],
    ['inurl:login', 'inurl%3Alogin'],
    ['intitle:orca', 'intitle%3Aorca']
  ])('searches the lone operator %s', (input, query) => {
    expect(normalizeBrowserNavigationUrl(input, 'google')).toBe(
      `https://www.google.com/search?q=${query}`
    )
  })

  it.each([
    'site:',
    'link:',
    'link:db',
    'site:localhost:3000',
    'site:app.localhost',
    'site:192.168.1.5',
    'site:192.168.1.5:8080',
    'site:10.0.0.0x1',
    'site:wiki.corp.local',
    'site:Wiki.Corp.LOCAL./runbook',
    'site:wiki.corp.internal',
    'site:nas.lan',
    'site:nas.home',
    'site:nas.home.arpa',
    'site:wiki.corp',
    'site:wiki.intranet',
    'from:alice@mail.corp',
    'link:https://intranet/doc?token=abc',
    'site:https://user:pw@host.com',
    'site:example.com?token=abc',
    'site:example.com:8443',
    'from:bob:pw@10.0.0.1',
    'cache:pw@10.0.0.1:6379/0'
  ])('never sends the lone operator %s to a search engine', (input) => {
    expect(normalizeBrowserNavigationUrl(input, 'google')).toBeNull()
  })

  it('only relaxes underscore hosts for typed input and keeps certificate checks strict', () => {
    expect(normalizeBrowserNavigationUrl('my_app.local:3000')).toBe('https://my_app.local:3000/')
    expect(isEligibleLocalCertificateHost('my_app.localhost')).toBe(false)
    expect(isEligibleLocalCertificateHost('192.168.0.1')).toBe(false)
    expect(isEligibleLocalCertificateHost('edge-gateway-0a9305.local')).toBe(false)
  })

  it.each([
    ['localhost', true],
    ['sub.localhost', true],
    ['127.0.0.1', true],
    ['::1', true],
    ['[::1]', true],
    ['192.168.0.1', true],
    ['10.0.0.5', true],
    ['172.16.0.199', true],
    ['100.64.0.1', true],
    ['169.254.1.2', true],
    ['edge-gateway-0a9305.local', true],
    ['fe80::1', true],
    ['fd00::1', true],
    ['[::ffff:192.168.0.1]', true],
    ['0.0.0.0', false],
    ['0.1.2.3', false],
    ['::', false],
    ['[::]', false],
    ['example.com', false],
    ['8.8.8.8', false],
    ['172.32.0.1', false],
    ['192.169.0.1', false],
    ['2001:4860:4860::8888', false],
    ['my_app.local', false],
    ['my_app.localhost', false]
  ])('isEligibleCertificateTrustHost(%s) === %s', (host, expected) => {
    expect(isEligibleCertificateTrustHost(host)).toBe(expected)
  })
})
