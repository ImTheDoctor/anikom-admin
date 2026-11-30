import { useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ExternalLink,
  ImageOff,
  MoreHorizontal,
  Plus,
  TriangleAlert,
  Upload,
  UserRoundPen,
} from 'lucide-react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { PageHeader } from '@/components/layout/page-header'
import { Stamp } from '@/components/stamp'
import { ApiError } from '@/lib/api'
import {
  DIRECTION_LABEL,
  LOCALES,
  createExpertCertificate,
  deleteExpertCertificate,
  deleteExpertProfile,
  fetchExpertProfile,
  updateExpertCertificate,
  uploadCertificateScan,
  uploadExpertPortrait,
  type ExpertCertificate,
  type ExpertProfile,
  type LocalizedText,
} from '@/lib/api/admin'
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
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ConfirmDeleteDialog,
  ExpertProfileFormDialog,
} from '@/pages/expert-profile-form'

// Локальное имя типа не конфликтует с реестровым
type CertTarget = ExpertCertificate

type Locale = (typeof LOCALES)[number]

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ru-RU')
}

// ── Форма сертификата: title обязателен; issuer/imageLabel — все три
// локали или ни одной (пусто = очистить, бэкенд принимает null) ───────────

const localizedTextSchema = z.object({
  hy: z.string().min(1, 'Укажите текст на армянском'),
  en: z.string().min(1, 'Укажите текст на английском'),
  ru: z.string().min(1, 'Укажите текст на русском'),
})

const optionalLocalizedTextSchema = z
  .object({
    hy: z.string(),
    en: z.string(),
    ru: z.string(),
  })
  .refine(
    (v) =>
      [v.hy, v.en, v.ru].every((l) => l.trim().length > 0) ||
      [v.hy, v.en, v.ru].every((l) => l.trim().length === 0),
    'Заполните все три локали или оставьте все пустыми',
  )

const certificateFormSchema = z.object({
  title: localizedTextSchema,
  issuer: optionalLocalizedTextSchema,
  imageLabel: optionalLocalizedTextSchema,
  year: z.string().regex(/^(\d{4})?$/, 'Год — ровно 4 цифры или пусто'),
  number: z.string().max(100, 'Не длиннее 100 символов'),
})

type CertificateFormValues = z.infer<typeof certificateFormSchema>

function optionalToText(
  value: CertificateFormValues['issuer'],
): LocalizedText | null {
  if (value.hy.trim() === '' && value.en.trim() === '' && value.ru.trim() === '') {
    return null
  }
  return { hy: value.hy.trim(), en: value.en.trim(), ru: value.ru.trim() }
}

function certToFormValues(cert: CertTarget): CertificateFormValues {
  return {
    title: cert.title,
    issuer: cert.issuer ?? { hy: '', en: '', ru: '' },
    imageLabel: cert.imageLabel ?? { hy: '', en: '', ru: '' },
    year: cert.year ?? '',
    number: cert.number ?? '',
  }
}

const EMPTY_CERT_VALUES: CertificateFormValues = {
  title: { hy: '', en: '', ru: '' },
  issuer: { hy: '', en: '', ru: '' },
  imageLabel: { hy: '', en: '', ru: '' },
  year: '',
  number: '',
}

function CertLocaleFields({
  locale,
  form,
}: {
  locale: Locale
  form: ReturnType<typeof useForm<CertificateFormValues>>
}) {
  const errors = form.formState.errors
  // RHF: shouldUnregister=false по умолчанию — значения невидимых вкладок
  // остаются в форме и попадают в сабмит
  return (
    <TabsContent value={locale} className="space-y-4">
      <Field data-invalid={!!errors.title?.[locale]}>
        <FieldLabel htmlFor={`cert-title-${locale}`}>Титул</FieldLabel>
        <Input id={`cert-title-${locale}`} {...form.register(`title.${locale}`)} />
        {errors.title?.[locale]?.message && (
          <FieldError>{errors.title[locale]?.message}</FieldError>
        )}
      </Field>
      <Field data-invalid={!!errors.issuer?.message}>
        <FieldLabel htmlFor={`cert-issuer-${locale}`}>Кем выдан</FieldLabel>
        <Input
          id={`cert-issuer-${locale}`}
          {...form.register(`issuer.${locale}`)}
        />
        {errors.issuer?.message && (
          <FieldError>{errors.issuer.message}</FieldError>
        )}
      </Field>
      <Field data-invalid={!!errors.imageLabel?.message}>
        <FieldLabel htmlFor={`cert-image-label-${locale}`}>
          Подпись изображения (alt)
        </FieldLabel>
        <Input
          id={`cert-image-label-${locale}`}
          {...form.register(`imageLabel.${locale}`)}
        />
        {errors.imageLabel?.message && (
          <FieldError>{errors.imageLabel.message}</FieldError>
        )}
      </Field>
    </TabsContent>
  )
}

export function ExpertProfilePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [editOpen, setEditOpen] = useState(false)
  const [certEditing, setCertEditing] = useState<CertTarget | null>(null)
  const [certCreating, setCertCreating] = useState(false)
  const [certDeleting, setCertDeleting] = useState<CertTarget | null>(null)
  const [profileDeleting, setProfileDeleting] = useState(false)

  const portraitInputRef = useRef<HTMLInputElement>(null)
  const scanInputRef = useRef<HTMLInputElement>(null)
  const scanTargetRef = useRef<string | null>(null)

  const profile = useQuery({
    queryKey: ['expert-profile', id],
    queryFn: () => fetchExpertProfile(id!),
    enabled: id !== undefined,
  })

  const applyProfile = () => {
    void queryClient.invalidateQueries({ queryKey: ['expert-profile', id] })
    void queryClient.invalidateQueries({ queryKey: ['expert-profiles'] })
  }

  const removeProfile = useMutation({
    mutationFn: deleteExpertProfile,
    onSuccess: () => {
      toast.success('Профиль удалён')
      void queryClient.invalidateQueries({ queryKey: ['expert-profiles'] })
      navigate('/experts')
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        toast.error(error.messages[0] ?? 'Не удалось удалить профиль')
      }
      setProfileDeleting(false)
    },
  })

  const uploadPortrait = useMutation({
    mutationFn: (file: File) => uploadExpertPortrait(id!, file),
    onSuccess: ({ portraitUrl }) => {
      toast.success('Портрет загружен')
      queryClient.setQueryData<ExpertProfile>(['expert-profile', id], (prev) =>
        prev ? { ...prev, portraitUrl } : prev,
      )
      void queryClient.invalidateQueries({ queryKey: ['expert-profiles'] })
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        toast.error(error.messages[0] ?? 'Не удалось загрузить портрет')
      }
    },
  })

  const uploadScan = useMutation({
    mutationFn: ({ certId, file }: { certId: string; file: File }) =>
      uploadCertificateScan(id!, certId, file),
    onSuccess: ({ scanUrl }, { certId }) => {
      toast.success('Скан загружен')
      queryClient.setQueryData<ExpertProfile>(['expert-profile', id], (prev) =>
        prev
          ? {
              ...prev,
              certificates: prev.certificates.map((c) =>
                c.id === certId ? { ...c, scanUrl } : c,
              ),
            }
          : prev,
      )
      void queryClient.invalidateQueries({ queryKey: ['expert-profiles'] })
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        toast.error(error.messages[0] ?? 'Не удалось загрузить скан')
      }
    },
  })

  const removeCert = useMutation({
    mutationFn: (certId: string) => deleteExpertCertificate(id!, certId),
    onSuccess: () => {
      toast.success('Сертификат удалён')
      setCertDeleting(null)
      void queryClient.invalidateQueries({ queryKey: ['expert-profile', id] })
      void queryClient.invalidateQueries({ queryKey: ['expert-profiles'] })
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        toast.error(error.messages[0] ?? 'Не удалось удалить сертификат')
      }
    },
  })

  if (profile.isError) {
    return (
      <div className="space-y-6">
        <PageHeader title="Эксперты" />
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertTitle>Не удалось загрузить профиль</AlertTitle>
          <AlertDescription>
            {profile.error instanceof ApiError
              ? profile.error.messages[0]
              : 'Проверьте соединение с API'}{' '}
            — <Link to="/experts" className="underline">вернуться в реестр</Link>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  const data = profile.data

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" asChild aria-label="Назад в реестр">
          <Link to="/experts">
            <ArrowLeft />
          </Link>
        </Button>
        <PageHeader
          title={data ? data.name.ru : 'Эксперт'}
          description={
            data
              ? `${data.name.hy} · ${data.role.ru}`
              : 'Загрузка профиля…'
          }
        />
      </div>

      {!data && (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
            {/* Портрет */}
            <div className="space-y-2">
              <div className="relative aspect-[3/4] overflow-hidden rounded-md border bg-muted">
                {data.portraitUrl ? (
                  <img
                    src={data.portraitUrl}
                    alt={data.imageLabel.ru}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
                    <ImageOff className="size-6" />
                    <span className="text-xs">Портрет не загружен</span>
                  </div>
                )}
                {uploadPortrait.isPending && (
                  <div className="absolute inset-0 grid place-items-center bg-background/70 text-sm">
                    Загрузка…
                  </div>
                )}
              </div>
              <input
                ref={portraitInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) uploadPortrait.mutate(file)
                  e.target.value = ''
                }}
              />
              <Button
                variant="outline"
                className="w-full"
                onClick={() => portraitInputRef.current?.click()}
                disabled={uploadPortrait.isPending}
              >
                <Upload />
                {data.portraitUrl ? 'Заменить портрет' : 'Загрузить портрет'}
              </Button>
            </div>

            {/* Карточка фактов */}
            <div className="space-y-4">
              <div className="rounded-md border">
                <dl className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  <div className="space-y-1 p-4">
                    <dt className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                      Slug
                    </dt>
                    <dd className="font-mono text-sm">{data.slug}</dd>
                  </div>
                  <div className="space-y-1 p-4">
                    <dt className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                      Порядок сортировки
                    </dt>
                    <dd className="font-mono text-sm tabular-nums">
                      {data.sortOrder}
                    </dd>
                  </div>
                  <div className="space-y-1 p-4">
                    <dt className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                      Обновлён
                    </dt>
                    <dd className="font-mono text-sm tabular-nums text-muted-foreground">
                      {formatDate(data.updatedAt)}
                    </dd>
                  </div>
                  <div className="space-y-1 p-4">
                    <dt className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                      Сертификаты
                    </dt>
                    <dd className="font-mono text-sm tabular-nums">
                      {data.certificates.length}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                  Направления
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {data.directions.map((d) => (
                    <Stamp key={d} variant="neutral">
                      {DIRECTION_LABEL[d]}
                    </Stamp>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setEditOpen(true)}>
                  <UserRoundPen />
                  Изменить профиль
                </Button>
                <Button variant="outline" onClick={() => setProfileDeleting(true)}>
                  Удалить профиль
                </Button>
              </div>
            </div>
          </div>

          {/* Биография: локали в табах — оператор сканит одну */}
          <section className="space-y-3">
            <h2 className="text-sm font-medium">Биография</h2>
            <Tabs defaultValue="hy">
              <TabsList>
                <TabsTrigger value="hy">HY</TabsTrigger>
                <TabsTrigger value="en">EN</TabsTrigger>
                <TabsTrigger value="ru">RU</TabsTrigger>
              </TabsList>
              {(
                [
                  ['hy', data.bio.hy],
                  ['en', data.bio.en],
                  ['ru', data.bio.ru],
                ] as const
              ).map(([locale, paragraphs]) => (
                <TabsContent
                  key={locale}
                  value={locale}
                  className="max-w-[75ch] space-y-3 text-sm leading-relaxed"
                >
                  {paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </TabsContent>
              ))}
            </Tabs>
          </section>

          {/* Сертификаты */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium">Сертификаты</h2>
              <Button variant="outline" onClick={() => setCertCreating(true)}>
                <Plus />
                Добавить сертификат
              </Button>
            </div>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Сертификат</TableHead>
                    <TableHead>Кем выдан</TableHead>
                    <TableHead>Скан</TableHead>
                    <TableHead className="w-1" aria-label="Действия" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.certificates.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="h-20 text-center text-muted-foreground"
                      >
                        Сертификатов нет — добавьте первый
                      </TableCell>
                    </TableRow>
                  )}
                  {data.certificates.map((cert) => (
                    <TableRow key={cert.id}>
                      <TableCell>
                        <span className="flex flex-col gap-0.5">
                          <span className="font-medium">{cert.title.ru}</span>
                          <span className="text-xs text-muted-foreground">
                            {cert.year && (
                              <span className="font-mono tabular-nums">
                                {cert.year}
                              </span>
                            )}
                            {cert.year && cert.number && ' · '}
                            {cert.number && (
                              <span className="font-mono">{cert.number}</span>
                            )}
                          </span>
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {cert.issuer ? cert.issuer.ru : '—'}
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <Stamp variant={cert.scanUrl ? 'info' : 'neutral'}>
                            {cert.scanUrl ? 'Скан есть' : 'Нет скана'}
                          </Stamp>
                          {cert.scanUrl && (
                            <a
                              href={cert.scanUrl}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Открыть скан в новой вкладке"
                              className="text-muted-foreground hover:text-foreground"
                            >
                              <ExternalLink className="size-4" />
                            </a>
                          )}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Действия с сертификатом ${cert.title.ru}`}
                              >
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem onClick={() => setCertEditing(cert)}>
                                <UserRoundPen />
                                Изменить
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  scanTargetRef.current = cert.id
                                  scanInputRef.current?.click()
                                }}
                              >
                                <Upload />
                                {cert.scanUrl ? 'Заменить скан' : 'Загрузить скан'}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setCertDeleting(cert)}
                              >
                                Удалить
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
        </>
      )}

      {/* Скрытые file-инпуты: портрет и сканы сертификатов */}
      <input
        ref={scanInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          const certId = scanTargetRef.current
          if (file && certId) uploadScan.mutate({ certId, file })
          e.target.value = ''
        }}
      />

      {data && (
        <>
          <ExpertProfileFormDialog
            open={editOpen}
            profile={data}
            onOpenChange={setEditOpen}
            onSaved={() => {
              setEditOpen(false)
              applyProfile()
            }}
          />

          <CertificateDialog
            open={certCreating || certEditing !== null}
            profileId={data.id}
            cert={certEditing}
            onOpenChange={(open) => {
              if (!open) {
                setCertCreating(false)
                setCertEditing(null)
              }
            }}
            onSaved={() => {
              setCertCreating(false)
              setCertEditing(null)
              applyProfile()
            }}
          />

          <ConfirmDeleteDialog
            profile={profileDeleting ? { slug: data.slug, name: data.name } : null}
            onOpenChange={setProfileDeleting}
            onConfirmed={() => removeProfile.mutate(data.id)}
            pending={removeProfile.isPending}
          />

          <AlertDialog
            open={certDeleting !== null}
            onOpenChange={(open) => {
              if (!open) setCertDeleting(null)
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Удалить сертификат «{certDeleting?.title.ru}»?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Сертификат и его скан удаляются безвозвратно.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Отмена</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-white hover:bg-destructive/90"
                  onClick={(event) => {
                    event.preventDefault()
                    if (certDeleting) removeCert.mutate(certDeleting.id)
                  }}
                  disabled={removeCert.isPending}
                >
                  Удалить
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  )
}

// ── Диалог сертификата: создание (201 → {id}) и правка (PATCH → профиль) ─

function CertificateDialog({
  open,
  profileId,
  cert,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  profileId: string
  cert: CertTarget | null
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const form = useForm<CertificateFormValues>({
    resolver: zodResolver(certificateFormSchema),
    defaultValues: cert ? certToFormValues(cert) : EMPTY_CERT_VALUES,
  })

  const [activeLocale, setActiveLocale] = useState<Locale>('hy')

  // Сброс при каждом открытии и ре-синхронизация при смене строки
  const [lastCertId, setLastCertId] = useState<string | null>(null)
  if (open && (cert?.id ?? null) !== lastCertId) {
    setLastCertId(cert?.id ?? null)
    form.reset(cert ? certToFormValues(cert) : EMPTY_CERT_VALUES)
    setActiveLocale('hy')
  }

  const handleOpenChange = (next: boolean) => {
    if (next) {
      form.reset(cert ? certToFormValues(cert) : EMPTY_CERT_VALUES)
      setActiveLocale('hy')
    }
    onOpenChange(next)
  }

  // Титул обязателен на каждой локали — ошибка может сидеть
  // на невидимой вкладке, при сабмите переводим на неё
  const onInvalid = (errors: FieldErrors<CertificateFormValues>) => {
    const broken = LOCALES.find((locale) => errors.title?.[locale])
    if (broken) setActiveLocale(broken)
  }

  const mutation = useMutation({
    mutationFn: async (values: CertificateFormValues) => {
      const issuer = optionalToText(values.issuer)
      if (cert) {
        return updateExpertCertificate(profileId, cert.id, {
          title: values.title,
          issuer,
          imageLabel: optionalToText(values.imageLabel),
          year: values.year.trim() === '' ? null : values.year,
          number: values.number.trim() === '' ? null : values.number,
        })
      }
      // imageLabel в CreateCertificateDto нет — создаём, затем докатываем PATCH
      const created = await createExpertCertificate(profileId, {
        title: values.title,
        ...(issuer ? { issuer } : {}),
        ...(values.year.trim() !== '' ? { year: values.year } : {}),
        ...(values.number.trim() !== '' ? { number: values.number } : {}),
      })
      const imageLabel = optionalToText(values.imageLabel)
      if (imageLabel) {
        await updateExpertCertificate(profileId, created.id, { imageLabel })
      }
      return created
    },
    onSuccess: () => {
      toast.success(cert ? 'Сертификат сохранён' : 'Сертификат добавлен')
      onSaved()
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        form.setError('root', {
          message: error.messages[0] ?? 'Не удалось сохранить сертификат',
        })
      }
    },
  })

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {cert ? 'Изменить сертификат' : 'Новый сертификат'}
          </DialogTitle>
          <DialogDescription>
            Обязателен только титул. Год — ровно 4 цифры. «Кем выдан» и
            подпись: все три локали или все пустыми — пусто очищает поле.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={form.handleSubmit(
            (values) => mutation.mutate(values),
            onInvalid,
          )}
          className="space-y-4"
        >
          <FieldGroup>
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
                <CertLocaleFields key={locale} locale={locale} form={form} />
              ))}
            </Tabs>

            <div className="grid grid-cols-2 gap-4">
              <Field data-invalid={!!form.formState.errors.year}>
                <FieldLabel htmlFor="cert-year">Год</FieldLabel>
                <Input
                  id="cert-year"
                  inputMode="numeric"
                  className="font-mono"
                  placeholder="2005"
                  {...form.register('year')}
                />
                {form.formState.errors.year && (
                  <FieldError>{form.formState.errors.year.message}</FieldError>
                )}
              </Field>
              <Field data-invalid={!!form.formState.errors.number}>
                <FieldLabel htmlFor="cert-number">Номер</FieldLabel>
                <Input
                  id="cert-number"
                  className="font-mono"
                  placeholder="№ 0265"
                  {...form.register('number')}
                />
                {form.formState.errors.number && (
                  <FieldError>{form.formState.errors.number.message}</FieldError>
                )}
              </Field>
            </div>
          </FieldGroup>

          {form.formState.errors.root && (
            <p className="text-sm text-destructive">
              {form.formState.errors.root.message}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Отмена
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {cert ? 'Сохранить' : 'Добавить'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

