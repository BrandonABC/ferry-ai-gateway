// Ferry AI 官网页面：首页（/）、模型页（/ai-models）、用户协议（/terms）、隐私政策（/privacy）。
// 这些页面使用官网自己的导航和页脚，不使用 new-api 的 PublicLayout。
// 文案目前只有简体中文，没有接入 i18n。
import { FinalCta } from './components/final-cta'
import { HomeHero } from './components/home-hero'
import {
  ModelsSection,
  StepsSection,
  WhySection,
} from './components/home-sections'
import { FaqSection, ServiceSection } from './components/home-service-faq'
import { LegalArticle } from './components/legal-article'
import { ModelCatalog } from './components/model-catalog'
import { SiteLayout } from './components/site-layout'
import { PRIVACY_DOCUMENT, TERMS_DOCUMENT } from './lib/legal-documents'

export function FerryHome() {
  return (
    <SiteLayout page='home'>
      <HomeHero />
      <WhySection />
      <ModelsSection />
      <StepsSection />
      <ServiceSection />
      <FaqSection />
      <FinalCta variant='home' />
    </SiteLayout>
  )
}

export function FerryModels() {
  return (
    <SiteLayout page='models'>
      <section className='fa-mp-head'>
        <div className='fa-wrap'>
          <span className='fa-pill'>
            <span className='fa-dot' />
            当前已开通 OpenAI 系列，更多厂商陆续接入
          </span>
          <h1 className='fa-h1'>
            海外顶级模型
            <br />
            <span className='fa-shine'>一个接口全部接入</span>
          </h1>
          <p className='fa-hero-sub'>
            兼容 OpenAI
            官方协议，模型名与官方保持一致，直接替换即可调用。价格按用量单独报价。
          </p>
        </div>
      </section>
      <ModelCatalog />
      <FinalCta variant='models' />
    </SiteLayout>
  )
}

export function FerryTerms() {
  return (
    <SiteLayout page='legal'>
      <LegalArticle path='/terms' document={TERMS_DOCUMENT} />
    </SiteLayout>
  )
}

export function FerryPrivacy() {
  return (
    <SiteLayout page='legal'>
      <LegalArticle path='/privacy' document={PRIVACY_DOCUMENT} />
    </SiteLayout>
  )
}
