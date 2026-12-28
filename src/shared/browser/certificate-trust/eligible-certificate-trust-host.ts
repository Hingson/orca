import { isEligibleLocalCertificateHost, isWildcardBindHost } from '../navigation/browser-url'
import {
  isHttpDefaultLocalHostname,
  isHttpDefaultLocalIpv6
} from '../navigation/http-default-local-host'
import { isValidDnsName, normalizeCertificateHostname } from '../navigation/scheme-less-host-port'

// Offer the explicit, SHA-256-pinned session certificate prompt for loopback and private/LAN hosts.
export function isEligibleCertificateTrustHost(hostname: string): boolean {
  const normalized = normalizeCertificateHostname(hostname)
  if (isWildcardBindHost(normalized) || normalized.startsWith('0.')) {
    return false
  }
  if (isEligibleLocalCertificateHost(normalized)) {
    return true
  }
  if (normalized.includes(':')) {
    return isHttpDefaultLocalIpv6(normalized)
  }
  if (!isValidDnsName(normalized)) {
    return false
  }
  return isHttpDefaultLocalHostname(normalized)
}
