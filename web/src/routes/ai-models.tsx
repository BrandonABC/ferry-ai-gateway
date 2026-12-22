import { createFileRoute } from '@tanstack/react-router'

import { FerryModels } from '@/features/ferry-site'

export const Route = createFileRoute('/ai-models')({
  component: FerryModels,
})
