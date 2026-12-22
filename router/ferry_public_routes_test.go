package router

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/service"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// Ferry AI decides in code which public pages exist: the model square needs a
// login whatever the stored header navigation option says, and the about,
// home page content, legal and rankings endpoints are gone. The running
// version is shown to the super admin only.
func TestFerryPublicRoutesIgnoreHeaderNavigationOption(t *testing.T) {
	setupRelayRouterTestDB(t)
	require.NoError(t, model.DB.AutoMigrate(&model.UserAccessToken{}, &model.AuditLog{}, &model.PerfMetric{}, &model.Model{}, &model.Vendor{}))
	common.OptionMapRWMutex.Lock()
	previousOptions := common.OptionMap
	common.OptionMap = map[string]string{
		"HeaderNavModules": `{"pricing":{"enabled":true,"requireAuth":false},"rankings":{"enabled":true,"requireAuth":false}}`,
		"About":            "about content",
		"HomePageContent":  "home content",
	}
	common.OptionMapRWMutex.Unlock()
	t.Cleanup(func() {
		common.OptionMapRWMutex.Lock()
		common.OptionMap = previousOptions
		common.OptionMapRWMutex.Unlock()
	})
	engine := gin.New()
	SetApiRouter(engine)

	serveRecorder := func(path, bearer string) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		if bearer != "" {
			req.Header.Set("Authorization", "Bearer "+bearer)
		}
		recorder := httptest.NewRecorder()
		engine.ServeHTTP(recorder, req)
		return recorder
	}
	serve := func(path, bearer string) int {
		return serveRecorder(path, bearer).Code
	}
	tokenFor := func(name string, role int, scope string) string {
		user := model.User{Username: name, AffCode: name, Role: role, Group: "default", Status: common.UserStatusEnabled}
		require.NoError(t, model.DB.Create(&user).Error)
		suffix, err := common.GenerateRandomCharsKey(43)
		require.NoError(t, err)
		raw := model.AccessTokenPrefix + suffix
		token := model.UserAccessToken{Name: name, TokenHash: model.AccessTokenFingerprint(raw), TokenHint: model.AccessTokenHint(raw)}
		require.NoError(t, token.SetScopes([]string{scope}))
		require.NoError(t, model.CreateUserAccessToken(user.Id, &token, service.AccessTokenMaxPerUser))
		return raw
	}

	t.Run("guest cannot read the model square", func(t *testing.T) {
		for _, path := range []string{"/api/pricing", "/api/perf-metrics/summary"} {
			assert.Equal(t, http.StatusUnauthorized, serve(path, ""), path)
		}
	})

	t.Run("removed public endpoints are not served", func(t *testing.T) {
		for _, path := range []string{"/api/about", "/api/home_page_content", "/api/user-agreement", "/api/privacy-policy", "/api/rankings"} {
			assert.Equal(t, http.StatusNotFound, serve(path, ""), path)
		}
	})

	t.Run("signed-in user reads the model square", func(t *testing.T) {
		assert.Equal(t, http.StatusOK, serve("/api/pricing", tokenFor("member", common.RoleCommonUser, "profile:read")))
	})

	t.Run("public status leaves out the version and the removed page settings", func(t *testing.T) {
		recorder := serveRecorder("/api/status", "")
		require.Equal(t, http.StatusOK, recorder.Code)
		var body struct {
			Data map[string]any `json:"data"`
		}
		require.NoError(t, common.Unmarshal(recorder.Body.Bytes(), &body))
		for _, key := range []string{"version", "HeaderNavModules", "footer_html", "docs_link", "user_agreement_enabled", "privacy_policy_enabled"} {
			assert.NotContains(t, body.Data, key)
		}
	})

	t.Run("only the super admin reads the version", func(t *testing.T) {
		assert.Equal(t, http.StatusUnauthorized, serve("/api/system-info/version", ""))
		assert.Equal(t, http.StatusForbidden, serve("/api/system-info/version", tokenFor("admin", common.RoleAdminUser, "ops:read")))

		recorder := serveRecorder("/api/system-info/version", tokenFor("root", common.RoleRootUser, "ops:read"))
		require.Equal(t, http.StatusOK, recorder.Code)
		var body struct {
			Data struct {
				Version string `json:"version"`
			} `json:"data"`
		}
		require.NoError(t, common.Unmarshal(recorder.Body.Bytes(), &body))
		assert.Equal(t, common.Version, body.Data.Version)
	})
}
