import type { NextConfig } from "next"

type Redirects = Awaited<ReturnType<NonNullable<NextConfig["redirects"]>>>

// The website's own way in for ANU's clients. Menus, cards, messages and QR
// codes use this path, never the address behind it: it stays when that moves.
export const clientsDoorway = "/my"

// The one place that says where the clients' site stands today.
const defaultClientsAddress = "https://my.anu.ltd"

export function clientsAddress(value = process.env.CLIENTS_URL) {
  const url = new URL(value?.trim() || defaultClientsAddress)
  if (url.protocol !== "https:")
    throw new Error(`CLIENTS_URL must begin with https: ${url.href}`)
  return url.origin
}

/** The doorway leads on to the clients' site: language, page and query kept. */
export function clientsRedirects(address = clientsAddress()): Redirects {
  return ["", "/:locale(en|ar)"].flatMap((locale) =>
    ["", "/:path+"].map((page) => ({
      source: `${locale}${clientsDoorway}${page}`,
      destination: `${address}${locale.replace(/\(.*\)/, "")}${clientsDoorway}${page}`,
      // Never kept by a browser: the address behind it may change
      permanent: false,
    }))
  )
}
