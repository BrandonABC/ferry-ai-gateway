import { useMemo, useState } from 'react'

import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'

import {
  CATALOG_MODELS,
  MODEL_FILTERS,
  type ModelFilter,
  filterCatalogModels,
} from '../lib/model-catalog'
import { ModelCardView, ModelListView } from './model-catalog-views'
import { SectionLink } from './section-link'

type CatalogView = 'list' | 'card'

// 记住访客上次选的视图
const VIEW_STORAGE_KEY = 'ferry-site:model-view'

function readSavedView(): CatalogView {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === 'card' ? 'card' : 'list'
  } catch {
    return 'list'
  }
}

const VIEW_OPTIONS: { value: CatalogView; label: string; icon: string }[] = [
  { value: 'list', label: '列表视图', icon: 'M2 4h12M2 8h12M2 12h12' },
  {
    value: 'card',
    label: '卡片视图',
    icon: 'M2.5 2.5h4.5v4.5h-4.5zM9 2.5h4.5v4.5h-4.5zM2.5 9h4.5v4.5h-4.5zM9 9h4.5v4.5h-4.5z',
  },
]

export function ModelCatalog() {
  const [filter, setFilter] = useState<ModelFilter>('all')
  const [query, setQuery] = useState('')
  const [view, setView] = useState<CatalogView>(readSavedView)
  // 首次打开不播放动画；筛选、搜索或切换视图后，新出现的条目淡入一下。
  const [touched, setTouched] = useState(false)
  const { copiedText, copyToClipboard } = useCopyToClipboard({
    notify: false,
    resetAfterMs: 1400,
  })
  const models = useMemo(
    () => filterCatalogModels(CATALOG_MODELS, filter, query),
    [filter, query]
  )

  const changeView = (next: CatalogView) => {
    setView(next)
    setTouched(true)
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next)
    } catch {
      // 隐私模式下可能无法写入，忽略即可
    }
  }

  const viewProps = {
    models,
    animate: touched,
    copiedText,
    onCopy: (name: string) => void copyToClipboard(name),
    keyPrefix: filter,
  }

  return (
    <section className='fa-mp-list'>
      <div className='fa-wrap'>
        <div className='fa-mp-tools'>
          <div className='fa-mp-chips' role='group' aria-label='按类别筛选'>
            {MODEL_FILTERS.map((option) => (
              <button
                key={option.value}
                className='fa-mp-chip'
                type='button'
                aria-pressed={filter === option.value}
                onClick={() => {
                  setFilter(option.value)
                  setTouched(true)
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className='fa-mp-tools-right'>
            <label className='fa-mp-search'>
              <svg
                viewBox='0 0 16 16'
                fill='none'
                stroke='currentColor'
                strokeWidth='1.6'
                aria-hidden='true'
              >
                <circle cx='7' cy='7' r='5' />
                <path d='M11 11l3.5 3.5' strokeLinecap='round' />
              </svg>
              <input
                type='search'
                placeholder='搜索模型名或能力'
                aria-label='搜索模型'
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setTouched(true)
                }}
              />
            </label>
            <div className='fa-mp-views' role='group' aria-label='切换视图'>
              {VIEW_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  className='fa-mp-view'
                  type='button'
                  aria-label={option.label}
                  title={option.label}
                  aria-pressed={view === option.value}
                  onClick={() => changeView(option.value)}
                >
                  <svg
                    viewBox='0 0 16 16'
                    fill='none'
                    stroke='currentColor'
                    strokeWidth='1.5'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    aria-hidden='true'
                  >
                    <path d={option.icon} />
                  </svg>
                </button>
              ))}
            </div>
          </div>
        </div>

        {view === 'card' ? (
          <ModelCardView {...viewProps} />
        ) : (
          <ModelListView {...viewProps} />
        )}
        {models.length === 0 ? (
          <div className='fa-mp-empty'>
            没有找到匹配的模型。需要的模型不在列表里？
            <SectionLink className='fa-link' to='/' hash='contact'>
              联系我们
            </SectionLink>
          </div>
        ) : null}
        <p className='fa-mp-foot'>
          共 {models.length} 个模型 · 点击模型名可复制
        </p>
      </div>
    </section>
  )
}
