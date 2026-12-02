/**
 * The photo cars from the sign-in road.
 *
 * login-split.html drives a dozen cut-out cars across its footer; the same
 * artwork lives here as WebP files under /cars so the home page can show a
 * real car instead of the drawn SVG when a listing has no cover photo of its
 * own. Matching is by model name because that is what both the fleet and the
 * login page call the car.
 */
const BY_MODEL = [
  ['scorpio-n', 'mahindra-scorpio-n'],
  ['scorpio', 'mahindra-scorpio-n'],
  ['xuv700', 'mahindra-xuv700'],
  ['ertiga', 'maruti-suzuki-ertiga'],
  ['harrier', 'tata-harrier'],
  ['nexon', 'tata-nexon'],
  ['swift', 'maruti-suzuki-swift'],
  ['venue', 'hyundai-venue'],
  ['creta', 'hyundai-creta'],
  ['punch', 'tata-punch'],
  ['safari', 'tata-safari'],
  ['thar', 'mahindra-thar'],
  ['city', 'honda-city'],
];

export function carPhoto(_make = '', model = '') {
  const key = String(model || '').toLowerCase();
  if (!key) return '';
  const hit = BY_MODEL.find(([name]) => key.includes(name));
  return hit ? `${import.meta.env.BASE_URL}cars/${hit[1]}.webp` : '';
}
