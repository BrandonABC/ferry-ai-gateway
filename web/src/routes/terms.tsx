import { createFileRoute } from '@tanstack/react-router'

import { FerryTerms } from '@/features/ferry-site'

export const Route = createFileRoute('/terms')({
  component: FerryTerms,
})
