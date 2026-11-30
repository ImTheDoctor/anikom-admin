import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Loader2, LogIn } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { useMe, useOtpRequest, useOtpVerify } from '@/features/auth'
import { ApiError } from '@/lib/api'
import {
  emailSchema,
  otpCodeSchema,
} from '@/lib/api/admin'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from '@/components/ui/field'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp'
import { Input } from '@/components/ui/input'

const RESEND_FALLBACK_SECONDS = 60 // resend-cooldown бэкенда

const LOGIN_STATE_KEY = 'anicom.login'

// Шаг визарда переживает F5 (sessionStorage): перезагрузка на шаге кода
// не должна заставлять перезапрашивать код — бэкенд аннулирует старый
function readSavedLoginState(): { step: 'email' | 'code'; email: string } {
  try {
    const raw = sessionStorage.getItem(LOGIN_STATE_KEY)
    if (!raw) return { step: 'email', email: '' }
    const parsed = JSON.parse(raw) as { step?: string; email?: string }
    if (parsed.step === 'code' && parsed.email) {
      return { step: 'code', email: parsed.email }
    }
    return { step: 'email', email: '' }
  } catch {
    return { step: 'email', email: '' }
  }
}

const emailFormSchema = z.object({ email: emailSchema })

export function LoginPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: me } = useMe()

  const saved = readSavedLoginState()
  const [step, setStep] = useState<'email' | 'code'>(saved.step)
  const [email, setEmail] = useState(saved.email)
  const [code, setCode] = useState('')
  const [resendIn, setResendIn] = useState(0)
  const [verifyLock, setVerifyLock] = useState(0)
  const [verifyError, setVerifyError] = useState<string | null>(null)

  const otpRequest = useOtpRequest()
  const otpVerify = useOtpVerify()

  const emailForm = useForm<z.infer<typeof emailFormSchema>>({
    resolver: zodResolver(emailFormSchema),
    defaultValues: { email: saved.step === 'email' ? saved.email : '' },
  })

  const goToStep = (next: 'email' | 'code', nextEmail: string) => {
    setStep(next)
    if (nextEmail) setEmail(nextEmail)
    if (next === 'code') {
      sessionStorage.setItem(LOGIN_STATE_KEY, JSON.stringify({ step: 'code', email: nextEmail }))
    } else {
      sessionStorage.removeItem(LOGIN_STATE_KEY)
    }
  }

  // Обратные отсчёты (Retry-After / cooldown)
  useEffect(() => {
    if (resendIn <= 0 && verifyLock <= 0) return
    const timer = setInterval(() => {
      setResendIn((v) => Math.max(0, v - 1))
      setVerifyLock((v) => Math.max(0, v - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [resendIn, verifyLock])

  // Уже вошли — в панель (после всех хуков: порядок вызовов стабильный)
  if (me) {
    return <Navigate to="/" replace />
  }

  const requestCode = (value: string) => {
    setVerifyError(null)
    otpRequest.mutate(value, {
      onSuccess: () => {
        // 202 — нейтральный ответ: UI не сообщает, существует ли аккаунт
        goToStep('code', value)
        setResendIn(RESEND_FALLBACK_SECONDS)
        setCode('')
      },
      onError: (error) => {
        if (!(error instanceof ApiError)) {
          emailForm.setError('email', {
            message: 'Не удалось отправить код',
          })
          return
        }
        if (error.status === 429) {
          setResendIn(error.retryAfter ?? RESEND_FALLBACK_SECONDS)
          toast.error(
            `Слишком много запросов. Повтор через ${error.retryAfter ?? RESEND_FALLBACK_SECONDS} с`,
          )
          return
        }
        if (error.status === 503) return // глобальный баннер
        emailForm.setError('email', {
          message: error.messages[0] ?? 'Не удалось отправить код',
        })
      },
    })
  }

  const verifyCode = () => {
    const parsed = otpCodeSchema.safeParse(code)
    if (!parsed.success) {
      setVerifyError(parsed.error.issues[0]?.message ?? null)
      return
    }
    setVerifyError(null)
    otpVerify.mutate(
      { email, code: parsed.data },
      {
        onSuccess: async () => {
          sessionStorage.removeItem(LOGIN_STATE_KEY)
          await queryClient.invalidateQueries({ queryKey: ['me'] })
          toast.success('Вход выполнен')
          navigate('/', { replace: true })
        },
        onError: (error) => {
          if (error instanceof ApiError) {
            if (error.status === 429) {
              setVerifyLock(error.retryAfter ?? RESEND_FALLBACK_SECONDS)
              setVerifyError(
                `Попытки исчерпаны. Новый код можно запросить через ${error.retryAfter ?? RESEND_FALLBACK_SECONDS} с`,
              )
              return
            }
            if (error.status === 503) return // глобальный баннер
            // 400 — нейтральная ошибка: неверный код, истёкший код или нет такого админа
            setVerifyError('Неверный или истёкший код')
            setCode('')
            return
          }
          setVerifyError('Не удалось выполнить вход')
        },
      },
    )
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
      {/* Документ-панель: бумага, hairline-граница, без теней (The Flat-By-Default Rule) */}
      <div className="w-full max-w-sm rounded-lg border bg-background p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          {/* Герб — только на светлой плашке (The Plaque Rule) */}
          <div className="flex size-12 items-center justify-center rounded-md border bg-background">
            <img src="/logo.png" alt="Герб Anicom" className="size-8 object-contain" />
          </div>
          <div>
            <div className="text-base font-semibold tracking-[0.2em] text-foreground">
              ANICOM
            </div>
            <div className="text-xs text-muted-foreground">
              админ-панель центра
            </div>
          </div>
        </div>

        <div className="my-6 border-t" />

        {step === 'email' ? (
          <form
            onSubmit={emailForm.handleSubmit(({ email: value }) =>
              requestCode(value),
            )}
          >
            <FieldSet>
              <FieldGroup>
                <Field data-invalid={!!emailForm.formState.errors.email}>
                  <FieldLabel htmlFor="email">Служебный email</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@anikom.dev"
                    autoComplete="email"
                    aria-invalid={!!emailForm.formState.errors.email}
                    {...emailForm.register('email')}
                  />
                  {emailForm.formState.errors.email && (
                    <FieldError>
                      {emailForm.formState.errors.email.message}
                    </FieldError>
                  )}
                </Field>

                <Field orientation="horizontal">
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={otpRequest.isPending || resendIn > 0}
                  >
                    {otpRequest.isPending ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <LogIn />
                    )}
                    {resendIn > 0
                      ? `Повтор через ${resendIn} с`
                      : 'Отправить код'}
                  </Button>
                </Field>
              </FieldGroup>
            </FieldSet>
          </form>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              verifyCode()
            }}
          >
            <FieldSet>
              <FieldGroup>
                <Field data-invalid={!!verifyError}>
                  <FieldLabel
                    htmlFor="code"
                    className="w-full justify-center"
                  >
                    Код из письма · {email}
                  </FieldLabel>
                  <div className="flex justify-center">
                    <InputOTP
                      id="code"
                      maxLength={6}
                      value={code}
                      onChange={(v) => {
                        setCode(v)
                        setVerifyError(null)
                      }}
                      disabled={otpVerify.isPending || verifyLock > 0}
                    >
                      <InputOTPGroup className="[&_input]:font-mono [&_slot]:tabular-nums">
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  {verifyError && (
                    <FieldError className="justify-center">
                      {verifyError}
                    </FieldError>
                  )}
                </Field>

                <Field orientation="horizontal">
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={
                      otpVerify.isPending ||
                      verifyLock > 0 ||
                      code.length !== 6
                    }
                  >
                    {otpVerify.isPending ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <LogIn />
                    )}
                    {verifyLock > 0 ? `Повтор через ${verifyLock} с` : 'Войти'}
                  </Button>
                </Field>

                <div className="flex items-center justify-between text-sm">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      goToStep('email', '')
                      setVerifyError(null)
                      setCode('')
                    }}
                  >
                    <ArrowLeft className="size-3.5" />
                    Изменить email
                  </button>
                  <button
                    type="button"
                    className="font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline disabled:hover:no-underline"
                    disabled={resendIn > 0 || otpRequest.isPending}
                    onClick={() => requestCode(email)}
                  >
                    {resendIn > 0
                      ? `Новый код через ${resendIn} с`
                      : 'Отправить код повторно'}
                  </button>
                </div>
              </FieldGroup>
            </FieldSet>
          </form>
        )}
      </div>
    </div>
  )
}
