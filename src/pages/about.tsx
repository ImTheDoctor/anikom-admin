import { useEffect, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { ImageOff, Plus, Trash2, TriangleAlert, Upload } from 'lucide-react'
import { useForm, useFieldArray, type FieldErrors } from 'react-hook-form'
import { toast } from 'sonner'
import { PageHeader } from '@/components/layout/page-header'
import { ApiError } from '@/lib/api'
import {
  LOCALES,
  aboutFormSchema,
  aboutToFormValues,
  deleteAboutImage,
  fetchAbout,
  localeToPayload,
  updateAbout,
  uploadAboutImage,
  type AboutFormValues,
  type AboutImageKind,
  type AboutLocaleFormValues,
} from '@/lib/api/admin'
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

type Locale = (typeof LOCALES)[number]

const EMPTY_LOCALE: AboutLocaleFormValues = {
  metaTitle: '',
  metaDescription: '',
  title: '',
  description: '',
  missionTitle: '',
  mission: '',
  stats: [],
  goalsHeading: '',
  goals: '',
  functionsHeading: '',
  functionGroups: [],
  directionsHeading: '',
  qualificationTitle: '',
  qualificationText: '',
  awardImageLabel: '',
  awardCaption: '',
}

const EMPTY_VALUES: AboutFormValues = {
  hy: EMPTY_LOCALE,
  en: EMPTY_LOCALE,
  ru: EMPTY_LOCALE,
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru-RU')
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium">{title}</h2>
      {children}
    </section>
  )
}

// ── Поля одной локали; все ошибки nullable-полей форм молча —
// поля необязательны, бэкенд не требует заполнения ────────────────────────

function StatsFields({
  locale,
  form,
  errors,
}: {
  locale: Locale
  form: ReturnType<typeof useForm<AboutFormValues>>
  errors: FieldErrors<AboutLocaleFormValues>
}) {
  const stats = useFieldArray<AboutFormValues, `${Locale}.stats`>({
    control: form.control,
    name: `${locale}.stats`,
  })
  // Ошибка массива целиком приходит от zod — на корне или в root
  const statsErr = (errors.stats ?? undefined) as
    | { root?: { message?: string }; message?: string }
    | undefined
  const statsMessage = statsErr?.root?.message ?? statsErr?.message
  return (
    <div className="space-y-2">
      {stats.fields.map((row, i) => (
        <div key={row.id} className="flex items-start gap-2">
          <Field className="w-32 shrink-0">
            <FieldLabel htmlFor={`${locale}-stat-value-${i}`} className="sr-only">
              Значение
            </FieldLabel>
            <Input
              id={`${locale}-stat-value-${i}`}
              className="font-mono"
              placeholder="15+"
              {...form.register(`${locale}.stats.${i}.value`)}
            />
          </Field>
          <Field className="flex-1">
            <FieldLabel htmlFor={`${locale}-stat-label-${i}`} className="sr-only">
              Подпись
            </FieldLabel>
            <Input
              id={`${locale}-stat-label-${i}`}
              placeholder="лет практики"
              {...form.register(`${locale}.stats.${i}.label`)}
            />
          </Field>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Убрать показатель ${i + 1}`}
            onClick={() => stats.remove(i)}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      {stats.fields.length === 0 && (
        <p className="text-xs text-muted-foreground">Показателей нет</p>
      )}
      {statsMessage && <FieldError>{statsMessage}</FieldError>}
      <Button
        type="button"
        variant="outline"
        disabled={stats.fields.length >= 6}
        onClick={() => stats.append({ value: '', label: '' })}
      >
        <Plus />
        Добавить показатель
      </Button>
    </div>
  )
}

function FunctionGroupsFields({
  locale,
  form,
  errors,
}: {
  locale: Locale
  form: ReturnType<typeof useForm<AboutFormValues>>
  errors: FieldErrors<AboutLocaleFormValues>
}) {
  const groups = useFieldArray<AboutFormValues, `${Locale}.functionGroups`>({
    control: form.control,
    name: `${locale}.functionGroups`,
  })
  const groupsErr = (errors.functionGroups ?? undefined) as
    | { root?: { message?: string }; message?: string }
    | undefined
  const groupsMessage = groupsErr?.root?.message ?? groupsErr?.message
  return (
    <div className="space-y-3">
      {groups.fields.map((group, i) => (
        <div key={group.id} className="space-y-3 rounded-md border p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Группа {i + 1}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Убрать группу ${i + 1}`}
              onClick={() => groups.remove(i)}
            >
              <Trash2 />
            </Button>
          </div>
          <Field>
            <FieldLabel htmlFor={`${locale}-fg-title-${i}`}>Название группы</FieldLabel>
            <Input
              id={`${locale}-fg-title-${i}`}
              {...form.register(`${locale}.functionGroups.${i}.title`)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${locale}-fg-items-${i}`}>
              Пункты — строка = пункт
            </FieldLabel>
            <Textarea
              id={`${locale}-fg-items-${i}`}
              rows={3}
              {...form.register(`${locale}.functionGroups.${i}.items`)}
            />
          </Field>
        </div>
      ))}
      {groupsMessage && <FieldError>{groupsMessage}</FieldError>}
      <Button
        type="button"
        variant="outline"
        onClick={() => groups.append({ title: '', items: '' })}
      >
        <Plus />
        Добавить группу
      </Button>
    </div>
  )
}

function LocaleTabFields({
  locale,
  form,
}: {
  locale: Locale
  form: ReturnType<typeof useForm<AboutFormValues>>
}) {
  // RHF: shouldUnregister=false — значения невидимых вкладок остаются в форме
  const errors = form.formState.errors[locale]
  const err = (path: keyof AboutLocaleFormValues) =>
    errors?.[path]?.message && <FieldError>{errors[path]?.message}</FieldError>
  return (
    <TabsContent value={locale} className="space-y-8">
      <Section title="SEO">
        <Field data-invalid={!!errors?.metaTitle}>
          <FieldLabel htmlFor={`${locale}-meta-title`}>Мета-заголовок</FieldLabel>
          <Input
            id={`${locale}-meta-title`}
            {...form.register(`${locale}.metaTitle`)}
          />
          {err('metaTitle')}
        </Field>
        <Field data-invalid={!!errors?.metaDescription}>
          <FieldLabel htmlFor={`${locale}-meta-description`}>Мета-описание</FieldLabel>
          <Textarea
            id={`${locale}-meta-description`}
            rows={2}
            {...form.register(`${locale}.metaDescription`)}
          />
          {err('metaDescription')}
        </Field>
      </Section>

      <Section title="Вступление">
        <Field data-invalid={!!errors?.title}>
          <FieldLabel htmlFor={`${locale}-title`}>Заголовок</FieldLabel>
          <Input id={`${locale}-title`} {...form.register(`${locale}.title`)} />
          {err('title')}
        </Field>
        <Field data-invalid={!!errors?.description}>
          <FieldLabel htmlFor={`${locale}-description`}>Описание</FieldLabel>
          <Textarea
            id={`${locale}-description`}
            rows={4}
            {...form.register(`${locale}.description`)}
          />
          {err('description')}
        </Field>
      </Section>

      <Section title="Миссия">
        <Field data-invalid={!!errors?.missionTitle}>
          <FieldLabel htmlFor={`${locale}-mission-title`}>Заголовок миссии</FieldLabel>
          <Input
            id={`${locale}-mission-title`}
            {...form.register(`${locale}.missionTitle`)}
          />
          {err('missionTitle')}
        </Field>
        <Field data-invalid={!!errors?.mission}>
          <FieldLabel htmlFor={`${locale}-mission`}>Миссия — строка = пункт</FieldLabel>
          <Textarea
            id={`${locale}-mission`}
            rows={4}
            {...form.register(`${locale}.mission`)}
          />
          {err('mission')}
        </Field>
      </Section>

      <Section title="Статистика">
        <StatsFields locale={locale} form={form} errors={errors ?? {}} />
      </Section>

      <Section title="Цели">
        <Field data-invalid={!!errors?.goalsHeading}>
          <FieldLabel htmlFor={`${locale}-goals-heading`}>
            Заголовок блока целей
          </FieldLabel>
          <Input
            id={`${locale}-goals-heading`}
            {...form.register(`${locale}.goalsHeading`)}
          />
          {err('goalsHeading')}
        </Field>
        <Field data-invalid={!!errors?.goals}>
          <FieldLabel htmlFor={`${locale}-goals`}>Цели — строка = пункт</FieldLabel>
          <Textarea
            id={`${locale}-goals`}
            rows={4}
            {...form.register(`${locale}.goals`)}
          />
          {err('goals')}
        </Field>
      </Section>

      <Section title="Функции">
        <Field data-invalid={!!errors?.functionsHeading}>
          <FieldLabel htmlFor={`${locale}-functions-heading`}>
            Заголовок блока функций
          </FieldLabel>
          <Input
            id={`${locale}-functions-heading`}
            {...form.register(`${locale}.functionsHeading`)}
          />
          {err('functionsHeading')}
        </Field>
        <FunctionGroupsFields locale={locale} form={form} errors={errors ?? {}} />
      </Section>

      <Section title="Направления">
        <Field data-invalid={!!errors?.directionsHeading}>
          <FieldLabel htmlFor={`${locale}-directions-heading`}>
            Заголовок блока направлений
          </FieldLabel>
          <Input
            id={`${locale}-directions-heading`}
            {...form.register(`${locale}.directionsHeading`)}
          />
          {err('directionsHeading')}
        </Field>
      </Section>

      <Section title="Квалификация">
        <Field data-invalid={!!errors?.qualificationTitle}>
          <FieldLabel htmlFor={`${locale}-qualification-title`}>Заголовок</FieldLabel>
          <Input
            id={`${locale}-qualification-title`}
            {...form.register(`${locale}.qualificationTitle`)}
          />
          {err('qualificationTitle')}
        </Field>
        <Field data-invalid={!!errors?.qualificationText}>
          <FieldLabel htmlFor={`${locale}-qualification-text`}>Текст</FieldLabel>
          <Textarea
            id={`${locale}-qualification-text`}
            rows={3}
            {...form.register(`${locale}.qualificationText`)}
          />
          {err('qualificationText')}
        </Field>
      </Section>

      <Section title="Награда">
        <Field data-invalid={!!errors?.awardImageLabel}>
          <FieldLabel htmlFor={`${locale}-award-label`}>
            Подпись изображения (alt)
          </FieldLabel>
          <Input
            id={`${locale}-award-label`}
            {...form.register(`${locale}.awardImageLabel`)}
          />
          {err('awardImageLabel')}
        </Field>
        <Field data-invalid={!!errors?.awardCaption}>
          <FieldLabel htmlFor={`${locale}-award-caption`}>Подпись награды</FieldLabel>
          <Textarea
            id={`${locale}-award-caption`}
            rows={2}
            {...form.register(`${locale}.awardCaption`)}
          />
          {err('awardCaption')}
        </Field>
      </Section>
    </TabsContent>
  )
}

// ── Картинка: превью + загрузка + удаление с подтверждением ──────────────

function ImageBlock({
  title,
  url,
  alt,
  aspect,
  contain,
  onPick,
  onRemove,
  pending,
}: {
  title: string
  url: string | null
  alt: string
  aspect: string
  contain?: boolean
  onPick: () => void
  onRemove: () => void
  pending: boolean
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{title}</p>
      <div className={`relative overflow-hidden rounded-md border bg-muted ${aspect}`}>
        {url ? (
          <img
            src={url}
            alt={alt}
            className={`size-full ${contain ? 'object-contain' : 'object-cover'}`}
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageOff className="size-6" />
            <span className="text-xs">Изображение не загружено</span>
          </div>
        )}
        {pending && (
          <div className="absolute inset-0 grid place-items-center bg-background/70 text-sm">
            Загрузка…
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={onPick} disabled={pending}>
          <Upload />
          {url ? 'Заменить' : 'Загрузить'}
        </Button>
        {url && (
          <Button
            variant="outline"
            onClick={onRemove}
            disabled={pending}
            className="text-destructive hover:text-destructive"
          >
            Убрать
          </Button>
        )}
      </div>
    </div>
  )
}

export function AboutPage() {
  const queryClient = useQueryClient()
  const [activeLocale, setActiveLocale] = useState<Locale>('hy')
  const [imageDeleting, setImageDeleting] = useState<AboutImageKind | null>(null)

  const heroInputRef = useRef<HTMLInputElement>(null)
  const awardInputRef = useRef<HTMLInputElement>(null)
  const hydratedRef = useRef(false)

  const about = useQuery({ queryKey: ['about'], queryFn: fetchAbout })

  const form = useForm<AboutFormValues>({
    resolver: zodResolver(aboutFormSchema),
    defaultValues: EMPTY_VALUES,
  })

  // Гидратация один раз: ре-гидратация после сохранения/загрузки картинок
  // стёрла бы несохранённые правки оператора
  useEffect(() => {
    if (about.data && !hydratedRef.current) {
      form.reset(aboutToFormValues(about.data))
      hydratedRef.current = true
    }
  }, [about.data, form])

  const save = useMutation({
    mutationFn: (values: AboutFormValues) =>
      updateAbout({
        hy: localeToPayload(values.hy),
        en: localeToPayload(values.en),
        ru: localeToPayload(values.ru),
      }),
    onSuccess: () => {
      toast.success('О центре сохранено')
      void queryClient.invalidateQueries({ queryKey: ['about'] })
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        form.setError('root', {
          message: error.messages[0] ?? 'Не удалось сохранить страницу',
        })
      }
    },
  })

  // Ошибка может сидеть на невидимой вкладке — при сабмите переводим на неё
  const onInvalid = (errors: FieldErrors<AboutFormValues>) => {
    const broken = LOCALES.find((locale) => errors[locale] !== undefined)
    if (broken) setActiveLocale(broken)
  }

  const upload = useMutation({
    mutationFn: ({ kind, file }: { kind: AboutImageKind; file: File }) =>
      uploadAboutImage(kind, file),
    onSuccess: (_data, { kind }) => {
      toast.success(kind === 'hero' ? 'Hero-изображение загружено' : 'Изображение награды загружено')
      void queryClient.invalidateQueries({ queryKey: ['about'] })
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        toast.error(error.messages[0] ?? 'Не удалось загрузить изображение')
      }
    },
  })

  const removeImage = useMutation({
    mutationFn: (kind: AboutImageKind) => deleteAboutImage(kind),
    onSuccess: () => {
      toast.success('Изображение убрано')
      setImageDeleting(null)
      void queryClient.invalidateQueries({ queryKey: ['about'] })
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        toast.error(error.messages[0] ?? 'Не удалось убрать изображение')
      }
      setImageDeleting(null)
    },
  })

  const pickImage = (kind: AboutImageKind) => {
    const input = kind === 'hero' ? heroInputRef.current : awardInputRef.current
    input?.click()
  }

  if (about.isError) {
    return (
      <div className="space-y-6">
        <PageHeader title="О центре" />
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertTitle>Не удалось загрузить страницу</AlertTitle>
          <AlertDescription>
            {about.error instanceof ApiError
              ? about.error.messages[0]
              : 'Проверьте соединение с API'}
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const data = about.data

  return (
    <div className="space-y-6">
      <PageHeader
        title="О центре"
        description="Контент страницы «О центре» сайта — hy / en / ru"
      />

      {!data && <Skeleton className="h-96 w-full" />}

      {data && (
        <form
          onSubmit={form.handleSubmit((values) => save.mutate(values), onInvalid)}
          className="space-y-8"
        >
          {/* Изображения — общие для всех локалей */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_280px]">
            <ImageBlock
              title="Hero-изображение"
              url={data.heroImageUrl ?? null}
              alt={data.hy?.title ?? ''}
              aspect="aspect-[16/9]"
              pending={upload.isPending}
              onPick={() => pickImage('hero')}
              onRemove={() => setImageDeleting('hero')}
            />
            <ImageBlock
              title="Изображение награды"
              url={data.awardImageUrl ?? null}
              alt={data.hy?.awardImageLabel ?? ''}
              aspect="aspect-[3/4]"
              contain
              pending={upload.isPending}
              onPick={() => pickImage('award')}
              onRemove={() => setImageDeleting('award')}
            />
          </div>

          {/* Контент: локали в табах — оператор сканит одну */}
          <Tabs
            value={activeLocale}
            onValueChange={(v) => setActiveLocale(v as Locale)}
          >
            <TabsList>
              <TabsTrigger value="hy">HY</TabsTrigger>
              <TabsTrigger value="en">EN</TabsTrigger>
              <TabsTrigger value="ru">RU</TabsTrigger>
            </TabsList>
            {LOCALES.map((locale) => (
              <LocaleTabFields key={locale} locale={locale} form={form} />
            ))}
          </Tabs>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={save.isPending}>
              Сохранить изменения
            </Button>
            {form.formState.errors.root && (
              <p className="text-sm text-destructive">
                {form.formState.errors.root.message}
              </p>
            )}
            <span className="ml-auto text-xs text-muted-foreground">
              Обновлено:{' '}
              <span className="font-mono tabular-nums">
                {data.updatedAt ? formatDate(data.updatedAt) : '—'}
              </span>
            </span>
          </div>
        </form>
      )}

      {/* Скрытые file-инпуты: hero и награда */}
      <input
        ref={heroInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) upload.mutate({ kind: 'hero', file })
          e.target.value = ''
        }}
      />
      <input
        ref={awardInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) upload.mutate({ kind: 'award', file })
          e.target.value = ''
        }}
      />

      <AlertDialog
        open={imageDeleting !== null}
        onOpenChange={(open) => {
          if (!open) setImageDeleting(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {imageDeleting === 'hero'
                ? 'Убрать hero-изображение?'
                : 'Убрать изображение награды?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Файл перестанет отображаться на странице «О центре». Его можно
              будет загрузить заново.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault()
                if (imageDeleting) removeImage.mutate(imageDeleting)
              }}
              disabled={removeImage.isPending}
            >
              Убрать
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
