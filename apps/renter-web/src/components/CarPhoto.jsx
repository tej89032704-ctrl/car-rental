import { LOGIN_CARS } from './loginCars.js';

/**
 * A car from the sign-in road, drawn at any size.
 *
 * The login page composites each car from one cut-out photo plus two separate
 * wheel photos, because it spins them as the car drives. Here the same parts
 * are placed in one SVG and left still, so the home page shows the real car
 * instead of the drawn body while the fleet has no cover photo of its own.
 * Unknown models render the caller's artwork instead.
 */
export default function CarPhoto({ model = '', className = '', alt, fallback = null }) {
  const key = String(model || '').toLowerCase();
  const car = key ? LOGIN_CARS.find((c) => key.includes(c.key)) : null;
  if (!car) return fallback;
  const base = import.meta.env.BASE_URL;
  return (
    <svg viewBox={`0 0 ${car.w} ${car.h}`} className={className} role="img" aria-label={alt || car.name}>
      <image href={`${base}cars/${car.slug}.webp`} width={car.w} height={car.h} />
      {car.wheels.map(([x, y, r], i) => (
        // Same wheel photos the sign-in road spins; the group turns around its
        // own centre so the car keeps its stance while the rim rotates.
        <g key={`${car.slug}-${i}`} className="car-whl">
          <image
            href={`${base}cars/wheels/${car.slug}-${i}.webp`}
            x={x - r}
            y={y - r}
            width={r * 2}
            height={r * 2}
          />
        </g>
      ))}
    </svg>
  );
}
