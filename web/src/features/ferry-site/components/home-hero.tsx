import { Link } from '@tanstack/react-router'

import { API_BASE_URL } from '../lib/site-config'
import { SectionLink } from './section-link'

const IND = '    '

// 代码框：每一行逐行“打字”出现，最后模拟流式输出，14 秒循环（动画在 ferry-site.css 的 .fa-l1…fa-l12）。
function QuickstartCode() {
  return (
    <div className='fa-code'>
      <div className='fa-code-bar'>
        <span className='fa-code-dots'>
          <i />
          <i />
          <i />
        </span>
        <span className='fa-mono'>quickstart.py</span>
        <span className='fa-mono'>Python · OpenAI SDK</span>
      </div>
      <pre className='fa-mono fa-pre'>
        <span className='fa-ln fa-l1'>
          <span className='fa-c-key'>from</span> openai{' '}
          <span className='fa-c-key'>import</span> OpenAI
        </span>
        <span className='fa-ln fa-l2'>{'\u00a0'}</span>
        <span className='fa-ln fa-l3'>client = OpenAI(</span>
        <span className='fa-ln fa-l4'>
          {IND}api_key=<span className='fa-c-str'>"sk-ferry-••••••••"</span>,
        </span>
        <span className='fa-ln fa-l5'>
          {IND}base_url=<span className='fa-c-hl'>"{API_BASE_URL}"</span>,{'  '}
          <span className='fa-c-mute'># 只需修改这一行</span>
        </span>
        <span className='fa-ln fa-l6'>)</span>
        <span className='fa-ln fa-l7'>{'\u00a0'}</span>
        <span className='fa-ln fa-l8'>resp = client.responses.create(</span>
        <span className='fa-ln fa-l9'>
          {IND}model=<span className='fa-c-str'>"model-name"</span>,
        </span>
        <span className='fa-ln fa-l10'>
          {IND}input=<span className='fa-c-str'>"Hello, Ferry."</span>,
        </span>
        <span className='fa-ln fa-l11'>)</span>
        <span className='fa-ln fa-l12'>
          <span className='fa-c-key'>print</span>(resp.output_text)
        </span>
      </pre>
      <div className='fa-out fa-mono'>
        <span className='fa-out-label'>$ python quickstart.py</span>
        <span className='fa-out-text'>
          Hello! Ferry is connected and ready.
          <i className='fa-caret' />
        </span>
      </div>
    </div>
  )
}

export function HomeHero() {
  return (
    <section className='fa-hero'>
      <div className='fa-wrap'>
        <span className='fa-pill'>
          <span className='fa-dot' />
          海外顶级模型 · 一站式 API 服务
        </span>
        <h1 className='fa-h1'>
          海外顶级模型
          <br />
          <span className='fa-shine'>稳定直连</span>
        </h1>
        <p className='fa-hero-sub'>
          兼容 OpenAI 官方协议，改一行 base_url
          即可接入。多通道冗余、透明计费、专人对接。
        </p>
        <div className='fa-hero-cta'>
          <SectionLink className='fa-btn fa-btn-solid' to='/' hash='contact'>
            申请试用 <span className='fa-arr'>→</span>
          </SectionLink>
          <Link className='fa-btn fa-btn-ghost' to='/ai-models'>
            查看模型
          </Link>
        </div>
        <QuickstartCode />
      </div>
    </section>
  )
}
