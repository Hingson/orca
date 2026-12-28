import { ShieldCheck, ShieldOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'

export function BrowserCertTrustToggleButton({
  loadFailed,
  onEnableReload
}: {
  loadFailed: boolean
  onEnableReload: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const ignoreCerts = useAppStoreKey(
    'settings',
    (settings) => settings?.browserIgnoreCertificateErrors === true
  )
  const label = ignoreCerts
    ? t(
        'browser.toolbar.ignoreCertsActive',
        'Ignoring SSL certificate errors (all hosts) — click to restore verification'
      )
    : t(
        'browser.toolbar.ignoreCertsInactive',
        'SSL certificate verification enabled — click to ignore errors for testing'
      )

  const handleToggle = (): void => {
    const next = !ignoreCerts
    void useAppStore
      .getState()
      .updateSettings({ browserIgnoreCertificateErrors: next })
      .then(() => {
        if (next && loadFailed) {
          onEnableReload()
        }
      })
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon-xs"
          variant={ignoreCerts ? 'outline' : 'muted-field-icon'}
          aria-label={label}
          aria-pressed={ignoreCerts}
          data-testid="browser-ignore-certs-toggle"
          className={cn(
            ignoreCerts &&
              'border-amber-500/50 bg-amber-500/15 text-amber-600 hover:bg-amber-500/25 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300'
          )}
          onClick={handleToggle}
        >
          {ignoreCerts ? <ShieldOff className="size-3.5" /> : <ShieldCheck className="size-3.5" />}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
