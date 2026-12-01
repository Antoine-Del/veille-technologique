/**
 * Jeu de démonstration : 12 parfums.
 *
 * Provenance : pyramides et accords recoupés à partir de fiches publiques (Fragrantica comme
 * référence, plus les pages des marques et de revendeurs quand les sources divergeaient).
 * Les échelles (projection, longévité, sillage), les scores de saison et d'occasion sont des
 * synthèses éditoriales de la perception communautaire. Ce ne sont PAS des chiffres copiés.
 * `verified: false` → l'UI affiche « À vérifier sur la source ».
 * Les notes moyennes et nombres d'avis de la source ne sont pas fournis (null → « Non renseigné »).
 * Les prix sont des estimations indicatives (isEstimate = true).
 * Les photos de flacons sont des liens vers le CDN de Fragrantica (non stockées), créditées à l'affichage.
 */
import type { NormalizedNote, NormalizedPerfume } from "../../src/lib/fragrance-data-provider/types";
import { ACCORDS, FAMILIES } from "../../src/lib/taxonomy";

const N: Record<string, [string, string]> = {
  geranium: ["Géranium", "floral"],
  "tonka-bean": ["Fève tonka", "gourmand"],
  sandalwood: ["Santal", "woods"],
  cardamom: ["Cardamome", "spices"],
  leather: ["Cuir", "leather"],
  "jasmine-sambac": ["Jasmin sambac", "floral"],
  amber: ["Ambre", "resins"],
  moss: ["Mousse", "green"],
  patchouli: ["Patchouli", "woods"],
  "nashi-pear": ["Poire nashi", "fruits"],
  bergamot: ["Bergamote", "citrus"],
  kumquat: ["Kumquat", "citrus"],
  coriander: ["Coriandre", "spices"],
  vetiver: ["Vétiver", "woods"],
  suede: ["Daim", "leather"],
  ambergris: ["Ambre gris", "musks"],
  apple: ["Pomme", "fruits"],
  "green-mandarin": ["Mandarine verte", "citrus"],
  violet: ["Violette", "floral"],
  mango: ["Mangue", "fruits"],
  "black-pepper": ["Poivre noir", "spices"],
  lavender: ["Lavande", "aromatics"],
  peony: ["Pivoine", "floral"],
  vanilla: ["Vanille", "gourmand"],
  teak: ["Teck", "woods"],
  lemon: ["Citron", "citrus"],
  ginger: ["Gingembre", "spices"],
  pepper: ["Poivre", "spices"],
  elemi: ["Élémi", "resins"],
  labdanum: ["Labdanum", "resins"],
  cedar: ["Cèdre", "woods"],
  mint: ["Menthe", "aromatics"],
  artemisia: ["Armoise", "aromatics"],
  cinnamon: ["Cannelle", "spices"],
  "orange-blossom": ["Fleur d'oranger", "floral"],
  cumin: ["Cumin", "spices"],
  orange: ["Orange", "citrus"],
  grapefruit: ["Pamplemousse", "citrus"],
  flint: ["Pierre à fusil", "mineral"],
  benzoin: ["Benjoin", "resins"],
  "pink-pepper": ["Baie rose", "spices"],
  nutmeg: ["Noix de muscade", "spices"],
  jasmine: ["Jasmin", "floral"],
  "iso-e-super": ["Iso E Super", "woods"],
  incense: ["Encens", "resins"],
  labdanum2: ["Labdanum", "resins"],
  "white-musk": ["Musc blanc", "musks"],
  spices: ["Épices", "spices"],
  "violet-leaf": ["Feuille de violette", "green"],
  "white-pepper": ["Poivre blanc", "spices"],
  basil: ["Basilic", "aromatics"],
  rum: ["Rhum", "gourmand"],
  davana: ["Davana", "aromatics"],
  "marron-glace": ["Marron glacé", "gourmand"],
  "bourbon-vanilla": ["Vanille Bourbon", "gourmand"],
  toffee: ["Caramel au beurre (toffee)", "gourmand"],
  amberwood: ["Bois ambré", "woods"],
  "roasted-pineapple": ["Ananas rôti", "fruits"],
  "blood-orange": ["Orange sanguine", "citrus"],
  coconut: ["Noix de coco", "gourmand"],
  "clary-sage": ["Sauge sclarée", "aromatics"],
  ebony: ["Bois d'ébène", "woods"],
};

const notes = (...slugs: string[]): NormalizedNote[] =>
  slugs.map((slug) => {
    const entry = N[slug];
    if (!entry) throw new Error(`Note inconnue dans le seed : ${slug}`);
    return { slug: slug === "labdanum2" ? "labdanum" : slug, name: entry[0], group: entry[1] };
  });

const accords = (...pairs: [string, number][]) =>
  pairs.map(([slug, strength]) => {
    const a = ACCORDS.find((x) => x.slug === slug);
    if (!a) throw new Error(`Accord inconnu : ${slug}`);
    return { slug, name: a.name, strength };
  });

const family = (slug: string) => {
  const f = FAMILIES.find((x) => x.slug === slug);
  if (!f) throw new Error(`Famille inconnue : ${slug}`);
  return { slug: f.slug, name: f.name };
};

const FRAGRANTICA = "https://www.fragrantica.com";
const estimate = (eur: number, volumeMl: number) => ({
  eur,
  volumeMl,
  isEstimate: true,
  source: "Estimation indicative (prix public constaté, à vérifier)",
});

type Seed = Omit<NormalizedPerfume, "source" | "rating" | "ratingCount" | "externalRef" | "notes" | "image"> & {
  notes: { top: NormalizedNote[]; heart: NormalizedNote[]; base: NormalizedNote[] };
  searchQuery: string;
  /** Fiche Fragrantica de référence (chemin + identifiant) */
  fragrantica: { path: string; id: number };
};

const RAW: Seed[] = [
  {
    slug: "jean-paul-gaultier-scandal-pour-homme-le-parfum",
    fragrantica: { path: "Jean-Paul-Gaultier/Scandal-Pour-Homme-Le-Parfum", id: 74915 },
    name: "Scandal Pour Homme Le Parfum",
    brand: { slug: "jean-paul-gaultier", name: "Jean Paul Gaultier" },
    year: 2022,
    concentration: "EDP_INTENSE",
    gender: "MALE",
    family: family("amber-woody"),
    description:
      "Version intense et plus mature de Scandal Pour Homme : un géranium aromatique qui fond dans une fève tonka crémeuse et un santal liquoreux. Chaleureux et sensuel, il est fait pour les soirées fraîches.",
    perfumers: [],
    timeOfDay: ["EVENING"],
    notes: { top: notes("geranium"), heart: notes("tonka-bean"), base: notes("sandalwood") },
    accords: accords(["sweet", 100], ["woody", 80], ["amber", 72], ["vanilla", 58], ["aromatic", 40], ["powdery", 30]),
    seasons: { spring: 35, summer: 12, autumn: 88, winter: 100 },
    occasions: { office: 25, daily: 30, casual: 40, date: 95, evening: 100, wedding: 50, vacation: 20, sport: 0 },
    projection: 4, longevity: 4, sillage: 4, intensity: 4,
    price: estimate(110, 100),
    searchQuery: "Scandal Pour Homme Le Parfum",
  },
  {
    slug: "tom-ford-ombre-leather",
    fragrantica: { path: "Tom-Ford/Ombre-Leather-2018", id: 50239 },
    name: "Ombré Leather",
    brand: { slug: "tom-ford", name: "Tom Ford" },
    year: 2018,
    concentration: "EDP",
    gender: "UNISEX",
    family: family("leather"),
    description:
      "Un cuir souple et fumé ouvert par la cardamome, adouci par le jasmin sambac et posé sur un fond d'ambre, de mousse et de patchouli. Rugueux et très reconnaissable.",
    perfumers: ["Sonia Constant"],
    timeOfDay: ["DAY", "EVENING"],
    notes: { top: notes("cardamom"), heart: notes("leather", "jasmine-sambac"), base: notes("amber", "moss", "patchouli") },
    accords: accords(["leather", 100], ["animalic", 62], ["warm-spicy", 58], ["patchouli", 52], ["woody", 50], ["amber", 42], ["mossy", 34], ["white-floral", 30]),
    seasons: { spring: 30, summer: 10, autumn: 92, winter: 100 },
    occasions: { office: 45, daily: 55, casual: 60, date: 80, evening: 90, wedding: 40, vacation: 20, sport: 0 },
    projection: 4, longevity: 5, sillage: 4, intensity: 5,
    price: estimate(170, 100),
    searchQuery: "Tom Ford Ombre Leather",
  },
  {
    slug: "coach-for-men",
    fragrantica: { path: "Coach/Coach-for-Men", id: 45343 },
    name: "Coach for Men",
    brand: { slug: "coach", name: "Coach" },
    year: 2017,
    concentration: "EDT",
    gender: "MALE",
    family: family("woody-aromatic"),
    description:
      "Frais, fruité et facile à porter : poire nashi et kumquat pétillants, cœur d'épices fraîches (cardamome, coriandre), fond de vétiver et de daim. Un parfait parfum de tous les jours pour le printemps et l'été.",
    perfumers: ["Anne Flipo", "Bruno Jovanovic"],
    timeOfDay: ["MORNING", "DAY"],
    notes: {
      top: notes("nashi-pear", "bergamot", "kumquat"),
      heart: notes("cardamom", "coriander", "geranium"),
      base: notes("vetiver", "suede", "ambergris"),
    },
    accords: accords(["fresh-spicy", 90], ["citrus", 80], ["fruity", 74], ["woody", 64], ["aromatic", 55], ["green", 38], ["musky", 30]),
    seasons: { spring: 100, summer: 90, autumn: 55, winter: 20 },
    occasions: { office: 90, daily: 100, casual: 95, date: 55, evening: 35, wedding: 45, vacation: 85, sport: 60 },
    projection: 3, longevity: 3, sillage: 3, intensity: 2,
    price: estimate(60, 100),
    searchQuery: "Coach for Men",
  },
  {
    slug: "gisada-ambassador-men",
    fragrantica: { path: "Gisada/Ambassador-Men", id: 58226 },
    name: "Ambassador Men",
    brand: { slug: "gisada", name: "Gisada" },
    year: 2019,
    concentration: "EDP",
    gender: "MALE",
    family: family("amber-fougere"),
    description:
      "Un fruité ambré séducteur : pomme et mandarine verte relevées de cardamome, cœur de mangue, lavande et poivre noir, puis un fond de vanille, d'ambre et de vétiver. Il plaît largement et reste polyvalent.",
    perfumers: ["Andreas Wilhelm"],
    timeOfDay: ["DAY", "EVENING"],
    notes: {
      top: notes("apple", "green-mandarin", "cardamom", "violet"),
      heart: notes("mango", "black-pepper", "lavender", "patchouli", "peony"),
      base: notes("vetiver", "amber", "vanilla", "moss", "teak"),
    },
    accords: accords(["fruity", 90], ["sweet", 70], ["aromatic", 60], ["lavender", 54], ["amber", 54], ["woody", 50], ["vanilla", 45], ["fresh-spicy", 40]),
    seasons: { spring: 72, summer: 45, autumn: 88, winter: 62 },
    occasions: { office: 55, daily: 75, casual: 80, date: 82, evening: 78, wedding: 50, vacation: 55, sport: 20 },
    projection: 4, longevity: 4, sillage: 4, intensity: 4,
    price: estimate(110, 100),
    searchQuery: "Gisada Ambassador Men",
  },
  {
    slug: "gisada-gold",
    fragrantica: { path: "Gisada/Gold", id: 118317 },
    name: "Gold",
    brand: { slug: "gisada", name: "Gisada" },
    year: 2025,
    concentration: "EDP",
    gender: "MALE",
    family: family("amber-woody"),
    description:
      "Un départ d'agrumes et d'épices (citron, bergamote, gingembre, poivre), un cœur aromatique de lavande, de patchouli et d'élémi, puis un sillage ambré de labdanum et de cèdre. Élégant pour le soir.",
    perfumers: [],
    timeOfDay: ["DAY", "EVENING"],
    notes: {
      top: notes("lemon", "bergamot", "ginger", "pepper"),
      heart: notes("lavender", "patchouli", "elemi"),
      base: notes("amber", "labdanum", "cedar"),
    },
    accords: accords(["amber", 90], ["woody", 80], ["warm-spicy", 68], ["citrus", 60], ["aromatic", 55], ["fresh-spicy", 50], ["lavender", 44]),
    seasons: { spring: 45, summer: 25, autumn: 92, winter: 85 },
    occasions: { office: 55, daily: 60, casual: 60, date: 80, evening: 90, wedding: 65, vacation: 30, sport: 0 },
    projection: 4, longevity: 4, sillage: 4, intensity: 4,
    price: estimate(120, 100),
    searchQuery: "Gisada Gold",
  },
  {
    slug: "jean-paul-gaultier-le-male-edt",
    fragrantica: { path: "Jean-Paul-Gaultier/Le-Male", id: 430 },
    name: "Le Male Eau de Toilette",
    brand: { slug: "jean-paul-gaultier", name: "Jean Paul Gaultier" },
    year: 1995,
    concentration: "EDT",
    gender: "MALE",
    family: family("aromatic-fougere"),
    description:
      "La fougère culte des années 90 : lavande et menthe fraîches, un cœur épicé de cannelle et de fleur d'oranger, puis un fond vanillé et ambré très enveloppant. Une signature propre et sensuelle à la fois.",
    perfumers: ["Francis Kurkdjian"],
    timeOfDay: ["DAY", "EVENING"],
    notes: {
      top: notes("lavender", "mint", "cardamom", "bergamot", "artemisia"),
      heart: notes("cinnamon", "orange-blossom", "cumin"),
      base: notes("vanilla", "tonka-bean", "amber", "sandalwood", "cedar"),
    },
    accords: accords(["lavender", 100], ["aromatic", 90], ["vanilla", 78], ["warm-spicy", 64], ["sweet", 55], ["fresh-spicy", 50], ["powdery", 40], ["amber", 38]),
    seasons: { spring: 55, summer: 25, autumn: 88, winter: 100 },
    occasions: { office: 50, daily: 65, casual: 70, date: 90, evening: 90, wedding: 55, vacation: 35, sport: 10 },
    projection: 4, longevity: 4, sillage: 4, intensity: 3,
    price: estimate(95, 125),
    searchQuery: "Le Male Jean Paul Gaultier",
  },
  {
    slug: "hermes-terre-d-hermes-edt",
    fragrantica: { path: "Hermes/Terre-d-Hermes", id: 17 },
    name: "Terre d'Hermès Eau de Toilette",
    brand: { slug: "hermes", name: "Hermès" },
    year: 2006,
    concentration: "EDT",
    gender: "MALE",
    family: family("woody-spicy"),
    description:
      "Un boisé minéral et terrien : orange et pamplemousse amers, poivre et pierre à fusil, puis vétiver, cèdre et patchouli. Raffiné et sobre, une référence du bureau.",
    perfumers: ["Jean-Claude Ellena"],
    timeOfDay: ["MORNING", "DAY"],
    notes: {
      top: notes("orange", "grapefruit"),
      heart: notes("pepper", "geranium", "flint"),
      base: notes("vetiver", "cedar", "patchouli", "benzoin"),
    },
    accords: accords(["citrus", 100], ["woody", 90], ["fresh-spicy", 70], ["earthy", 64], ["mineral", 60], ["aromatic", 40], ["patchouli", 30]),
    seasons: { spring: 90, summer: 70, autumn: 85, winter: 50 },
    occasions: { office: 100, daily: 90, casual: 80, date: 60, evening: 55, wedding: 75, vacation: 60, sport: 30 },
    projection: 3, longevity: 4, sillage: 3, intensity: 3,
    price: estimate(110, 100),
    searchQuery: "Terre d'Hermes",
  },
  {
    slug: "chanel-bleu-de-chanel-edt",
    fragrantica: { path: "Chanel/Bleu-de-Chanel", id: 9099 },
    name: "Bleu de Chanel Eau de Toilette",
    brand: { slug: "chanel", name: "Chanel" },
    year: 2010,
    concentration: "EDT",
    gender: "MALE",
    family: family("woody-aromatic"),
    description:
      "Un boisé aromatique net et polyvalent : agrumes et baie rose en tête, gingembre et muscade, puis encens, cèdre et santal. Une valeur sûre en toute saison et pour la plupart des occasions.",
    perfumers: ["Jacques Polge"],
    timeOfDay: ["MORNING", "DAY", "EVENING"],
    notes: {
      top: notes("grapefruit", "lemon", "mint", "pink-pepper"),
      heart: notes("ginger", "nutmeg", "jasmine", "iso-e-super"),
      base: notes("incense", "vetiver", "cedar", "sandalwood", "patchouli", "labdanum2", "white-musk"),
    },
    accords: accords(["citrus", 100], ["woody", 85], ["fresh-spicy", 75], ["aromatic", 70], ["amber", 48], ["warm-spicy", 40], ["smoky", 30]),
    seasons: { spring: 95, summer: 75, autumn: 80, winter: 55 },
    occasions: { office: 100, daily: 95, casual: 85, date: 75, evening: 70, wedding: 80, vacation: 65, sport: 40 },
    projection: 3, longevity: 4, sillage: 3, intensity: 3,
    price: estimate(125, 100),
    searchQuery: "Bleu de Chanel",
  },
  {
    slug: "yves-saint-laurent-l-homme-edt",
    fragrantica: { path: "Yves-Saint-Laurent/L-Homme", id: 734 },
    name: "L'Homme Eau de Toilette",
    brand: { slug: "yves-saint-laurent", name: "Yves Saint Laurent" },
    year: 2006,
    concentration: "EDT",
    gender: "MALE",
    family: family("woody-floral-musk"),
    description:
      "Propre, épicé et lumineux : gingembre et agrumes, feuille de violette et basilic, sur un fond de cèdre, de vétiver et de fève tonka. Discret et élégant, idéal au bureau.",
    perfumers: ["Anne Flipo", "Pierre Wargnye", "Dominique Ropion"],
    timeOfDay: ["MORNING", "DAY"],
    notes: {
      top: notes("ginger", "bergamot", "lemon"),
      heart: notes("spices", "violet-leaf", "white-pepper", "basil"),
      base: notes("tonka-bean", "cedar", "vetiver"),
    },
    accords: accords(["fresh-spicy", 100], ["woody", 75], ["citrus", 70], ["aromatic", 55], ["green", 45], ["powdery", 30]),
    seasons: { spring: 100, summer: 70, autumn: 75, winter: 35 },
    occasions: { office: 95, daily: 90, casual: 80, date: 70, evening: 55, wedding: 75, vacation: 60, sport: 35 },
    projection: 2, longevity: 3, sillage: 2, intensity: 2,
    price: estimate(95, 100),
    searchQuery: "L'Homme Yves Saint Laurent",
  },
  {
    slug: "emporio-armani-stronger-with-you-absolutely",
    fragrantica: { path: "Giorgio-Armani/Emporio-Armani-Stronger-With-You-Absolutely", id: 64501 },
    name: "Stronger With You Absolutely",
    brand: { slug: "giorgio-armani", name: "Giorgio Armani" },
    year: 2021,
    concentration: "EDP",
    gender: "MALE",
    family: family("amber-fougere"),
    description:
      "Rhum et élémi en ouverture, lavande et davana au cœur, puis un fond gourmand de marron glacé et de vanille Bourbon sur du cèdre. Chaleureux, liquoreux, taillé pour l'hiver et les rendez-vous.",
    perfumers: ["Cécile Matton"],
    timeOfDay: ["EVENING"],
    notes: {
      top: notes("rum", "elemi", "bergamot"),
      heart: notes("davana", "lavender"),
      base: notes("marron-glace", "bourbon-vanilla", "cedar", "patchouli"),
    },
    accords: accords(["boozy", 100], ["vanilla", 85], ["sweet", 80], ["warm-spicy", 60], ["woody", 58], ["amber", 50], ["lavender", 48], ["aromatic", 42]),
    seasons: { spring: 25, summer: 5, autumn: 90, winter: 100 },
    occasions: { office: 20, daily: 35, casual: 45, date: 95, evening: 100, wedding: 45, vacation: 15, sport: 0 },
    projection: 4, longevity: 4, sillage: 4, intensity: 4,
    price: estimate(110, 100),
    searchQuery: "Stronger With You Absolutely",
  },
  {
    slug: "azzaro-the-most-wanted-edp-intense",
    fragrantica: { path: "Azzaro/The-Most-Wanted", id: 66826 },
    name: "The Most Wanted Eau de Parfum Intense",
    brand: { slug: "azzaro", name: "Azzaro" },
    year: 2021,
    concentration: "EDP_INTENSE",
    gender: "MALE",
    family: family("amber-spicy"),
    description:
      "Un trio simple et puissant : cardamome vive, cœur de toffee caramélisé et fond de bois ambré. Très sucré et très projectif, c'est un parfum de soirée froide.",
    perfumers: [],
    timeOfDay: ["EVENING"],
    notes: { top: notes("cardamom"), heart: notes("toffee"), base: notes("amberwood") },
    accords: accords(["sweet", 100], ["caramel", 95], ["amber", 85], ["warm-spicy", 70], ["woody", 55], ["vanilla", 48]),
    seasons: { spring: 20, summer: 5, autumn: 85, winter: 100 },
    occasions: { office: 15, daily: 30, casual: 45, date: 95, evening: 100, wedding: 35, vacation: 10, sport: 0 },
    projection: 5, longevity: 4, sillage: 5, intensity: 5,
    price: estimate(105, 100),
    searchQuery: "Azzaro The Most Wanted Eau de Parfum Intense",
  },
  {
    slug: "rabanne-1-million-black-edp",
    fragrantica: { path: "Rabanne/1-Million-Black", id: 136741 },
    name: "1 Million Black Eau de Parfum",
    brand: { slug: "rabanne", name: "Rabanne" },
    year: 2026,
    concentration: "EDP",
    gender: "MALE",
    family: family("amber-vanilla"),
    description:
      "Un gourmand boisé tropical : ananas rôti, orange sanguine et cardamome, un cœur crémeux de vanille et de coco relevé de sauge sclarée, puis un fond de bois d'ébène, de patchouli et de tonka.",
    perfumers: [],
    timeOfDay: ["DAY", "EVENING"],
    notes: {
      top: notes("roasted-pineapple", "blood-orange", "cardamom"),
      heart: notes("vanilla", "coconut", "clary-sage"),
      base: notes("ebony", "patchouli", "tonka-bean"),
    },
    accords: accords(["vanilla", 95], ["tropical", 88], ["sweet", 85], ["coconut", 70], ["fruity", 60], ["woody", 55], ["aromatic", 30]),
    seasons: { spring: 35, summer: 25, autumn: 80, winter: 90 },
    occasions: { office: 25, daily: 45, casual: 60, date: 90, evening: 95, wedding: 35, vacation: 45, sport: 0 },
    projection: 4, longevity: 4, sillage: 4, intensity: 4,
    price: estimate(115, 100),
    searchQuery: "Rabanne 1 Million Black",
  },
];

export const DEMO_PERFUMES: NormalizedPerfume[] = RAW.map(({ searchQuery, fragrantica, notes: n, ...p }) => ({
  ...p,
  externalRef: `${FRAGRANTICA}/perfume/${fragrantica.path}-${fragrantica.id}.html`,
  // Visuel : lien vers le CDN d'images de Fragrantica (jamais copié ni stocké), crédité à l'affichage
  image: { url: `https://fimgs.net/mdimg/perfume/375x500.${fragrantica.id}.jpg`, credit: "Fragrantica" },
  notes: { ...n, general: [] },
  rating: null,
  ratingCount: null,
  source: {
    name: "Fragrantica",
    url: `${FRAGRANTICA}/perfume/${fragrantica.path}-${fragrantica.id}.html`,
    fetchedAt: null,
    verified: false,
  },
}));
