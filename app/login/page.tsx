import Link from 'next/link'
import { BrandLogo } from '@/components/BrandLogo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LoginForm } from '@/components/LoginForm'
import { AuthShowcasePanel } from '@/components/AuthShowcasePanel'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next = '' } = await searchParams
  const signupHref = next ? `/signup?next=${encodeURIComponent(next)}` : '/signup'

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#FAFAFA] dark:bg-[#09090B]">
      {/* Left Form Panel */}
      <div className="flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <BrandLogo />
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md mx-auto py-10 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
              Sign in to Rental OS
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Enter your credentials to access your landlord or tenant portal.
            </p>
          </div>

          <LoginForm next={next} />

          <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
            Don&apos;t have an account?{' '}
            <Link
              href={signupHref}
              className="font-semibold text-zinc-900 dark:text-white hover:underline"
            >
              Create one
            </Link>
          </p>
        </div>

        <p className="text-[11px] text-zinc-400 text-center lg:text-left">
          Protected by Supabase Auth
        </p>
      </div>

      {/* Right Visual Showcase */}
      <AuthShowcasePanel mode="login" />
    </div>
  )
}
