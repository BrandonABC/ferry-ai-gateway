import { OpenAI } from '@lobehub/icons'

import { CATEGORY_LABELS, type CatalogModel } from '../lib/model-catalog'
import { SectionLink } from './section-link'

type ViewProps = {
  models: CatalogModel[]
  animate: boolean
  copiedText: string | null
  onCopy: (name: string) => void
  // 换筛选条件时让元素重新挂载，播放一次淡入
  keyPrefix: string
}

function ModelName(props: {
  name: string
  copied: boolean
  onCopy: (name: string) => void
}) {
  return (
    <button
      className={props.copied ? 'fa-mp-name is-copied' : 'fa-mp-name'}
      type='button'
      aria-label={`复制模型名 ${props.name}`}
      onClick={() => props.onCopy(props.name)}
    >
      {props.name}
      <span className='fa-mp-copy' aria-hidden='true'>
        <svg
          viewBox='0 0 16 16'
          fill='none'
          stroke='currentColor'
          strokeWidth='1.5'
          strokeLinecap='round'
          strokeLinejoin='round'
        >
          {props.copied ? (
            <path d='M3.5 8.5l3 3 6-7' />
          ) : (
            <>
              <rect x='5.5' y='5.5' width='8' height='8' rx='1.8' />
              <path d='M10.5 5.5V4.2c0-1-.7-1.7-1.7-1.7H4.2c-1 0-1.7.7-1.7 1.7v4.6c0 1 .7 1.7 1.7 1.7h1.3' />
            </>
          )}
        </svg>
        {props.copied ? <span>已复制</span> : null}
      </span>
    </button>
  )
}

function ModelMeta(props: {
  category: CatalogModel['category']
  showLogo?: boolean
}) {
  return (
    <span className='fa-mp-cat'>
      {props.showLogo === false ? null : (
        <OpenAI size={13} aria-hidden='true' />
      )}
      OpenAI · {CATEGORY_LABELS[props.category]}
    </span>
  )
}

function Capabilities(props: { items: string[] }) {
  return (
    <div className='fa-mp-caps'>
      {props.items.map((cap) => (
        <span key={cap}>{cap}</span>
      ))}
    </div>
  )
}

function QuoteLink() {
  return (
    <SectionLink className='fa-mp-quote' to='/' hash='contact'>
      联系报价
    </SectionLink>
  )
}

export function ModelListView(props: ViewProps) {
  return (
    <div className='fa-mp-table'>
      <div className='fa-mp-thead' aria-hidden='true'>
        <span>模型</span>
        <span>适用场景</span>
        <span>上下文</span>
        <span>能力</span>
        <span style={{ textAlign: 'right' }}>价格</span>
      </div>
      {props.models.map((model) => (
        <div
          key={`${props.keyPrefix}:${model.name}`}
          className={props.animate ? 'fa-mp-row is-shown' : 'fa-mp-row'}
        >
          <div>
            <ModelName
              name={model.name}
              copied={props.copiedText === model.name}
              onCopy={props.onCopy}
            />
            <ModelMeta category={model.category} showLogo />
          </div>
          <p className='fa-mp-desc'>{model.description}</p>
          <span className='fa-mp-ctx'>{model.context}</span>
          <Capabilities items={model.capabilities} />
          <span className='fa-mp-price'>
            <QuoteLink />
          </span>
        </div>
      ))}
    </div>
  )
}

export function ModelCardView(props: ViewProps) {
  return (
    <div className='fa-mp-cards'>
      {props.models.map((model) => (
        <article
          key={`${props.keyPrefix}:${model.name}`}
          className={props.animate ? 'fa-mp-card is-shown' : 'fa-mp-card'}
        >
          <div className='fa-mp-card-head'>
            <div>
              <ModelName
                name={model.name}
                copied={props.copiedText === model.name}
                onCopy={props.onCopy}
              />
              <ModelMeta category={model.category} showLogo={false} />
            </div>
            <span className='fa-mp-card-logo' title='OpenAI'>
              <OpenAI size={22} aria-hidden='true' />
            </span>
          </div>
          <p className='fa-mp-desc'>{model.description}</p>
          <Capabilities items={model.capabilities} />
          <div className='fa-mp-card-foot'>
            <span className='fa-mp-ctx'>
              <span className='fa-mp-card-label'>上下文</span>
              {model.context}
            </span>
            <span className='fa-mp-price'>
              <QuoteLink />
            </span>
          </div>
        </article>
      ))}
    </div>
  )
}
