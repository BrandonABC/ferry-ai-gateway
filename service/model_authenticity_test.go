package service

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestAuthenticityResponsesURL(t *testing.T) {
	assert.Equal(t, "https://api.openai.com/v1/responses", authenticityResponsesURL("https://api.openai.com"))
	assert.Equal(t, "https://example.com/v1/responses", authenticityResponsesURL(" https://example.com/v1/ "))
}

func TestAuthenticityVerdict(t *testing.T) {
	for _, tc := range []struct {
		name    string
		checks  []AuthenticityCheck
		verdict string
		failed  []string
	}{
		{"all pass", []AuthenticityCheck{{ID: "tokenizer", Pass: true}, {ID: "cache", Pass: true}}, "consistent_with_claimed_model", []string{}},
		{"feature check fails", []AuthenticityCheck{{ID: "cache", Pass: false}, {ID: "reasoning", Pass: true}}, "suspicious", []string{"cache"}},
		{"hidden input on tiny request", []AuthenticityCheck{{ID: "hidden_input", Pass: false}}, "likely_substituted_or_downgraded", []string{"hidden_input"}},
		{"hidden input on cache prefix", []AuthenticityCheck{{ID: "cache", Pass: true}, {ID: "hidden_input_cache", Pass: false}}, "likely_substituted_or_downgraded", []string{"hidden_input_cache"}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			verdict, failed := authenticityVerdict(tc.checks)
			assert.Equal(t, tc.verdict, verdict)
			assert.Equal(t, tc.failed, failed)
		})
	}
}

func TestAuthenticityUsageFallbacks(t *testing.T) {
	usage := authenticityUsage{PromptTokens: 12}
	usage.PromptDetails.CachedTokens = 4
	usage.PromptDetails.CacheWriteTokens = 3
	assert.Equal(t, 12, usage.inputTokens())
	assert.Equal(t, 4, usage.cachedTokens())
	assert.Equal(t, 3, usage.cacheWriteTokens())
}
