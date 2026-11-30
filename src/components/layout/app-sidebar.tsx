import {
  FolderClosed,
  Inbox,
  Info,
  LayoutDashboard,
  Newspaper,
  Settings,
  UserCog,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'
import type { AdminMe } from '@/lib/api/admin'

type NavItem = {
  title: string
  to: string
  icon: LucideIcon
  exact?: boolean
}

const MAIN_NAV: NavItem[] = [
  { title: 'Дашборд', to: '/', icon: LayoutDashboard, exact: true },
  { title: 'Заявки', to: '/requests', icon: Inbox },
  { title: 'Новости', to: '/news', icon: Newspaper },
  { title: 'Кейсы', to: '/cases', icon: FolderClosed },
  { title: 'О центре', to: '/about', icon: Info },
  { title: 'Эксперты', to: '/experts', icon: Users },
  { title: 'Настройки', to: '/settings', icon: Settings },
]

// Только SUPER_ADMIN — отдельная группа с подписью (роут-гард + fail closed)
const SUPER_NAV: NavItem[] = [
  { title: 'Админы', to: '/admins', icon: UserCog },
  { title: 'Пользователи сайта', to: '/web-users', icon: UsersRound },
]

function NavList({
  items,
  pathname,
}: {
  items: NavItem[]
  pathname: string
}) {
  return (
    <SidebarMenu>
      {items.map((item) => {
        const isActive = item.exact
          ? pathname === item.to
          : pathname.startsWith(item.to)
        return (
          <SidebarMenuItem key={item.to}>
            <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
              <Link to={item.to}>
                <item.icon />
                <span>{item.title}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )
      })}
    </SidebarMenu>
  )
}

export function AppSidebar({ me }: { me: AdminMe }) {
  const { pathname } = useLocation()

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <NavList items={MAIN_NAV} pathname={pathname} />
          </SidebarGroupContent>
        </SidebarGroup>

        {me.role === 'SUPER_ADMIN' && (
          <SidebarGroup>
            <SidebarGroupLabel>Super Admin</SidebarGroupLabel>
            <SidebarGroupContent>
              <NavList items={SUPER_NAV} pathname={pathname} />
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
