import Link from "next/link"
import Image from "next/image"

import logoOnLight from "./anu-logo.svg"
import logoOnDark from "./anu-logo-on-dark.png"
import { cn } from "@/lib/utils"

type AnuLogoProps = {
  className?: string
  href?: string
  label?: string
  /** The ground the logo sits on. */
  theme?: "dark" | "light"
}

const artwork = "col-start-1 row-start-1 h-[26px] w-auto sm:h-8 md:h-10"

export function AnuLogo({
  className,
  href = "/",
  label = "ANU Software Solutions",
  theme = "light",
}: AnuLogoProps) {
  return (
    <Link
      href={href}
      aria-label={label}
      data-theme={theme}
      className={cn(
        "anu-logo pointer-events-auto grid h-[52px] items-center ps-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-[84px] sm:ps-4 md:h-[104px]",
        className
      )}
    >
      <Image
        src={logoOnLight}
        alt=""
        className={cn("anu-logo-on-light", artwork)}
        unoptimized
        priority
      />
      <Image
        src={logoOnDark}
        alt=""
        sizes="143px"
        className={cn("anu-logo-on-dark", artwork)}
        priority
      />
    </Link>
  )
}
