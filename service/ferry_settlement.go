package service

import (
	"math"
	"os"
	"sort"
	"strconv"
	"strings"
	"sync"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"gorm.io/gorm"
)

// FERRY_UPSTREAM_DISCOUNT is the upstream price as a fraction of the official
// list price (0.9 means 90%). It lives in the environment, not in code, and
// is the cost of every channel that has no cost of its own.
const ferryUpstreamDiscountEnv = "FERRY_UPSTREAM_DISCOUNT"

// FerrySettlementConfigOption is the option holding FerrySettlementConfig.
const FerrySettlementConfigOption = "FerrySettlementConfig"

const ferrySettlementBatchSize = 1000

const (
	FerryCurrencyUSD = "USD"
	FerryCurrencyCNY = "CNY"
)

// FerryChannelCost is a channel's upstream price as the upstream quotes it:
// a discount on the official USD price, the currency it bills in, and for
// CNY the exchange rate agreed with it. 60% of the official price settled in
// CNY at 7.2 is {CNY, 0.6, 7.2}.
type FerryChannelCost struct {
	Currency     string  `json:"currency"`
	Discount     float64 `json:"discount"`
	ExchangeRate float64 `json:"exchange_rate,omitempty"`
}

// Validate rejects a cost the report could not use.
func (cost FerryChannelCost) Validate() error {
	if cost.Currency != FerryCurrencyUSD && cost.Currency != FerryCurrencyCNY {
		return common.NewMessage("The cost currency must be USD or CNY")
	}
	if !validFerryAmount(cost.Discount) {
		return common.NewMessage("The discount must be a positive number")
	}
	if cost.Currency == FerryCurrencyCNY && !validFerryAmount(cost.ExchangeRate) {
		return common.NewMessage("A CNY channel needs a positive exchange rate")
	}
	return nil
}

// FerrySettlementConfig is stored as JSON in the FerrySettlementConfig option:
// each channel's cost, keyed by channel ID. The settlement page and the
// channel editor both read and write it, so they always agree.
type FerrySettlementConfig struct {
	Channels map[string]FerryChannelCost `json:"channels"`
}

type FerrySettlementRow struct {
	Name          string  `json:"name"`
	Requests      int     `json:"requests"`
	PromptTokens  int     `json:"prompt_tokens"`
	OutputTokens  int     `json:"output_tokens"`
	DownstreamUSD float64 `json:"downstream_usd"`
	OfficialUSD   float64 `json:"official_usd"`
	// UpstreamUSD is the upstream cost in US dollars. A CNY cost is turned
	// back into dollars at its channel's own exchange rate.
	UpstreamUSD float64 `json:"upstream_usd"`
	MarginUSD   float64 `json:"margin_usd"`
}

type FerryChannelSettlementRow struct {
	FerrySettlementRow
	ChannelID      int     `json:"channel_id"`
	ChannelExists  bool    `json:"channel_exists"`
	CostConfigured bool    `json:"cost_configured"`
	Currency       string  `json:"currency"`
	Discount       float64 `json:"discount"`
	ExchangeRate   float64 `json:"exchange_rate"`
	// UpstreamNative is the upstream cost in the channel's own currency: the
	// amount actually paid to it.
	UpstreamNative float64 `json:"upstream_native"`
}

type FerrySettlementReport struct {
	// DiscountConfigured is false when FERRY_UPSTREAM_DISCOUNT is unset or
	// invalid; channels without a cost are then reported at the official price.
	DiscountConfigured   bool               `json:"discount_configured"`
	UpstreamDiscount     float64            `json:"upstream_discount"`
	UnconfiguredChannels int                `json:"unconfigured_channels"`
	Total                FerrySettlementRow `json:"total"`
	// PayableByCurrency sums what is paid to upstreams, per billing currency.
	PayableByCurrency map[string]float64          `json:"payable_by_currency"`
	ByUser            []FerrySettlementRow        `json:"by_user"`
	ByModel           []FerrySettlementRow        `json:"by_model"`
	ByChannel         []FerryChannelSettlementRow `json:"by_channel"`
}

func ferryUpstreamDiscount() (float64, bool) {
	value, err := strconv.ParseFloat(strings.TrimSpace(os.Getenv(ferryUpstreamDiscountEnv)), 64)
	if err != nil || value <= 0 || value > 1 {
		return 1, false
	}
	return value, true
}

func validFerryAmount(value float64) bool {
	return value > 0 && !math.IsInf(value, 0) && !math.IsNaN(value)
}

// ParseFerrySettlementConfig reads the stored setting. An empty value is an
// empty setting.
func ParseFerrySettlementConfig(raw string) (FerrySettlementConfig, error) {
	config := FerrySettlementConfig{}
	if strings.TrimSpace(raw) != "" {
		if err := common.UnmarshalJsonStr(raw, &config); err != nil {
			return config, common.NewMessage("Invalid settlement settings")
		}
	}
	if config.Channels == nil {
		config.Channels = map[string]FerryChannelCost{}
	}
	return config, nil
}

// ValidateFerrySettlementConfig rejects a stored setting with a bad channel
// ID or a cost the report could not use.
func ValidateFerrySettlementConfig(raw string) error {
	config, err := ParseFerrySettlementConfig(raw)
	if err != nil {
		return err
	}
	for id, cost := range config.Channels {
		if channelID, err := strconv.Atoi(id); err != nil || channelID <= 0 {
			return common.NewMessage("Invalid settlement settings")
		}
		if err := cost.Validate(); err != nil {
			return err
		}
	}
	return nil
}

// GetFerryChannelCost returns a channel's cost, or nil when it has none.
func GetFerryChannelCost(channelID int) (*FerryChannelCost, error) {
	config, err := ParseFerrySettlementConfig(common.FerrySettlementConfig)
	if err != nil {
		return nil, err
	}
	cost, ok := config.Channels[strconv.Itoa(channelID)]
	if !ok {
		return nil, nil
	}
	return &cost, nil
}

// ferryChannelCostMutex serializes read-modify-write of the stored setting so
// two editors saving different channels at once do not drop each other.
var ferryChannelCostMutex sync.Mutex

// SetFerryChannelCosts sets the cost of each channel, or removes it when cost
// is nil.
func SetFerryChannelCosts(channelIDs []int, cost *FerryChannelCost) error {
	if cost != nil {
		if err := cost.Validate(); err != nil {
			return err
		}
		if cost.Currency == FerryCurrencyUSD {
			cost.ExchangeRate = 0
		}
	}
	ferryChannelCostMutex.Lock()
	defer ferryChannelCostMutex.Unlock()
	config, err := ParseFerrySettlementConfig(common.FerrySettlementConfig)
	if err != nil {
		return err
	}
	for _, channelID := range channelIDs {
		if channelID <= 0 {
			return common.NewMessage("Invalid settlement settings")
		}
		if cost == nil {
			delete(config.Channels, strconv.Itoa(channelID))
		} else {
			config.Channels[strconv.Itoa(channelID)] = *cost
		}
	}
	data, err := common.Marshal(config)
	if err != nil {
		return err
	}
	return model.UpdateOption(FerrySettlementConfigOption, string(data))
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

func (row *FerrySettlementRow) add(log *model.Log, downstream, official, upstreamUSD float64) {
	row.Requests++
	row.PromptTokens += log.PromptTokens
	row.OutputTokens += log.CompletionTokens
	row.DownstreamUSD += downstream
	row.OfficialUSD += official
	row.UpstreamUSD += upstreamUSD
	row.MarginUSD = row.DownstreamUSD - row.UpstreamUSD
}

// BuildFerrySettlementReport sums consume logs into what users were charged
// and what each upstream is owed. The upstream amount is an estimate: the
// official price of each request (its charge divided by its group ratio)
// times the discount of the channel that served it, then for a CNY channel
// times its exchange rate. Channels without a cost use
// FERRY_UPSTREAM_DISCOUNT in USD. Administrator price overrides make the
// official price differ from the upstream list price.
func BuildFerrySettlementReport(start, end int64) (*FerrySettlementReport, error) {
	discount, configured := ferryUpstreamDiscount()
	config, err := ParseFerrySettlementConfig(common.FerrySettlementConfig)
	if err != nil {
		return nil, err
	}
	report := &FerrySettlementReport{
		DiscountConfigured: configured,
		UpstreamDiscount:   discount,
		Total:              FerrySettlementRow{Name: "total"},
		PayableByCurrency:  map[string]float64{},
	}
	if common.QuotaPerUnit <= 0 {
		return report, nil
	}

	query := model.LOG_DB.Model(&model.Log{}).
		Select("id", "username", "model_name", "channel_id", "quota", "prompt_tokens", "completion_tokens", "other").
		Where("type = ?", model.LogTypeConsume)
	if start > 0 {
		query = query.Where("created_at >= ?", start)
	}
	if end > 0 {
		query = query.Where("created_at <= ?", end)
	}

	// Every current channel gets a row, used or not, so its cost can be set
	// before traffic reaches it. Logs of deleted channels add rows by ID.
	var currentChannels []model.Channel
	if err := model.DB.Model(&model.Channel{}).Select("id", "name").Find(&currentChannels).Error; err != nil {
		return nil, err
	}
	channels := map[int]*FerryChannelSettlementRow{}
	for _, current := range currentChannels {
		row := newChannelSettlementRow(current.Id, config, discount)
		row.Name = current.Name
		row.ChannelExists = true
		channels[current.Id] = row
	}
	users := map[string]*FerrySettlementRow{}
	models := map[string]*FerrySettlementRow{}
	var batch []model.Log
	err = query.FindInBatches(&batch, ferrySettlementBatchSize, func(_ *gorm.DB, _ int) error {
		for i := range batch {
			log := &batch[i]
			channel := channels[log.ChannelId]
			if channel == nil {
				channel = newChannelSettlementRow(log.ChannelId, config, discount)
				channels[log.ChannelId] = channel
			}

			downstream := float64(log.Quota) / common.QuotaPerUnit
			official := downstream / logGroupRatio(log.Other)
			upstreamUSD := official * channel.Discount
			native := upstreamUSD
			if channel.Currency == FerryCurrencyCNY {
				native = upstreamUSD * channel.ExchangeRate
			}
			channel.UpstreamNative += native
			report.PayableByCurrency[channel.Currency] += native
			channel.add(log, downstream, official, upstreamUSD)
			report.Total.add(log, downstream, official, upstreamUSD)
			settlementRow(users, log.Username).add(log, downstream, official, upstreamUSD)
			settlementRow(models, log.ModelName).add(log, downstream, official, upstreamUSD)
		}
		return nil
	}).Error
	if err != nil {
		return nil, err
	}
	report.ByUser = sortedSettlementRows(users)
	report.ByModel = sortedSettlementRows(models)
	report.ByChannel = make([]FerryChannelSettlementRow, 0, len(channels))
	for _, row := range channels {
		if !row.CostConfigured && row.ChannelExists {
			report.UnconfiguredChannels++
		}
		report.ByChannel = append(report.ByChannel, *row)
	}
	sort.Slice(report.ByChannel, func(i, j int) bool {
		if report.ByChannel[i].DownstreamUSD != report.ByChannel[j].DownstreamUSD {
			return report.ByChannel[i].DownstreamUSD > report.ByChannel[j].DownstreamUSD
		}
		return report.ByChannel[i].ChannelID < report.ByChannel[j].ChannelID
	})
	return report, nil
}

// newChannelSettlementRow starts a channel's row with its configured cost,
// or with FERRY_UPSTREAM_DISCOUNT in USD when it has none.
func newChannelSettlementRow(channelID int, config FerrySettlementConfig, discount float64) *FerryChannelSettlementRow {
	row := &FerryChannelSettlementRow{ChannelID: channelID, Currency: FerryCurrencyUSD, Discount: discount}
	if cost, ok := config.Channels[strconv.Itoa(channelID)]; ok {
		row.CostConfigured = true
		row.Currency = cost.Currency
		row.Discount = cost.Discount
		row.ExchangeRate = cost.ExchangeRate
	}
	return row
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
