import { createFileRoute } from '@tanstack/react-router'

import { FerryPrivacy } from '@/features/ferry-site'

export const Route = createFileRoute('/privacy')({
  component: FerryPrivacy,
})
