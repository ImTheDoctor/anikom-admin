# Anicom Admin

Админ-панель проекта Anicom.

## Стек

- **React 19 + Vite 8 + TypeScript 7**
- **UI**: shadcn/ui (radix, Nova) + Tailwind CSS v4, шрифты Geist + Geist Mono
- **Дизайн-система**: мир «Правовой протокол» — см. `DESIGN.md` (бренд-пара сайта: мове #A54686 + бордо #501C3F)
- **Данные**: TanStack Query v5 + Axios
- **Формы**: react-hook-form + zod
- **Роутинг**: React Router 7
- **Линт**: oxlint

## Запуск

```bash
npm install
cp .env.example .env   # при необходимости указать VITE_API_URL
npm run dev            # http://localhost:5173
```

## Скрипты

| Команда           | Что делает                  |
| ----------------- | --------------------------- |
| `npm run dev`     | Дев-сервер Vite             |
| `npm run build`   | Проверка типов + сборка     |
| `npm run lint`    | oxlint                      |
| `npm run preview` | Локальный просмотр сборки   |

## Структура

```
├── AGENTS.md            # правила для AI-агентов (скиллы, соглашения)
├── PRODUCT.md           # продуктовая правда (пользователи, контекст, принципы)
├── DESIGN.md            # мир «Правовой протокол»: токены + правила (формат impeccable)
├── .impeccable/         # сайдкар дизайн-системы + артефакты решений impeccable
├── src/
│   ├── components/
│   │   ├── layout/      # ProtectedLayout, AppSidebar, PageHeader
│   │   └── ui/          # shadcn/ui компоненты
│   ├── hooks/           # use-mobile и др.
│   ├── lib/
│   │   ├── api.ts       # axios (withCredentials) + ApiError + 401/429/503
│   │   ├── api/admin.ts # типы и запросы админ-API (OTP, админы, веб-пользователи)
│   │   └── utils.ts     # cn()
│   ├── pages/           # dashboard, admins, web-users, login (OTP), settings, 404
│   ├── index.css        # тема Tailwind v4 + CSS-переменные shadcn
│   ├── main.tsx         # провайдеры: QueryClient, Router, Toaster
│   └── router.tsx       # маршрутное дерево
```

## Аутентификация

Cookie-сессии (`admin_session`, HttpOnly) — токенов в JS нет. Цикл:
`/me` при старте (200 → сессия, 401 → гость) → OTP-вход
(`/admin/auth/otp/request` → `verify`) → роли из `/me`
(SUPER_ADMIN видит «Админы» и «Пользователи сайта»). Любой 401 → логин,
429 → таймер `Retry-After`, 503 → глобальный баннер.

## Соглашения

- Импорт алиаса: `@/...` → `src/...`
- Серверные данные — только через TanStack Query (`queryKey` от названия ресурса)
- Клиентский стейт — локальный `useState`; глобальный менеджер не добавлялся
- Ошибки API — `ApiError` из `src/lib/api.ts` (`messages: string[]`, `retryAfter`)
