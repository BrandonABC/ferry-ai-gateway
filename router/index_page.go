package router

import (
	"html"
	"regexp"
	"strings"

	"github.com/QuantumNous/new-api/common"
)

var (
	indexTitleTag       = regexp.MustCompile(`<title>[^<]*</title>`)
	indexMetaTitle      = regexp.MustCompile(`(?s)<meta\s+name="title"\s+content="[^"]*"\s*/?>`)
	indexMetaDesc       = regexp.MustCompile(`(?s)<meta\s+name="description"\s+content="[^"]*"\s*/?>`)
	indexIconLink       = regexp.MustCompile(`<link rel="icon"[^>]*>`)
	indexHeadCloseTag   = []byte("</head>")
	indexOpenGraphLabel = "<!--site meta-->"
)

// renderIndexPage fills the page title, description, icon and preview image
// from the site settings, so link previews that do not run JavaScript show the
// configured site instead of the build defaults. Unset settings keep the build
// defaults; the preview image falls back to the logo.
func renderIndexPage(page []byte) []byte {
	name := strings.TrimSpace(common.SystemName)
	description := strings.TrimSpace(common.SiteDescription)
	logo := strings.TrimSpace(common.Logo)
	previewImage := strings.TrimSpace(common.SitePreviewImage)
	if previewImage == "" {
		previewImage = logo
	}

	var og strings.Builder
	if name != "" {
		escaped := html.EscapeString(name)
		page = indexTitleTag.ReplaceAllLiteral(page, []byte("<title>"+escaped+"</title>"))
		page = indexMetaTitle.ReplaceAllLiteral(page, []byte(`<meta name="title" content="`+escaped+`" />`))
		og.WriteString(`<meta property="og:title" content="` + escaped + `" />`)
		og.WriteString(`<meta property="og:site_name" content="` + escaped + `" />`)
	}
	if description != "" {
		escaped := html.EscapeString(description)
		page = indexMetaDesc.ReplaceAllLiteral(page, []byte(`<meta name="description" content="`+escaped+`" />`))
		og.WriteString(`<meta property="og:description" content="` + escaped + `" />`)
	}
	if logo != "" {
		page = indexIconLink.ReplaceAllLiteral(page, []byte(`<link rel="icon" href="`+html.EscapeString(logo)+`">`))
	}
	if previewImage != "" {
		og.WriteString(`<meta property="og:image" content="` + html.EscapeString(previewImage) + `" />`)
	}
	if og.Len() == 0 {
		return page
	}
	tags := []byte(indexOpenGraphLabel + og.String() + "\n")
	if idx := strings.Index(string(page), string(indexHeadCloseTag)); idx >= 0 {
		out := make([]byte, 0, len(page)+len(tags))
		out = append(out, page[:idx]...)
		out = append(out, tags...)
		return append(out, page[idx:]...)
	}
	return page
}
