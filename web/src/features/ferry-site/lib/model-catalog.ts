// 官网模型页的模型清单（不含价格）。
// 【待补充】每个模型的说明、上下文长度和能力标签需要按上游实际规格填写。
export type ModelCategory = 'text' | 'image'
export type ModelFilter = 'all' | ModelCategory

export type CatalogModel = {
  name: string
  category: ModelCategory
  description: string
  context: string
  capabilities: string[]
}

export const CATEGORY_LABELS: Record<ModelCategory, string> = {
  text: '文本',
  image: '图像',
}

export const MODEL_FILTERS: { value: ModelFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  ...(Object.keys(CATEGORY_LABELS) as ModelCategory[]).map((value) => ({
    value,
    label: CATEGORY_LABELS[value],
  })),
]

export const CATALOG_MODELS: CatalogModel[] = [
  {
    name: 'gpt-6.3-astra',
    category: 'text',
    description: '【待补充】',
    context: '【待补充】',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-6.2-sol',
    category: 'text',
    description: '【待补充】',
    context: '【待补充】',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-6.2-astra',
    category: 'text',
    description: '【待补充】',
    context: '【待补充】',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-6.1-sol',
    category: 'text',
    description: '【待补充】',
    context: '【待补充】',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-6-luna',
    category: 'text',
    description: '【待补充】',
    context: '【待补充】',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-6-sol',
    category: 'text',
    description: '【待补充】',
    context: '【待补充】',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-6-astra',
    category: 'text',
    description: '【待补充】',
    context: '【待补充】',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-5.6-sol',
    category: 'text',
    description: '【待补充】',
    context: '【待补充】',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-5.6-terra',
    category: 'text',
    description: '【待补充】',
    context: '【待补充】',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-5.6-luna',
    category: 'text',
    description: '【待补充】',
    context: '【待补充】',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-5.5',
    category: 'text',
    description: '【待补充】',
    context: '【待补充】',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-image-2.5-sunburst',
    category: 'image',
    description: '【待补充】',
    context: '—',
    capabilities: ['图像生成'],
  },
  {
    name: 'gpt-image-2.5-flare',
    category: 'image',
    description: '【待补充】',
    context: '—',
    capabilities: ['图像生成'],
  },
  {
    name: 'gpt-image-2',
    category: 'image',
    description: '【待补充】',
    context: '—',
    capabilities: ['图像生成'],
  },
]

// 按类别和关键词筛选。关键词不区分大小写，匹配模型名、类别、说明、上下文和能力标签。
export function filterCatalogModels(
  models: CatalogModel[],
  filter: ModelFilter,
  query: string
): CatalogModel[] {
  const keyword = query.trim().toLowerCase()
  return models.filter((model) => {
    if (filter !== 'all' && model.category !== filter) return false
    if (!keyword) return true
    const haystack = [
      model.name,
      'OpenAI',
      CATEGORY_LABELS[model.category],
      model.description,
      model.context,
      ...model.capabilities,
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(keyword)
  })
}
