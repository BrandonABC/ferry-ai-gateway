import { Link } from '@tanstack/react-router'

import { reveal } from '../lib/reveal'
import { SectionHeader } from './section-header'

const ADVANTAGES = [
  {
    title: '稳定',
    text: '多通道冗余，异常通道自动摘除并切换，单点故障不影响业务。',
  },
  { title: '低延迟', text: '链路持续优化，无需自建代理，流式输出顺畅不卡顿。' },
  {
    title: '透明计费',
    text: '按实际 token 用量计费，每一笔请求可查询、可追溯、可对账。',
  },
  { title: '专人服务', text: '专属对接群，从接入调试到月度对账全程有人跟进。' },
]

const MODEL_GROUPS = [
  {
    title: '推理模型',
    text: '复杂推理、代码生成、多步骤 Agent 任务。',
    tag: 'Responses',
  },
  {
    title: '通用对话模型',
    text: '客服、写作、问答等日常场景，兼顾效果与成本。',
    tag: 'Chat · Responses',
  },
  {
    title: '轻量模型',
    text: '高并发、低成本的分类、抽取、摘要任务。',
    tag: 'Chat · Responses',
  },
  {
    title: '向量模型',
    text: '检索增强（RAG）、语义搜索、聚类。',
    tag: 'Embeddings',
  },
  {
    title: '图像与语音',
    text: '图像生成、语音合成与语音识别。',
    tag: 'Images · Audio',
  },
]

const STEPS = [
  { title: '开通账户', text: '联系我们开通账户，获取试用额度。' },
  {
    title: '创建 API Key',
    text: '在控制台创建密钥，按需设置额度、模型与 IP 白名单。',
  },
  {
    title: '替换 base_url',
    text: '沿用现有 OpenAI SDK 与代码，只改接口地址即可。',
  },
]

// 01 优势：顶部横线从左画出，四张卡片依次上浮
export function WhySection() {
  return (
    <section className='fa-section' id='why'>
      <div className='fa-wrap'>
        <SectionHeader
          eyebrow='01 · 为什么选择 Ferry'
          title='把模型调用，变成一件不用操心的事'
        />
        <div className='fa-grid' {...reveal('line')}>
          {ADVANTAGES.map((item, i) => (
            <div
              key={item.title}
              className='fa-cell'
              {...reveal('rise', 250 + i * 130)}
            >
              <div className='fa-num'>/0{i + 1}</div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// 02 模型：横线画出，各行从左侧依次滑入
export function ModelsSection() {
  return (
    <section className='fa-section' id='models'>
      <div className='fa-wrap'>
        <SectionHeader
          eyebrow='02 · 模型与接口'
          title='一个接口，接入海外顶级模型'
          lead='支持 Chat Completions、Responses、Embeddings、Images、Audio 等接口，流式输出、工具调用、多模态输入均可使用。'
        />
        <div className='fa-models' {...reveal('line')}>
          {MODEL_GROUPS.map((group, i) => (
            <div
              key={group.title}
              className='fa-model'
              {...reveal('slide-left', 150 + i * 90)}
            >
              <h3>{group.title}</h3>
              <p>{group.text}</p>
              <span className='fa-tag'>{group.tag}</span>
            </div>
          ))}
        </div>
        <div className='fa-note' {...reveal('fade', 200)}>
          <span>完整模型列表与接口说明见模型页，价格请联系获取报价。</span>
          <Link className='fa-link' to='/ai-models'>
            查看全部模型 <span className='fa-arr'>→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}

// 03 接入：三步卡片依次翻起
export function StepsSection() {
  return (
    <section className='fa-section' id='start'>
      <div className='fa-wrap'>
        <SectionHeader eyebrow='03 · 接入流程' title='三步接入，当天上线' />
        <div className='fa-steps'>
          {STEPS.map((step, i) => (
            <div
              key={step.title}
              className='fa-step'
              {...reveal('flip', i * 160)}
            >
              <div className='fa-step-n'>{i + 1}</div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
