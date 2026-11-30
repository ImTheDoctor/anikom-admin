import { LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useLogout } from '@/features/auth'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarTrigger } from '@/components/ui/sidebar'
import type { AdminMe } from '@/lib/api/admin'

// Полоса-брандмауэр: единственная тёмная поверхность (DESIGN.md §Layout)
export function TopBand({ me }: { me: AdminMe }) {
  const navigate = useNavigate()
  const logout = useLogout()

  const handleSignOut = () => {
    // 204 и 401 оба считаем выходом — редирект в onSettled хука
    logout.mutate(undefined, {
      onSettled: () => navigate('/login', { replace: true }),
    })
  }

  return (
    <header className="flex h-[60px] shrink-0 items-center gap-4 bg-brand-deep px-4 lg:px-6">
      <div className="flex items-center gap-3">
        {/* Герб — только на светлой плашке (The Plaque Rule) */}
        <div className="flex size-9 items-center justify-center rounded-md bg-background">
          <img src="/logo.png" alt="Герб Anicom" className="size-6 object-contain" />
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-[0.2em] text-brand-deep-foreground">
            ANICOM
          </div>
          <div className="text-xs text-brand-deep-foreground/70">
            админ-панель
          </div>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <SidebarTrigger className="text-brand-deep-foreground hover:bg-white/10 hover:text-brand-deep-foreground" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-white/10">
              <Avatar className="size-7">
                <AvatarFallback className="bg-background text-xs font-semibold text-foreground">
                  {me.email.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="hidden text-left leading-tight sm:block">
                <div className="text-sm font-medium text-brand-deep-foreground">
                  {me.email}
                </div>
                <div className="text-[10px] font-medium uppercase tracking-[0.08em] text-brand-deep-foreground/70">
                  {me.role}
                </div>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="truncate">{me.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="px-2 py-1 text-xs text-muted-foreground">
              Роль: {me.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'EDITOR'}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut} disabled={logout.isPending}>
              <LogOut />
              Выйти
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
