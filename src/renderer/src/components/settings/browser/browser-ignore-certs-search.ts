import type { SettingsSearchEntry } from '../search/settings-search'
import { translate } from '@/i18n/i18n'
import { searchKeywords } from '../search/settings-search-keywords'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'

export const getBrowserIgnoreCertsSearchEntry = createLocalizedCatalog((): SettingsSearchEntry => ({
  title: translate(
    'settings.browser.ignoreCertificateErrors.title',
    'Ignore SSL certificate errors'
  ),
  description: translate(
    'settings.browser.ignoreCertificateErrors.description',
    'Automatically bypass HTTPS certificate warnings for all IPs and domains in built-in browser tabs (intended for testing).'
  ),
  keywords: searchKeywords([
    ['auto.components.settings.browser.search.2d2d995c58', 'browser'],
    ['settings.browser.ignoreCertificateErrors.searchKeywords.ssl', 'ssl'],
    ['settings.browser.ignoreCertificateErrors.searchKeywords.tls', 'tls'],
    ['settings.browser.ignoreCertificateErrors.searchKeywords.https', 'https'],
    ['settings.browser.ignoreCertificateErrors.searchKeywords.certificate', 'certificate']
  ])
}))
