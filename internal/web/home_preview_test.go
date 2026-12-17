package web

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/gin-gonic/gin"
)

func TestHomeShareMetadata(t *testing.T) {
	const index = "<html><head><title></title></head><body><div id=app></div></body></html>"
	site := map[string]any{
		"brand": map[string]any{"site_name": "Store", "site_logo": "/uploads/logo.png", "site_url": "https://store.test/"},
		"seo": map[string]any{
			"title":            map[string]any{"zh-CN": "卡小铺", "en-US": "Shop & Gifts"},
			"description":      map[string]any{"zh-CN": "教程", "en-US": `"><em>shop</em>`},
			"default_og_image": "data:text/html,not-an-image",
		},
	}
	r := gin.New()
	reads := 0
	err := RegisterUser(r, fstest.MapFS{"index.html": {Data: []byte(index)}}, func(*gin.Context) map[string]any {
		reads++
		return site
	})
	if err != nil {
		t.Fatal(err)
	}
	get := func(path string) string {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		req.Header.Set("Accept-Language", "en-US")
		req.Header.Set("User-Agent", "TelegramBot (like TwitterBot)")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("%s: %d", path, w.Code)
		}
		return w.Body.String()
	}
	body := get("/?utm_source=telegram")
	for _, want := range []string{"<title>Shop &amp; Gifts</title>", `property="og:description" content="&#34;&gt;&lt;em&gt;shop&lt;/em&gt;"`, `property="og:image" content="https://store.test/uploads/logo.png"`, `property="og:url" content="https://store.test/"`, `<div id=app></div>`} {
		if !strings.Contains(body, want) {
			t.Errorf("missing %s in %s", want, body)
		}
	}
	if !strings.Contains(get("/?lang=zh-CN"), "<title>卡小铺</title>") {
		t.Fatal("missing Chinese homepage title")
	}
	if get("/blog/tutorial") != index || get("/products/example") != index || get("/index.html") != index || reads != 2 {
		t.Fatal("only the homepage should read the share settings or receive tags")
	}
	site = nil
	if get("/") != index {
		t.Fatal("empty settings must still serve the storefront")
	}
}
