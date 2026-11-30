import { createBrowserRouter, Navigate } from 'react-router-dom'
import {
  ProtectedLayout,
  RequireRole,
} from '@/components/layout/protected-layout'
import { AboutPage } from '@/pages/about'
import { AdminsPage } from '@/pages/admins'
import { AuditPage } from '@/pages/audit'
import { DashboardPage } from '@/pages/dashboard'
import { ExpertProfilePage } from '@/pages/expert-profile'
import { ExpertsPage } from '@/pages/experts'
import { LoginPage } from '@/pages/login'
import { NotFoundPage } from '@/pages/not-found'
import { PlaceholderPage } from '@/pages/placeholder'
import { SettingsPage } from '@/pages/settings'
import { WebUsersPage } from '@/pages/web-users'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: <ProtectedLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      {
        path: 'requests',
        element: (
          <PlaceholderPage
            title="Заявки"
            description="Обращения с контактной формы сайта"
          />
        ),
      },
      {
        path: 'news',
        element: (
          <PlaceholderPage
            title="Новости"
            description="Лента публикаций hy / en / ru"
          />
        ),
      },
      {
        path: 'cases',
        element: (
          <PlaceholderPage
            title="Кейсы"
            description="Каталог выполненных экспертиз"
          />
        ),
      },
      {
        path: 'about',
        element: <AboutPage />,
      },
      {
        path: 'experts',
        element: <ExpertsPage />,
      },
      {
        path: 'experts/:id',
        element: <ExpertProfilePage />,
      },
      {
        path: 'admins',
        element: (
          <RequireRole role="SUPER_ADMIN">
            <AdminsPage />
          </RequireRole>
        ),
      },
      {
        path: 'web-users',
        element: (
          <RequireRole role="SUPER_ADMIN">
            <WebUsersPage />
          </RequireRole>
        ),
      },
      { path: 'audit', element: <AuditPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'users', element: <Navigate to="/admins" replace /> },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
