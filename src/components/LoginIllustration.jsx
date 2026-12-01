/** Login page ka left artwork — user ke diye hue assets se (car, skyline, road, route). */
export default function LoginIllustration({ className = "" }) {
  return (
    <div className={`relative h-full w-full ${className}`}>
      {/* skyline */}
      <img
        src="/images/login-skyline.webp"
        alt=""
        aria-hidden="true"
        className="login-grow absolute bottom-[30%] left-1/2 h-[34%] w-auto max-w-none -translate-x-1/2 select-none object-contain"
        style={{ animationDelay: "420ms" }}
      />

      {/* red road — panel ke neeche se guzarti hui */}
      <img
        src="/images/login-road.webp"
        alt=""
        aria-hidden="true"
        className="login-grow absolute bottom-[2%] left-[-12%] w-[132%] max-w-none select-none object-contain"
        style={{ animationDelay: "300ms" }}
      />

      {/* pin + dashed route + car chip — car ke bilkul upar */}
      <img
        src="/images/login-route.webp"
        alt=""
        aria-hidden="true"
        className="login-route absolute bottom-[52%] left-1/2 h-[22%] w-auto max-w-none -translate-x-[30%] select-none object-contain"
      />

      {/* car */}
      <img
        src="/images/login-car.png"
        alt=""
        aria-hidden="true"
        className="login-pin absolute bottom-[16%] left-1/2 h-[28%] w-auto max-w-none -translate-x-[58%] select-none object-contain drop-shadow-[0_18px_26px_rgba(120,20,25,0.18)]"
      />
    </div>
  );
}
