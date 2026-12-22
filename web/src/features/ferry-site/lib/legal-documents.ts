// 官网协议页的章节结构。正文都是【待填】草稿，正式条款请律师确认后替换 body。
export type LegalSection = {
  id: string
  title: string
  hint: string
  body: string
}
export type LegalDocument = { title: string; sections: LegalSection[] }

export const TERMS_DOCUMENT: LegalDocument = {
  title: '用户协议',
  sections: [
    {
      id: 's1',
      title: '1. 服务说明',
      hint: 'Ferry AI 提供的服务内容：模型 API 接入、控制台、技术支持等。',
      body: '【待填】',
    },
    {
      id: 's2',
      title: '2. 账户开通与管理',
      hint: '账户如何开通、谁对账户和 API Key 的安全负责、账户能否转让。',
      body: '【待填】',
    },
    {
      id: 's3',
      title: '3. 计费与结算',
      hint: '计费方式（按 token 用量）、预充值或对公结算、发票、价格调整的通知方式。',
      body: '【待填】',
    },
    {
      id: 's4',
      title: '4. 使用规范',
      hint: '禁止的用途：违法内容、攻击、遵守上游服务商政策等。',
      body: '【待填】',
    },
    {
      id: 's5',
      title: '5. 服务可用性',
      hint: '可用性目标、维护通知、故障响应与赔付规则（与 SLA 协议一致）。',
      body: '【待填】',
    },
    {
      id: 's6',
      title: '6. 数据与隐私',
      hint: '请求数据的处理方式，详见《隐私政策》。',
      body: '【待填】',
    },
    {
      id: 's7',
      title: '7. 责任限制',
      hint: '模型输出内容的责任归属、不可抗力、赔偿上限。',
      body: '【待填】',
    },
    {
      id: 's8',
      title: '8. 协议变更与终止',
      hint: '协议更新如何通知、双方终止服务的条件与余额处理。',
      body: '【待填】',
    },
    {
      id: 's9',
      title: '9. 法律适用与争议解决',
      hint: '适用法律与管辖法院或仲裁机构。',
      body: '【待填】',
    },
    {
      id: 's10',
      title: '10. 联系我们',
      hint: '公司名称、联系邮箱与地址。',
      body: '【待填】',
    },
  ],
}

export const PRIVACY_DOCUMENT: LegalDocument = {
  title: '隐私政策',
  sections: [
    {
      id: 's1',
      title: '1. 我们收集的信息',
      hint: '账户信息（联系人、邮箱、公司名称）、调用记录元数据（时间、模型、用量、请求 ID、IP）。',
      body: '【待填】',
    },
    {
      id: 's2',
      title: '2. 请求内容的处理',
      hint: '是否存储请求与响应正文、存储多久；默认只记录计费与排查所需的元数据。',
      body: '【待填】',
    },
    {
      id: 's3',
      title: '3. 信息的使用目的',
      hint: '提供服务、计费对账、故障排查、安全风控。',
      body: '【待填】',
    },
    {
      id: 's4',
      title: '4. 与第三方共享',
      hint: '请求会转发给上游模型服务商处理；除法律要求外不向其他第三方提供。',
      body: '【待填】',
    },
    {
      id: 's5',
      title: '5. 存储地点与保留期限',
      hint: '数据存储的地区、各类数据的保留时长与删除方式。',
      body: '【待填】',
    },
    {
      id: 's6',
      title: '6. 安全措施',
      hint: '加密传输、访问控制、密钥管理等。',
      body: '【待填】',
    },
    {
      id: 's7',
      title: '7. 你的权利',
      hint: '查询、更正、删除个人信息与注销账户的方式。',
      body: '【待填】',
    },
    {
      id: 's8',
      title: '8. 政策更新',
      hint: '本政策变更时的通知方式。',
      body: '【待填】',
    },
    {
      id: 's9',
      title: '9. 联系我们',
      hint: '个人信息相关问题的联系邮箱。',
      body: '【待填】',
    },
  ],
}
