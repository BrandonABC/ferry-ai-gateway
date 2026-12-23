package router

import (
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/stretchr/testify/assert"
)

const testIndexPage = `<html><head>
    <title>New API</title>
    <meta name="title" content="New API" />
    <meta
      name="description"
      content="Unified AI API gateway and admin dashboard."
    />
  <link rel="icon" href="/favicon.ico"></head><body></body></html>`

func TestRenderIndexPage(t *testing.T) {
	oldName, oldDesc, oldLogo, oldImage := common.SystemName, common.SiteDescription, common.Logo, common.SitePreviewImage
	t.Cleanup(func() {
		common.SystemName, common.SiteDescription, common.Logo, common.SitePreviewImage = oldName, oldDesc, oldLogo, oldImage
	})

	t.Run("site settings replace title, description and icon", func(t *testing.T) {
		common.SystemName, common.SiteDescription, common.Logo = "Ferry <AI>", "One API for every model", "https://example.com/logo.svg"
		page := string(renderIndexPage([]byte(testIndexPage)))
		assert.Contains(t, page, `<title>Ferry &lt;AI&gt;</title>`)
		assert.Contains(t, page, `<meta name="title" content="Ferry &lt;AI&gt;" />`)
		assert.Contains(t, page, `<meta name="description" content="One API for every model" />`)
		assert.Contains(t, page, `<link rel="icon" href="https://example.com/logo.svg">`)
		assert.Contains(t, page, `<meta property="og:image" content="https://example.com/logo.svg" />`)
		assert.NotContains(t, page, "Unified AI API gateway")
		assert.Contains(t, page, `/>`+"\n"+`</head>`)
	})

	t.Run("preview image replaces the logo in og:image only", func(t *testing.T) {
		common.SystemName, common.Logo, common.SitePreviewImage = "Ferry AI", "https://example.com/logo.svg", "https://example.com/preview.png"
		page := string(renderIndexPage([]byte(testIndexPage)))
		assert.Contains(t, page, `<meta property="og:image" content="https://example.com/preview.png" />`)
		assert.Contains(t, page, `<link rel="icon" href="https://example.com/logo.svg">`)
		assert.NotContains(t, page, `og:image" content="https://example.com/logo.svg"`)
	})

	t.Run("unset description and logo keep the build defaults", func(t *testing.T) {
		common.SitePreviewImage = ""
		common.SystemName, common.SiteDescription, common.Logo = "Ferry AI", "", ""
		page := string(renderIndexPage([]byte(testIndexPage)))
		assert.Contains(t, page, `<title>Ferry AI</title>`)
		assert.Contains(t, page, "Unified AI API gateway and admin dashboard.")
		assert.Contains(t, page, `<link rel="icon" href="/favicon.ico">`)
		assert.NotContains(t, page, "og:image")
	})

	t.Run("input page is not modified", func(t *testing.T) {
		common.SystemName = "Ferry AI"
		original := []byte(testIndexPage)
		renderIndexPage(original)
		assert.Equal(t, testIndexPage, string(original))
	})
}
