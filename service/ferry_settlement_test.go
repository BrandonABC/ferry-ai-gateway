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
