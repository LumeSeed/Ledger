package web

import (
	"bytes"
	"cmp"
	"html/template"
	"net/url"
	"strings"

	"github.com/dujiao-next/internal/i18n"
	"github.com/dujiao-next/internal/platform/http/ginutil"
	"github.com/gin-gonic/gin"
)

var homeHead = template.Must(template.New("home-share").Parse(`<title>{{.Title}}</title>
<meta property="og:type" content="website">
<meta property="og:title" content="{{.Title}}">
{{with .Description}}<meta name="description" content="{{.}}">
<meta property="og:description" content="{{.}}">{{end}}
<meta property="og:url" content="{{.URL}}">
{{with .Image}}<meta property="og:image" content="{{.}}">{{end}}`))

func homeText(value any, locale string) string {
	if plain, ok := value.(string); ok {
		return strings.TrimSpace(plain)
	}
	localized, _ := value.(map[string]any)
	for _, lang := range []string{locale, i18n.LocaleZH, i18n.LocaleTW, i18n.LocaleEN} {
		if text, ok := localized[lang].(string); ok && strings.TrimSpace(text) != "" {
			return strings.TrimSpace(text)
		}
	}
	return ""
}

func webURL(raw string, base *url.URL) *url.URL {
	if raw == "" {
		return nil
	}
	u, err := url.Parse(raw)
	if err != nil {
		return nil
	}
	if base != nil {
		u = base.ResolveReference(u)
	}
	if (u.Scheme != "https" && u.Scheme != "http") || u.Hostname() == "" || u.User != nil {
		return nil
	}
	return u
}

func renderHomeIndex(c *gin.Context, index []byte, config map[string]any) []byte {
	brand, _ := config["brand"].(map[string]any)
	seo, _ := config["seo"].(map[string]any)
	locale := i18n.ResolveLocale(c)
	title := cmp.Or(homeText(seo["title"], locale), homeText(brand["site_name"], locale))
	if title == "" {
		return index
	}
	base := webURL(homeText(brand["site_url"], locale), nil)
	if base == nil {
		base = webURL(ginutil.RequestScheme(c)+"://"+c.Request.Host, nil)
	}
	if base == nil {
		return index
	}
	base = base.ResolveReference(&url.URL{Path: "/"})
	data := struct{ Title, Description, URL, Image string }{
		Title: title, URL: base.String(),
		Description: cmp.Or(homeText(seo["description"], locale), homeText(brand["site_description"], locale)),
	}
	for _, candidate := range []any{seo["default_og_image"], brand["site_logo"], brand["site_icon"]} {
		if image := webURL(homeText(candidate, locale), base); image != nil {
			data.Image = image.String()
			break
		}
	}
	var tags bytes.Buffer
	if err := homeHead.Execute(&tags, data); err != nil {
		return index
	}
	return bytes.Replace(index, []byte("<title></title>"), tags.Bytes(), 1)
}
