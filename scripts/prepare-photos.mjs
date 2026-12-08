import fs from "fs";
import path from "path";
import sharp from "sharp";

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "merch-source");
const OUT_DIR = path.join(ROOT, "public", "products");
const META_OUT = path.join(ROOT, "src", "lib", "merch-photos-meta.json");

const MANIFEST = [
  // Hoodies (pullover)
  { src: "hoodies/Black Hoodie Apparel Mockup.webp", cat: "hoodies", style: "pullover", key: "obsidian-black", name: "Obsidian Black", hex: "#15101F", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/White Hoodie Apparel Mockup.webp", cat: "hoodies", style: "pullover", key: "classic-white", name: "Classic White", hex: "#FAF7F2", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Navy Blue Hoodie Studio Mockup.webp", cat: "hoodies", style: "pullover", key: "navy-blue", name: "Navy Blue", hex: "#17223B", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Minimal Grey Hooded Sweatshirt Mockup.webp", cat: "hoodies", style: "pullover", key: "heather-grey", name: "Heather Grey", hex: "#9CA3AF", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Burgundy Hoodie Catalog Mockup.webp", cat: "hoodies", style: "pullover", key: "burgundy", name: "Burgundy", hex: "#7F1D1D", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Vibrant Red Hooded Sweatshirt.webp", cat: "hoodies", style: "pullover", key: "crimson-red", name: "Crimson Red", hex: "#DC2626", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Bright Orange Hoodie Mockup.webp", cat: "hoodies", style: "pullover", key: "bright-orange", name: "Bright Orange", hex: "#EA580C", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Bright Yellow Pullover Hoodie Product Shot.webp", cat: "hoodies", style: "pullover", key: "bright-yellow", name: "Bright Yellow", hex: "#FACC15", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Deep Forest Green Hoodie Mockup.webp", cat: "hoodies", style: "pullover", key: "deep-forest-green", name: "Deep Forest Green", hex: "#14532D", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Forest Green Hoodie Mockup.webp", cat: "hoodies", style: "pullover", key: "forest-green", name: "Forest Green", hex: "#166534", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Mint Green Hoodie Mockup.webp", cat: "hoodies", style: "pullover", key: "mint-green", name: "Mint Green", hex: "#6EE7B7", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Sky Blue Hoodie Product Mockup.webp", cat: "hoodies", style: "pullover", key: "sky-blue", name: "Sky Blue", hex: "#38BDF8", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Royal Blue Hoodie Product Mockup.webp", cat: "hoodies", style: "pullover", key: "royal-blue", name: "Royal Blue", hex: "#1D4ED8", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },
  { src: "hoodies/Pastel Pink Hoodie Catalog Shot.webp", cat: "hoodies", style: "pullover", key: "pastel-pink", name: "Pastel Pink", hex: "#F9A8D4", view: "front", productSlug: "classic-pullover-hoodie", hasPrintArea: true },

  // Caps (baseball-6panel)
  { src: "caps/Minimal Black Baseball Cap Product Shot-35kb.jpg", cat: "caps", style: "baseball-6panel", key: "obsidian-black", name: "Obsidian Black", hex: "#15101F", view: "front", productSlug: "structured-cotton-twill-cap", hasPrintArea: true },
  { src: "caps/Minimal White Baseball Cap Product Shot-35kb.jpg", cat: "caps", style: "baseball-6panel", key: "classic-white", name: "Classic White", hex: "#FAF7F2", view: "front", productSlug: "structured-cotton-twill-cap", hasPrintArea: true },
  { src: "caps/Plain Navy Blue Baseball Cap-35kb.jpg", cat: "caps", style: "baseball-6panel", key: "navy-blue", name: "Navy Blue", hex: "#17223B", view: "front", productSlug: "structured-cotton-twill-cap", hasPrintArea: true },
  { src: "caps/Minimal Light Gray Baseball Cap-35kb.jpg", cat: "caps", style: "baseball-6panel", key: "light-gray", name: "Light Gray", hex: "#D1D5DB", view: "front", productSlug: "structured-cotton-twill-cap", hasPrintArea: true },
  { src: "caps/Royal Blue Baseball Cap-35kb.jpg", cat: "caps", style: "baseball-6panel", key: "royal-blue", name: "Royal Blue", hex: "#1D4ED8", view: "front", productSlug: "structured-cotton-twill-cap", hasPrintArea: true },
  { src: "caps/Minimalist Sky Blue Baseball Cap-35kb.jpg", cat: "caps", style: "baseball-6panel", key: "sky-blue", name: "Sky Blue", hex: "#38BDF8", view: "front", productSlug: "structured-cotton-twill-cap", hasPrintArea: true },
  { src: "caps/Minimal Green Baseball Cap-35kb.jpg", cat: "caps", style: "baseball-6panel", key: "emerald-green", name: "Emerald Green", hex: "#16A34A", view: "front", productSlug: "structured-cotton-twill-cap", hasPrintArea: true },
  { src: "caps/Bright Yellow Baseball Cap Mockup-35kb.jpg", cat: "caps", style: "baseball-6panel", key: "bright-yellow", name: "Bright Yellow", hex: "#FACC15", view: "front", productSlug: "structured-cotton-twill-cap", hasPrintArea: true },
  { src: "caps/Bright Orange Baseball Cap-35kb.jpg", cat: "caps", style: "baseball-6panel", key: "bright-orange", name: "Bright Orange", hex: "#EA580C", view: "front", productSlug: "structured-cotton-twill-cap", hasPrintArea: true },
  { src: "caps/Bright Red Baseball Cap on White-35kb.jpg", cat: "caps", style: "baseball-6panel", key: "crimson-red", name: "Crimson Red", hex: "#DC2626", view: "front", productSlug: "structured-cotton-twill-cap", hasPrintArea: true },
  { src: "caps/Pastel Pink Baseball Cap-35kb.jpg", cat: "caps", style: "baseball-6panel", key: "pastel-pink", name: "Pastel Pink", hex: "#F9A8D4", view: "front", productSlug: "structured-cotton-twill-cap", hasPrintArea: true },

  // Magnetic Badges (4 shapes)
  { src: "badges/Modern Orange and Purple Logo Badge.webp", cat: "badges", style: "magnetic", key: "circle", name: "Circle (58mm)", hex: "#FAF7F2", view: "front", productSlug: "round-gloss-badge-58mm", hasPrintArea: false },
  { src: "badges/Colorful Flower Logo Badge.webp", cat: "badges", style: "magnetic", key: "square", name: "Square (50x50mm)", hex: "#FAF7F2", view: "front", productSlug: "clear-acrylic-conference-badge", hasPrintArea: false },
  { src: "badges/Warm Orange Logo Badge Mockup.webp", cat: "badges", style: "magnetic", key: "rect", name: "Rectangle (70x25mm)", hex: "#FAF7F2", view: "front", productSlug: "matte-rectangle-name-badge", hasPrintArea: false },
  { src: "badges/Your Logo Here Sticker Badge.webp", cat: "badges", style: "magnetic", key: "contour", name: "Logo Cutout", hex: "#FAF7F2", view: "front", productSlug: "metallic-gold-lapel-badge", hasPrintArea: false },

  // T-Shirts (polo - from existing public/products/tshirts/polo)
  { src: "public/products/tshirts/polo/black.webp", absoluteRoot: true, cat: "tshirts", style: "polo", key: "black", name: "Obsidian Black", hex: "#15101F", view: "front", productSlug: "executive-pique-polo", hasPrintArea: true },
  { src: "public/products/tshirts/polo/bright-green.webp", absoluteRoot: true, cat: "tshirts", style: "polo", key: "bright-green", name: "Bright Green", hex: "#22C55E", view: "front", productSlug: "executive-pique-polo", hasPrintArea: true },
  { src: "public/products/tshirts/polo/charcoal-grey.webp", absoluteRoot: true, cat: "tshirts", style: "polo", key: "charcoal-grey", name: "Charcoal Grey", hex: "#374151", view: "front", productSlug: "executive-pique-polo", hasPrintArea: true },
  { src: "public/products/tshirts/polo/forest-green.webp", absoluteRoot: true, cat: "tshirts", style: "polo", key: "forest-green", name: "Forest Green", hex: "#166534", view: "front", productSlug: "executive-pique-polo", hasPrintArea: true },
  { src: "public/products/tshirts/polo/maroon.webp", absoluteRoot: true, cat: "tshirts", style: "polo", key: "maroon", name: "Maroon", hex: "#7F1D1D", view: "front", productSlug: "executive-pique-polo", hasPrintArea: true },
  { src: "public/products/tshirts/polo/navy-blue.webp", absoluteRoot: true, cat: "tshirts", style: "polo", key: "navy-blue", name: "Navy Blue", hex: "#17223B", view: "front", productSlug: "executive-pique-polo", hasPrintArea: true },
  { src: "public/products/tshirts/polo/pink.webp", absoluteRoot: true, cat: "tshirts", style: "polo", key: "pink", name: "Pastel Pink", hex: "#F9A8D4", view: "front", productSlug: "executive-pique-polo", hasPrintArea: true },
  { src: "public/products/tshirts/polo/white.webp", absoluteRoot: true, cat: "tshirts", style: "polo", key: "white", name: "Classic White", hex: "#FAF7F2", view: "front", productSlug: "executive-pique-polo", hasPrintArea: true },
  { src: "public/products/tshirts/polo/yellow.webp", absoluteRoot: true, cat: "tshirts", style: "polo", key: "yellow", name: "Bright Yellow", hex: "#FACC15", view: "front", productSlug: "executive-pique-polo", hasPrintArea: true },

  // T-Shirts (round-neck - from existing public/products/tshirts/round-neck)
  { src: "public/products/tshirts/round-neck/black.webp", absoluteRoot: true, cat: "tshirts", style: "round-neck", key: "black", name: "Obsidian Black", hex: "#15101F", view: "front", productSlug: "classic-crewneck-tshirt", hasPrintArea: true },
  { src: "public/products/tshirts/round-neck/brown.webp", absoluteRoot: true, cat: "tshirts", style: "round-neck", key: "brown", name: "Espresso Brown", hex: "#78350F", view: "front", productSlug: "classic-crewneck-tshirt", hasPrintArea: true },
  { src: "public/products/tshirts/round-neck/navy-blue.webp", absoluteRoot: true, cat: "tshirts", style: "round-neck", key: "navy-blue", name: "Navy Blue", hex: "#17223B", view: "front", productSlug: "classic-crewneck-tshirt", hasPrintArea: true },
  { src: "public/products/tshirts/round-neck/orange.webp", absoluteRoot: true, cat: "tshirts", style: "round-neck", key: "orange", name: "Bright Orange", hex: "#EA580C", view: "front", productSlug: "classic-crewneck-tshirt", hasPrintArea: true },
  { src: "public/products/tshirts/round-neck/red.webp", absoluteRoot: true, cat: "tshirts", style: "round-neck", key: "red", name: "Crimson Red", hex: "#DC2626", view: "front", productSlug: "classic-crewneck-tshirt", hasPrintArea: true },
  { src: "public/products/tshirts/round-neck/royal-blue.webp", absoluteRoot: true, cat: "tshirts", style: "round-neck", key: "royal-blue", name: "Royal Blue", hex: "#1D4ED8", view: "front", productSlug: "classic-crewneck-tshirt", hasPrintArea: true },
  { src: "public/products/tshirts/round-neck/sky-blue.webp", absoluteRoot: true, cat: "tshirts", style: "round-neck", key: "sky-blue", name: "Sky Blue", hex: "#38BDF8", view: "front", productSlug: "classic-crewneck-tshirt", hasPrintArea: true },
  { src: "public/products/tshirts/round-neck/white.webp", absoluteRoot: true, cat: "tshirts", style: "round-neck", key: "white", name: "Classic White", hex: "#FAF7F2", view: "front", productSlug: "classic-crewneck-tshirt", hasPrintArea: true },
  { src: "public/products/tshirts/round-neck/yellow.webp", absoluteRoot: true, cat: "tshirts", style: "round-neck", key: "yellow", name: "Bright Yellow", hex: "#FACC15", view: "front", productSlug: "classic-crewneck-tshirt", hasPrintArea: true },
];

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function toHex(r, g, b) {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

async function sampleCornerBg(inputPath) {
  const { data, info } = await sharp(inputPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const coords = [
    [2, 2],
    [Math.max(0, width - 3), 2],
    [2, Math.max(0, height - 3)],
    [Math.max(0, width - 3), Math.max(0, height - 3)],
  ];
  const rs = [], gs = [], bs = [];
  for (const [x, y] of coords) {
    const o = (y * width + x) * channels;
    rs.push(data[o]);
    gs.push(data[o + 1]);
    bs.push(data[o + 2]);
  }
  const r = median(rs), g = median(gs), b = median(bs);
  return {
    width,
    height,
    bgColor: toHex(r, g, b),
    isNearWhite: r >= 240 && g >= 240 && b >= 240,
  };
}

async function main() {
  const metaMap = {};

  for (const item of MANIFEST) {
    const srcPath = item.absoluteRoot ? path.join(ROOT, item.src) : path.join(SRC_DIR, item.src);
    if (!fs.existsSync(srcPath)) {
      console.log(`SKIP missing: ${item.src}`);
      continue;
    }

    const info = await sampleCornerBg(srcPath);
    const outSub = path.join(OUT_DIR, item.cat, item.style);
    fs.mkdirSync(outSub, { recursive: true });

    const baseName = `${item.key}-${item.view}`;
    const p800 = path.join(outSub, `${baseName}-800.webp`);
    const p160 = path.join(outSub, `${baseName}-160.webp`);
    const p1600 = path.join(outSub, `${baseName}-1600.webp`);

    let created = 0;
    if (!fs.existsSync(p800)) {
      await sharp(srcPath)
        .resize({ width: Math.min(info.width, 800), withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(p800);
      created++;
    }
    if (!fs.existsSync(p160)) {
      await sharp(srcPath)
        .resize({ width: Math.min(info.width, 160), withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(p160);
      created++;
    }
    if (info.width > 1600 && !fs.existsSync(p1600)) {
      await sharp(srcPath)
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(p1600);
      created++;
    }

    const public800 = `/products/${item.cat}/${item.style}/${baseName}-800.webp`;
    const public160 = `/products/${item.cat}/${item.style}/${baseName}-160.webp`;
    const public1600 = info.width > 1600 ? `/products/${item.cat}/${item.style}/${baseName}-1600.webp` : public800;

    metaMap[public800] = {
      width: info.width,
      height: info.height,
      bgColor: info.bgColor,
      isNearWhite: info.isNearWhite,
      isLifestyle: false,
      hasPrintArea: item.hasPrintArea,
      thumb: public160,
      gallery: public1600,
    };

    console.log(`${item.cat}/${item.style}/${baseName} (${info.width}x${info.height}, bg=${info.bgColor}, nearWhite=${info.isNearWhite}, new=${created})`);
  }

  fs.writeFileSync(META_OUT, JSON.stringify(metaMap, null, 2));
  console.log(`Done: ${Object.keys(metaMap).length} photos -> src/lib/merch-photos-meta.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
