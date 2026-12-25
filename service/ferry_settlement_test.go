package service

import (
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestBuildFerrySettlementReport(t *testing.T) {
	require.NoError(t, model.LOG_DB.Where("1 = 1").Delete(&model.Log{}).Error)
	t.Cleanup(func() { model.LOG_DB.Where("1 = 1").Delete(&model.Log{}) })
	oldQuotaPerUnit := common.QuotaPerUnit
	common.QuotaPerUnit = 500000
	t.Cleanup(func() { common.QuotaPerUnit = oldQuotaPerUnit })

	logs := []model.Log{
		// $2.40 charged at group ratio 1.2: $2.00 at the official price.
		{Type: model.LogTypeConsume, CreatedAt: 100, Username: "alice", ModelName: "m1", Quota: 1200000, PromptTokens: 10, CompletionTokens: 5, Other: `{"group_ratio":1.2}`},
		// No group ratio recorded: the charge is the official price.
		{Type: model.LogTypeConsume, CreatedAt: 200, Username: "bob", ModelName: "m1", Quota: 500000, Other: ``},
		// Outside the window and not a consume log: both ignored.
		{Type: model.LogTypeConsume, CreatedAt: 900, Username: "alice", ModelName: "m1", Quota: 500000},
		{Type: model.LogTypeTopup, CreatedAt: 150, Username: "alice", Quota: 500000},
	}
	require.NoError(t, model.LOG_DB.Create(&logs).Error)

	t.Run("discount from environment", func(t *testing.T) {
		t.Setenv(ferryUpstreamDiscountEnv, "0.5")
		report, err := BuildFerrySettlementReport(1, 500)
		require.NoError(t, err)
		assert.True(t, report.DiscountConfigured)
		assert.Equal(t, 2, report.Total.Requests)
		assert.InDelta(t, 3.4, report.Total.DownstreamUSD, 1e-9)
		assert.InDelta(t, 3.0, report.Total.OfficialUSD, 1e-9)
		assert.InDelta(t, 1.5, report.Total.UpstreamUSD, 1e-9)
		assert.InDelta(t, 1.9, report.Total.MarginUSD, 1e-9)
		require.Len(t, report.ByUser, 2)
		assert.Equal(t, "alice", report.ByUser[0].Name)
		assert.InDelta(t, 1.0, report.ByUser[0].UpstreamUSD, 1e-9)
		require.Len(t, report.ByModel, 1)
		assert.Equal(t, 2, report.ByModel[0].Requests)
	})

	for _, value := range []string{"", "abc", "0", "1.5"} {
		t.Run("unusable discount "+value+" falls back to the official price", func(t *testing.T) {
			t.Setenv(ferryUpstreamDiscountEnv, value)
			report, err := BuildFerrySettlementReport(1, 500)
			require.NoError(t, err)
			assert.False(t, report.DiscountConfigured)
			assert.InDelta(t, 3.0, report.Total.UpstreamUSD, 1e-9)
		})
	}
}

func TestFerrySettlementChannelCosts(t *testing.T) {
	require.NoError(t, model.LOG_DB.Where("1 = 1").Delete(&model.Log{}).Error)
	require.NoError(t, model.DB.Where("1 = 1").Delete(&model.Channel{}).Error)
	t.Cleanup(func() {
		model.LOG_DB.Where("1 = 1").Delete(&model.Log{})
		model.DB.Where("1 = 1").Delete(&model.Channel{})
	})
	oldQuotaPerUnit, oldConfig := common.QuotaPerUnit, common.FerrySettlementConfig
	common.QuotaPerUnit = 500000
	t.Cleanup(func() {
		common.QuotaPerUnit = oldQuotaPerUnit
		common.FerrySettlementConfig = oldConfig
	})
	t.Setenv(ferryUpstreamDiscountEnv, "0.9")

	channels := []model.Channel{{Id: 1, Name: "usd-line"}, {Id: 2, Name: "cny-line"}, {Id: 3, Name: "idle-line"}}
	require.NoError(t, model.DB.Create(&channels).Error)
	logs := []model.Log{
		// $2.00 official on the USD channel.
		{Type: model.LogTypeConsume, CreatedAt: 100, Username: "alice", ModelName: "m1", ChannelId: 1, Quota: 1000000},
		// $1.20 charged at ratio 1.2: $1.00 official on the CNY channel.
		{Type: model.LogTypeConsume, CreatedAt: 100, Username: "alice", ModelName: "m1", ChannelId: 2, Quota: 600000, Other: `{"group_ratio":1.2}`},
		// $1.00 official on a channel that was deleted.
		{Type: model.LogTypeConsume, CreatedAt: 100, Username: "bob", ModelName: "m2", ChannelId: 9, Quota: 500000},
	}
	require.NoError(t, model.LOG_DB.Create(&logs).Error)
	common.FerrySettlementConfig = `{"channels":{"1":{"currency":"USD","discount":0.6},"2":{"currency":"CNY","discount":0.5,"exchange_rate":7}}}`

	report, err := BuildFerrySettlementReport(0, 0)
	require.NoError(t, err)
	rows := map[int]FerryChannelSettlementRow{}
	for _, row := range report.ByChannel {
		rows[row.ChannelID] = row
	}
	require.Len(t, rows, 4)

	assert.Equal(t, "usd-line", rows[1].Name)
	assert.InDelta(t, 1.2, rows[1].UpstreamNative, 1e-9)
	assert.InDelta(t, 1.2, rows[1].UpstreamUSD, 1e-9)
	assert.InDelta(t, 0.8, rows[1].MarginUSD, 1e-9)

	// 50% of $1.00 official, paid in CNY at the channel's own rate of 7, and
	// compared in dollars at that same rate.
	assert.Equal(t, "CNY", rows[2].Currency)
	assert.InDelta(t, 3.5, rows[2].UpstreamNative, 1e-9)
	assert.InDelta(t, 0.5, rows[2].UpstreamUSD, 1e-9)
	assert.InDelta(t, 0.7, rows[2].MarginUSD, 1e-9)

	// No cost of its own: the environment discount in USD.
	assert.False(t, rows[9].ChannelExists)
	assert.False(t, rows[9].CostConfigured)
	assert.InDelta(t, 0.9, rows[9].UpstreamUSD, 1e-9)

	assert.True(t, rows[3].ChannelExists)
	assert.Equal(t, 0, rows[3].Requests)
	assert.Equal(t, 1, report.UnconfiguredChannels)

	assert.InDelta(t, 2.6, report.Total.UpstreamUSD, 1e-9)
	assert.InDelta(t, 4.2-2.6, report.Total.MarginUSD, 1e-9)
	assert.InDelta(t, 2.1, report.PayableByCurrency["USD"], 1e-9)
	assert.InDelta(t, 3.5, report.PayableByCurrency["CNY"], 1e-9)
	require.Len(t, report.ByUser, 2)
	assert.Equal(t, "alice", report.ByUser[0].Name)
	assert.InDelta(t, 1.7, report.ByUser[0].UpstreamUSD, 1e-9)
}

func TestSetFerryChannelCosts(t *testing.T) {
	require.NoError(t, model.DB.AutoMigrate(&model.Option{}))
	oldConfig, oldOptions := common.FerrySettlementConfig, common.OptionMap
	common.OptionMap = map[string]string{}
	t.Cleanup(func() {
		common.FerrySettlementConfig = oldConfig
		common.OptionMap = oldOptions
	})
	common.FerrySettlementConfig = `{"channels":{"9":{"currency":"USD","discount":0.5}}}`

	cny := &FerryChannelCost{Currency: "CNY", Discount: 0.6, ExchangeRate: 7.2}
	require.NoError(t, SetFerryChannelCosts([]int{4, 5}, cny))
	for _, id := range []int{4, 5, 9} {
		cost, err := GetFerryChannelCost(id)
		require.NoError(t, err)
		require.NotNil(t, cost, id)
	}

	// A USD cost drops any exchange rate sent with it.
	require.NoError(t, SetFerryChannelCosts([]int{4}, &FerryChannelCost{Currency: "USD", Discount: 0.7, ExchangeRate: 7}))
	cost, err := GetFerryChannelCost(4)
	require.NoError(t, err)
	assert.Equal(t, FerryChannelCost{Currency: "USD", Discount: 0.7}, *cost)

	require.NoError(t, SetFerryChannelCosts([]int{5}, nil))
	cost, err = GetFerryChannelCost(5)
	require.NoError(t, err)
	assert.Nil(t, cost)

	// An invalid cost changes nothing.
	assert.Error(t, SetFerryChannelCosts([]int{9}, &FerryChannelCost{Currency: "CNY", Discount: 0.6}))
	cost, err = GetFerryChannelCost(9)
	require.NoError(t, err)
	assert.Equal(t, FerryChannelCost{Currency: "USD", Discount: 0.5}, *cost)
}

func TestValidateFerrySettlementConfig(t *testing.T) {
	cases := map[string]bool{
		``: true,
		`{"channels":{"5":{"currency":"CNY","discount":0.6,"exchange_rate":7.2}}}`: true,
		`{"channels":{"1":{"currency":"USD","discount":0.6}}}`:                     true,
		`not json`: false,
		`{"channels":{"1":{"currency":"EUR","discount":0.6}}}`:                    false,
		`{"channels":{"1":{"currency":"USD","discount":0}}}`:                      false,
		`{"channels":{"1":{"currency":"CNY","discount":0.6}}}`:                    false,
		`{"channels":{"x":{"currency":"USD","discount":0.6}}}`:                    false,
		`{"channels":{"1":{"currency":"CNY","discount":0.6,"exchange_rate":-7}}}`: false,
	}
	for raw, valid := range cases {
		err := ValidateFerrySettlementConfig(raw)
		if valid {
			assert.NoError(t, err, raw)
		} else {
			assert.Error(t, err, raw)
		}
	}
}
