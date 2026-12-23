package service

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/tokenkit"
)

const (
	authenticityTinyPrompt  = "Please reply with OK only."
	authenticityTokenBase   = "Count test baseline. Reply with OK only."
	authenticityOverheadMax = 40
	authenticityCacheTokens = 4096
	authenticityHTTPTimeout = 90 * time.Second
)

type AuthenticityCheck struct {
	ID     string `json:"id"`
	Pass   bool   `json:"pass"`
	Detail string `json:"detail"`
}

type AuthenticityReport struct {
	ChannelID      int                 `json:"channel_id"`
	ChannelName    string              `json:"channel_name"`
	RequestedModel string              `json:"requested_model"`
	ReturnedModel  string              `json:"returned_model"`
	Verdict        string              `json:"verdict"`
	Failed         []string            `json:"failed"`
	Checks         []AuthenticityCheck `json:"checks"`
	Note           string              `json:"note"`
}

type authenticityUsage struct {
	InputTokens  int `json:"input_tokens"`
	OutputTokens int `json:"output_tokens"`
	PromptTokens int `json:"prompt_tokens"`
	InputDetails struct {
		CachedTokens     int `json:"cached_tokens"`
		CacheWriteTokens int `json:"cache_write_tokens"`
	} `json:"input_tokens_details"`
	PromptDetails struct {
		CachedTokens     int `json:"cached_tokens"`
		CacheWriteTokens int `json:"cache_write_tokens"`
	} `json:"prompt_tokens_details"`
	OutputDetails struct {
		ReasoningTokens int `json:"reasoning_tokens"`
	} `json:"output_tokens_details"`
}

type authenticityResponse struct {
	Model  string            `json:"model"`
	Usage  authenticityUsage `json:"usage"`
	Output []struct {
		Type    string `json:"type"`
		Content []struct {
			Type string `json:"type"`
			Text string `json:"text"`
		} `json:"content"`
	} `json:"output"`
	Error any `json:"error"`
}

func (u authenticityUsage) inputTokens() int {
	if u.InputTokens > 0 {
		return u.InputTokens
	}
	return u.PromptTokens
}

func (u authenticityUsage) cachedTokens() int {
	if u.InputDetails.CachedTokens > 0 {
		return u.InputDetails.CachedTokens
	}
	return u.PromptDetails.CachedTokens
}

func (u authenticityUsage) cacheWriteTokens() int {
	if u.InputDetails.CacheWriteTokens > 0 {
		return u.InputDetails.CacheWriteTokens
	}
	return u.PromptDetails.CacheWriteTokens
}

func authenticityResponsesURL(base string) string {
	base = strings.TrimRight(strings.TrimSpace(base), "/")
	if strings.HasSuffix(base, "/v1") {
		return base + "/responses"
	}
	return base + "/v1/responses"
}

func authenticityCachePrefix(modelName, marker string, target int) string {
	header := "CACHE-MARKER " + marker
	lines := []string{header}
	for i := 0; tokenkit.Count(modelName, strings.Join(lines, "\n")) < target; i++ {
		lines = append(lines, fmt.Sprintf("cache-line-%05d The archive keeps a stable prefix for billing checks.", i))
		if i > 20000 {
			break
		}
	}
	return strings.Join(lines, "\n")
}

func extractAuthenticityText(resp authenticityResponse) string {
	var b strings.Builder
	for _, item := range resp.Output {
		if item.Type != "message" {
			continue
		}
		for _, part := range item.Content {
			if part.Type == "output_text" || part.Type == "text" {
				b.WriteString(part.Text)
			}
		}
	}
	return b.String()
}

func callAuthenticityUpstream(ctx context.Context, client *http.Client, baseURL, key string, payload map[string]any) (authenticityResponse, int, error) {
	body, err := common.Marshal(payload)
	if err != nil {
		return authenticityResponse{}, 0, err
	}
	ctx, cancel := context.WithTimeout(ctx, authenticityHTTPTimeout)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, authenticityResponsesURL(baseURL), bytes.NewReader(body))
	if err != nil {
		return authenticityResponse{}, 0, err
	}
	req.Header.Set("Authorization", "Bearer "+key)
	req.Header.Set("Content-Type", "application/json")
	resp, err := client.Do(req)
	if err != nil {
		return authenticityResponse{}, 0, err
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
	if err != nil {
		return authenticityResponse{}, resp.StatusCode, err
	}
	var parsed authenticityResponse
	if err := common.Unmarshal(raw, &parsed); err != nil {
		return authenticityResponse{}, resp.StatusCode, fmt.Errorf("upstream returned non-JSON (%d)", resp.StatusCode)
	}
	if resp.StatusCode != http.StatusOK {
		return parsed, resp.StatusCode, fmt.Errorf("upstream status %d", resp.StatusCode)
	}
	return parsed, resp.StatusCode, nil
}

func authenticityVerdict(checks []AuthenticityCheck) (string, []string) {
	failed := make([]string, 0)
	for _, check := range checks {
		if !check.Pass {
			failed = append(failed, check.ID)
		}
	}
	if len(failed) == 0 {
		return "consistent_with_claimed_model", failed
	}
	for _, id := range failed {
		if id == "tokenizer" || id == "hidden_input" || id == "hidden_input_cache" || id == "model_echo" {
			return "likely_substituted_or_downgraded", failed
		}
	}
	return "suspicious", failed
}

// ProbeChannelAuthenticity sends a small fixed suite to one upstream channel
// and scores whether the returned usage and behavior match the claimed model.
func ProbeChannelAuthenticity(ctx context.Context, channel *model.Channel, modelName string) (*AuthenticityReport, error) {
	if channel == nil {
		return nil, fmt.Errorf("channel is required")
	}
	modelName = strings.TrimSpace(modelName)
	if modelName == "" {
		if channel.TestModel != nil && strings.TrimSpace(*channel.TestModel) != "" {
			modelName = strings.TrimSpace(*channel.TestModel)
		} else if models := channel.GetModels(); len(models) > 0 {
			modelName = strings.TrimSpace(models[0])
		}
	}
	if modelName == "" {
		return nil, fmt.Errorf("model is required")
	}
	key, _, keyErr := channel.GetNextEnabledKey()
	if keyErr != nil {
		return nil, keyErr
	}
	if strings.TrimSpace(key) == "" {
		return nil, fmt.Errorf("channel key is empty")
	}
	baseURL := channel.GetBaseURL()
	if strings.TrimSpace(baseURL) == "" {
		return nil, fmt.Errorf("channel base URL is empty")
	}
	setting := channel.GetSetting()
	client, err := GetHttpClientWithProxySettings(setting.Proxy, setting)
	if err != nil {
		return nil, err
	}

	report := &AuthenticityReport{
		ChannelID:      channel.Id,
		ChannelName:    channel.Name,
		RequestedModel: modelName,
		Note:           "These checks collect evidence. A pass means no mismatch was seen. They do not replace an official side-by-side comparison.",
	}

	tiny, _, err := callAuthenticityUpstream(ctx, client, baseURL, key, map[string]any{
		"model":             modelName,
		"input":             authenticityTinyPrompt,
		"max_output_tokens": 16,
		"stream":            false,
	})
	if err != nil {
		return nil, err
	}
	report.ReturnedModel = tiny.Model
	localTiny := tokenkit.Count(modelName, authenticityTinyPrompt)
	overhead := tiny.Usage.inputTokens() - localTiny
	report.Checks = append(report.Checks, AuthenticityCheck{
		ID:     "model_echo",
		Pass:   tiny.Model == "" || tiny.Model == modelName,
		Detail: fmt.Sprintf("requested %s, returned %s", modelName, tiny.Model),
	})
	report.Checks = append(report.Checks, AuthenticityCheck{
		ID:     "hidden_input",
		Pass:   overhead <= authenticityOverheadMax,
		Detail: fmt.Sprintf("tiny request reported %d, local %d, overhead %d", tiny.Usage.inputTokens(), localTiny, overhead),
	})

	baseResp, _, err := callAuthenticityUpstream(ctx, client, baseURL, key, map[string]any{
		"model":             modelName,
		"input":             authenticityTokenBase,
		"max_output_tokens": 16,
		"stream":            false,
	})
	if err != nil {
		return nil, err
	}
	variants := []struct {
		name  string
		extra string
	}{
		{"chinese", " 今天天气很好，我们去公园散步。"},
		{"emoji", " 🙂🚀✨🔥"},
		{"code", " def add(a, b):\n    return a + b\n"},
	}
	hits := 0
	details := make([]string, 0, len(variants))
	for _, variant := range variants {
		resp, _, callErr := callAuthenticityUpstream(ctx, client, baseURL, key, map[string]any{
			"model":             modelName,
			"input":             authenticityTokenBase + variant.extra,
			"max_output_tokens": 16,
			"stream":            false,
		})
		if callErr != nil {
			return nil, callErr
		}
		reported := resp.Usage.inputTokens() - baseResp.Usage.inputTokens()
		local := tokenkit.Count(modelName, authenticityTokenBase+variant.extra) - tokenkit.Count(modelName, authenticityTokenBase)
		if reported == local {
			hits++
		}
		details = append(details, fmt.Sprintf("%s reported %d local %d", variant.name, reported, local))
	}
	report.Checks = append(report.Checks, AuthenticityCheck{
		ID:     "tokenizer",
		Pass:   hits >= 2,
		Detail: fmt.Sprintf("%d/3 deltas matched; %s", hits, strings.Join(details, "; ")),
	})

	marker := fmt.Sprintf("%d", time.Now().UnixNano())
	prefix := authenticityCachePrefix(modelName, marker, authenticityCacheTokens)
	cachePayload := func(userText string) map[string]any {
		return map[string]any{
			"model": modelName,
			"input": []map[string]any{
				{"role": "developer", "content": []map[string]any{{"type": "input_text", "text": prefix}}},
				{"role": "user", "content": []map[string]any{{"type": "input_text", "text": userText}}},
			},
			"max_output_tokens": 32,
			"stream":            false,
			"prompt_cache_key":  "ferry-authenticity-" + marker,
			"prompt_cache_options": map[string]any{
				"mode": "implicit",
				"ttl":  "30m",
			},
		}
	}
	writeResp, _, err := callAuthenticityUpstream(ctx, client, baseURL, key, cachePayload("Reply with WRITE only."))
	if err != nil {
		return nil, err
	}
	hitResp, _, err := callAuthenticityUpstream(ctx, client, baseURL, key, cachePayload("Reply with HIT only."))
	if err != nil {
		return nil, err
	}
	localPrefix := tokenkit.Count(modelName, prefix)
	cacheOverhead := writeResp.Usage.inputTokens() - localPrefix
	report.Checks = append(report.Checks, AuthenticityCheck{
		ID: "cache",
		Pass: writeResp.Usage.cacheWriteTokens() > 0 &&
			hitResp.Usage.cachedTokens() > 0 &&
			writeResp.Usage.cachedTokens() == 0,
		Detail: fmt.Sprintf(
			"write input=%d write=%d hit=%d; hit input=%d cached=%d write=%d",
			writeResp.Usage.inputTokens(),
			writeResp.Usage.cacheWriteTokens(),
			writeResp.Usage.cachedTokens(),
			hitResp.Usage.inputTokens(),
			hitResp.Usage.cachedTokens(),
			hitResp.Usage.cacheWriteTokens(),
		),
	})
	if cacheOverhead > authenticityOverheadMax+32 {
		report.Checks = append(report.Checks, AuthenticityCheck{
			ID:     "hidden_input_cache",
			Pass:   false,
			Detail: fmt.Sprintf("cache prefix reported %d, local %d, overhead %d", writeResp.Usage.inputTokens(), localPrefix, cacheOverhead),
		})
	}

	reasonResp, _, err := callAuthenticityUpstream(ctx, client, baseURL, key, map[string]any{
		"model":             modelName,
		"input":             "What is 17*19? Reply with the number only.",
		"max_output_tokens": 2048,
		"stream":            false,
		"reasoning":         map[string]any{"effort": "low"},
	})
	if err != nil {
		return nil, err
	}
	reasonText := strings.TrimSpace(extractAuthenticityText(reasonResp))
	report.Checks = append(report.Checks, AuthenticityCheck{
		ID:     "reasoning",
		Pass:   reasonText == "323",
		Detail: fmt.Sprintf("text=%s reasoning_tokens=%d", reasonText, reasonResp.Usage.OutputDetails.ReasoningTokens),
	})

	schemaResp, _, err := callAuthenticityUpstream(ctx, client, baseURL, key, map[string]any{
		"model":             modelName,
		"input":             "Return the city and country of the Eiffel Tower.",
		"max_output_tokens": 64,
		"stream":            false,
		"text": map[string]any{
			"format": map[string]any{
				"type":   "json_schema",
				"name":   "place",
				"strict": true,
				"schema": map[string]any{
					"type": "object",
					"properties": map[string]any{
						"city":    map[string]any{"type": "string"},
						"country": map[string]any{"type": "string"},
					},
					"required":             []string{"city", "country"},
					"additionalProperties": false,
				},
			},
		},
	})
	if err != nil {
		return nil, err
	}
	schemaText := strings.TrimSpace(extractAuthenticityText(schemaResp))
	var place struct {
		City    string `json:"city"`
		Country string `json:"country"`
	}
	schemaOK := common.UnmarshalJsonStr(schemaText, &place) == nil && place.City != "" && place.Country != ""
	report.Checks = append(report.Checks, AuthenticityCheck{
		ID:     "json_schema",
		Pass:   schemaOK,
		Detail: schemaText,
	})

	report.Verdict, report.Failed = authenticityVerdict(report.Checks)
	return report, nil
}
