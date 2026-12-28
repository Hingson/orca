import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { SettingsSwitchRow } from '../form-controls/SettingsFormControls'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { getBrowserIgnoreCertsSearchEntry } from './browser-ignore-certs-search'

type BrowserIgnoreCertsSettingProps = {
  settings: Pick<GlobalSettings, 'browserIgnoreCertificateErrors'>
  updateSettings: (updates: Partial<GlobalSettings>) => void
}

export function BrowserIgnoreCertsSetting({
  settings,
  updateSettings
}: BrowserIgnoreCertsSettingProps): React.JSX.Element {
  const entry = getBrowserIgnoreCertsSearchEntry()
  const enabled = settings.browserIgnoreCertificateErrors === true

  return (
    <SearchableSetting
      title={entry.title}
      description={entry.description}
      keywords={entry.keywords}
      id="browser-ignore-certificate-errors"
    >
      <SettingsSwitchRow
        label={entry.title}
        description={entry.description}
        checked={enabled}
        onChange={(checked) => updateSettings({ browserIgnoreCertificateErrors: checked })}
      />
    </SearchableSetting>
  )
}
