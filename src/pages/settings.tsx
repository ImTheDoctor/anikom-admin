import { useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'

export function SettingsPage() {
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [maintenanceMode, setMaintenanceMode] = useState(false)
  const [autoModeration, setAutoModeration] = useState(false)

  const handleSave = () => {
    // TODO: отправка на бэкенд через src/lib/api.ts
    toast.success('Настройки сохранены (заглушка)')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Настройки"
        description="Параметры работы админ-панели"
      />

      <Card>
        <CardHeader>
          <CardTitle>Общие</CardTitle>
          <CardDescription>Базовое поведение панели</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field orientation="horizontal">
            <div className="space-y-0.5">
              <FieldLabel htmlFor="email-notifications">
                Email-уведомления
              </FieldLabel>
              <FieldDescription>
                Присылать важные события на почту администратора
              </FieldDescription>
            </div>
            <Switch
              id="email-notifications"
              checked={emailNotifications}
              onCheckedChange={setEmailNotifications}
            />
          </Field>
          <Separator />
          <Field orientation="horizontal">
            <div className="space-y-0.5">
              <FieldLabel htmlFor="auto-moderation">
                Автомодерация контента
              </FieldLabel>
              <FieldDescription>
                Скрывать подозрительный контент без ручной проверки
              </FieldDescription>
            </div>
            <Switch
              id="auto-moderation"
              checked={autoModeration}
              onCheckedChange={setAutoModeration}
            />
          </Field>
          <Separator />
          <Field orientation="horizontal">
            <div className="space-y-0.5">
              <FieldLabel htmlFor="maintenance">Режим обслуживания</FieldLabel>
              <FieldDescription>
                Показывать заглушку всем, кроме администраторов
              </FieldDescription>
            </div>
            <Switch
              id="maintenance"
              checked={maintenanceMode}
              onCheckedChange={setMaintenanceMode}
            />
          </Field>
        </CardContent>
        <CardFooter className="justify-end">
          <Button onClick={handleSave}>Сохранить</Button>
        </CardFooter>
      </Card>
    </div>
  )
}
