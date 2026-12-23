package service

import (
	"os"
	"sort"
	"strconv"
	"strings"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"gorm.io/gorm"
)

// FERRY_UPSTREAM_DISCOUNT is the upstream price as a fraction of the official
// list price (0.9 means 90%). It lives in the environment, not in code.
const ferryUpstreamDiscountEnv = "FERRY_UPSTREAM_DISCOUNT"

const ferrySettlementBatchSize = 1000

type FerrySettlementRow struct {
	Name          string  `json:"name"`
	Requests      int     `json:"requests"`
	PromptTokens  int     `json:"prompt_tokens"`
	OutputTokens  int     `json:"output_tokens"`
	DownstreamUSD float64 `json:"downstream_usd"`
	OfficialUSD   float64 `json:"official_usd"`
	UpstreamUSD   float64 `json:"upstream_usd"`
	MarginUSD     float64 `json:"margin_usd"`
}

type FerrySettlementReport struct {
	// DiscountConfigured is false when FERRY_UPSTREAM_DISCOUNT is unset or
	// invalid; upstream cost is then reported at the official price.
	DiscountConfigured bool                 `json:"discount_configured"`
	UpstreamDiscount   float64              `json:"upstream_discount"`
	Total              FerrySettlementRow   `json:"total"`
	ByUser             []FerrySettlementRow `json:"by_user"`
	ByModel            []FerrySettlementRow `json:"by_model"`
}

func ferryUpstreamDiscount() (float64, bool) {
	value, err := strconv.ParseFloat(strings.TrimSpace(os.Getenv(ferryUpstreamDiscountEnv)), 64)
	if err != nil || value <= 0 || value > 1 {
		return 1, false
	}
	return value, true
}

// logGroupRatio reads the group ratio a consume log was billed with. Quota is
// the official price times this ratio, so dividing by it gives the official
// cost of the request.
func logGroupRatio(other string) float64 {
	if other == "" {
		return 1
	}
	var fields struct {
		GroupRatio float64 `json:"group_ratio"`
	}
	if err := common.UnmarshalJsonStr(other, &fields); err != nil || fields.GroupRatio <= 0 {
		return 1
	}
	return fields.GroupRatio
}

func (row *FerrySettlementRow) add(log *model.Log, downstream, official, discount float64) {
	row.Requests++
	row.PromptTokens += log.PromptTokens
	row.OutputTokens += log.CompletionTokens
	row.DownstreamUSD += downstream
	row.OfficialUSD += official
	row.UpstreamUSD = row.OfficialUSD * discount
	row.MarginUSD = row.DownstreamUSD - row.UpstreamUSD
}

// BuildFerrySettlementReport sums consume logs into what users were charged
// and what the upstream is owed. The upstream amount is an estimate: the
// official price of each request (its charge divided by its group ratio)
// times FERRY_UPSTREAM_DISCOUNT. Administrator price overrides make the
// official price differ from the upstream list price.
func BuildFerrySettlementReport(start, end int64) (*FerrySettlementReport, error) {
	discount, configured := ferryUpstreamDiscount()
	report := &FerrySettlementReport{
		DiscountConfigured: configured,
		UpstreamDiscount:   discount,
		Total:              FerrySettlementRow{Name: "total"},
	}
	if common.QuotaPerUnit <= 0 {
		return report, nil
	}

	query := model.LOG_DB.Model(&model.Log{}).
		Select("id", "username", "model_name", "quota", "prompt_tokens", "completion_tokens", "other").
		Where("type = ?", model.LogTypeConsume)
	if start > 0 {
		query = query.Where("created_at >= ?", start)
	}
	if end > 0 {
		query = query.Where("created_at <= ?", end)
	}

	users := map[string]*FerrySettlementRow{}
	models := map[string]*FerrySettlementRow{}
	var batch []model.Log
	err := query.FindInBatches(&batch, ferrySettlementBatchSize, func(_ *gorm.DB, _ int) error {
		for i := range batch {
			log := &batch[i]
			downstream := float64(log.Quota) / common.QuotaPerUnit
			official := downstream / logGroupRatio(log.Other)
			report.Total.add(log, downstream, official, discount)
			settlementRow(users, log.Username).add(log, downstream, official, discount)
			settlementRow(models, log.ModelName).add(log, downstream, official, discount)
		}
		return nil
	}).Error
	if err != nil {
		return nil, err
	}
	report.ByUser = sortedSettlementRows(users)
	report.ByModel = sortedSettlementRows(models)
	return report, nil
}

func settlementRow(rows map[string]*FerrySettlementRow, name string) *FerrySettlementRow {
	if name == "" {
		name = "(unknown)"
	}
	row := rows[name]
	if row == nil {
		row = &FerrySettlementRow{Name: name}
		rows[name] = row
	}
	return row
}

func sortedSettlementRows(rows map[string]*FerrySettlementRow) []FerrySettlementRow {
	result := make([]FerrySettlementRow, 0, len(rows))
	for _, row := range rows {
		result = append(result, *row)
	}
	sort.Slice(result, func(i, j int) bool {
		return result[i].DownstreamUSD > result[j].DownstreamUSD
	})
	return result
}
