"""Local UI checks. Run next to a static server on port 8080."""
import os
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
 p=b.new_page(viewport={"width":360,"height":800},is_mobile=True,has_touch=True,service_workers="block")
 p.set_default_timeout(6000)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 host="http://127.0.0.1:8080"
 def route(r):
  u=r.request.url
  if u.startswith(host+"/api/"):return r.fulfill(json={"titles":[],"servers":[]})
  if u.startswith(host):
   if r.request.resource_type=="document":return r.fulfill(path="index.html")
   return r.continue_()
  if "catalog/" in u:return r.fulfill(json={"metas":[]})
  return r.fulfill(status=204)
 p.route("**/*",route)
 p.goto(host+"/",wait_until="domcontentloaded")
 p.wait_for_selector("nav")
 assert set(p.locator("nav a").evaluate_all("a=>a.map(x=>x.pathname)"))=={"/","/movies","/tv","/search","/list"}
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
 p.evaluate("""()=>{for(let i=0;i<14;i++)localStorage['resume:tt123'+i+':test']=JSON.stringify({seconds:42,savedAt:i,item:{name:'Test '+i,id:'tt123'+i,type:'movie'}});localStorage.cineverse='["his_girl_friday"]'}""")
 p.reload(wait_until="domcontentloaded")
 row=p.locator("section").filter(has=p.get_by_text("Continue Watching",exact=True))
 expect(row.locator(".card")).to_have_count(12)
 expect(row.locator("strong").first).to_have_text("Test 13")
 p.locator('header a[href="/settings"]').click()
 p.on("dialog",lambda d:d.accept())
 p.get_by_text("Clear Continue Watching",exact=True).click()
 assert p.evaluate('localStorage.cineverse&&Object.keys(localStorage).every(k=>!k.startsWith("resume:"))')
 p.locator('nav a[href="/search"]').click()
 field=p.locator('[name=q]')
 field.fill("his girl")
 expect(p.locator(".grid .card")).to_have_count(1)
 field.press("Enter")
 expect(p).to_have_url(host+"/search?q=his+girl")
 field.press("ArrowDown")
 p.keyboard.press("Enter")
 expect(p.locator("article h1")).to_contain_text("His Girl Friday")
 assert p.locator(".cvGenres a").count()
 assert p.locator("article .row a").count()
 assert p.locator("#cv-schema").count()==1
 p.go_back()
 expect(p.locator("#cv-schema")).to_have_count(0)
 assert not errors,errors
 print("PASS mobile nav, continue cap, clear, bookmarks, debounced search, keyboard, H1 and schema cleanup")
 b.close()
