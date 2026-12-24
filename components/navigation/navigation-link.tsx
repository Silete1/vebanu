import Link from "next/link"
import type { ComponentProps } from "react"

import type { NavigationItem } from "@/lib/navigation"

type NavigationLinkProps = Omit<ComponentProps<"a">, "href"> & {
  item: Pick<NavigationItem, "href" | "leaves">
}

/** A menu item's link: inside the website, or a full page load out of it. */
export function NavigationLink({ item, ...props }: NavigationLinkProps) {
  return item.leaves ? (
    <a href={item.href} {...props} />
  ) : (
    <Link href={item.href} {...props} />
  )
}
