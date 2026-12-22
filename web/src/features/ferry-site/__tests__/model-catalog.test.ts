import { describe, expect, it } from 'vitest'

import { type CatalogModel, filterCatalogModels } from '../lib/model-catalog'

const MODELS: CatalogModel[] = [
  {
    name: 'gpt-6.2-sol',
    category: 'text',
    description: '旗舰文本模型',
    context: '400K',
    capabilities: ['文本', '工具调用'],
  },
  {
    name: 'gpt-5.6-luna',
    category: 'text',
    description: '轻量文本模型',
    context: '128K',
    capabilities: ['文本'],
  },
  {
    name: 'gpt-image-2',
    category: 'image',
    description: '图像生成模型',
    context: '—',
    capabilities: ['图像生成'],
  },
]

const names = (models: CatalogModel[]) => models.map((model) => model.name)

describe('filterCatalogModels', () => {
  it('returns every model when the filter is all and the query is blank', () => {
    expect(names(filterCatalogModels(MODELS, 'all', '   '))).toEqual([
      'gpt-6.2-sol',
      'gpt-5.6-luna',
      'gpt-image-2',
    ])
  })

  it('keeps only the selected category', () => {
    expect(names(filterCatalogModels(MODELS, 'image', ''))).toEqual([
      'gpt-image-2',
    ])
  })

  it('matches the query against names case-insensitively', () => {
    expect(names(filterCatalogModels(MODELS, 'all', 'SOL'))).toEqual([
      'gpt-6.2-sol',
    ])
  })

  it('matches the query against capability tags and category labels', () => {
    expect(names(filterCatalogModels(MODELS, 'all', '工具调用'))).toEqual([
      'gpt-6.2-sol',
    ])
    expect(names(filterCatalogModels(MODELS, 'all', '图像'))).toEqual([
      'gpt-image-2',
    ])
  })

  it('applies the category and the query together', () => {
    expect(filterCatalogModels(MODELS, 'image', 'sol')).toEqual([])
  })
})
