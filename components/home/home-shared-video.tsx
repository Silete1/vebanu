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
            {/* The still (34 KB) is the first paint everywhere and all that
                phones get. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero-poster.webp"
              alt=""
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover"
            />
            {/* Phones never download or show the video: no source matches and
                the element is not rendered, so no browser can put a play
                button or player over the hero. */}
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
                media="(min-width: 768px)"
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
