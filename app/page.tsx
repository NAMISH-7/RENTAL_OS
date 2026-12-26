import { createClient } from '@/lib/supabase/server'
import { LandingClient } from '@/components/LandingClient'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let dashboardHref: string | null = null
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()

    if (profile?.role === 'landlord') dashboardHref = '/landlord'
    else if (profile?.role === 'tenant') dashboardHref = '/tenant'
  }

  return <LandingClient dashboardHref={dashboardHref} />
}
