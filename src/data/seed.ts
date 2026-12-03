import type {
  Address, CartItem, Category, Order, OrderItem, PlatformSettings, Product, Profile, Review, Shop, WishlistItem,
} from '@/types'

const DAY = 86_400_000

const iso = (d: Date) => d.toISOString()
const daysAgo = (now: Date, n: number) => iso(new Date(now.getTime() - n * DAY))

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

export const categories: Category[] = [
  {
    id: 'cat_cameras',
    name: 'Camera Bodies',
    slug: 'camera-bodies',
    description: '35mm rangefinders, mechanical SLRs and medium format bodies, each one inspected and graded.',
    image_url: '/img/c1.webp',
    sort_order: 1,
    is_active: true,
  },
  {
    id: 'cat_lenses',
    name: 'Lenses',
    slug: 'lenses',
    description: 'Primes, classic zooms and brass barrel glass, with honest notes on haze, fungus and focus feel.',
    image_url: '/img/c2.webp',
    sort_order: 2,
    is_active: true,
  },
  {
    id: 'cat_broadcast',
    name: 'Broadcast & Studio',
    slug: 'broadcast-studio',
    description: 'Field monitors, analog mixers, lighting and support built for a working studio floor.',
    image_url: '/img/c3.webp',
    sort_order: 3,
    is_active: true,
  },
  {
    id: 'cat_darkroom',
    name: 'Film & Darkroom',
    slug: 'film-darkroom',
    description: 'Film stocks, chemistry, enlargers and tanks for anyone who still prints their own work.',
    image_url: '/img/c4.webp',
    sort_order: 4,
    is_active: true,
  },
]

/* ------------------------------------------------------------------ */
/* Shops                                                               */
/* ------------------------------------------------------------------ */

export const shops: Shop[] = [
  {
    id: 'shop_northlight',
    owner_id: null,
    name: 'Northlight Camera Co.',
    slug: 'northlight-camera-co',
    tagline: 'Rangefinders and quiet mechanical things.',
    description:
      'We are a two-person workshop in Nørrebro that has been buying, servicing and reselling mechanical rangefinders since 2009. Every body that comes through the door gets a shutter test on our bench, a fresh light seal where needed, and a written note about what we found. We would rather sell you one honest camera than three interesting ones.',
    logo_url: '',
    banner_url: '/img/b1.webp',
    accent_color: '#2E3A2F',
    location: 'Copenhagen, Denmark',
    dispatch_window: 'Ships in 2–3 business days',
    returns_policy: '14-day returns on anything that arrives not as described. Buyer covers return shipping.',
    is_demo: true,
    created_at: '2021-03-14T09:00:00.000Z',
  },
  {
    id: 'shop_silverhalide',
    owner_id: null,
    name: 'Silver Halide Studio',
    slug: 'silver-halide-studio',
    tagline: 'Medium format, chosen slowly.',
    description:
      'A Kyoto studio dealing almost exclusively in medium format. We keep a small inventory on purpose: bodies we have actually shot with, lenses we have actually printed from. If you are moving up from 35mm, tell us what you photograph and we will point you at the right frame size instead of the most expensive one.',
    logo_url: '',
    banner_url: '/img/b2.webp',
    accent_color: '#A9722F',
    location: 'Kyoto, Japan',
    dispatch_window: 'Ships in 3–5 business days',
    returns_policy: '21-day returns. Medium format bodies ship double-boxed and insured.',
    is_demo: true,
    created_at: '2020-11-02T09:00:00.000Z',
  },
  {
    id: 'shop_foundry',
    owner_id: null,
    name: 'Broadcast Foundry',
    slug: 'broadcast-foundry',
    tagline: 'Field gear with a service history.',
    description:
      'Formerly a rental house on the west side of Chicago, now a dealer in decommissioned broadcast equipment. Everything we list has a service history attached and has been powered on and tested under load. We keep the original rack ears, manuals and cables whenever the studio we bought from kept them.',
    logo_url: '',
    banner_url: '/img/b3.webp',
    accent_color: '#41546B',
    location: 'Chicago, United States',
    dispatch_window: 'Ships in 2–4 business days',
    returns_policy: '30-day functional returns on broadcast gear. Freight damage must be reported within 48 hours.',
    is_demo: true,
    created_at: '2019-06-21T09:00:00.000Z',
  },
  {
    id: 'shop_brasslens',
    owner_id: null,
    name: 'The Brass Lens',
    slug: 'the-brass-lens',
    tagline: 'Glass from another century.',
    description:
      'A small Lisbon dealership specialising in pre-war and mid-century optics, with a sideline in fast primes for people who actually shoot them. We photograph every lens under the same light so you can compare coating wear honestly, and we describe haze, separation and cleaning marks rather than hiding them.',
    logo_url: '',
    banner_url: '/img/b1.webp',
    accent_color: '#8C3B32',
    location: 'Lisbon, Portugal',
    dispatch_window: 'Ships in 1–3 business days',
    returns_policy: '14-day returns. Optics are packed in foam and shipped tracked.',
    is_demo: true,
    created_at: '2022-01-19T09:00:00.000Z',
  },
  {
    id: 'shop_meridian',
    owner_id: null,
    name: 'Meridian Film Lab',
    slug: 'meridian-film-lab',
    tagline: 'Film, chemistry, and darkroom staples.',
    description:
      'We run a working lab in Melbourne and sell the supplies we use ourselves. Film is stored cold and rotated, chemistry is dated on arrival, and enlargers are serviced before they are listed. If you are setting up a darkroom from nothing, our starter list is the one we give our own students.',
    logo_url: '',
    banner_url: '/img/b2.webp',
    accent_color: '#3F6B4F',
    location: 'Melbourne, Australia',
    dispatch_window: 'Ships in 1–2 business days',
    returns_policy: 'Unopened chemistry and film are returnable within 30 days. Opened chemistry is not.',
    is_demo: true,
    created_at: '2020-02-08T09:00:00.000Z',
  },
  {
    id: 'shop_signalgrain',
    owner_id: null,
    name: 'Signal & Grain',
    slug: 'signal-and-grain',
    tagline: 'Audio and image, built to last.',
    description:
      'A Berlin shop for people who record sound and picture on equipment older than they are. We specialise in analog audio, wooden support and medium format bodies, and we test every microphone on a bench before it goes on the shelf. Cables and small parts are usually included because they were in the case when we bought it.',
    logo_url: '',
    banner_url: '/img/b3.webp',
    accent_color: '#6B5B3E',
    location: 'Berlin, Germany',
    dispatch_window: 'Ships in 2–3 business days',
    returns_policy: '14-day returns. Microphones are tested and noted before dispatch.',
    is_demo: true,
    created_at: '2021-09-30T09:00:00.000Z',
  },
  {
    id: 'shop_halide',
    owner_id: 'usr_mira',
    name: 'Halide & Co.',
    slug: 'halide-and-co',
    tagline: 'A working photographer, clearing the shelves.',
    description:
      'I shoot commercial still life in Portland and sell the second body, the spare lens and the accessories I no longer reach for. Everything is from my own kit, described the way I would want it described to me. Happy to answer questions about anything on the shelf.',
    logo_url: '',
    banner_url: '/img/b2.webp',
    accent_color: '#6B5B3E',
    location: 'Portland, United States',
    dispatch_window: 'Ships in 1–2 business days',
    returns_policy: '14-day returns, buyer pays return postage.',
    is_demo: false,
    created_at: daysAgo(new Date(), 210),
  },
]

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

const address = (
  name: string, line1: string, city: string, region: string, postal: string, country: string, phone = '',
): Address => ({ name, line1, city, region, postal, country, phone })

export const profiles: Profile[] = [
  {
    id: 'usr_mira',
    email: 'mira@halideandco.test',
    display_name: 'Mira Solberg',
    bio: 'Commercial still life photographer. Portland, OR.',
    role: 'seller',
    status: 'active',
    default_address: address('Mira Solberg', '118 NE Alberta St', 'Portland', 'OR', '97211', 'United States'),
    created_at: daysAgo(new Date(), 400),
  },
  {
    id: 'usr_ada',
    email: 'ada@example.com',
    display_name: 'Ada Whitfield',
    bio: 'Documentary photographer, mostly 35mm.',
    role: 'buyer',
    status: 'active',
    default_address: address('Ada Whitfield', '42 Cobble Lane', 'Bristol', 'England', 'BS1 4TR', 'United Kingdom'),
    created_at: daysAgo(new Date(), 300),
  },
  {
    id: 'usr_tomas',
    email: 'tomas@example.com',
    display_name: 'Tomás Reyes',
    bio: 'Sound recordist. Collects analog mixers.',
    role: 'buyer',
    status: 'active',
    default_address: address('Tomás Reyes', 'Calle de la Luna 8', 'Madrid', 'Madrid', '28004', 'Spain'),
    created_at: daysAgo(new Date(), 260),
  },
  {
    id: 'usr_ingrid',
    email: 'ingrid@example.com',
    display_name: 'Ingrid Halvorsen',
    role: 'buyer',
    status: 'active',
    default_address: address('Ingrid Halvorsen', 'Thorvald Meyers gate 21', 'Oslo', 'Oslo', '0555', 'Norway'),
    created_at: daysAgo(new Date(), 190),
  },
  {
    id: 'usr_yusuf',
    email: 'yusuf@example.com',
    display_name: 'Yusuf Adeyemi',
    bio: 'Darkroom printer, medium format.',
    role: 'buyer',
    status: 'active',
    default_address: address('Yusuf Adeyemi', '17 Grove Park', 'London', 'England', 'SE5 8LR', 'United Kingdom'),
    created_at: daysAgo(new Date(), 150),
  },
  {
    id: 'usr_clara',
    email: 'clara@example.com',
    display_name: 'Clara Bonnet',
    role: 'buyer',
    status: 'active',
    default_address: address('Clara Bonnet', '6 Rue des Filles du Calvaire', 'Paris', 'Île-de-France', '75011', 'France'),
    created_at: daysAgo(new Date(), 95),
  },
  {
    id: 'usr_noel',
    email: 'noel@example.com',
    display_name: 'Noel Park',
    bio: 'Editor, learning to print again.',
    role: 'buyer',
    status: 'active',
    default_address: address('Noel Park', '301 Wythe Ave', 'Brooklyn', 'NY', '11249', 'United States'),
    created_at: daysAgo(new Date(), 60),
  },
  {
    id: 'usr_margit',
    email: 'margit@example.com',
    display_name: 'Margit Voss',
    role: 'buyer',
    status: 'banned',
    created_at: daysAgo(new Date(), 40),
  },
]

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

type ProductSeed = Omit<Product, 'slug' | 'images' | 'currency' | 'rating_avg' | 'review_count' | 'created_at' | 'updated_at'> & {
  images: string[]
  createdDaysAgo: number
}

const gallery: Record<string, string[]> = {
  cat_cameras: ['/img/p1.webp', '/img/p2.webp', '/img/p3.webp', '/img/p4.webp'],
  cat_lenses: ['/img/p7.webp', '/img/p8.webp', '/img/p9.webp', '/img/p10.webp'],
  cat_broadcast: ['/img/p11.webp', '/img/p12.webp', '/img/p13.webp', '/img/p14.webp'],
  cat_darkroom: ['/img/p16.webp', '/img/p17.webp', '/img/p18.webp', '/img/p19.webp'],
}

const productSeeds: ProductSeed[] = [
  {
    id: 'prd_m3',
    shop_id: 'shop_northlight',
    seller_id: null,
    title: 'Halden M3 Rangefinder Body, 1955',
    description:
      'A single-stroke M3 in the original chrome finish, serviced in spring and shooting cleanly at every speed. The rangefinder patch is bright and coincides at infinity; the vertical alignment is exact. Shutter curtains are unmarked, the film advance is smooth with no binding, and the base plate locks firmly. Vulcanite is intact with light wear at the corners and a small scuff on the top plate near the accessory shoe, visible in the third photograph. Comes with the original leather half case, a body cap and our bench notes.',
    price_cents: 185000,
    compare_at_price_cents: null,
    category_id: 'cat_cameras',
    tags: ['rangefinder', '35mm', 'mechanical', 'chrome'],
    brand: 'Halden',
    condition: 'excellent',
    year_estimate: 1955,
    included_accessories: 'Leather half case, body cap, bench notes',
    stock: 1,
    images: ['/img/p1.webp', '/img/p3.webp', '/img/p2.webp'],
    status: 'active',
    is_featured: true,
    free_shipping: true,
    createdDaysAgo: 4,
  },
  {
    id: 'prd_f2',
    shop_id: 'shop_northlight',
    seller_id: null,
    title: 'Halden F2 Professional SLR Body',
    description:
      'The workhorse of a hundred newsrooms, and still the most reliable mechanical SLR we sell. This body has a clean finder with no desilvering, a crisp shutter and a meter that reads within half a stop against our reference. Brassing is honest rather than decorative: the corners and the strap lugs show use, and there is a small dent on the base plate that does not affect the mount. Light seals replaced last month.',
    price_cents: 64000,
    compare_at_price_cents: 78000,
    category_id: 'cat_cameras',
    tags: ['slr', '35mm', 'workhorse', 'mechanical'],
    brand: 'Halden',
    condition: 'good',
    year_estimate: 1973,
    included_accessories: 'Body cap, strap',
    stock: 3,
    images: ['/img/p2.webp', '/img/p1.webp', '/img/p4.webp'],
    status: 'active',
    is_featured: true,
    free_shipping: false,
    createdDaysAgo: 9,
  },
  {
    id: 'prd_tlr',
    shop_id: 'shop_silverhalide',
    seller_id: null,
    title: 'Norlund Twin Lens Reflex, 6×6',
    description:
      'A 6×6 twin lens reflex with the 80mm f/2.8 taking lens, cleaned and collimated in Kyoto last winter. The ground glass is bright, the waist level finder opens and locks properly, and the focusing screen shows the original grid lines. Film transport is even across the frame with correct spacing on the roll we tested. The leather body covering has been replaced with a period-correct skin; the shutter speeds are within tolerance and the self timer runs slightly slow, as most of them do.',
    price_cents: 118000,
    compare_at_price_cents: null,
    category_id: 'cat_cameras',
    tags: ['medium format', 'tlr', '6x6', 'studio'],
    brand: 'Norlund',
    condition: 'excellent',
    year_estimate: 1961,
    included_accessories: 'Lens cap, strap, original instruction card',
    stock: 2,
    images: ['/img/p3.webp', '/img/p4.webp', '/img/p1.webp'],
    status: 'active',
    is_featured: true,
    free_shipping: true,
    createdDaysAgo: 12,
  },
  {
    id: 'prd_500',
    shop_id: 'shop_silverhalide',
    seller_id: null,
    title: 'Aurelia 500 Modular Medium Format Kit',
    description:
      'A complete 6×6 modular kit: body, 80mm f/2.8 lens, A12 back and waist level finder. The body is the later version with the improved mirror mechanism, and the back has fresh light seals and a tested counter. Glass is clean with no haze, fungus or separation, and the aperture blades are dry. This is the camera we recommend to anyone moving into medium format from 35mm: repairable, modular, and honest about its age.',
    price_cents: 240000,
    compare_at_price_cents: null,
    category_id: 'cat_cameras',
    tags: ['medium format', 'modular', 'studio', '6x6'],
    brand: 'Aurelia',
    condition: 'mint',
    year_estimate: 1979,
    included_accessories: '80mm f/2.8, A12 back, waist level finder, strap',
    stock: 1,
    images: ['/img/p4.webp', '/img/p3.webp', '/img/p6.webp'],
    status: 'active',
    is_featured: true,
    free_shipping: true,
    createdDaysAgo: 6,
  },
  {
    id: 'prd_kestrel',
    shop_id: 'shop_northlight',
    seller_id: null,
    title: 'Kestrel 7 Rangefinder, Black Paint',
    description:
      'A black paint Kestrel 7 with the 40mm f/1.7 lens, offered as a collector body rather than a daily shooter. The paint wear is even and characteristic of the model, with brass showing at the edges and around the advance lever. The meter is accurate, the finder is clear with a slight warm cast, and the shutter fires correctly at all marked speeds. Sold as seen, with the original strap and a copy of the service sheet from 2019.',
    price_cents: 98000,
    compare_at_price_cents: null,
    category_id: 'cat_cameras',
    tags: ['rangefinder', 'black paint', '35mm', 'collector'],
    brand: 'Kestrel',
    condition: 'good',
    year_estimate: 1968,
    included_accessories: 'Original strap, service sheet copy',
    stock: 0,
    images: ['/img/p5.webp', '/img/p1.webp', '/img/p2.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: true,
    createdDaysAgo: 21,
  },
  {
    id: 'prd_67',
    shop_id: 'shop_signalgrain',
    seller_id: null,
    title: 'Vantage 67 Medium Format SLR',
    description:
      'The 6×7 brick, and still the fastest way to a large negative without a tripod. This example has a bright finder, a properly damped mirror and a shutter that has been timed across the range. The wooden grip is intact and the strap lugs are solid. There is a small chip in the paint above the lens release, and the counter resets correctly. Includes the 105mm f/2.4 standard lens with clean glass and a smooth helicoid.',
    price_cents: 132000,
    compare_at_price_cents: 145000,
    category_id: 'cat_cameras',
    tags: ['medium format', '6x7', 'studio', 'handheld'],
    brand: 'Vantage',
    condition: 'excellent',
    year_estimate: 1984,
    included_accessories: '105mm f/2.4, wooden grip, strap',
    stock: 2,
    images: ['/img/p6.webp', '/img/p4.webp', '/img/p3.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: true,
    createdDaysAgo: 16,
  },
  {
    id: 'prd_50',
    shop_id: 'shop_brasslens',
    seller_id: null,
    title: 'Perrin 50mm f/1.4 Prime',
    description:
      'The fast fifty everyone eventually buys, in the earlier multi-coated version. Glass is clean with a faint cleaning mark on the front element that does not appear in images, and the aperture ring clicks firmly through the range with dry blades. Focus is smooth and slightly damped, the way these should feel. Supplied with the original front and rear caps and a 52mm filter ring with no cross threading.',
    price_cents: 42000,
    compare_at_price_cents: null,
    category_id: 'cat_lenses',
    tags: ['prime', '50mm', 'fast glass', 'multi-coated'],
    brand: 'Perrin',
    condition: 'excellent',
    year_estimate: 1972,
    included_accessories: 'Front and rear caps',
    stock: 6,
    images: ['/img/p7.webp', '/img/p8.webp', '/img/p10.webp'],
    status: 'active',
    is_featured: true,
    free_shipping: false,
    createdDaysAgo: 2,
  },
  {
    id: 'prd_85',
    shop_id: 'shop_brasslens',
    seller_id: null,
    title: 'Perrin 85mm f/2 Portrait Lens',
    description:
      'A portrait lens with the rendering people mean when they say a lens has character: soft wide open, sharp by f/4, and a gentle falloff that flatters skin. The barrel shows brassing on the focus ring and there is a small ding on the filter ring that does not affect a filter seating. Internally clean, no haze, no separation. Six blades, slightly rounded from use.',
    price_cents: 36500,
    compare_at_price_cents: null,
    category_id: 'cat_lenses',
    tags: ['prime', 'portrait', '85mm', 'vintage rendering'],
    brand: 'Perrin',
    condition: 'good',
    year_estimate: 1975,
    included_accessories: 'Rear cap',
    stock: 4,
    images: ['/img/p8.webp', '/img/p7.webp', '/img/p9.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: false,
    createdDaysAgo: 27,
  },
  {
    id: 'prd_brass135',
    shop_id: 'shop_brasslens',
    seller_id: null,
    title: 'Brass Barrel 135mm f/4.5, c.1912',
    description:
      'A pre-war brass barrel lens with an intact iris and a surprisingly usable image circle. The brass has a deep, even patina with no active corrosion, and the engraving is still legible. Glass shows light haze in the rear group, consistent with age, and one very small chip at the edge of the front element that sits outside the image area on 4×5. Mounted on a modern board for testing; the original flange is included.',
    price_cents: 69000,
    compare_at_price_cents: null,
    category_id: 'cat_lenses',
    tags: ['antique', 'brass', 'large format', 'collector'],
    brand: 'Anonymous',
    condition: 'fair',
    year_estimate: 1912,
    included_accessories: 'Original flange, test board',
    stock: 1,
    images: ['/img/p9.webp', '/img/p7.webp', '/img/p10.webp'],
    status: 'active',
    is_featured: true,
    free_shipping: true,
    createdDaysAgo: 34,
  },
  {
    id: 'prd_28',
    shop_id: 'shop_northlight',
    seller_id: null,
    title: 'Cardinal 28mm f/2.8 Wide Angle',
    description:
      'A compact wide angle that lives on the camera rather than in the bag. Optics are clean and coating is unmarked, the aperture is dry and snappy, and focus is light enough to scale focus by feel. The barrel is near mint with only faint marks on the mount from mounting. Ideal for street work on any mechanical body with the right adapter, which we can advise on before you buy.',
    price_cents: 31000,
    compare_at_price_cents: 38000,
    category_id: 'cat_lenses',
    tags: ['wide', '28mm', 'compact', 'street'],
    brand: 'Cardinal',
    condition: 'mint',
    year_estimate: 1981,
    included_accessories: 'Front and rear caps, hood',
    stock: 7,
    images: ['/img/p10.webp', '/img/p8.webp', '/img/p7.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: false,
    createdDaysAgo: 1,
  },
  {
    id: 'prd_monitor',
    shop_id: 'shop_foundry',
    seller_id: null,
    title: 'Sable 9-inch Field Monitor',
    description:
      'A decommissioned nine-inch field monitor from a Chicago rental house, tested for eight hours on a reference signal before listing. The CRT is bright with no burn-in and only mild corner softness, which is normal for the model. The sun hood is intact, the front panel controls all respond, and the composite and SDI inputs lock cleanly. Rack ears and the original power cable are included.',
    price_cents: 54000,
    compare_at_price_cents: null,
    category_id: 'cat_broadcast',
    tags: ['monitor', 'field', 'broadcast', 'crt'],
    brand: 'Sable',
    condition: 'good',
    year_estimate: 1998,
    included_accessories: 'Sun hood, rack ears, power cable',
    stock: 3,
    images: ['/img/p11.webp', '/img/p12.webp', '/img/p14.webp'],
    status: 'active',
    is_featured: true,
    free_shipping: true,
    createdDaysAgo: 7,
  },
  {
    id: 'prd_mixer',
    shop_id: 'shop_foundry',
    seller_id: null,
    title: 'Foundry 12-Channel Analog Mixer',
    description:
      'A twelve-channel analog desk pulled from a working post suite, with every channel tested for noise, gain and fader travel. The faders are smooth with no scratchiness, the EQ pots are quiet, and the master section is clean. Cosmetic wear is limited to the armrest and a scuff on the right cheek. Ships with the original manual, a spare fuse and a labelled channel map from the studio it came from.',
    price_cents: 87500,
    compare_at_price_cents: null,
    category_id: 'cat_broadcast',
    tags: ['audio', 'mixer', 'analog', 'post'],
    brand: 'Foundry',
    condition: 'excellent',
    year_estimate: 1991,
    included_accessories: 'Manual, spare fuse, channel map',
    stock: 2,
    images: ['/img/p12.webp', '/img/p11.webp', '/img/p15.webp'],
    status: 'active',
    is_featured: true,
    free_shipping: true,
    createdDaysAgo: 11,
  },
  {
    id: 'prd_tripod',
    shop_id: 'shop_signalgrain',
    seller_id: null,
    title: 'Ash Wood Survey Tripod',
    description:
      'A three-section ash tripod with brass fittings and a leather carry strap, the kind that outlives its owner. The legs lock firmly at every section and the head pan is smooth with just enough tension. There is a repaired split in the lower section of one leg, done properly with a brass collar, which is why it is priced where it is. Rated comfortably for a medium format body and a heavy lens.',
    price_cents: 29500,
    compare_at_price_cents: null,
    category_id: 'cat_broadcast',
    tags: ['tripod', 'wood', 'support', 'field'],
    brand: 'Anonymous',
    condition: 'good',
    year_estimate: 1965,
    included_accessories: 'Leather strap, brass collar repair',
    stock: 5,
    images: ['/img/p13.webp', '/img/p14.webp', '/img/p11.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: false,
    createdDaysAgo: 19,
  },
  {
    id: 'prd_fresnel',
    shop_id: 'shop_foundry',
    seller_id: null,
    title: 'Fresnel 650W Studio Light',
    description:
      'A 650W fresnel with barn doors, a clean reflector and a smooth focus mechanism from spot to flood. The housing shows paint loss on the edges and the barn doors have a slight bend that does not affect their travel. The cable has been inspected and the switch is positive. Supplied with a spare lamp and a gel frame. This is the light we would keep if we only kept one.',
    price_cents: 23000,
    compare_at_price_cents: 28000,
    category_id: 'cat_broadcast',
    tags: ['lighting', 'studio', 'fresnel', 'tungsten'],
    brand: 'Foundry',
    condition: 'fair',
    year_estimate: 1987,
    included_accessories: 'Barn doors, gel frame, spare lamp',
    stock: 4,
    images: ['/img/p14.webp', '/img/p11.webp', '/img/p13.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: false,
    createdDaysAgo: 23,
  },
  {
    id: 'prd_mic',
    shop_id: 'shop_signalgrain',
    seller_id: null,
    title: 'Broadcast Boom Microphone Kit',
    description:
      'A short shotgun microphone with shock mount, boom pole and cable, tested on the bench against a reference source. The capsule is clean and the output is quiet with no intermittent contact in the connector. The pole extends and locks at every section and the cable is the original with a right-angle connector. Foam windscreen is included but is showing its age; we would replace it.',
    price_cents: 46000,
    compare_at_price_cents: null,
    category_id: 'cat_broadcast',
    tags: ['audio', 'microphone', 'boom', 'field recording'],
    brand: 'Sable',
    condition: 'excellent',
    year_estimate: 1993,
    included_accessories: 'Shock mount, boom pole, cable, windscreen',
    stock: 3,
    images: ['/img/p15.webp', '/img/p12.webp', '/img/p11.webp'],
    status: 'active',
    is_featured: true,
    free_shipping: false,
    createdDaysAgo: 5,
  },
  {
    id: 'prd_film',
    shop_id: 'shop_meridian',
    seller_id: null,
    title: '35mm Film Stock, Five-Roll Bundle',
    description:
      'Five rolls of 35mm black and white film, 36 exposures, cold stored and dated fresh from the most recent batch we received. We sell this as a bundle because it is the amount you actually need for a project, and because film is cheaper by the brick. Boxes are unopened. If you are buying chemistry at the same time, we will pack them together and refund the difference in postage.',
    price_cents: 6200,
    compare_at_price_cents: null,
    category_id: 'cat_darkroom',
    tags: ['film', '35mm', 'consumable', 'black and white'],
    brand: 'Meridian',
    condition: 'mint',
    year_estimate: 2024,
    included_accessories: 'Five sealed rolls',
    stock: 12,
    images: ['/img/p16.webp', '/img/p17.webp', '/img/p19.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: false,
    createdDaysAgo: 3,
  },
  {
    id: 'prd_chem',
    shop_id: 'shop_meridian',
    seller_id: null,
    title: 'Darkroom Chemistry Set, Unopened',
    description:
      'A complete black and white chemistry set: developer, stop bath, fixer and wetting agent, all unopened and within date. Enough to develop roughly twenty rolls of 35mm or twelve rolls of 120 in a tank. We date every bottle on arrival and store chemistry in a cool room, which is why we can tell you the batch date on the box. Not for export to some regions; we will confirm before dispatch.',
    price_cents: 4800,
    compare_at_price_cents: null,
    category_id: 'cat_darkroom',
    tags: ['chemistry', 'darkroom', 'developing', 'consumable'],
    brand: 'Meridian',
    condition: 'mint',
    year_estimate: 2023,
    included_accessories: 'Developer, stop, fixer, wetting agent',
    stock: 9,
    images: ['/img/p17.webp', '/img/p16.webp', '/img/p19.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: false,
    createdDaysAgo: 14,
  },
  {
    id: 'prd_enlarger',
    shop_id: 'shop_meridian',
    seller_id: null,
    title: 'Condenser Enlarger, 6×6',
    description:
      'A condenser enlarger for negatives up to 6×6, serviced in our own darkroom before listing. The column rises and locks smoothly, the head aligns square to the baseboard, and the condenser set is complete with no chips. The lens is a 75mm f/4 with clean glass and a working aperture. The baseboard has the usual marks from years of use, which we have photographed honestly. Ready to print on day one.',
    price_cents: 72000,
    compare_at_price_cents: null,
    category_id: 'cat_darkroom',
    tags: ['enlarger', 'darkroom', 'printing', '6x6'],
    brand: 'Norlund',
    condition: 'good',
    year_estimate: 1974,
    included_accessories: '75mm f/4 lens, condenser set, negative carrier',
    stock: 1,
    images: ['/img/p18.webp', '/img/p17.webp', '/img/p20.webp'],
    status: 'active',
    is_featured: true,
    free_shipping: true,
    createdDaysAgo: 8,
  },
  {
    id: 'prd_tank',
    shop_id: 'shop_meridian',
    seller_id: null,
    title: 'Stainless Developing Tank & Two Reels',
    description:
      'A stainless steel developing tank with two adjustable reels, the setup we hand to students who want a tank that will outlast them. The lid seals properly and the light trap is intact, both reels load smoothly with no bent spirals, and the tank holds 500ml for a single reel of 35mm. There is light surface scratching on the outside from storage. The cap has a small crack in the rim that does not affect the seal.',
    price_cents: 9500,
    compare_at_price_cents: null,
    category_id: 'cat_darkroom',
    tags: ['developing', 'tank', 'stainless', 'darkroom'],
    brand: 'Meridian',
    condition: 'excellent',
    year_estimate: 1980,
    included_accessories: 'Two reels, lid, cap',
    stock: 8,
    images: ['/img/p19.webp', '/img/p20.webp', '/img/p17.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: false,
    createdDaysAgo: 17,
  },
  {
    id: 'prd_safelight',
    shop_id: 'shop_signalgrain',
    seller_id: null,
    title: 'Darkroom Safelight & Timer Set',
    description:
      'A red safelight with an intact filter and a mechanical darkroom timer that still ticks accurately to the second across a ten minute run. The safelight housing is sound with a small amount of paint loss around the vent, and the filter shows no crazing. The timer dial returns cleanly and the bell is loud enough to hear through a door. A matched pair, sold together because they came from the same darkroom.',
    price_cents: 14500,
    compare_at_price_cents: null,
    category_id: 'cat_darkroom',
    tags: ['darkroom', 'safelight', 'timer', 'printing'],
    brand: 'Anonymous',
    condition: 'good',
    year_estimate: 1978,
    included_accessories: 'Safelight, mechanical timer',
    stock: 2,
    images: ['/img/p20.webp', '/img/p18.webp', '/img/p19.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: false,
    createdDaysAgo: 29,
  },
  /* Mira's own shop: two active listings and two drafts for the seller console */
  {
    id: 'prd_mira_80',
    shop_id: 'shop_halide',
    seller_id: 'usr_mira',
    title: 'Aurelia 80mm f/2.8 for 500 Series',
    description:
      'My second 80mm, used as a backup for two seasons of catalogue work. Glass is clean, the shutter fires accurately and the aperture is dry. There is light brassing on the bayonet mount from mounting, nothing that affects the fit. Comes with both caps and the original lens pouch. Selling because I standardised on a 100mm for everything.',
    price_cents: 78000,
    compare_at_price_cents: null,
    category_id: 'cat_lenses',
    tags: ['medium format', 'prime', '80mm', 'studio'],
    brand: 'Aurelia',
    condition: 'excellent',
    year_estimate: 1985,
    included_accessories: 'Caps, lens pouch',
    stock: 1,
    images: ['/img/p4.webp', '/img/p7.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: true,
    createdDaysAgo: 13,
  },
  {
    id: 'prd_mira_timer',
    shop_id: 'shop_halide',
    seller_id: 'usr_mira',
    title: 'Mechanical Darkroom Timer',
    description:
      'A reliable mechanical timer that has been on my shelf for years. Runs to ten minutes, bell works, dial returns cleanly. Replaced it with an electronic one for repeatability, but there is nothing wrong with this. Small scuff on the left side of the housing.',
    price_cents: 6500,
    compare_at_price_cents: null,
    category_id: 'cat_darkroom',
    tags: ['darkroom', 'timer', 'printing'],
    brand: 'Anonymous',
    condition: 'good',
    year_estimate: 1979,
    included_accessories: 'Timer only',
    stock: 1,
    images: ['/img/p20.webp'],
    status: 'active',
    is_featured: false,
    free_shipping: false,
    createdDaysAgo: 31,
  },
  {
    id: 'prd_mira_draft1',
    shop_id: 'shop_halide',
    seller_id: 'usr_mira',
    title: 'Norlund 6×9 Folding Camera, As Found',
    description:
      'A folding 6×9 I picked up at an estate sale. Bellows look light-tight but I have not run film through it, so I am listing it as found. Shutter fires, speeds are approximate, rangefinder is untested. Draft while I decide whether to service it or pass it on.',
    price_cents: 24000,
    compare_at_price_cents: null,
    category_id: 'cat_cameras',
    tags: ['folding', '6x9', 'project'],
    brand: 'Norlund',
    condition: 'fair',
    year_estimate: 1952,
    included_accessories: 'Camera only',
    stock: 1,
    images: ['/img/p3.webp'],
    status: 'draft',
    is_featured: false,
    free_shipping: false,
    createdDaysAgo: 6,
  },
  {
    id: 'prd_mira_draft2',
    shop_id: 'shop_halide',
    seller_id: 'usr_mira',
    title: 'Assorted 46mm Filter Set',
    description:
      'Six 46mm filters in a worn case: yellow, orange, red, UV, and two ND. Glass is clean, rings are not cross threaded. Draft because I still need to photograph the whole set properly.',
    price_cents: 4200,
    compare_at_price_cents: null,
    category_id: 'cat_lenses',
    tags: ['filters', '46mm', 'accessories'],
    brand: 'Anonymous',
    condition: 'good',
    year_estimate: null,
    included_accessories: 'Six filters, case',
    stock: 1,
    images: ['/img/p10.webp'],
    status: 'draft',
    is_featured: false,
    free_shipping: false,
    createdDaysAgo: 2,
  },
]

export const products: Product[] = productSeeds.map((seed) => {
  const extra = gallery[seed.category_id].filter((src) => !seed.images.includes(src))
  const images = [...seed.images, ...extra].slice(0, 4)
  const created = daysAgo(new Date(), seed.createdDaysAgo)
  const { createdDaysAgo, ...rest } = seed
  return {
    ...rest,
    slug: slugify(seed.title),
    images,
    currency: 'USD',
    rating_avg: 0,
    review_count: 0,
    created_at: created,
    updated_at: created,
  }
})

/* ------------------------------------------------------------------ */
/* Review copy pools                                                   */
/* ------------------------------------------------------------------ */

type Copy = [title: string, body: string, rating: number]

const reviewCopy: Record<string, Copy[]> = {
  cat_cameras: [
    ['Exactly as described', 'Arrived double-boxed with the bench notes folded inside the case. The rangefinder patch is as bright as the listing claimed and the first roll came back clean at every speed. I have bought three bodies online this year and this is the only one that needed nothing doing to it.', 5],
    ['Honest grading', 'The scuff on the top plate is worse in person than in the photographs, which I appreciated rather than minded. Shutter is accurate, film spacing is even, and it has been my daily body for a month now. Would buy from this shop again without asking questions.', 5],
    ['Good camera, slow dispatch', 'The body itself is lovely and clearly cared for. Dispatch took five days rather than the two stated, and the tracking only updated once it reached the border. Not the seller\'s fault exactly, but worth knowing if you are buying for a trip.', 4],
    ['Better than the price suggests', 'I expected a working body with compromises at this price. Instead the seals are fresh, the finder is clear and the advance is smooth. The meter is a half stop optimistic, which I have simply learned to compensate for.', 5],
    ['Solid, with one caveat', 'Mechanically excellent and the glass is clean. The light meter does not respond below about 4 EV, which was not mentioned in the listing. It does not affect me because I meter separately, but someone relying on the meter would be disappointed.', 3],
    ['Third roll in, no regrets', 'The camera does exactly what a mechanical body should: nothing surprising. Shutter sounds right, the wind is even, and the weight is reassuring without being a burden. The half case is a nice touch and fits properly.', 5],
    ['Careful packing', 'Came wrapped in paper, then foam, then a box inside another box. Everything the listing mentioned was present, including the instruction card. The self timer runs a little slow, as described. Pleased.', 5],
    ['Fine, not exceptional', 'It works and it is honest, but the cosmetic wear is more visible than the photographs suggest. For the money I would have liked the strap lugs re-chromed. Still, it takes pictures and the shutter is accurate.', 4],
  ],
  cat_lenses: [
    ['Beautiful rendering', 'Wide open it is soft in the way the internet promises, and by f/4 it is sharp across the frame. The cleaning mark the seller mentioned is invisible in every image I have made with it. Focus is smooth and slightly damped, exactly right.', 5],
    ['Clean glass, dry blades', 'The aperture clicks positively and the blades are completely dry, which is rare at this age. Mount is tight with no wobble. I have shot two rolls and the results are consistent frame to frame.', 5],
    ['Good value', 'For what I paid this is a lot of lens. There is a little haze visible under a torch that does not show in images at all. The seller described it accurately and shipped it in a proper lens case.', 4],
    ['Filter ring damage is real', 'Optically this is excellent and I am keeping it. The dent in the filter ring is significant enough that a filter will not screw in, and the listing called it small. Grade would be higher with a more precise description.', 3],
    ['My new standard lens', 'Has barely come off the camera since it arrived. The focus scale is accurate, the aperture ring falls naturally under a finger, and the size is right for a small body. Packed well and arrived early.', 5],
    ['Worth the wait', 'Shipping from Portugal took nine days, all of it tracked. The lens is exactly as photographed, including the brassing, which I think looks better in person. No separation, no fungus, no surprises.', 5],
    ['Decent, needs a service', 'The helicoid is stiffer than I would like and will need grease before winter. Glass and iris are fine. The seller was upfront that it had not been serviced, so no complaint, just budget for it.', 4],
    ['Collector grade', 'The patina is even and untouched, and the engraving is still crisp. I bought this as an object and got a usable lens as well. It sits on a shelf most of the time and I am not sorry.', 5],
  ],
  cat_broadcast: [
    ['Tested, and it shows', 'Came with a printed test sheet showing the channel sweep. Every fader is smooth and the master section is quiet. This is the first piece of used broadcast gear I have bought that did not need a bench visit.', 5],
    ['Heavy, honest, working', 'It is exactly as heavy as everyone says and exactly as good. The sun hood is intact, the inputs lock, and the picture is bright with only the mild corner softness mentioned in the listing.', 5],
    ['Good gear, packaging could be better', 'The unit works perfectly. It arrived in a single box with one layer of bubble wrap, and the barn door was slightly bent in transit. A conversation sorted it out quickly, but pack heavier items better.', 4],
    ['A working tool', 'Bought this to replace one that died mid-shoot. It powered on, matched the old unit\'s output, and has been in the van ever since. Cosmetic wear is exactly as photographed.', 5],
    ['Fair for the age', 'The paint loss is more extensive than the photos suggested, and one of the barn doors is stiff. Electrically it is sound. For a working studio rather than a display piece, it is fine.', 4],
    ['Service history matters', 'The channel map from the original studio is a lovely detail and made integration much easier. Everything was labelled. This is how used gear should be sold.', 5],
    ['Solid support', 'The repair on the leg is properly done and the tripod is rock steady with a heavy body on it. The leather strap is original and still supple. Delighted with it.', 5],
    ['Does the job', 'No complaints about function. The foam windscreen is as tired as described and I replaced it immediately. The pole locks at every section, which is the thing that usually fails.', 4],
  ],
  cat_darkroom: [
    ['Fresh stock, cold stored', 'Batch dates were printed on the box and matched what the listing said. Developed the first roll at box speed and the negatives are dense and even. Will buy film here again.', 5],
    ['Everything I needed', 'Set up my first darkroom with this and the tank below it. The chemistry is unopened and within date, and the seller included a printed development sheet with times for common films.', 5],
    ['Good enlarger, needs alignment', 'The column locks solidly and the condenser set is complete. It needed ten minutes with a square to align the head, which the listing did not mention. Once aligned, the prints are sharp corner to corner.', 4],
    ['Exactly right', 'Tank seals properly, both reels load smoothly, no bent spirals. This replaced a plastic tank that kept leaking. Simple object, done well.', 5],
    ['Careful with export', 'The seller checked the shipping restrictions before dispatch and refunded part of the postage when they consolidated my order. Chemistry arrived intact and in date.', 5],
    ['Timer bell is loud', 'Which is a compliment. The safelight filter is uncrazed and the housing is sound. Both items clearly came from a working darkroom and were looked after.', 5],
    ['Fine, but packaging leaked', 'One bottle had seeped slightly in transit, though the seal was intact and the volume was fine. Everything works. A bag around the chemistry would prevent this.', 3],
    ['Great value', 'Five rolls for less than I pay locally, cold stored, dated fresh. Nothing more to say. Arrived in three days.', 5],
  ],
}

const sellerReplies = [
  'Thank you for the detailed note. We have updated the listing photographs to show that wear more clearly.',
  'Glad it arrived safely. If the meter drifts further, send it back and we will recalibrate it at no charge.',
  'Appreciated. We have changed our packing for heavier items since your order, so thank you for flagging it.',
  'Thanks for the honest feedback. The filter ring damage is now measured and stated in the description.',
  'Good to hear. We will pass the batch dates on to our supplier as well, they should be on every box.',
]

/* ------------------------------------------------------------------ */
/* Deterministic pseudo-random                                         */
/* ------------------------------------------------------------------ */

function makeRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0xffffffff
  }
}

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

interface OrderSpec {
  buyer: string
  daysAgo: number
  items: [productId: string, quantity: number][]
  itemStatus: OrderItem['fulfillment_status']
  note?: string
}

const orderSpecs: OrderSpec[] = [
  { buyer: 'usr_ada', daysAgo: 79, items: [['prd_m3', 1]], itemStatus: 'delivered' },
  { buyer: 'usr_tomas', daysAgo: 74, items: [['prd_mixer', 1], ['prd_monitor', 1]], itemStatus: 'delivered', note: 'Please double box the monitor, it is going into a van.' },
  { buyer: 'usr_ingrid', daysAgo: 68, items: [['prd_50', 1], ['prd_28', 1]], itemStatus: 'delivered' },
  { buyer: 'usr_yusuf', daysAgo: 61, items: [['prd_enlarger', 1]], itemStatus: 'delivered' },
  { buyer: 'usr_clara', daysAgo: 55, items: [['prd_tlr', 1], ['prd_film', 2]], itemStatus: 'delivered' },
  { buyer: 'usr_noel', daysAgo: 47, items: [['prd_tank', 1], ['prd_chem', 1]], itemStatus: 'delivered' },
  { buyer: 'usr_ada', daysAgo: 41, items: [['prd_85', 1]], itemStatus: 'delivered' },
  { buyer: 'usr_tomas', daysAgo: 35, items: [['prd_mic', 1], ['prd_tripod', 1]], itemStatus: 'shipped' },
  { buyer: 'usr_clara', daysAgo: 28, items: [['prd_500', 1]], itemStatus: 'shipped' },
  { buyer: 'usr_ingrid', daysAgo: 24, items: [['prd_safelight', 1], ['prd_film', 1]], itemStatus: 'processing' },
  { buyer: 'usr_yusuf', daysAgo: 19, items: [['prd_67', 1]], itemStatus: 'processing' },
  { buyer: 'usr_noel', daysAgo: 15, items: [['prd_fresnel', 1], ['prd_monitor', 1]], itemStatus: 'delivered' },
  { buyer: 'usr_ada', daysAgo: 11, items: [['prd_brass135', 1]], itemStatus: 'processing' },
  { buyer: 'usr_clara', daysAgo: 7, items: [['prd_f2', 1], ['prd_50', 1]], itemStatus: 'processing' },
  { buyer: 'usr_tomas', daysAgo: 3, items: [['prd_mira_80', 1]], itemStatus: 'processing' },
  { buyer: 'usr_noel', daysAgo: 44, items: [['prd_chem', 1]], itemStatus: 'cancelled' },
]

const deriveOrderStatus = (items: { fulfillment_status: OrderItem['fulfillment_status'] }[]): Order['status'] => {
  if (items.length === 0) return 'paid'
  if (items.every((i) => i.fulfillment_status === 'cancelled')) return 'cancelled'
  if (items.every((i) => i.fulfillment_status === 'delivered')) return 'delivered'
  if (items.some((i) => i.fulfillment_status === 'shipped')) return 'shipped'
  return 'processing'
}

export function buildOrders(now = new Date()) {
  const orders: Order[] = []
  const orderItems: OrderItem[] = []
  const profileById = new Map(profiles.map((p) => [p.id, p]))

  orderSpecs.forEach((spec, index) => {
    const placed = daysAgo(now, spec.daysAgo)
    const id = `ord_${String(index + 1).padStart(3, '0')}`
    const items: OrderItem[] = []
    let subtotal = 0
    let allFree = true

    spec.items.forEach(([productId, quantity], itemIndex) => {
      const product = products.find((p) => p.id === productId)
      if (!product) return
      subtotal += product.price_cents * quantity
      if (!product.free_shipping) allFree = false
      items.push({
        id: `${id}_item_${itemIndex + 1}`,
        order_id: id,
        product_id: product.id,
        seller_id: product.seller_id,
        shop_id: product.shop_id,
        title_snapshot: product.title,
        image_snapshot: product.images[0] ?? '',
        unit_price_cents: product.price_cents,
        quantity,
        fulfillment_status: spec.itemStatus,
        reviewed: false,
      })
    })

    const shipping = allFree || subtotal >= 25000 ? 0 : 1200
    const buyer = profileById.get(spec.buyer)!
    const status = deriveOrderStatus(items)
    const timeline: Order['timeline'] = [{ status: 'paid', at: placed }]
    if (status !== 'paid') timeline.push({ status: status === 'cancelled' ? 'cancelled' : 'processing', at: daysAgo(now, spec.daysAgo - 1) })
    if (status === 'shipped' || status === 'delivered') timeline.push({ status: 'shipped', at: daysAgo(now, Math.max(0, spec.daysAgo - 4)) })
    if (status === 'delivered') timeline.push({ status: 'delivered', at: daysAgo(now, Math.max(0, spec.daysAgo - 7)) })

    orders.push({
      id,
      order_number: `AM-${1042 + index}`,
      buyer_id: buyer.id,
      status,
      subtotal_cents: subtotal,
      shipping_cents: shipping,
      total_cents: subtotal + shipping,
      currency: 'USD',
      shipping_address: buyer.default_address ?? address(buyer.display_name, '1 Market Street', 'London', 'England', 'N1 6AA', 'United Kingdom'),
      note: spec.note ?? null,
      payment_status: 'simulated_paid',
      card_last4: ['4242', '1881', '4021', '9930'][index % 4],
      placed_at: placed,
      timeline,
    })
    orderItems.push(...items)
  })

  return { orders, orderItems }
}

/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */

export function buildReviews(orders: Order[], orderItems: OrderItem[], now = new Date()) {
  const random = makeRandom(20261202)
  const reviews: Review[] = []
  const productById = new Map(products.map((p) => [p.id, p]))
  const buyerById = new Map(profiles.map((p) => [p.id, p]))
  let counter = 0

  const addReview = (productId: string, buyerId: string, orderItemId: string | null, createdAt: string) => {
    const product = productById.get(productId)
    const buyer = buyerById.get(buyerId)
    if (!product || !buyer) return
    const pool = reviewCopy[product.category_id]
    const pick = pool[Math.floor(random() * pool.length)]
    counter += 1
    const reply = random() > 0.62
    const rating = Math.min(5, Math.max(3, pick[2]))
    reviews.push({
      id: `rev_${String(counter).padStart(3, '0')}`,
      product_id: productId,
      order_item_id: orderItemId,
      buyer_id: buyerId,
      author_name: buyer.display_name,
      rating,
      title: pick[0],
      body: pick[1],
      seller_reply: reply ? sellerReplies[Math.floor(random() * sellerReplies.length)] : null,
      seller_replied_at: reply ? daysAgo(now, Math.max(0, Math.round((now.getTime() - new Date(createdAt).getTime()) / DAY) - 2)) : null,
      created_at: createdAt,
    })
  }

  const orderById = new Map(orders.map((o) => [o.id, o]))

  // Reviews from delivered purchases (verified).
  orderItems
    .filter((item) => item.fulfillment_status === 'delivered')
    .forEach((item) => {
      if (random() > 0.78) return // leave some delivered items unreviewed so the review flow is exercisable
      const order = orderById.get(item.order_id)!
      const reviewedAt = daysAgo(now, Math.max(1, Math.round((now.getTime() - new Date(order.placed_at).getTime()) / DAY) - 9))
      addReview(item.product_id, order.buyer_id, item.id, reviewedAt)
      item.reviewed = true
    })

  // Additional historical reviews so every active listing has social proof.
  products
    .filter((p) => p.status === 'active')
    .forEach((product) => {
      const existing = reviews.filter((r) => r.product_id === product.id).length
      const target = 2 + Math.floor(random() * 3)
      const pool = profiles.filter((p) => p.role === 'buyer' && p.status === 'active')
      for (let i = existing; i < target; i += 1) {
        const buyer = pool[Math.floor(random() * pool.length)]
        addReview(product.id, buyer.id, null, daysAgo(now, 20 + Math.floor(random() * 220)))
      }
    })

  return reviews
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export const settings: PlatformSettings = {
  site_name: 'Atelier Market',
  logo_url: '',
  favicon_url: '/favicon.svg',
  accent_color: '#A9722F',
  accent_dark_color: '#C99455',
  hero_eyebrow: 'Curated vintage gear',
  hero_title: 'Gear with a past. Ready for its next frame.',
  hero_subtitle:
    'A small, carefully graded marketplace for vintage camera bodies, lenses, broadcast equipment and darkroom supplies, sold by dealers who use what they sell.',
  hero_image_url: '/img/hero.webp',
  primary_cta_label: 'Browse the collection',
  primary_cta_href: '/browse',
  secondary_cta_label: 'Open a shop',
  secondary_cta_href: '/sell',
  announcement_text: 'Free shipping on orders over $250 · Every listing condition-graded',
  announcement_enabled: true,
  featured_product_ids: ['prd_m3', 'prd_500', 'prd_50', 'prd_mixer', 'prd_monitor', 'prd_brass135', 'prd_tlr', 'prd_enlarger'],
  section_visibility: {
    featured: true,
    recommended: true,
    newArrivals: true,
    shopSpotlight: true,
    newsletter: true,
  },
  free_shipping_threshold_cents: 25000,
  flat_shipping_cents: 1200,
  currency_rates: { EUR: 0.92, GBP: 0.79 },
  enabled_currencies: ['USD', 'EUR', 'GBP'],
  support_email: 'hello@ateliermarket.test',
  default_returns_policy:
    'Each shop sets its own return window. Anything that arrives materially different from its listing can be returned within that window, and the seller covers return postage in that case.',
  updated_at: iso(new Date()),
}

/* ------------------------------------------------------------------ */
/* Assembly                                                            */
/* ------------------------------------------------------------------ */

export interface SeedDatabase {
  profiles: Profile[]
  shops: Shop[]
  categories: Category[]
  products: Product[]
  reviews: Review[]
  orders: Order[]
  order_items: OrderItem[]
  cart_items: CartItem[]
  wishlist_items: WishlistItem[]
  settings: PlatformSettings
}

export function buildSeed(now = new Date()): SeedDatabase {
  const { orders, orderItems } = buildOrders(now)
  const reviews = buildReviews(orders, orderItems, now)

  const ratedProducts = products.map((product) => {
    const own = reviews.filter((r) => r.product_id === product.id)
    const avg = own.length ? own.reduce((sum, r) => sum + r.rating, 0) / own.length : 0
    return { ...product, rating_avg: Math.round(avg * 10) / 10, review_count: own.length }
  })

  return {
    profiles: profiles.map((p) => ({ ...p })),
    shops: shops.map((s) => ({ ...s })),
    categories: categories.map((c) => ({ ...c })),
    products: ratedProducts,
    reviews,
    orders,
    order_items: orderItems,
    cart_items: [],
    wishlist_items: [],
    settings: { ...settings },
  }
}
