"""Run with a static server on port 8080. All external requests are fixtures."""
from playwright.sync_api import sync_playwright, expect
import os, time

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p=b.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,service_workers="block")
    errors=[]; held=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    host="http://127.0.0.1:8080"
    def route(r):
        u=r.request.url
        if "static.cloudflareinsights.com" in u:return r.fulfill(body="",content_type="application/javascript")
        if u.startswith(host+"/api/servers"):
            return r.fulfill(json={"servers":[{"id":"test"+str(n),"name":"Server "+str(n),"url":"https://s"+str(n)+".example/embed"} for n in range(1,4)]})
        if u.startswith(host+"/api/studio"):return r.fulfill(json={"titles":[]})
        if u.startswith(host):
            if r.request.resource_type=="document":return r.fulfill(path="index.html")
            return r.continue_()
        if "meta/movie" in u:return r.fulfill(json={"meta":{"id":"tt0111161","type":"movie","name":"The Shawshank Redemption","trailers":[{"source":"PLl99DlL6b4"}]}})
        if "catalog/" in u:return r.fulfill(json={"metas":[]})
        if "s1.example" in u:return held.append(r)
        return r.fulfill(body="ok",content_type="text/html")
    p.route("**/*",route)
    p.goto(host+"/movie/tt0111161",wait_until="domcontentloaded")
    def tap(label):p.locator(".shade").get_by_role("button",name=label,exact=True).first.click()
    expect(p.locator(".cvServers button")).to_have_count(4)
    assert p.locator("head link[rel=preconnect]").count()==2
    assert p.locator("article").evaluate("a=>a.scrollWidth<=a.clientWidth")
    tap("▶ Play")
    start=time.monotonic()
    expect(p.locator("iframe")).to_have_attribute("src","https://s2.example/embed",timeout=23000)
    elapsed=time.monotonic()-start
    held.pop().abort()
    assert 19<elapsed<23,elapsed
    print("Timeout",round(elapsed,2),flush=True)
    p.locator(".screen input").fill("12:34")
    tap("Save time")
    tap("Server slow")
    expect(p.locator("iframe")).to_have_attribute("src","https://s3.example/embed")
    tap("Server slow")
    expect(p.locator(".cvFallback a")).to_have_count(4)
    tap("Server 2")
    tap("Resume from 12:34")
    expect(p.locator(".cvNote")).to_contain_text("12:34")
    tap("Start over")
    assert p.evaluate('localStorage.getItem("resume:tt0111161:test2")') is None
    tap("Trailer")
    expect(p.locator("iframe")).to_have_attribute("src","https://www.youtube-nocookie.com/embed/PLl99DlL6b4?autoplay=1&playsinline=1&rel=0")
    tap("Close")
    expect(p.locator("iframe")).to_have_count(0)
    expect(p.locator("head link[rel=preconnect]")).to_have_count(0)
    assert not errors,errors
    print("PASS mobile failover, fallback, bookmarks, trailer and cleanup")
    p.wait_for_timeout(400)
    b.close()
