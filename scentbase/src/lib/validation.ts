import { z } from "zod";
import { OCCASIONS, type OccasionSlug } from "./taxonomy";

const occasionSlugs = OCCASIONS.map((o) => o.slug) as [OccasionSlug, ...OccasionSlug[]];
const optionalNumber = (min: number, max: number) =>
  z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number().min(min).max(max).optional());
const optionalString = (max: number) => z.preprocess((v) => (v === "" || v == null ? undefined : v), z.string().trim().max(max).optional());

export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Pseudo trop court").max(40),
  email: z.string().trim().toLowerCase().email("Email invalide"),
  password: z.string().min(8, "8 caractères minimum").max(100),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(40),
  city: optionalString(80),
  bio: optionalString(500),
  image: z.preprocess((v) => (v === "" ? undefined : v), z.string().url().max(500).optional()),
  favoriteNotes: z.array(z.string().max(60)).max(30).default([]),
  dislikedNotes: z.array(z.string().max(60)).max(30).default([]),
  favoriteFamilies: z.array(z.string().max(60)).max(20).default([]),
  favoriteAccords: z.array(z.string().max(60)).max(20).default([]),
});

export const reviewSchema = z.object({
  perfumeId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(10),
  title: optionalString(120),
  body: optionalString(4000),
  photoUrl: z.preprocess((v) => (v === "" ? undefined : v), z.string().url().max(500).optional()),
});

export const wearLogSchema = z.object({
  perfumeId: z.string().min(1),
  wornAt: z.preprocess((v) => (v ? new Date(String(v)) : new Date()), z.date()),
  occasion: z.preprocess((v) => (v === "" ? undefined : v), z.enum(occasionSlugs).optional()),
  weather: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["sunny", "cloudy", "rainy", "snowy", "windy"]).optional()),
  temperatureC: optionalNumber(-40, 55),
  sprays: optionalNumber(0, 30),
  feeling: optionalString(500),
  rating: optionalNumber(1, 10),
  timeOfDay: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["MORNING", "DAY", "EVENING"]).optional()),
});

export const dailyContextSchema = z.object({
  city: optionalString(80),
  temperatureC: optionalNumber(-40, 55),
  weather: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["sunny", "cloudy", "rainy", "snowy", "windy"]).optional()),
  occasion: z.preprocess((v) => (v === "" ? undefined : v), z.enum(occasionSlugs).optional()),
  timeOfDay: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["MORNING", "DAY", "EVENING"]).optional()),
  mood: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["fresh", "confident", "seductive", "relaxed", "cozy", "energetic"]).optional()),
  dressCode: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["casual", "smart-casual", "formal", "sport"]).optional()),
  allowHeavy: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()).default(false),
});

const noteList = z.preprocess(
  (v) => (typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : v ?? []),
  z.array(z.string().min(1).max(60)).max(20),
);

export const manualPerfumeSchema = z.object({
  name: z.string().trim().min(1).max(120),
  brand: z.string().trim().min(1).max(80),
  year: optionalNumber(1700, 2100),
  concentration: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["EDC", "EDT", "EDP", "EDP_INTENSE", "PARFUM", "EXTRAIT", "OTHER"]).optional()),
  gender: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["MALE", "FEMALE", "UNISEX"]).optional()),
  family: optionalString(60),
  topNotes: noteList,
  heartNotes: noteList,
  baseNotes: noteList,
  accords: z.preprocess((v) => (typeof v === "string" ? (v ? [v] : []) : v ?? []), z.array(z.string()).max(10)),
  seasons: z.preprocess((v) => (typeof v === "string" ? (v ? [v] : []) : v ?? []), z.array(z.enum(["spring", "summer", "autumn", "winter"]))),
  description: optionalString(1000),
  imageUrl: z.preprocess((v) => (v === "" ? undefined : v), z.string().url().startsWith("https://").max(500).optional()),
});

export const searchParamsSchema = z.object({
  q: optionalString(100),
  gender: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["MALE", "FEMALE", "UNISEX"]).optional()),
  season: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["spring", "summer", "autumn", "winter"]).optional()),
  occasion: z.preprocess((v) => (v === "" ? undefined : v), z.enum(occasionSlugs).optional()),
  family: optionalString(60),
  note: optionalString(60),
  accord: optionalString(60),
  brand: optionalString(60),
  maxPrice: optionalNumber(0, 10000),
  minIntensity: optionalNumber(1, 5),
  minProjection: optionalNumber(1, 5),
  minLongevity: optionalNumber(1, 5),
  sort: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["relevance", "popular", "name", "year", "rating", "price"]).optional()),
  page: z.coerce.number().int().min(1).max(500).default(1),
});
export type SearchParams = z.infer<typeof searchParamsSchema>;
