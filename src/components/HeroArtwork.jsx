function PinIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M12 2c-3.9 0-7 3-7 6.9 0 5.1 7 13.1 7 13.1s7-8 7-13.1C19 5 15.9 2 12 2z"
        fill="currentColor"
      />
      <circle cx="12" cy="9" r="2.6" fill="#fff" />
    </svg>
  );
}

/**
 * Hero ke peeche ki artwork: city skyline photo (light/dark) + red road + car.
 * Sirf right side par, text ke saath vertically aligned.
 *
 * Pins car ke BAAD render hote hain, is liye gari ke peechay nahi chupte
 * (pehle car inhe dhak leti thi).
 */
export default function HeroArtwork({ carHeight = "h-[104px] sm:h-[124px] lg:h-[132px]", className = "" }) {
  return (
    <>
      <div
        className={`pointer-events-none absolute inset-y-0 right-0 hidden w-[62%] overflow-hidden rounded-r-[24px] [mask-image:linear-gradient(to_right,transparent_0%,black_22%,black_100%)] sm:block ${className}`}
      >
        <img
          src="/images/skyline-light.png"
          alt=""
          aria-hidden="true"
          className="absolute bottom-0 right-[24%] h-full w-auto max-w-none object-contain object-right mix-blend-multiply dark:hidden"
        />
        <img
          src="/images/skyline-dark.png"
          alt=""
          aria-hidden="true"
          className="absolute bottom-0 right-[24%] hidden h-full w-auto max-w-none object-contain object-right mix-blend-screen dark:block"
        />

        <span className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-transparent via-brand/70 to-brand" />
      </div>

      <div className="pointer-events-none absolute bottom-2 right-3 block sm:-bottom-4 sm:right-12">
        <img
          src="/images/sasti-car.png"
          alt=""
          aria-hidden="true"
          className={`${carHeight} w-auto object-contain`}
        />
      </div>

      {/* location pins — car ke upar layer, taake gari ke peechay na chupen */}
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-[62%] sm:block">
        <PinIcon className="absolute right-[38%] top-[25%] size-[22px] text-brand/75 lg:top-[22%]" />
        <PinIcon className="absolute right-[19%] top-[12%] size-[28px] text-brand lg:top-[9%]" />
      </div>
    </>
  );
}
