package billing_setting

import (
	"fmt"

	"github.com/QuantumNous/new-api/constant"
)

// gptTextExpr builds an OpenAI text model price from its official Standard
// rates in USD per million tokens. Requests above 272K input tokens bill the
// whole request at the long-context rates: input, cache reads and cache
// writes at 2x, output at 1.5x. cc12h, the 12h cache write, is twice cc.
func gptTextExpr(input, output, cacheRead, cacheWrite float64) string {
	return fmt.Sprintf(
		`len <= 272000 ? tier("standard", p * %g + c * %g + cr * %g + cc * %g + cc12h * %g) : tier("long_context", p * %g + c * %g + cr * %g + cc * %g + cc12h * %g)`,
		input, output, cacheRead, cacheWrite, cacheWrite*2,
		input*2, output*1.5, cacheRead*2, cacheWrite*2, cacheWrite*4,
	)
}

// deepSeekPeak is DeepSeek's peak window: Monday to Friday, 09:00-12:00 and
// 14:00-18:00 Beijing time. The Chinese public holidays DeepSeek bills
// off-peak are not known in advance and bill at peak here.
const deepSeekPeak = `weekday("Asia/Shanghai") >= 1 && weekday("Asia/Shanghai") <= 5 && ((hour("Asia/Shanghai") >= 9 && hour("Asia/Shanghai") < 12) || (hour("Asia/Shanghai") >= 14 && hour("Asia/Shanghai") < 18))`

const deepSeekFlashExpr = deepSeekPeak + ` ? tier("peak", p * 0.3 + cr * 0.006 + c * 1.2) : tier("off_peak", p * 0.15 + cr * 0.003 + c * 0.6)`

// Built-in token prices use actual USD per million tokens. Keep new model
// defaults here instead of splitting them across the legacy ratio tables.
var builtinBillingExpr = map[string]string{
	// https://developers.openai.com/api/docs/pricing (Standard, 2026-09-09).
	// The Images API reports image output in output_tokens, normalized to c.
	"gpt-image-2":            `tier("standard", p * 5 + cr * 1.25 + img * 8 + img_cr * 2 + c * 30)`,
	"gpt-image-2.5-sunburst": `tier("standard", p * 5 + cr * 1.25 + img * 8 + img_cr * 2 + c * 30)`,
	"gpt-image-2.5-flare":    `tier("standard", p * 5 + cr * 1.25 + img * 8 + img_cr * 2 + c * 30)`,
	// https://developers.openai.com/api/docs/models/gpt-6-astra
	// https://developers.openai.com/api/docs/pricing (Standard, 2026-10-22):
	// cc is the 30m cache write and cc12h the 12h write. The long-context
	// rates apply to the whole request.
	// Do not infer service-tier discounts from incoming request parameters:
	// channels filter service_tier by default, so it may not reach the upstream.
	"gpt-6-astra":   gptTextExpr(10, 50, 1, 12.5),
	"gpt-6.3-astra": gptTextExpr(8, 40, 0.4, 10),
	"gpt-6.2-sol":   gptTextExpr(2, 10, 0.1, 2.5),
	"gpt-6.2-astra": gptTextExpr(8, 40, 0.4, 10),
	"gpt-6-luna":    gptTextExpr(0.1, 0.5, 0.01, 0.125),
	"gpt-6-sol":     gptTextExpr(2, 10, 0.2, 2.5),
	"gpt-5.6-sol":   gptTextExpr(5, 30, 0.5, 6.25),
	"gpt-5.6-terra": gptTextExpr(2, 12, 0.2, 2.5),
	"gpt-5.6-luna":  gptTextExpr(0.2, 1.2, 0.02, 0.25),
	"gpt-5.5":       gptTextExpr(5, 30, 0.5, 6.25),
	// https://api-docs.deepseek.com/quick_start/pricing (2026-10-17). Off-peak
	// is half the peak price. deepseek-v4-flash and deepseek-v4-flash-vision-exp
	// run on V4.1 Flash and bill at the Flash price. Images bill as input
	// tokens, and there is no cache-write price.
	"deepseek-flash":               deepSeekFlashExpr,
	"deepseek-v4-flash":            deepSeekFlashExpr,
	"deepseek-v4-flash-vision-exp": deepSeekFlashExpr,
	"deepseek-v4-pro":              deepSeekPeak + ` ? tier("peak", p * 1.32 + cr * 0.044 + c * 3.96) : tier("off_peak", p * 0.66 + cr * 0.022 + c * 1.98)`,
	// The Search and Fetch API routing names: $0.75 per 1,000 successful
	// requests each, the same pricing page. The calls carry no tokens.
	constant.DeepSeekSearchModel: `tier("request", fixed(0.00075))`,
	constant.DeepSeekFetchModel:  `tier("request", fixed(0.00075))`,
}
