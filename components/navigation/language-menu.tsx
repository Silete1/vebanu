"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu } from "@base-ui/react/menu"
import { LanguagesIcon } from "lucide-react"

import { siteCopy } from "@/lib/content/site-copy"
import { type Locale, localeMeta, locales, switchLocalePath } from "@/lib/i18n"

/** One sign without a word on it. It opens the list of every language in `locales`, each by its own name; the choice leads to the same page. */
export function LanguageMenu({
  locale,
  hash = "",
  className,
}: {
  locale: Locale
  /** The part of the page the visitor is on. */
  hash?: string
  className?: string
}) {
  const pathname = usePathname()

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        className={className}
        aria-label={siteCopy[locale].languageLabel}
      >
        <LanguagesIcon className="size-5" aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="z-[60]" sideOffset={8} align="end">
          <Menu.Popup className="min-w-44 rounded-[14px] border border-black/8 bg-white p-1.5 text-slate-900 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.55)] outline-none">
            {locales.map((code) => {
              const { nativeLabel, htmlLang, hrefLang } = localeMeta[code]
              const isCurrent = code === locale

              return (
                <Menu.LinkItem
                  key={code}
                  closeOnClick
                  render={
                    <Link href={`${switchLocalePath(pathname, code)}${hash}`} />
                  }
                  hrefLang={hrefLang}
                  lang={htmlLang}
                  aria-current={isCurrent ? "true" : undefined}
                  className="flex min-h-11 items-center rounded-[10px] px-3 text-base text-start outline-none data-[highlighted]:bg-blue-50 aria-[current]:font-bold aria-[current]:text-blue-600"
                >
                  {nativeLabel}
                </Menu.LinkItem>
              )
            })}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
