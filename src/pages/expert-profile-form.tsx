import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm, type FieldErrors } from 'react-hook-form'
import { toast } from 'sonner'
import { ApiError } from '@/lib/api'
import {
  DIRECTION_LABEL,
  EXPERT_DIRECTIONS,
  LOCALES,
  createExpertProfile,
  profileFormSchema,
  profileToFormValues,
  updateExpertProfile,
  type ExpertProfile,
  type ProfileFormValues,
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
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

// locale → имя поля биографии в форме (у bio имена bioHy/bioEn/bioRu)
const BIO_FIELD = { hy: 'bioHy', en: 'bioEn', ru: 'bioRu' } as const

type Locale = (typeof LOCALES)[number]

const EMPTY_VALUES: ProfileFormValues = {
  slug: '',
  sortOrder: '0',
  name: { hy: '', en: '', ru: '' },
  role: { hy: '', en: '', ru: '' },
  imageLabel: { hy: '', en: '', ru: '' },
  bioHy: '',
  bioEn: '',
  bioRu: '',
  directions: [],
}

function toParagraphs(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

function LocaleTabFields({
  locale,
  form,
}: {
  locale: Locale
  form: ReturnType<typeof useForm<ProfileFormValues>>
}) {
  const errors = form.formState.errors
  // RHF: shouldUnregister=false по умолчанию — значения невидимых вкладок
  // остаются в форме и попадают в сабмит
  return (
    <TabsContent value={locale} className="space-y-4">
      <Field data-invalid={!!errors.name?.[locale]}>
        <FieldLabel htmlFor={`name-${locale}`}>Имя</FieldLabel>
        <Input id={`name-${locale}`} {...form.register(`name.${locale}`)} />
        {errors.name?.[locale]?.message && (
          <FieldError>{errors.name[locale]?.message}</FieldError>
        )}
      </Field>
      <Field data-invalid={!!errors.role?.[locale]}>
        <FieldLabel htmlFor={`role-${locale}`}>Должность</FieldLabel>
        <Input id={`role-${locale}`} {...form.register(`role.${locale}`)} />
        {errors.role?.[locale]?.message && (
          <FieldError>{errors.role[locale]?.message}</FieldError>
        )}
      </Field>
      <Field data-invalid={!!errors.imageLabel?.[locale]}>
        <FieldLabel htmlFor={`image-label-${locale}`}>
          Подпись портрета (alt)
        </FieldLabel>
        <Input
          id={`image-label-${locale}`}
          {...form.register(`imageLabel.${locale}`)}
        />
        {errors.imageLabel?.[locale]?.message && (
          <FieldError>{errors.imageLabel[locale]?.message}</FieldError>
        )}
      </Field>
      <Field data-invalid={!!errors[BIO_FIELD[locale]]}>
        <FieldLabel htmlFor={`bio-${locale}`}>
          Биография — строка = абзац
        </FieldLabel>
        <Textarea
          id={`bio-${locale}`}
          rows={6}
          {...form.register(BIO_FIELD[locale])}
        />
        {errors[BIO_FIELD[locale]]?.message && (
          <FieldError>{errors[BIO_FIELD[locale]]?.message}</FieldError>
        )}
      </Field>
    </TabsContent>
  )
}

export function ExpertProfileFormDialog({
  open,
  profile,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  // null — создание, иначе правка существующего
  profile: ExpertProfile | null
  onOpenChange: (open: boolean) => void
  onSaved: (id: string) => void
}) {
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: profile ? profileToFormValues(profile) : EMPTY_VALUES,
  })

  const [activeLocale, setActiveLocale] = useState<Locale>('hy')

  // Ошибка может сидеть на невидимой вкладке — при сабмите переводим на неё
  const onInvalid = (errors: FieldErrors<ProfileFormValues>) => {
    const broken = LOCALES.find(
      (locale) =>
        errors.name?.[locale] ||
        errors.role?.[locale] ||
        errors.imageLabel?.[locale] ||
        errors[BIO_FIELD[locale]],
    )
    if (broken) setActiveLocale(broken)
  }

  const handleOpenChange = (next: boolean) => {
    if (next) {
      form.reset(profile ? profileToFormValues(profile) : EMPTY_VALUES)
      setActiveLocale('hy')
    }
    onOpenChange(next)
  }

  const mutation = useMutation({
    mutationFn: (values: ProfileFormValues) => {
      const body = {
        slug: values.slug,
        sortOrder: Number(values.sortOrder),
        name: values.name,
        role: values.role,
        imageLabel: values.imageLabel,
        bio: {
          hy: toParagraphs(values.bioHy),
          en: toParagraphs(values.bioEn),
          ru: toParagraphs(values.bioRu),
        },
        directions: values.directions,
      }
      return profile
        ? updateExpertProfile(profile.id, body)
        : createExpertProfile(body)
    },
    onSuccess: (result) => {
      toast.success(
        profile
          ? 'Профиль сохранён'
          : `Профиль «${result.slug}» создан`,
      )
      onSaved(result.id)
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        const message = error.messages[0] ?? 'Не удалось сохранить профиль'
        if (message.toLowerCase().includes('slug')) {
          form.setError('slug', { message })
          return
        }
        form.setError('root', { message })
      }
    },
  })

  const directions = form.watch('directions')

  const toggleDirection = (value: (typeof EXPERT_DIRECTIONS)[number]) => {
    const next = directions.includes(value)
      ? directions.filter((d) => d !== value)
      : [...directions, value]
    form.setValue('directions', next, { shouldValidate: true })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{profile ? 'Изменить профиль' : 'Новый эксперт'}</DialogTitle>
          <DialogDescription>
            Контент ведётся в трёх локалях — hy, en, ru. Все три обязательны.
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
            <div className="grid grid-cols-2 gap-4">
              <Field data-invalid={!!form.formState.errors.slug}>
                <FieldLabel htmlFor="profile-slug">Slug</FieldLabel>
                <Input
                  id="profile-slug"
                  className="font-mono"
                  placeholder="araik-stepanyan"
                  {...form.register('slug')}
                />
                {form.formState.errors.slug && (
                  <FieldError>{form.formState.errors.slug.message}</FieldError>
                )}
              </Field>
              <Field data-invalid={!!form.formState.errors.sortOrder}>
                <FieldLabel htmlFor="profile-sort">Порядок сортировки</FieldLabel>
                <Input
                  id="profile-sort"
                  type="number"
                  className="font-mono"
                  {...form.register('sortOrder')}
                />
                {form.formState.errors.sortOrder && (
                  <FieldError>{form.formState.errors.sortOrder.message}</FieldError>
                )}
              </Field>
            </div>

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

            <Field data-invalid={!!form.formState.errors.directions}>
              <FieldLabel>Направления</FieldLabel>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {EXPERT_DIRECTIONS.map((direction) => (
                  <label
                    key={direction}
                    className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm has-data-[state=checked]:bg-accent"
                  >
                    <Checkbox
                      checked={directions.includes(direction)}
                      onCheckedChange={() => toggleDirection(direction)}
                    />
                    {DIRECTION_LABEL[direction]}
                  </label>
                ))}
              </div>
              {form.formState.errors.directions && (
                <FieldError>
                  {form.formState.errors.directions.message}
                </FieldError>
              )}
            </Field>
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
              {profile ? 'Сохранить' : 'Создать'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ── Удаление профиля: каскад уносит сертификаты и сканы — двойной шаг ────

export function ConfirmDeleteDialog({
  profile,
  onOpenChange,
  onConfirmed,
  pending,
}: {
  profile: { slug: string; name: { ru: string } } | null
  onOpenChange: (open: boolean) => void
  onConfirmed: () => void
  pending: boolean
}) {
  return (
    <AlertDialog open={profile !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Удалить профиль {profile?.name.ru}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Профиль удаляется безвозвратно — вместе со всеми его
            сертификатами и их сканами. Действие нельзя отменить.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Отмена</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={(event) => {
              event.preventDefault()
              onConfirmed()
            }}
            disabled={pending}
          >
            Удалить
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
