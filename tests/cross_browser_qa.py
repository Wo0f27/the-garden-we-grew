"""Focused Firefox/WebKit smoke; no physical device or native Safari claim."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect
import threading, json
ROOT=Path(__file__).resolve().parents[1]
KEY="the-garden-we-grew-v9"
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url="http://127.0.0.1:%s/"%server.server_port
try:
    with sync_playwright() as p:
        for name in ["firefox","webkit"]:
            browser=getattr(p,name).launch(headless=True)
            context=browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce",accept_downloads=True)
            page=context.new_page();errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(url,wait_until="networkidle")
            expect(page.locator("#app")).to_be_visible()
            page.locator("#openGate").click()
            page.locator('#gardenPath [data-scene-go="nursery"]').click()
            page.locator('#plants button[data-id="rose"][data-action="plant"]').click()
            for _ in range(4):page.locator('#plants button[data-id="rose"][data-action="water"]').click()
            page.locator('#plants button[data-id="rose"][data-action="add"]').click()
            page.locator('#nursery [data-scene-go="glassEntrance"]').click()
            page.locator("#glassDoor").click()
            page.locator('button[data-panel-size="collapsed"]').click()
            expect(page.locator("#studioWorkspace")).to_be_hidden()
            page.locator('button[data-panel-size="balanced"]').click()
            page.locator("#inspectBouquet").click()
            page.locator("#zoomIn").click()
            expect(page.locator("#inspectZoomValue")).to_have_text("125%")
            page.locator("#closeInspect").click()
            page.locator("#studio-tab-materials").click()
            page.locator('#wrap button[data-color-value="blush"]').click()
            page.locator('#paperStyleCards button[data-option-value="gingham"]').click()
            expect(page.locator('#paperStyleCards button[data-option-value="gingham"]')).to_have_attribute("aria-pressed","true")
            page.locator("#studio-tab-keepsakes").click()
            page.locator("#wrapBouquet").click()
            expect(page.locator("#bouquetArt .bouquet-heads")).to_be_visible()
            with page.expect_download() as dl:page.locator("#svg").click()
            assert dl.value.path().read_text().startswith("<svg")
            page.locator("#openCollection").click()
            page.locator("#collectionNewName").fill("Cross browser")
            page.locator("#collectionSave").click()
            expect(page.locator("#collectionGallery .collection-thumb")).to_have_count(1)
            page.locator("#closeCollection").click()
            page.locator("#openAtmosphere").click()
            page.locator('#atmosphereTimes button[data-atmosphere-value="night"]').click()
            page.locator("#closeAtmosphere").click()
            before=page.evaluate("(k)=>localStorage.getItem(k)",KEY)
            page.reload(wait_until="networkidle");expect(page.locator("#app")).to_be_visible()
            assert page.evaluate("(k)=>localStorage.getItem(k)",KEY)==before
            expect(page.locator("body")).to_have_attribute("data-garden-time","night")
            assert not errors,errors
            print(json.dumps({"engine":name,"focused_smoke":"PASS","page_errors":len(errors)}),flush=True)
            context.close();browser.close()
finally:
    server.shutdown();server.server_close()
