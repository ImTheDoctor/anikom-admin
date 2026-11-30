import { z } from 'zod'
import { api } from '@/lib/api'

// ── Типы (раздел 3 дока anikom-backend) ──────────────────────────────────

export type AdminRole = 'SUPER_ADMIN' | 'EDITOR'
export type WebRole = 'EXPERT' | 'CLIENT'

export interface AdminMe {
  id: string
  email: string
  role: AdminRole
  firstName: string | null
  lastName: string | null
  birthDate: string | null
}

export interface AdminUser {
  id: string
  email: string
  role: AdminRole
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface WebUser {
  id: string
  email: string
  role: WebRole
  isActive: boolean
  firstName: string | null
  lastName: string | null
  birthDate: string | null
  createdAt: string
  updatedAt: string
}

export interface Paginated<T> {
  users: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// ── Схемы форм ───────────────────────────────────────────────────────────

export const emailSchema = z.string().min(1, 'Укажите email').pipe(z.email('Введите корректный email'))

export const otpCodeSchema = z
  .string()
  .regex(/^\d{6}$/, 'Код — ровно 6 цифр')

export const createAdminSchema = z.object({
  email: emailSchema,
  role: z.enum(['SUPER_ADMIN', 'EDITOR']),
})

export const updateAdminSchema = z
  .object({
    email: emailSchema.optional(),
    role: z.enum(['SUPER_ADMIN', 'EDITOR']).optional(),
  })
  .refine((v) => v.email !== undefined || v.role !== undefined, {
    message: 'Измените хотя бы одно поле',
  })

export const webRoleSchema = z.object({
  role: z.enum(['EXPERT', 'CLIENT']),
})

// ── Запросы ──────────────────────────────────────────────────────────────

// 202 — нейтральный ответ, одинаковый для существующего и несуществующего админа
export async function otpRequest(email: string) {
  const { data } = await api.post<{ accepted: boolean }>(
    '/admin/auth/otp/request',
    { email },
  )
  return data
}

// 200 — сессия создана (Set-Cookie admin_session); firstName и пр. не отправляем
export async function otpVerify(email: string, code: string) {
  const { data } = await api.post<{ verified: boolean }>(
    '/admin/auth/otp/verify',
    { email, code },
  )
  return data
}

// Точка восстановления сессии при загрузке приложения
export async function fetchMe(): Promise<AdminMe> {
  const { data } = await api.get<AdminMe>('/admin/auth/me')
  return data
}

// 204 | 401 — оба считаем выходом выполненным
export async function logout(): Promise<void> {
  await api.post('/admin/auth/logout')
}

export async function listAdminUsers(page: number, limit = 20) {
  const { data } = await api.get<Paginated<AdminUser>>('/admin/users', {
    params: { page, limit },
  })
  return data
}

export async function createAdminUser(body: { email: string; role: AdminRole }) {
  const { data } = await api.post<AdminUser>('/admin/users', body)
  return data
}

export async function updateAdminUser(
  id: string,
  body: { email?: string; role?: AdminRole },
) {
  const { data } = await api.patch<AdminUser>(`/admin/users/${id}`, body)
  return data
}

export async function deactivateAdminUser(id: string) {
  const { data } = await api.post<AdminUser>(`/admin/users/${id}/deactivate`)
  return data
}

export async function activateAdminUser(id: string) {
  const { data } = await api.post<AdminUser>(`/admin/users/${id}/activate`)
  return data
}

export async function listWebUsers(page: number, limit = 20) {
  const { data } = await api.get<Paginated<WebUser>>('/admin/web-users', {
    params: { page, limit },
  })
  return data
}

export async function updateWebUserRole(id: string, role: WebRole) {
  const { data } = await api.patch<WebUser>(`/admin/web-users/${id}/role`, {
    role,
  })
  return data
}

// ── Эксперты (эндпоинты /expert/admin/profiles) ──────────────────────────
// Формы ответов в swagger не документированы — сняты с живого API 15.11.2026.

export type ExpertDirection =
  | 'judicial-examinations'
  | 'construction-technical-examinations'
  | 'property-valuation'
  | 'auto-technical-examinations'
  | 'economic-accounting-examinations'
  | 'document-research'
  | 'geodetic-cadastral-works'
  | 'damage-assessment'

// Порядок — как на сайте (services в home.ru.json)
export const EXPERT_DIRECTIONS = [
  'judicial-examinations',
  'construction-technical-examinations',
  'property-valuation',
  'auto-technical-examinations',
  'economic-accounting-examinations',
  'document-research',
  'geodetic-cadastral-works',
  'damage-assessment',
] as const satisfies readonly ExpertDirection[]

export const DIRECTION_LABEL: Record<ExpertDirection, string> = {
  'judicial-examinations': 'Судебные экспертизы',
  'construction-technical-examinations': 'Строительно-технические экспертизы',
  'property-valuation': 'Оценка имущества',
  'auto-technical-examinations': 'Автотехнические экспертизы',
  'economic-accounting-examinations': 'Экономические и бухгалтерские экспертизы',
  'document-research': 'Исследование документов',
  'geodetic-cadastral-works': 'Геодезические и кадастровые работы',
  'damage-assessment': 'Оценка ущерба',
}

// Локали контента продукта (PRODUCT.md: hy / en / ru)
export const LOCALES = ['hy', 'en', 'ru'] as const

// Локаль обязательна непустой на бэкенде (спека это не помечает):
// name/role/imageLabel — hy/en/ru, bio — массивы абзацев по трём локалям
export interface LocalizedText {
  hy: string
  en: string
  ru: string
}

export interface LocalizedTextList {
  hy: string[]
  en: string[]
  ru: string[]
}

export interface ExpertProfileListItem {
  id: string
  slug: string
  sortOrder: number
  name: LocalizedText
  role: LocalizedText
  directions: ExpertDirection[]
  certificateCount: number
  updatedAt: string
}

export interface ExpertCertificate {
  id: string
  title: LocalizedText
  issuer: LocalizedText | null
  year: string | null
  number: string | null
  scanUrl: string | null
  imageLabel: LocalizedText | null
}

export interface ExpertProfile {
  id: string
  slug: string
  sortOrder: number
  name: LocalizedText
  role: LocalizedText
  imageLabel: LocalizedText
  bio: LocalizedTextList
  directions: ExpertDirection[]
  portraitUrl: string | null
  updatedAt: string
  certificates: ExpertCertificate[]
}

// Отличается от Paginated<T> у users: pageSize и items, totalPages нет
export interface PaginatedExperts {
  total: number
  page: number
  pageSize: number
  items: ExpertProfileListItem[]
}

export interface ExpertProfileBody {
  slug: string
  sortOrder: number
  name: LocalizedText
  role: LocalizedText
  imageLabel: LocalizedText
  bio: LocalizedTextList
  directions: ExpertDirection[]
}

// PATCH локальный: переданная локаль заменяется целиком, остальные не трогаются
export interface ExpertProfilePatch {
  slug?: string
  sortOrder?: number
  name?: LocalizedText
  role?: LocalizedText
  imageLabel?: LocalizedText
  bio?: LocalizedTextList
  directions?: ExpertDirection[]
}

export interface CertificateBody {
  title: LocalizedText
  issuer?: LocalizedText
  year?: string
  number?: string
}

// null у issuer/year/number/imageLabel — явная очистка поля
export interface CertificatePatch {
  title?: Partial<LocalizedText>
  issuer?: LocalizedText | null
  year?: string | null
  number?: string | null
  imageLabel?: LocalizedText | null
}

export async function listExpertProfiles(params: {
  page: number
  pageSize?: number
  search?: string
  direction?: ExpertDirection
}) {
  const { data } = await api.get<PaginatedExperts>('/expert/admin/profiles', {
    params,
  })
  return data
}

// 201 → { id, slug }
export async function createExpertProfile(body: ExpertProfileBody) {
  const { data } = await api.post<{ id: string; slug: string }>(
    '/expert/admin/profiles',
    body,
  )
  return data
}

export async function fetchExpertProfile(id: string) {
  const { data } = await api.get<ExpertProfile>(`/expert/admin/profiles/${id}`)
  return data
}

// PATCH профиля (и любого сертификата) возвращает полный профиль
export async function updateExpertProfile(id: string, body: ExpertProfilePatch) {
  const { data } = await api.patch<ExpertProfile>(
    `/expert/admin/profiles/${id}`,
    body,
  )
  return data
}

// 204 — профиль и его сертификаты удаляются каскадом
export async function deleteExpertProfile(id: string): Promise<void> {
  await api.delete(`/expert/admin/profiles/${id}`)
}

// multipart, поле file → { portraitUrl }
export async function uploadExpertPortrait(id: string, file: File) {
  const body = new FormData()
  body.append('file', file)
  const { data } = await api.post<{ portraitUrl: string }>(
    `/expert/admin/profiles/${id}/portrait`,
    body,
  )
  return data
}

// 201 → { id }
export async function createExpertCertificate(profileId: string, body: CertificateBody) {
  const { data } = await api.post<{ id: string }>(
    `/expert/admin/profiles/${profileId}/certificates`,
    body,
  )
  return data
}

export async function updateExpertCertificate(
  profileId: string,
  certId: string,
  body: CertificatePatch,
) {
  const { data } = await api.patch<ExpertProfile>(
    `/expert/admin/profiles/${profileId}/certificates/${certId}`,
    body,
  )
  return data
}

// 204 — сертификат и его скан удаляются
export async function deleteExpertCertificate(
  profileId: string,
  certId: string,
): Promise<void> {
  await api.delete(`/expert/admin/profiles/${profileId}/certificates/${certId}`)
}

// multipart, поле file → { scanUrl }
export async function uploadCertificateScan(profileId: string, certId: string, file: File) {
  const body = new FormData()
  body.append('file', file)
  const { data } = await api.post<{ scanUrl: string }>(
    `/expert/admin/profiles/${profileId}/certificates/${certId}/scan`,
    body,
  )
  return data
}

// ── Схема формы профиля эксперта ─────────────────────────────────────────

// Локали на бэкенде: name/role/imageLabel — все три непустые, bio —
// минимум один непустой абзац на локаль (проверено на живом API 15.11.2026)
const localizedTextFormSchema = z.object({
  hy: z.string().min(1, 'Укажите текст на армянском'),
  en: z.string().min(1, 'Укажите текст на английском'),
  ru: z.string().min(1, 'Укажите текст на русском'),
})

// Textarea хранит прозу строкой: строка = абзац
const paragraphsSchema = z.string().refine(
  (v) => v.split('\n').some((line) => line.trim().length > 0),
  'Минимум один абзац',
)

export const profileFormSchema = z.object({
  slug: z
    .string()
    .min(1, 'Укажите slug')
    .regex(/^[a-z0-9-]+$/, 'Только строчные латинские буквы, цифры и дефис'),
  sortOrder: z
    .string()
    .min(1, 'Укажите порядок сортировки')
    .regex(/^\d+$/, 'Целое число'),
  name: localizedTextFormSchema,
  role: localizedTextFormSchema,
  imageLabel: localizedTextFormSchema,
  bioHy: paragraphsSchema,
  bioEn: paragraphsSchema,
  bioRu: paragraphsSchema,
  directions: z
    .array(z.enum(EXPERT_DIRECTIONS))
    .min(1, 'Выберите хотя бы одно направление'),
})

export type ProfileFormValues = z.infer<typeof profileFormSchema>

export function profileToFormValues(profile: ExpertProfile): ProfileFormValues {
  return {
    slug: profile.slug,
    sortOrder: String(profile.sortOrder),
    name: profile.name,
    role: profile.role,
    imageLabel: profile.imageLabel,
    bioHy: profile.bio.hy.join('\n'),
    bioEn: profile.bio.en.join('\n'),
    bioRu: profile.bio.ru.join('\n'),
    directions: [...profile.directions],
  }
}

export async function deactivateWebUser(id: string) {
  const { data } = await api.post<WebUser>(`/admin/web-users/${id}/deactivate`)
  return data
}

export async function activateWebUser(id: string) {
  const { data } = await api.post<WebUser>(`/admin/web-users/${id}/activate`)
  return data
}

// ── О центре (эндпоинты /about/admin) ────────────────────────────────────
// Формы ответов в swagger не документированы ({type: object}) — структура
// выведена из AboutPatchDto, имена image-полей из описаний DELETE 16.11.2026.

export interface AboutStat {
  value: string
  label: string
}

export interface AboutFunctionGroup {
  title: string
  items: string[]
}

export interface AboutLocaleContent {
  metaTitle: string
  metaDescription: string
  title: string
  description: string
  missionTitle: string
  mission: string[]
  stats: AboutStat[]
  goalsHeading: string
  goals: string[]
  functionsHeading: string
  functionGroups: AboutFunctionGroup[]
  directionsHeading: string
  qualificationTitle: string
  qualificationText: string
  awardImageLabel: string
  awardCaption: string
}

// Локали — null, пока контент не заполнен; updatedAt появляется после
// первого PATCH (снято с живого API 16.11.2026)
export interface AboutPage {
  hy: AboutLocaleContent | null
  en: AboutLocaleContent | null
  ru: AboutLocaleContent | null
  heroImageUrl: string | null
  awardImageUrl: string | null
  updatedAt: string | null
}

export type AboutImageKind = 'hero' | 'award'

export async function fetchAbout() {
  const { data } = await api.get<AboutPage>('/about/admin')
  return data
}

// PATCH заменяет переданные локали целиком — отправляем все три
export async function updateAbout(body: {
  hy: AboutLocaleContent
  en: AboutLocaleContent
  ru: AboutLocaleContent
}) {
  const { data } = await api.patch<AboutPage>('/about/admin', body)
  return data
}

// multipart, поле file → 201 (обновляем кэш перезагрузкой)
export async function uploadAboutImage(kind: AboutImageKind, file: File) {
  const body = new FormData()
  body.append('file', file)
  await api.post(`/about/admin/${kind}-image`, body)
}

// 204 — URL в ответе GET станет null
export async function deleteAboutImage(kind: AboutImageKind): Promise<void> {
  await api.delete(`/about/admin/${kind}-image`)
}

// ── Схема формы «О центре» ───────────────────────────────────────────────

// Бэкенд (проверено живым PATCH 16.11.2026) требует весь контент в каждой
// локали, хотя swagger помечает всё optional: строки non-empty, массивы —
// non-empty из non-empty элементов.
const hasLine = (v: string) => v.split('\n').some((l) => l.trim().length > 0)

const aboutLocaleSchema = z.object({
  metaTitle: z.string().min(1, 'Укажите мета-заголовок'),
  metaDescription: z.string().min(1, 'Укажите мета-описание'),
  title: z.string().min(1, 'Укажите заголовок'),
  description: z.string().min(1, 'Укажите описание'),
  missionTitle: z.string().min(1, 'Укажите заголовок миссии'),
  mission: z.string().refine(hasLine, 'Минимум один пункт'),
  stats: z
    .array(z.object({ value: z.string(), label: z.string() }))
    .min(1, 'Добавьте хотя бы один показатель')
    .max(6, 'Не больше шести показателей')
    .refine(
      (rows) => rows.every((r) => r.value.trim() !== '' && r.label.trim() !== ''),
      'Заполните значение и подпись у каждого показателя',
    ),
  goalsHeading: z.string().min(1, 'Укажите заголовок блока целей'),
  goals: z.string().refine(hasLine, 'Минимум одна цель'),
  functionsHeading: z.string().min(1, 'Укажите заголовок блока функций'),
  functionGroups: z
    .array(z.object({ title: z.string(), items: z.string() }))
    .min(1, 'Добавьте хотя бы одну группу')
    .refine(
      (groups) =>
        groups.every(
          (g) => g.title.trim() !== '' && hasLine(g.items),
        ),
      'У каждой группы — название и хотя бы один пункт',
    ),
  directionsHeading: z.string().min(1, 'Укажите заголовок блока направлений'),
  qualificationTitle: z.string().min(1, 'Укажите заголовок квалификации'),
  qualificationText: z.string().min(1, 'Укажите текст квалификации'),
  awardImageLabel: z.string().min(1, 'Укажите подпись изображения'),
  awardCaption: z.string().min(1, 'Укажите подпись награды'),
})

export const aboutFormSchema = z.object({
  hy: aboutLocaleSchema,
  en: aboutLocaleSchema,
  ru: aboutLocaleSchema,
})

export type AboutLocaleFormValues = z.infer<typeof aboutLocaleSchema>
export type AboutFormValues = z.infer<typeof aboutFormSchema>

// строки = пункты (как абзацы биографии эксперта)
function toLines(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

export function localeToPayload(v: AboutLocaleFormValues): AboutLocaleContent {
  return {
    metaTitle: v.metaTitle.trim(),
    metaDescription: v.metaDescription.trim(),
    title: v.title.trim(),
    description: v.description.trim(),
    missionTitle: v.missionTitle.trim(),
    mission: toLines(v.mission),
    stats: v.stats
      .map((s) => ({ value: s.value.trim(), label: s.label.trim() }))
      .filter((s) => s.value !== '' || s.label !== ''),
    goalsHeading: v.goalsHeading.trim(),
    goals: toLines(v.goals),
    functionsHeading: v.functionsHeading.trim(),
    functionGroups: v.functionGroups
      .map((g) => ({
        title: g.title.trim(),
        items: toLines(g.items),
      }))
      .filter((g) => g.title !== '' || g.items.length > 0),
    directionsHeading: v.directionsHeading.trim(),
    qualificationTitle: v.qualificationTitle.trim(),
    qualificationText: v.qualificationText.trim(),
    awardImageLabel: v.awardImageLabel.trim(),
    awardCaption: v.awardCaption.trim(),
  }
}

export function aboutToFormValues(about: AboutPage): AboutFormValues {
  const locale = (l: AboutLocaleContent | null | undefined): AboutLocaleFormValues => ({
    metaTitle: l?.metaTitle ?? '',
    metaDescription: l?.metaDescription ?? '',
    title: l?.title ?? '',
    description: l?.description ?? '',
    missionTitle: l?.missionTitle ?? '',
    mission: (l?.mission ?? []).join('\n'),
    stats: (l?.stats ?? []).map((s) => ({ value: s.value, label: s.label })),
    goalsHeading: l?.goalsHeading ?? '',
    goals: (l?.goals ?? []).join('\n'),
    functionsHeading: l?.functionsHeading ?? '',
    functionGroups: (l?.functionGroups ?? []).map((g) => ({
      title: g.title,
      items: (g.items ?? []).join('\n'),
    })),
    directionsHeading: l?.directionsHeading ?? '',
    qualificationTitle: l?.qualificationTitle ?? '',
    qualificationText: l?.qualificationText ?? '',
    awardImageLabel: l?.awardImageLabel ?? '',
    awardCaption: l?.awardCaption ?? '',
  })
  return { hy: locale(about.hy), en: locale(about.en), ru: locale(about.ru) }
}
