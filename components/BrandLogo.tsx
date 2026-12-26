import Link from 'next/link'
import { Building2 } from 'lucide-react'

export function BrandLogo({
  href = '/',
  size = 'md',
  badge,
}: {
  href?: string
  size?: 'sm' | 'md'
  badge?: string
}) {
  const iconBox = size === 'sm' ? 'h-7 w-7 rounded-lg' : 'h-8 w-8 rounded-xl'
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
  const textSize = size === 'sm' ? 'text-sm' : 'text-base'

  return (
    <div className="inline-flex items-center gap-2.5">
      <Link href={href} className="inline-flex items-center gap-2.5 group">
        <div
          className={`${iconBox} bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center shadow-xs group-hover:scale-[1.03] transition-transform`}
        >
          <Building2 className={iconSize} />
        </div>
        <span className={`font-bold tracking-tight text-zinc-900 dark:text-zinc-100 ${textSize}`}>
          Rental OS
        </span>
      </Link>
      {badge && (
        <span className="rounded-full bg-zinc-100 dark:bg-white/10 border border-zinc-200/80 dark:border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
          {badge}
        </span>
      )}
    </div>
  )
}
