export const API_GATEWAY_URL =
  process.env.NEXT_PUBLIC_API_GATEWAY_URL || 'http://127.0.0.1:3000/api';

export const API_GATEWAY_INTERNAL_URL =
  process.env.API_GATEWAY_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_GATEWAY_URL ||
  'http://127.0.0.1:3000/api';

export const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL || 'http://127.0.0.1:3003';

export interface ProductItem {
  _id?: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  rating: number;
  imageUrl?: string;
}

export interface ProductVisual {
  image: string;
  brand: string;
  listPrice: number;
  reviews: number;
  badge: string;
  highlights: string[];
}

export const PRODUCT_IMAGE_OPTIONS = [
  { label: 'Pro Laptop Studio', path: '/images/products/laptop.jpg' },
  { label: 'ANC Studio Headphones', path: '/images/products/headphones.jpg' },
  { label: '75% Mechanical Keyboard', path: '/images/products/keyboard.jpg' },
  { label: '27" 4K IPS Monitor', path: '/images/products/monitor.jpg' },
  { label: 'Wireless Pro Mouse', path: '/images/products/mouse.jpg' },
  { label: 'Thunderbolt USB-C Dock', path: '/images/products/dock.jpg' },
  { label: 'PlayStation 5 Console', path: '/images/products/ps5.svg' },
  { label: 'Xbox Series X Console', path: '/images/products/xbox.svg' },
  { label: 'Nintendo Switch OLED', path: '/images/products/nintendo-switch.svg' },
  { label: 'Nintendo Wii Bundle', path: '/images/products/wii.svg' },
  { label: 'PSP Collector Handheld', path: '/images/products/psp.svg' },
  { label: 'PS5 / Xbox Physical Game', path: '/images/products/game-ps5.svg' },
  { label: 'Switch Racing Cartridge', path: '/images/products/game-switch.svg' },
  { label: 'Pro Gamepad & Handheld Showcase', path: '/images/products/games-showcase.jpg' },
];

export const PRODUCT_VISUALS: Record<string, ProductVisual> = {
  'NC-LAPTOP-01': {
    image: '/images/products/laptop.jpg',
    brand: 'AeroBook',
    listPrice: 1499,
    reviews: 2847,
    badge: 'Flagship Pick',
    highlights: [
      '14-inch high-brightness anti-glare pro display',
      '16GB unified high-speed memory & 512GB NVMe SSD',
      'CNC-machined aerospace aluminum unibody chassis',
      'Dual Thunderbolt ports & up to 18-hour battery life',
    ],
  },
  'NC-AUDIO-02': {
    image: '/images/products/headphones.jpg',
    brand: 'Pulse Audio',
    listPrice: 299,
    reviews: 4120,
    badge: 'Staff Favorite',
    highlights: [
      'Hybrid adaptive active noise cancellation (-45dB)',
      '40mm custom acoustic drivers with studio tuning',
      '40-hour wireless playback with USB-C rapid charge',
      'Multi-point Bluetooth 5.3 & memory foam ear cushions',
    ],
  },
  'NC-KEYB-03': {
    image: '/images/products/keyboard.jpg',
    brand: 'TactileKey',
    listPrice: 169,
    reviews: 1593,
    badge: 'Top Rated',
    highlights: [
      'Compact 75% gasket-mounted acoustic typing feel',
      'Hot-swappable PCB compatible with 3-pin/5-pin switches',
      'Double-shot PBT keycaps with warm amber accent set',
      'Tri-mode connectivity: 2.4GHz wireless, BT 5.1 & USB-C',
    ],
  },
  'NC-MON-04': {
    image: '/images/products/monitor.jpg',
    brand: 'UltraView',
    listPrice: 599,
    reviews: 984,
    badge: 'Limited Deal',
    highlights: [
      '27-inch 4K UHD (3840x2160) factory-calibrated IPS panel',
      '99% sRGB & 95% DCI-P3 color accuracy for creators',
      'Single-cable 90W USB-C power delivery + DisplayPort',
      'Height, tilt, and pivot ergonomic aluminum stand',
    ],
  },
  'NC-MOUSE-05': {
    image: '/images/products/mouse.jpg',
    brand: 'PrecisionGlide',
    listPrice: 109,
    reviews: 3210,
    badge: 'Staff Favorite',
    highlights: [
      'Ultra-lightweight 59g sculpted ergonomic silhouette',
      '26,000 DPI flagship optical sensor for zero latency',
      'Machined magnetic scroll wheel & crisp optical switches',
      'Up to 90 hours battery life per USB-C fast charge',
    ],
  },
  'NC-DOCK-06': {
    image: '/images/products/dock.jpg',
    brand: 'ThunderHub',
    listPrice: 219,
    reviews: 742,
    badge: 'Flagship Pick',
    highlights: [
      'Dual 4K 60Hz HDMI outputs for multi-monitor setups',
      '100W USB-C Power Delivery pass-through charging',
      '2.5GbE Gigabit Ethernet + UHS-II SD & microSD slots',
      'Precision-milled finned aluminum thermal enclosure',
    ],
  },
  'SH-PS5-07': {
    image: '/images/products/ps5.svg',
    brand: 'PlayStation',
    listPrice: 549,
    reviews: 5340,
    badge: 'Best Seller',
    highlights: [
      'Custom 1TB ultra-high-speed NVMe SSD storage',
      '4K resolution gaming up to 120Hz with Ray Tracing',
      'Includes DualSense haptic feedback wireless controller',
      'Tempest 3D AudioTech & vertical/horizontal slim design',
    ],
  },
  'SH-XBOX-08': {
    image: '/images/products/xbox.svg',
    brand: 'Xbox',
    listPrice: 529,
    reviews: 4215,
    badge: 'Flagship Pick',
    highlights: [
      '12 teraflops of raw RDNA 2 graphics processing power',
      'True 4K HDR gaming up to 120FPS & 1TB expansion slot',
      'Quick Resume across multiple active titles seamlessly',
      'Includes Xbox Wireless Controller & ultra-high-speed HDMI',
    ],
  },
  'SH-NSW-09': {
    image: '/images/products/nintendo-switch.svg',
    brand: 'Nintendo',
    listPrice: 389,
    reviews: 6180,
    badge: 'Top Rated',
    highlights: [
      'Vibrant 7-inch OLED screen with vivid contrast & slim bezel',
      'Play in TV, Tabletop, or Handheld mode anywhere',
      '64GB internal storage + wired LAN dock port',
      'Includes Neon Blue & Neon Red Joy-Con controllers',
    ],
  },
  'SH-WII-10': {
    image: '/images/products/wii.svg',
    brand: 'Nintendo Wii',
    listPrice: 259,
    reviews: 1840,
    badge: 'Family Classic',
    highlights: [
      'Motion-controlled wireless remotes for living room fun',
      'Includes 2 motion controllers, nunchuk, & sensor bar',
      'HDMI converter & classic sports game pack included',
      'Great for multiplayer parties and retro collectors',
    ],
  },
  'SH-PSP-11': {
    image: '/images/products/psp.svg',
    brand: 'PSP Collector',
    listPrice: 219,
    reviews: 1420,
    badge: 'Retro Icon',
    highlights: [
      'Refurbished piano-black collector portable console',
      '4.3-inch bright widescreen TFT display & stereo audio',
      'Includes 64GB memory card, USB charger & hard pouch',
      'Tested battery, UMD drive, and crisp D-pad controls',
    ],
  },
  'SH-GAME-12': {
    image: '/images/products/game-ps5.svg',
    brand: 'Collector Edition',
    listPrice: 79,
    reviews: 2150,
    badge: 'New Release',
    highlights: [
      'Sealed AAA physical Blu-ray edition for PS5 & Xbox Series X',
      '60FPS performance mode & 4K ray-traced fidelity mode',
      'Includes limited steelbook case & digital soundtrack code',
      'Region-free worldwide disc compatibility',
    ],
  },
  'SH-GAME-13': {
    image: '/images/products/game-switch.svg',
    brand: 'Nintendo Cartridge',
    listPrice: 69,
    reviews: 3090,
    badge: 'Party Hit',
    highlights: [
      '48 remastered & new tracks across fantasy kingdoms',
      'Supports 4-player local split-screen & online races',
      'Compatible with Nintendo Switch OLED, V2 & Switch Lite',
      'Zero download required — plug & play cartridge',
    ],
  },
  'SH-GAME-14': {
    image: '/images/products/games-showcase.jpg',
    brand: 'SHEHAB Pro Gear',
    listPrice: 109,
    reviews: 1125,
    badge: 'Hot Bundle',
    highlights: [
      'Anti-drift Hall-effect thumbsticks & tactile triggers',
      'Magnetic RGB desk charging dock with LED indicator',
      'Tri-mode wireless compatible with consoles & PC',
      'Up to 28-hour battery life per charge cycle',
    ],
  },
};

export function getProductVisual(
  sku: string,
  fallbackPrice = 199,
  customImageUrl?: string,
): ProductVisual {
  const preset = PRODUCT_VISUALS[sku];
  if (preset) {
    return customImageUrl ? { ...preset, image: customImageUrl } : preset;
  }

  return {
    image: customImageUrl || '/images/products/laptop.jpg',
    brand: 'SHEHAB Edition',
    listPrice: Math.round(fallbackPrice * 1.15),
    reviews: 128,
    badge: 'New Arrival',
    highlights: [
      'Original factory-sealed hardware & tested accessories',
      'Live WebSocket order tracking from packing to arrival',
      'Downloadable PDF invoice & direct customer care',
    ],
  };
}

export const FALLBACK_PRODUCTS: ProductItem[] = [
  {
    sku: 'NC-LAPTOP-01',
    name: 'AeroBook Pro 14"',
    category: 'Laptops',
    price: 1299,
    stock: 25,
    rating: 4.9,
    description: 'Lightweight aluminum workstation with 16GB RAM and 512GB NVMe SSD.',
  },
  {
    sku: 'NC-AUDIO-02',
    name: 'Pulse ANC Wireless Headphones',
    category: 'Audio',
    price: 249,
    stock: 60,
    rating: 4.7,
    description: 'Active noise-cancelling studio headphones with 40-hour battery life.',
  },
  {
    sku: 'NC-KEYB-03',
    name: 'TactileKey 75% Mechanical Keyboard',
    category: 'Accessories',
    price: 139,
    stock: 45,
    rating: 4.8,
    description: 'Hot-swappable wireless mechanical keyboard with gasket mount and PBT keycaps.',
  },
  {
    sku: 'NC-MON-04',
    name: 'UltraView 27" 4K USB-C Monitor',
    category: 'Monitors',
    price: 499,
    stock: 18,
    rating: 4.8,
    description: 'Color-calibrated IPS 4K display with 90W USB-C power delivery.',
  },
  {
    sku: 'NC-MOUSE-05',
    name: 'PrecisionGlide Pro Wireless Mouse',
    category: 'Accessories',
    price: 89,
    stock: 80,
    rating: 4.6,
    description: 'Ergonomic ultra-light mouse with 26,000 DPI optical sensor.',
  },
  {
    sku: 'NC-DOCK-06',
    name: 'ThunderHub 11-in-1 Dock',
    category: 'Accessories',
    price: 179,
    stock: 35,
    rating: 4.7,
    description: 'Dual 4K HDMI, 2.5G Ethernet, SD UHS-II, and 100W pass-through charging.',
  },
  {
    sku: 'SH-PS5-07',
    name: 'PlayStation 5 Slim 1TB Console',
    category: 'Consoles',
    price: 499,
    stock: 20,
    rating: 4.9,
    imageUrl: '/images/products/ps5.svg',
    description:
      'Ultra-high-speed 1TB NVMe SSD next-gen console with 4K ray tracing and DualSense wireless controller.',
  },
  {
    sku: 'SH-XBOX-08',
    name: 'Xbox Series X 1TB Console',
    category: 'Consoles',
    price: 479,
    stock: 22,
    rating: 4.8,
    imageUrl: '/images/products/xbox.svg',
    description:
      'True 4K 120FPS powerhouse console with 1TB custom SSD, Quick Resume, and Xbox wireless controller.',
  },
  {
    sku: 'SH-NSW-09',
    name: 'Nintendo Switch OLED Edition',
    category: 'Consoles',
    price: 349,
    stock: 30,
    rating: 4.9,
    imageUrl: '/images/products/nintendo-switch.svg',
    description:
      '7-inch vibrant OLED hybrid handheld and TV console with Neon Blue & Red Joy-Con controllers.',
  },
  {
    sku: 'SH-WII-10',
    name: 'Nintendo Wii Motion Family Bundle',
    category: 'Retro & Wii',
    price: 219,
    stock: 15,
    rating: 4.7,
    imageUrl: '/images/products/wii.svg',
    description:
      'Classic family motion-gaming console with dual wireless motion remotes, sensor bar, and sports pack.',
  },
  {
    sku: 'SH-PSP-11',
    name: 'PSP Collector Handheld Edition',
    category: 'Retro & Wii',
    price: 179,
    stock: 18,
    rating: 4.8,
    imageUrl: '/images/products/psp.svg',
    description:
      'Collector piano-black PlayStation Portable handheld with 4.3-inch widescreen display and memory card.',
  },
  {
    sku: 'SH-GAME-12',
    name: 'Cyber Odyssey PS5 / Xbox Disc Edition',
    category: 'Games',
    price: 69,
    stock: 55,
    rating: 4.9,
    imageUrl: '/images/products/game-ps5.svg',
    description:
      'AAA action-RPG physical disc edition with 4K HDR visuals, steelbook cover, and expansion pass.',
  },
  {
    sku: 'SH-GAME-13',
    name: 'Super Kart World Switch Cartridge',
    category: 'Games',
    price: 59,
    stock: 65,
    rating: 4.9,
    imageUrl: '/images/products/game-switch.svg',
    description:
      '48-track arcade multiplayer racing adventure cartridge for Nintendo Switch family and online play.',
  },
  {
    sku: 'SH-GAME-14',
    name: 'Pro RGB Gamepad & Charge Dock',
    category: 'Games',
    price: 89,
    stock: 40,
    rating: 4.8,
    imageUrl: '/images/products/games-bundle.svg',
    description:
      'Hall-effect wireless gaming controller with magnetic RGB charging dock for consoles and PC.',
  },
];
