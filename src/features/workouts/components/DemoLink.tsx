import { Icon } from '../../../shared/ui/icons'

/**
 * Opens the demo in a new tab instead of embedding it: an embedded player would
 * load a video site's trackers inside an app that holds health data.
 */
export function DemoLink({ url, name }: { url: string; name: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 items-center gap-1.5 text-label font-semibold text-accent no-underline"
    >
      <Icon name="play" size={16} />
      <span>
        Watch demo <span className="sr-only">of {name}, opens in a new tab</span>
      </span>
    </a>
  )
}
