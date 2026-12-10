import type { ReactNode } from "react"

type HomeSharedVideoProps = {
  children: ReactNode
}

export function HomeSharedVideo({ children }: HomeSharedVideoProps) {
  return (
    <div className="relative bg-[var(--color-bone-white)]">
      <div
        className="pointer-events-none sticky top-0 z-0 h-svh overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="hero-lab-visual absolute overflow-hidden"
          data-shared-video-visual
        >
          <div className="hero-bg-motion" data-shared-video-media>
            {/* The still (34 KB) is the first paint everywhere; motion loads
                on top of it and the page never waits for it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero-poster.webp"
              alt=""
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover"
            />
            {/* Phones: the same loop as an animated picture, cut to the phone's
                shape. Browsers do not treat a picture as a video, so autoplay
                rules and play buttons never apply. Other screens, and reduced
                motion, get an empty pixel. */}
            <picture>
              <source
                srcSet="/hero-phone.avif"
                type="image/avif"
                media="(max-width: 767px) and (prefers-reduced-motion: no-preference)"
              />
              <img
                src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="
                alt=""
                fetchPriority="low"
                className="absolute inset-0 h-full w-full object-cover md:hidden"
              />
            </picture>
            {/* Larger screens: the video. On phones no source matches, so it
                is neither downloaded nor rendered. */}
            <video
              className="absolute inset-0 hidden h-full w-full object-cover md:block"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
            >
              <source
                src="/hero-1280.mp4"
                type="video/mp4"
                media="(min-width: 768px) and (prefers-reduced-motion: no-preference)"
              />
            </video>
          </div>
          <div className="absolute inset-0 bg-[linear-gradient(110deg,rgba(9,11,17,0.72),rgba(9,11,17,0.32)_62%,rgba(9,11,17,0.48))]" />
        </div>
      </div>

      <div className="relative z-10 -mt-[100svh]">{children}</div>
    </div>
  )
}
