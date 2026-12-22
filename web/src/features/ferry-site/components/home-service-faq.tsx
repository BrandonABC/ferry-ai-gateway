import { reveal } from '../lib/reveal'
import { SectionHeader } from './section-header'

const ASSURANCES = [
  { title: '实时监控', text: '通道健康、错误率与延迟持续监控，异常自动告警。' },
  { title: '故障响应', text: '专属对接群同步故障与处理进展。' },
  { title: '请求可追溯', text: '每个请求都有唯一 ID，问题排查有据可查。' },
  { title: '月度对账', text: '按模型、按密钥输出用量明细，账目清晰。' },
  { title: '访问控制', text: '密钥级额度、模型白名单与 IP 白名单。' },
  { title: '余额可查', text: '控制台实时查看余额、用量与每次扣费。' },
]

const FAQS = [
  {
    q: '需要改代码吗？',
    a: '不需要。Ferry AI 兼容 OpenAI 官方协议，继续使用官方 SDK 或现有代码，只需把 base_url 和 API Key 换成 Ferry AI 提供的即可。',
  },
  {
    q: '怎么计费？如何对账？',
    a: '按模型的实际 token 用量计费，预充值扣费。控制台可查看每一笔请求的用量与费用，每月提供用量明细用于对账。',
  },
  {
    q: '支持哪些接口？',
    a: '支持 Chat Completions、Responses、Embeddings、Images、Audio 等主流接口，包括流式输出与工具调用。',
  },
  {
    q: '请求内容会被保存吗？',
    a: '【待确认】我们仅记录计费与排查所需的元数据（时间、模型、用量、请求 ID），具体数据处理方式以服务协议为准。',
  },
  {
    q: '可以开发票吗？',
    a: '可以。支持对公转账结算并开具发票。【待确认：发票类型】',
  },
  {
    q: '如何申请试用？',
    a: '通过下方联系方式联系商务，确认需求后为你开通试用账户与额度。',
  },
]

// 05 保障（深色）：横线画出，六格按对角线顺序淡入
export function ServiceSection() {
  return (
    <section className='fa-section fa-dark' id='service'>
      <div className='fa-wrap'>
        <SectionHeader
          eyebrow='04 · 服务保障'
          title='稳定之外，还有人负责'
          lead='监控、排障、对账和权限控制，都有现成的工具和专人跟进。'
        />
        <div className='fa-assure' {...reveal('line')}>
          {ASSURANCES.map((item, i) => (
            <div
              key={item.title}
              {...reveal('fade', 200 + (Math.floor(i / 3) + (i % 3)) * 140)}
            >
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// 06 问答：横线画出，各条从右侧依次滑入
export function FaqSection() {
  return (
    <section className='fa-section' id='faq'>
      <div className='fa-wrap fa-faq-layout'>
        <div>
          <SectionHeader
            eyebrow='05 · 常见问题'
            title='常见问题'
            lead='没有找到答案？直接联系我们。'
          />
        </div>
        <div className='fa-faq' {...reveal('line')}>
          {FAQS.map((item, i) => (
            <details
              key={item.q}
              open={i === 0}
              {...reveal('slide-right', 150 + i * 80)}
            >
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
