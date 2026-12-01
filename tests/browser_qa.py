"""Actual Chromium browser smoke/regression test; isolated, no production data."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import os, threading, tempfile, json, struct, base64
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get("GARDEN_QA_OUTPUT", tempfile.mkdtemp(prefix="garden-qa-")))
OUT.mkdir(parents=True, exist_ok=True)
KEY = "the-garden-we-grew-v9"
LEGACY_KEY = "the-garden-we-grew-prototype-v1"
PEACH_GIF = "https://media.tenor.com/ZQ7fGn4s3YwAAAAj/peach-goma-paw-paw.gif"
PEACH_FIXTURE = base64.b64decode("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7")
SPECIES = ["rose","peony","tulip","daisy","sunflower","gypsophila"]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
server = ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url = "http://127.0.0.1:%s/" % server.server_port
def saved(page):
    return page.evaluate("(key)=>JSON.parse(localStorage.getItem(key))", KEY)
def fit(page):
    sizes=page.evaluate("({view:document.documentElement.clientWidth,content:document.documentElement.scrollWidth})")
    assert sizes["content"] <= sizes["view"]+1, sizes
    assert page.evaluate("()=>document.scrollingElement.scrollHeight <= document.scrollingElement.clientHeight + 1"), "document has vertical overflow"
    page.evaluate("window.scrollTo(0,document.body.scrollHeight+1000)")
    assert page.evaluate("window.scrollY")==0, "document scroll position changed"
def click(page, selector):
    page.locator(selector).click()
SCENES = ["gardenPath","nursery","glassEntrance","greenhouse","finalGarden"]
def only_scene(page,id):
    expect(page.locator("#"+id)).to_be_visible()
    for other in SCENES:
        if other != id: expect(page.locator("#"+other)).to_be_hidden()
    assert page.evaluate("window.scrollY")==0, "chapter navigation scrolled the document"
    if id in ("gardenPath","glassEntrance"):
        assert page.locator("#"+id).evaluate("el=>el.scrollHeight<=el.clientHeight+1"), "scenic chapter has overflow"
        expect(page.locator("#"+id+" .scene-caption")).to_be_in_viewport()
    if id!="finalGarden": expect(page.locator("#gardenClosing")).to_be_hidden()
def go(page,source,destination):
    click(page, f'#{source} [data-scene-go="{destination}"]')
    only_scene(page,destination)
    expect(page.locator("#petalTransition")).to_be_hidden()
    assert not page.locator("#app").evaluate("el=>el.inert"), "transition left app inert"
def plant(page, id, count=4):
    click(page, f'#plants button[data-id="{id}"][data-action="plant"]')
    for _ in range(count): click(page, f'#plants button[data-id="{id}"][data-action="water"]')
def studio(page, name):
    tab=page.locator('#studio-tab-'+name)
    tab.click()
    expect(tab).to_have_attribute("aria-pressed","true")
    expect(page.locator('#studio-'+name)).to_be_visible()
    assert page.locator(".studio-panel:visible").count()==1

def journey(browser,name,width,height,mobile=False,reduce="reduce"):
    context=browser.new_context(viewport={"width":width,"height":height},is_mobile=mobile,has_touch=mobile,device_scale_factor=1,reduced_motion=reduce,accept_downloads=True)
    page=context.new_page()
    errors=[]; requests=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda req:requests.append(req.url))
    # Isolate the single intentional sticker request; this does not verify the CDN animation.
    page.route(PEACH_GIF,lambda route:route.fulfill(status=200,content_type="image/gif",body=PEACH_FIXTURE))
    page.goto(url,wait_until="networkidle")
    expect(page.locator("#app")).to_be_visible()
    expect(page.locator(".preview-mark")).to_have_count(0)
    expect(page.locator("select[data-color-id],select#wrap,select#ribbon")).to_have_count(0)
    expect(page.locator(".edition")).to_have_count(0)
    expect(page.locator("#app footer")).to_have_count(0)
    assert page.locator(".navbar-brand").evaluate("el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return Math.abs((r.left+r.right)-(p.left+p.right))<=2}"), "navbar title not centered"
    expect(page.locator("#reset")).to_be_enabled()
    fit(page)
    page.screenshot(path=str(OUT/(name+"-entrance.png")))
    # Capture the destination viewBox at the instant the journey becomes visible.
    page.evaluate("""()=>{window.qaArrivalWidth=null;const journey=document.querySelector("#gardenJourney");new MutationObserver((changes,observer)=>{if(!journey.hidden){window.qaArrivalWidth=document.querySelector("#pathCamera").viewBox.baseVal.width;observer.disconnect()}}).observe(journey,{attributes:true,attributeFilter:["hidden"]})}""")
    click(page,"#openGate")
    if reduce=="no-preference":
        expect(page.locator("#openGate")).to_have_attribute("aria-disabled","true")
        expect(page.locator("#gardenJourney")).to_be_hidden()
        page.wait_for_function("""()=>{const w=document.querySelector("#gateCamera").viewBox.baseVal.width;return w<310&&w>110}""")
        expect(page.locator("#gardenJourney")).to_be_hidden()
        page.locator("#gateCamera").screenshot(path=str(OUT/(name+"-gate-zoom.png")))
        page.evaluate("document.querySelector('#openGate').click()")
    expect(page.locator("#gardenJourney")).to_be_visible()
    if reduce=="no-preference":
        assert 165 < page.evaluate("window.qaArrivalWidth") < 168, "destination did not arrive zoomed in"
        page.wait_for_function("""()=>{const w=document.querySelector("#pathCamera").viewBox.baseVal.width;return w>210&&w<550}""")
        expect(page.locator("#openGate")).to_have_attribute("aria-disabled","true")
        page.locator("#pathCamera").screenshot(path=str(OUT/(name+"-path-pullback.png")))
        page.evaluate("document.querySelector('#openGate').click()")
    else:
        assert page.evaluate("window.qaArrivalWidth")==600, "reduced-motion arrival zoomed"
    expect(page.locator("#pathCamera")).to_have_attribute("viewBox","0 0 600 320")
    expect(page.locator("#openGate")).not_to_have_attribute("aria-disabled","true")
    expect(page.locator("#openGate")).to_have_attribute("aria-expanded","true")
    expect(page.locator("#gateCamera")).to_have_attribute("viewBox","0 0 360 330")
    only_scene(page,"gardenPath")
    expect(page.locator("#gateIntro")).to_be_hidden()
    expect(page.locator("#distantGreenhouse")).to_be_visible()
    page.evaluate("window.scrollTo(0,document.body.scrollHeight+1000)")
    assert page.evaluate("window.scrollY")==0
    only_scene(page,"gardenPath")
    page.locator("#gardenPath .scene-picture").screenshot(path=str(OUT/(name+"-path.png")),animations="disabled")
    if reduce=="no-preference": expect(page.locator("#butterflyEffects .ambient-butterfly")).to_have_count(3)
    if reduce=="no-preference":
        # Observe the precise handoff, including opacity and the input lock.
        page.evaluate("""()=>{window.qaPetalHandoff=null;const dest=document.querySelector("#nursery");new MutationObserver((_,observer)=>{if(!dest.hidden){const overlay=document.querySelector("#petalTransition");window.qaPetalHandoff={phase:overlay.dataset.phase,opacity:getComputedStyle(overlay.querySelector(".petal-veil")).opacity,locked:document.querySelector("#app").inert,oldHidden:document.querySelector("#gardenPath").hidden};observer.disconnect()}}).observe(dest,{attributes:true,attributeFilter:["hidden"]})}""")
        click(page,'#gardenPath [data-scene-go="nursery"]')
        expect(page.locator("#petalTransition")).to_have_attribute("data-phase","covering")
        expect(page.locator("#transitionPetals .transition-petal")).to_have_count(36)
        page.evaluate("""()=>document.querySelector('#gardenPath [data-scene-go="nursery"]').click()""")
        page.wait_for_function("()=>window.qaPetalHandoff!==null")
        assert page.evaluate("window.qaPetalHandoff")=={"phase":"covered","opacity":"1","locked":True,"oldHidden":True}
        only_scene(page,"nursery")
        expect(page.locator("#petalTransition")).to_be_hidden()
        assert not page.locator("#app").evaluate("el=>el.inert")
        # Interrupt a return transition, then restore normal motion and continue.
        click(page,'#nursery [data-scene-go="gardenPath"]')
        expect(page.locator("#petalTransition")).to_have_attribute("data-phase","covering")
        page.emulate_media(reduced_motion="reduce")
        only_scene(page,"gardenPath")
        expect(page.locator("#petalTransition")).to_be_hidden()
        assert not page.locator("#app").evaluate("el=>el.inert")
        page.emulate_media(reduced_motion="no-preference")
        go(page,"gardenPath","nursery")
    else:
        go(page,"gardenPath","nursery")
        expect(page.locator("#transitionPetals .transition-petal")).to_have_count(0)
    expect(page.locator("#peachNursery")).to_be_visible()
    expect(page.locator("#peachSticker")).to_have_attribute("src",PEACH_GIF)
    if reduce=="no-preference":
        page.locator("#peachSticker").scroll_into_view_if_needed()
        page.wait_for_function("()=>document.querySelector('#peachSticker').naturalWidth>0")
    else:
        expect(page.locator(".nursery-peach")).to_be_hidden()
    expect(page.locator("#visitGreenhouse")).to_have_attribute("href","#glassEntrance")
    assert page.locator("#peachNursery").evaluate('el=>el.previousElementSibling.id==="plants"&&el.closest("#nursery")!==null')
    go(page,"nursery","glassEntrance")
    expect(page.locator("#glassEntrance")).to_be_in_viewport()
    expect(page.locator("#peachGlassGuide")).to_be_visible()
    expect(page.locator("#glassPeachSticker")).to_have_attribute("src",PEACH_GIF)
    expect(page.locator("#glassEntrance .scene-caption [data-scene-go=\"greenhouse\"]")).to_have_count(0)
    expect(page.locator("#glassDoor")).to_be_visible()
    expect(page.locator("#glassEntrance .scene-caption [data-scene-go=\"nursery\"]")).to_be_visible()
    go(page,"glassEntrance","nursery")
    assert page.locator("#distantGreenhouse").evaluate("""el=>{const p=new DOMPoint(300,241).matrixTransform(el.transform.baseVal.consolidate().matrix);return Math.abs(p.x-348)<.01&&Math.abs(p.y-172)<.01}"""), "greenhouse threshold does not meet path endpoint"
    assert page.locator("#gardenJourney").evaluate("(el)=>getComputedStyle(el).animationName")=="none"
    fit(page)
    if reduce=="no-preference":
        expect(page.locator("#butterflyEffects .ambient-butterfly")).to_have_count(3)
        page.wait_for_timeout(750)
    expect(page.locator("#openLetter")).to_be_disabled()
    for id in SPECIES: plant(page,id)
    expect(page.locator("#plants .plant-card")).to_have_count(18)
    expect(page.locator("#extraProgress")).to_have_text("Extended nursery: 0 of 12 flowers in bloom")
    if reduce=="no-preference": page.wait_for_timeout(1000)
    expect(page.locator("#notice")).to_be_empty(timeout=6000)
    assert page.locator("#plants .plant-card").evaluate_all("""cards=>cards.every(card=>{const art=card.querySelector(".plant-art").getBoundingClientRect(),svg=card.querySelector(".plant-art svg").getBoundingClientRect(),name=card.querySelector("h3").getBoundingClientRect();return svg.bottom<=art.bottom+1&&svg.top>=art.top-1&&art.bottom<=name.top+1})"""), "nursery illustration overlaps heading"
    page.locator("#plants").screenshot(path=str(OUT/(name+"-nursery.png")),animations="disabled")
    expect(page.locator("#openLetter")).to_be_enabled()
    assert page.locator("#progress").evaluate("(el)=>el.value")==6
    fit(page)
    go(page,"nursery","glassEntrance")
    if reduce=="no-preference":
        click(page,"#glassDoor")
        expect(page.locator("#glassEntrance")).to_have_class(__import__("re").compile("glass-door-opening"))
        expect(page.locator("#greenhouse")).to_be_hidden()
        expect(page.locator("#petalTransition")).to_be_hidden()
        expect(page.locator("#petalTransition")).to_be_visible()
        only_scene(page,"greenhouse")
        expect(page.locator("#petalTransition")).to_be_hidden()
        assert not page.locator("#app").evaluate("el=>el.inert")
    else:
        page.locator("#glassDoor").focus()
        page.keyboard.press("Enter")
        only_scene(page,"greenhouse")
        expect(page.locator("#petalTransition")).to_be_hidden()
    expect(page.locator("#arrangement")).to_have_count(0)
    expect(page.locator(".florist-room #bouquetArt")).to_be_visible()
    studio(page,"flowers")
    click(page,'#flowerFilters button[data-flower-filter="original"]')
    assert page.locator('#flowerTray .tray-flower:visible').count()==6
    click(page,'#flowerFilters button[data-flower-filter="extended"]')
    assert page.locator('#flowerTray .tray-flower:visible').count()==12
    click(page,'#flowerFilters button[data-flower-filter="all"]')
    for id in SPECIES: click(page,f'#flowerTray button[data-id="{id}"][data-action="add"]')
    assert len(saved(page)["bouquet"])==6
    original_order=saved(page)["bouquet"]
    click(page,'#flowerFilters button[data-flower-filter="selected"]')
    assert page.locator("#flowerTray .tray-flower:visible").count()==6
    click(page,'#flowerFilters button[data-flower-filter="all"]')
    click(page,"#bouquetHelp")
    expect(page.locator("#helpDialog")).to_be_visible()
    click(page,"#closeHelp")
    expect(page.locator("#helpDialog")).to_be_hidden()
    click(page,'#flowerTray button[data-id="rose"][data-action="add"]')
    assert saved(page)["bouquet"][-1]=="rose~2"
    expect(page.locator('#bouquetArt [data-flower="rose~2"]')).to_have_count(1)
    click(page,'#flowerTray button[data-id="rose~2"][data-action="remove"]')
    assert saved(page)["bouquet"]==original_order
    click(page,'#flowerTray button[data-id="rose"][data-action="down"]')
    assert saved(page)["bouquet"][:2]==[original_order[1],"rose"]
    assert page.locator("#flowerTray .tray-selected").evaluate_all("els=>els.map(e=>e.dataset.flower)")==saved(page)["bouquet"]
    click(page,'#flowerTray button[data-id="rose"][data-action="up"]')
    assert saved(page)["bouquet"]==original_order
    click(page,'#flowerTray button[data-id="rose"][data-action="remove"]')
    assert "rose" not in saved(page)["bouquet"]
    click(page,"#undoBouquet")
    assert saved(page)["bouquet"]==original_order
    expect(page.locator("#bouquetArt [data-flower]")).to_have_count(6)
    page.locator(".live-workbench").screenshot(path=str(OUT/(name+"-workbench.png")),animations="disabled")
    # Canvas and dock remain fixed as the tools independently scroll.
    before_canvas=page.locator(".live-workbench").bounding_box()
    page.locator("#studioWorkspace").evaluate("el=>el.scrollTop=el.scrollHeight")
    assert page.locator(".live-workbench").bounding_box()==before_canvas
    expect(page.locator("#studioNav")).to_be_in_viewport()
    page.locator("#greenhouse").screenshot(path=str(OUT/(name+"-workbench-pinned.png")),animations="disabled")
    click(page,'button[data-panel-size="collapsed"]');expect(page.locator("#studioWorkspace")).to_be_hidden()
    click(page,'button[data-panel-size="balanced"]');expect(page.locator("#studioWorkspace")).to_be_visible()
    click(page,"#inspectBouquet");expect(page.locator("#inspectDialog")).to_be_visible();click(page,"#zoomIn");expect(page.locator("#inspectZoomValue")).to_have_text("125%");click(page,"#closeInspect")
    click(page,"#editPosition")
    expect(page.locator("#studio-arrange")).to_be_visible()
    expect(page.locator("#bouquetArt .flower-handle")).to_have_count(6)
    page.locator("#positionFlower").select_option("rose")
    click(page,"#tiltRight")
    original=saved(page)["placements"]["rose"]
    click(page,"#undoBouquet")
    assert "rose" not in saved(page)["placements"]
    click(page,"#redoBouquet")
    assert saved(page)["placements"]["rose"]==original
    click(page,"#autoArrange")
    assert not saved(page)["placements"]
    # A genuine browser pointer sequence. Desktop mouse and mobile touch via CDP.
    handle=page.locator('#bouquetArt [data-handle="rose"] .handle-ring')
    handle.scroll_into_view_if_needed()
    page.wait_for_timeout(450)
    box=handle.bounding_box(); assert box
    x,y=box["x"]+box["width"]/2,box["y"]+box["height"]/2
    if mobile:
        cdp=context.new_cdp_session(page)
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y}]})
        for i in range(1,6): cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x+5*i,"y":y-3*i}]})
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
    else:
        page.mouse.move(x,y); page.mouse.down(); page.mouse.move(x+30,y-20,steps=6); page.mouse.up()
    assert "rose" in saved(page)["placements"], "pointer move did not commit"
    click(page,"#editPosition")
    studio(page,"materials")
    click(page,'#wrap button[data-color-value="blush"]')
    assert saved(page)["wrap"]=="blush", "wrapping swatch click did not commit"
    expect(page.locator('#wrap button[data-color-value="blush"]')).to_have_attribute("aria-pressed","true")
    expect(page.locator("#bouquetArt .wrap-left path").first).to_have_attribute("fill","#e3b6bd")
    click(page,'#paperStyleCards button[data-option-value="botanical"]')
    click(page,'#ribbonStyleCards button[data-option-value="long"]')
    assert not saved(page)["wrapped"]
    expect(page.locator("#paperPreviewStatus")).to_be_visible()
    expect(page.locator("#bouquetArt .wrap-left")).to_be_visible()
    studio(page,"keepsakes")
    click(page,"#wrapBouquet")
    assert saved(page)["wrapped"]
    expect(page.locator("#paperPreviewStatus")).to_be_hidden()
    for layer in ("wrap-back","wrap-left","wrap-right","wrap-tie"):
        part=page.locator("#bouquetArt ."+layer)
        expect(part).to_be_visible()
        assert part.evaluate("""el=>{const b=el.getBoundingClientRect(),s=getComputedStyle(el);return b.width>3&&b.height>3&&s.opacity==="1"&&s.animationName==="none"}"""),layer
    assert page.locator("#bouquetArt .wrap-left path").first.get_attribute("fill")=="#e3b6bd"
    expect(page.locator("#bouquetArt #paperPattern")).to_have_count(1)
    studio(page,"keepsakes")
    click(page,"#wrapBouquet")
    expect(page.locator("#bouquetArt .wrap-left")).to_have_count(0)
    studio(page,"keepsakes")
    click(page,"#wrapBouquet")
    expect(page.locator("#bouquetArt .wrap-left")).to_be_visible()
    expect(page.locator("#editPosition")).to_be_disabled()
    page.locator("#bouquetArt").screenshot(path=str(OUT/(name+"-bouquet.png")),animations="disabled")
    studio(page,"keepsakes")
    with page.expect_download() as dl: click(page,"#svg")
    svg_file=OUT/(name+".svg"); dl.value.save_as(str(svg_file))
    svg=svg_file.read_text()
    assert "<svg" in svg and "wrap-tie" in svg and "position-handles" not in svg
    if mobile:
        # Force a share-capable mobile browser, then verify the actual File payload.
        page.evaluate("""()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:({files})=>files?.[0]?.type==='image/png'});Object.defineProperty(navigator,'share',{configurable:true,value:async({files})=>{const b=new Uint8Array(await files[0].arrayBuffer());window.qaShared={name:files[0].name,type:files[0].type,magic:Array.from(b.slice(0,8))}}})}""")
        click(page,"#png")
        expect(page.locator("#saveImageDialog")).to_be_visible()
        expect(page.locator("#savedBouquetImage")).to_be_visible()
        page.wait_for_function("()=>document.querySelector('#savedBouquetImage').naturalWidth===1200")
        assert page.locator("#savedBouquetImage").evaluate("el=>el.naturalHeight===1320&&el.src.startsWith('data:image/png;base64,')")
        click(page,"#shareBouquetImage")
        page.wait_for_function("()=>!!window.qaShared")
        assert page.evaluate("window.qaShared")=={"name":"our-garden-bouquet.png","type":"image/png","magic":[137,80,78,71,13,10,26,10]}
        with page.expect_download() as dl: click(page,"#downloadBouquetImage")
        png_file=OUT/(name+".png");dl.value.save_as(str(png_file))
        click(page,"#closeImageDialog")
        expect(page.locator("#saveImageDialog")).to_be_hidden()
    else:
        with page.expect_download() as dl: click(page,"#png")
        png_file=OUT/(name+".png"); dl.value.save_as(str(png_file))
    png=png_file.read_bytes()
    assert png[:8]==b"\x89PNG\r\n\x1a\n"
    assert struct.unpack(">II",png[16:24])==(1200,1320)
    snapshot=saved(page)
    go(page,"greenhouse","finalGarden")
    expect(page.locator("#gardenClosing")).to_be_hidden()
    click(page,"#openLetter")
    expect(page.locator("#envelopeLabel")).to_have_text("Pull out the letter")
    expect(page.locator("#gardenLetter")).to_be_hidden()
    assert page.locator("#letterEnvelope").evaluate("""svg=>{const r=svg.getBoundingClientRect(),f=svg.querySelector(".envelope-flap-back").getBoundingClientRect(),p=svg.querySelector(".envelope-insert").getBoundingClientRect(),t=document.querySelector("#letterStatus").getBoundingClientRect();return f.top>=r.top-1&&p.top>=r.top-1&&r.top>=t.bottom-1&&svg.querySelector(".envelope-flap-back").compareDocumentPosition(svg.querySelector(".envelope-insert"))&4}"""), "open flap or paper escapes reserved artwork / incorrect layer order"
    click(page,"#openLetter")
    expect(page.locator("#letterDialog")).to_be_visible()
    if reduce=="no-preference":
        expect(page.locator("#letterDialog")).to_have_attribute("data-paper-phase","unfolding")
        expect(page.locator("#gardenLetter")).to_be_hidden()
        expect(page.locator("#letterDialog .letter-fold-sheet")).to_be_visible()
    expect(page.locator("#letterDialog")).not_to_have_attribute("data-paper-phase","unfolding")
    expect(page.locator("#gardenLetter")).to_be_visible()
    expect(page.locator("#notice")).to_be_empty()
    page.locator("#gardenLetter").screenshot(path=str(OUT/(name+"-letter.png")),animations="disabled")
    click(page,"#closeLetter")
    if reduce=="no-preference":
        expect(page.locator("#letterDialog")).to_have_attribute("data-paper-phase","folding")
        expect(page.locator("#letterDialog .letter-fold-sheet")).to_be_visible()
    expect(page.locator("#letterDialog")).to_be_hidden()
    expect(page.locator("#gardenLetter")).to_be_hidden()
    expect(page.locator("#gardenClosing")).to_be_visible()
    expect(page.locator("#envelopeLabel")).to_have_text("Read the letter again")
    page.reload(wait_until="networkidle");click(page,"#openGate")
    expect(page.locator("#gardenJourney")).to_be_visible()
    expect(page.locator("#openGate")).not_to_have_attribute("aria-disabled","true")
    assert saved(page)==snapshot
    only_scene(page,"gardenPath")
    expect(page.locator("#openLetter")).to_be_enabled()
    expect(page.locator("#undoBouquet")).to_be_disabled()
    fit(page)
    page.once("dialog",lambda d:d.accept());click(page,"#reset")
    assert saved(page)["plants"]=={} and saved(page)["bouquet"]==[]
    expect(page.locator("#openLetter")).to_be_disabled()
    fit(page)
    if reduce=="no-preference":
        # A changed configuration response is loaded fresh after reload; no repository mutation.
        old_url=next(u for u in reversed(requests) if "garden-text.js?v=" in u)
        def fresh(route):
            response=route.fetch()
            route.fulfill(response=response,body=response.text()+"\nwindow.GARDEN_TEXT.title = \"QA fresh title\";\n")
        page.route("**/garden-text.js?v=*",fresh)
        page.wait_for_timeout(20)
        page.reload(wait_until="networkidle")
        expect(page.locator("h1")).to_have_text("QA fresh title")
        new_url=next(u for u in reversed(requests) if "garden-text.js?v=" in u)
        assert old_url!=new_url, "stale text URL"
        assert saved(page)["plants"]=={}
        # Interrupt a second arrival by enabling reduced motion mid-pullback.
        click(page,"#openGate")
        page.wait_for_function("""()=>{const w=document.querySelector("#pathCamera").viewBox.baseVal.width;return w>180&&w<550}""")
        page.emulate_media(reduced_motion="reduce")
        expect(page.locator("#pathCamera")).to_have_attribute("viewBox","0 0 600 320")
        expect(page.locator("#openGate")).not_to_have_attribute("aria-disabled","true")
        expect(page.locator("#gardenJourney")).to_be_visible()
    assert not errors,errors
    assert all(u.startswith(url) or u.startswith(("blob:","data:")) or u==PEACH_GIF for u in requests),requests
    if reduce=="reduce": assert PEACH_GIF not in requests,requests
    print(json.dumps({"profile":name,"viewport":[width,height],"journey":"PASS","png_bytes":len(png),"svg_bytes":len(svg.encode()),"page_errors":len(errors),"external_requests":sum(u==PEACH_GIF for u in requests),"sticker_request_mocked":True}),flush=True)
    context.close()
def expansion_pilot(browser):
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,reduced_motion="reduce",accept_downloads=True)
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    legacy={"version":1,"plants":{id:{"id":id,"stage":4} for id in SPECIES},"bouquet":["rose","rose~2"],"wrap":"blush","placements":{"rose":{"angle":10,"scale":1.3}},"wrapped":True}
    page.add_init_script("""(()=>{const k=%s;if(localStorage.getItem(k)===null)localStorage.setItem(k,%s)})()"""%(json.dumps(LEGACY_KEY),json.dumps(json.dumps(legacy))))
    page.goto(url,wait_until="networkidle")
    expect(page.locator("#app")).to_be_visible()
    assert saved(page)["version"]==2 and saved(page)["bouquet"]==legacy["bouquet"] and saved(page)["placements"]==legacy["placements"]
    assert saved(page)["stemColors"]=={"rose":"default","rose~2":"default"}
    expect(page.locator("#openLetter")).to_be_enabled()
    click(page,"#openGate");go(page,"gardenPath","nursery")
    for id in ["lily","carnation","lavender","orchid","hydrangea","ranunculus","dahlia","cosmos","daffodil","lisianthus","forgetmenot","magnolia"]: plant(page,id)
    expect(page.locator("#extraProgress")).to_have_text("Extended nursery: 12 of 12 flowers in bloom")
    click(page,'#plants button[data-color-id="rose"][data-color-value="red"]')
    expect(page.locator('#plants button[data-color-id="rose"][data-color-value="red"]')).to_have_attribute("aria-pressed","true")
    assert saved(page)["stemColors"]=={"rose":"default","rose~2":"default"}
    go(page,"nursery","glassEntrance");click(page,"#glassDoor")
    for id in ["lily","carnation","hydrangea","ranunculus","dahlia","cosmos","daffodil","lisianthus","forgetmenot","magnolia"]: click(page,f'#flowerTray button[data-id="{id}"][data-action="add"]')
    click(page,'#flowerTray button[data-color-id="rose~2"][data-color-value="ivory"]')
    expect(page.locator('#flowerTray button[data-color-id="rose~2"][data-color-value="ivory"]')).to_have_attribute("aria-pressed","true")
    assert page.locator('#flowerTray button[data-color-id="rose~2"][data-color-value="ivory"]').evaluate("el=>el.getBoundingClientRect().width>=44&&el.getBoundingClientRect().height>=44")
    assert saved(page)["stemColors"]["rose~2"]=="ivory" and saved(page)["stemColors"]["rose"]=="default"
    expect(page.locator('#flowerTray button[data-color-id="rose"][aria-pressed="true"]')).to_have_attribute("data-color-value","default")
    click(page,"#undoBouquet");assert saved(page)["stemColors"]["rose~2"]=="default"
    click(page,"#redoBouquet");assert saved(page)["stemColors"]["rose~2"]=="ivory"
    expect(page.locator('#bouquetArt [data-flower="rose~2"] [fill="#fff4db"]').first).to_be_visible()
    assert len(saved(page)["bouquet"])==12
    assert saved(page)["foliage"]=={"classic":4,"eucalyptus":0,"fern":0,"olive":0,"ruscus":0}
    studio(page,"foliage")
    for _ in range(4): click(page,"#foliage-classic + .quantity-stepper .quantity-minus")
    for id,count in [("eucalyptus",2),("fern",3),("olive",1),("ruscus",2)]:
        for _ in range(count): click(page,"#foliage-"+id+" + .quantity-stepper .quantity-plus")
        expect(page.locator(f'#bouquetArt [data-foliage="{id}"]')).to_have_count(count)
    expect(page.locator("#foliageTotal")).to_have_text("8 foliage sprigs")
    page.locator("#greenery").uncheck();expect(page.locator("#bouquetArt [data-foliage]")).to_have_count(0);expect(page.locator("#foliage-fern")).to_be_disabled()
    page.locator("#greenery").check();expect(page.locator("#bouquetArt [data-foliage]")).to_have_count(8)
    click(page,"#undoBouquet");expect(page.locator("#bouquetArt [data-foliage]")).to_have_count(0)
    click(page,"#redoBouquet");expect(page.locator("#bouquetArt [data-foliage]")).to_have_count(8)
    studio(page,"arrange")
    click(page,'#arrangementStyleCards button[data-option-value="compact"]')
    assert saved(page)["arrangement"]=="compact"
    page.locator("#positionScope").select_option("foliage")
    click(page,"#editPosition")
    expect(page.locator("#bouquetArt .foliage-handle")).to_have_count(8)
    page.locator("#positionFlower").select_option("fol-eucalyptus~2")
    click(page,"#tiltLeft")
    prior=saved(page)["foliagePlacements"]["fol-eucalyptus~2"]
    click(page,"#undoBouquet");assert "fol-eucalyptus~2" not in saved(page)["foliagePlacements"]
    click(page,"#redoBouquet");assert saved(page)["foliagePlacements"]["fol-eucalyptus~2"]==prior
    handle=page.locator('#bouquetArt [data-handle="fol-eucalyptus~2"] .handle-ring')
    handle.scroll_into_view_if_needed();page.wait_for_timeout(450)
    box=handle.bounding_box();assert box
    x,y=box["x"]+box["width"]/2,box["y"]+box["height"]/2
    assert page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-handle]')?.dataset.handle",[x,y])=="fol-eucalyptus~2", "selected foliage marker is not the top hit target"
    cdp=context.new_cdp_session(page)
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y}]})
    for i in range(1,5): cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x-3*i,"y":y-2*i}]})
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
    assert saved(page)["foliagePlacements"]["fol-eucalyptus~2"]!=prior
    click(page,"#editPosition");page.locator("#positionScope").select_option("flowers")
    studio(page,"materials")
    click(page,'#wrap button[data-color-value="lavender"]');click(page,'#paperStyleCards button[data-option-value="gingham"]')
    page.locator('#ribbon button[data-color-value="wine"]').focus()
    page.keyboard.press("Enter")
    assert saved(page)["ribbon"]=="wine"
    click(page,'#ribbonStyleCards button[data-option-value="double"]');click(page,'#ribbonMaterialCards button[data-option-value="lace"]')
    expect(page.locator("#bouquetArt #paperPattern")).to_have_count(1);expect(page.locator("#bouquetArt #ribbonTexture")).to_have_count(1)
    expect(page.locator('#wrap button[aria-pressed="true"]')).to_have_attribute("data-color-value","lavender")
    expect(page.locator('#ribbon button[aria-pressed="true"]')).to_have_attribute("data-color-value","wine")
    expect(page.locator("#wrap button")).to_have_count(8);expect(page.locator("#ribbon button")).to_have_count(8)
    fit(page)
    assert not saved(page)["wrapped"]
    studio(page,"keepsakes")
    click(page,"#wrapBouquet")
    expect(page.locator("#bouquetArt .wrap-left path").first).to_have_attribute("fill","#c9bdd9")
    expect(page.locator("#bouquetArt .bouquet-heads [data-flower]")).to_have_count(12)
    expect(page.locator("#bouquetArt .bouquet-interior")).to_have_attribute("clip-path","url(#bouquetMouth)")
    studio(page,"keepsakes")
    click(page,"#wrapBouquet")
    studio(page,"arrange")
    click(page,'#arrangementStyleCards button[data-option-value="cascade"]')
    assert saved(page)["arrangement"]=="cascade"
    studio(page,"keepsakes")
    click(page,"#wrapBouquet")
    expect(page.locator("#bouquetArt .bouquet-heads [data-flower]")).to_have_count(12)
    expect(page.locator("#bouquetArt .bouquet-interior")).to_have_attribute("clip-path","url(#bouquetMouth)")
    studio(page,"accessories")
    click(page,'#accessoryCardCards button[data-option-value="blush"]')
    page.locator("#accessoryCardText").fill("For you & <love>")
    studio(page,"foliage");studio(page,"accessories")
    expect(page.locator("#accessoryCardText")).to_have_value("For you & <love>")
    click(page,'#accessoryTagCards button[data-option-value="sage"]')
    page.locator("#accessoryTagText").fill("Always")
    click(page,'#accessoryTrimCards button[data-option-value="ivory"]')
    click(page,'#accessoryPearlsCards button[data-option-value="5"]')
    click(page,'#accessoryFillersCards button[data-option-value="berries"]')
    for _ in range(3): click(page,"#accessoryFillerCountStepper .quantity-plus")
    assert saved(page)["accessories"]["card"]=="none"
    expect(page.locator("#bouquetArt .bouquet-message-card")).to_be_visible()
    click(page,"#applyAccessories")
    assert saved(page)["accessories"]=={"card":"blush","cardText":"For you & <love>","tag":"sage","tagText":"Always","trim":"ivory","pearls":5,"fillers":"berries","fillerCount":4}
    for part in ["bouquet-message-card","bouquet-gift-tag","bouquet-lace-trim","bouquet-pearl-accents","bouquet-ornamental-fillers"]:
        expect(page.locator("#bouquetArt ."+part)).to_be_visible()
    expect(page.locator('#bouquetArt [data-ornament="berries"]')).to_have_count(4)
    expect(page.locator("#bouquetArt .bouquet-message-card text").first).to_contain_text("For you")
    click(page,"#undoBouquet");expect(page.locator("#bouquetArt .bouquet-message-card")).to_have_count(0)
    click(page,"#redoBouquet");expect(page.locator("#bouquetArt .bouquet-message-card")).to_be_visible()
    click(page,"#clearAccessories");assert saved(page)["accessories"]["card"]=="none"
    click(page,"#undoBouquet");assert saved(page)["accessories"]["card"]=="blush"
    fit(page)
    page.locator("#bouquetArt").screenshot(path=str(OUT/"v9-accessories.png"),animations="disabled")
    studio(page,"keepsakes")
    with page.expect_download() as dl: click(page,"#svg")
    dest=OUT/"v9-floristry.svg";dl.value.save_as(str(dest));out=dest.read_text();assert 'data-foliage="eucalyptus"' in out and 'id="ribbonTexture"' in out and 'id="paperPattern"' in out and 'data-foliage-instance' not in out and 'position-handles' not in out
    assert 'class="bouquet-message-card"' in out and '&amp;' in out and '&lt;love&gt;' in out and 'class="bouquet-pearl-accents"' in out
    page.locator("#bouquetArt").screenshot(path=str(OUT/"v9-floristry.png"),animations="disabled")
    stats=page.evaluate("""()=>{const svg=document.querySelector('#bouquetArt svg'),start=performance.now();for(let i=0;i<20;i++)GardenModel.bouquetSvg(JSON.parse(localStorage.getItem('the-garden-we-grew-v9')),'QA');return {bytes:new TextEncoder().encode(svg.outerHTML).length,paths:svg.querySelectorAll('path').length,avgRenderMs:(performance.now()-start)/20}}""")
    click(page,"#png");expect(page.locator("#savedBouquetImage")).to_be_visible();page.wait_for_function("()=>document.querySelector('#savedBouquetImage').naturalWidth===1200")
    click(page,"#closeImageDialog")
    before_direct=saved(page)
    click(page,"#saveBouquetDirect");expect(page.locator("#saveBouquetDialog")).to_be_visible()
    expect(page.locator("#collectionDialog")).to_be_hidden()
    page.locator("#saveBouquetName").fill("Cancelled bouquet");click(page,"#cancelSaveBouquet")
    assert saved(page)==before_direct
    click(page,"#saveBouquetDirect");page.locator("#saveBouquetName").fill("   ");click(page,"#confirmSaveBouquet")
    expect(page.locator("#saveBouquetDialog")).to_be_visible();assert saved(page)==before_direct
    page.locator("#saveBouquetName").fill("First bouquet");page.locator("#saveBouquetName").press("Enter")
    expect(page.locator("#saveBouquetDialog")).to_be_hidden();expect(page.locator("#directSaveStatus")).to_be_visible()
    assert saved(page)["collection"][0]["name"]=="First bouquet"
    assert all(saved(page)[k]==v for k,v in before_direct.items() if k!="collection")
    click(page,"#openCollection")
    expect(page.locator("#collectionDialog")).to_be_visible()
    first=saved(page)["collection"][0]["snapshot"]
    expect(page.locator("#collectionPreview")).to_be_visible()
    expect(page.locator("#collectionGallery .collection-thumb")).to_have_count(1)
    page.wait_for_function("()=>[...document.querySelectorAll(\'#collectionGallery img\')].every(i=>i.complete&&i.naturalWidth>0)")
    click(page,"#collectionDuplicate");assert len(saved(page)["collection"])==2
    expect(page.locator('#collectionGallery button[data-collection-id="b2"]')).to_have_attribute("aria-pressed","true")
    expect(page.locator("#collectionGallery .collection-thumb")).to_have_count(2)
    page.locator("#collectionName").fill("Second bouquet");click(page,"#collectionRename")
    assert saved(page)["collection"][1]["name"]=="Second bouquet"
    with page.expect_download() as dl: click(page,"#collectionSvg")
    saved_svg=OUT/"v9-collection.svg";dl.value.save_as(str(saved_svg));assert saved_svg.read_text()==out
    click(page,"#collectionPng");expect(page.locator("#savedBouquetImage")).to_be_visible();page.wait_for_function("()=>document.querySelector('#savedBouquetImage').naturalWidth===1200")
    click(page,"#closeImageDialog");expect(page.locator("#collectionDialog")).to_be_visible()
    click(page,"#closeCollection")
    studio(page,"materials")
    click(page,'#wrap button[data-color-value="kraft"]')
    assert saved(page)["collection"][0]["snapshot"]==first
    studio(page,"keepsakes")
    click(page,"#openCollection");click(page,'#collectionGallery button[data-collection-id="b1"]')
    page.once("dialog",lambda d:d.accept());click(page,"#collectionRestore")
    assert all(saved(page)[k]==v for k,v in first.items())
    click(page,"#undoBouquet");assert saved(page)["wrap"]=="kraft"
    click(page,"#redoBouquet");assert saved(page)["wrap"]==first["wrap"]
    studio(page,"keepsakes")
    click(page,"#openCollection");click(page,'#collectionGallery button[data-collection-id="b2"]')
    page.once("dialog",lambda d:d.accept());click(page,"#collectionDelete");assert len(saved(page)["collection"])==1
    click(page,"#closeCollection");snapshot=saved(page)
    page.reload(wait_until="networkidle");expect(page.locator("#app")).to_be_visible();assert saved(page)==snapshot
    assert page.evaluate("(key)=>JSON.parse(localStorage.getItem(key))",LEGACY_KEY)==legacy
    page.once("dialog",lambda d:d.accept());click(page,"#reset")
    page.reload(wait_until="networkidle");expect(page.locator("#app")).to_be_visible();assert saved(page)["plants"]=={}
    assert saved(page)["collection"]==snapshot["collection"]
    click(page,"#openGate");go(page,"gardenPath","nursery");go(page,"nursery","glassEntrance");click(page,"#glassDoor");studio(page,"keepsakes");click(page,"#openCollection")
    expect(page.locator("#collectionRestore")).to_be_disabled();expect(page.locator("#collectionSvg")).to_be_enabled();expect(page.locator("#collectionPreview")).to_be_visible()
    click(page,"#closeCollection");expect(page.locator("#openLetter")).to_be_disabled()
    assert page.evaluate("(key)=>JSON.parse(localStorage.getItem(key))",LEGACY_KEY)==legacy
    assert not errors,errors
    print(json.dumps({"expansion_pilot":"PASS","metrics":stats,"legacy_storage_unchanged":True}),flush=True)
    context.close()

def catalog_review(browser):
    """Capture actual generated artwork for human inspection; no external images."""
    context=browser.new_context(viewport={"width":1440,"height":900},reduced_motion="reduce")
    page=context.new_page()
    page.goto(url,wait_until="networkidle")
    expect(page.locator("#app")).to_be_visible()
    entries=page.evaluate("""()=>{const M=GardenModel,c=GARDEN_TEXT;return M.species.flatMap(id=>M.colorOptions(id).map(color=>({species:id,name:c.flowers[id].name,color:c.colorNames[color]||color,art:M.potSvg({id,seed:M.seedFor(id),stage:4,color})})));}""")
    assert len(entries)==58 and len({e["species"] for e in entries})==18
    page.set_content("""<!doctype html><html><head><meta charset="utf-8"><style>body{font:16px Georgia,serif;background:#f7f0e5;color:#435944;margin:24px}h1{font-size:24px}main{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}.specimen{background:#fffaf0;border:1px solid #cdbda7;border-radius:8px;text-align:center;padding:8px}.specimen svg{display:block;width:100%;height:174px}.specimen strong,.specimen span{display:block}.specimen span{font-size:13px;margin-top:4px}</style></head><body><h1>V9 botanical palette review</h1><main></main></body></html>""")
    for start in range(0,len(entries),18):
        batch=entries[start:start+18]
        page.evaluate("""entries=>{const main=document.querySelector('main');main.replaceChildren();for(const entry of entries){const item=document.createElement('article');item.className='specimen';const art=document.createElement('div');art.innerHTML=entry.art;const title=document.createElement('strong');title.textContent=entry.name;const label=document.createElement('span');label.textContent=entry.color;item.append(art,title,label);main.append(item);}}""",batch)
        expect(page.locator(".specimen svg")).to_have_count(len(batch))
        page.screenshot(path=str(OUT/("v9-palette-review-%02d.png"%(start//18+1))),full_page=True,animations="disabled")
    context.close()
    print("Visual review artifacts: 18 species / 58 palettes captured.",flush=True)

def structure_review(browser):
    context=browser.new_context(viewport={"width":1360,"height":900},reduced_motion="reduce")
    page=context.new_page()
    page.goto(url,wait_until="networkidle")
    expect(page.locator("#app")).to_be_visible()
    samples=page.evaluate("""()=>{const M=GardenModel,copy=GARDEN_TEXT;const out=[];for(const count of [1,6,12]){const s=M.fresh();for(const id of M.species.slice(0,count)){M.plant(s,id);for(let i=0;i<4;i++)M.water(s,id);M.add(s,id);}for(const kind of M.foliageKinds)M.setFoliage(s,kind,count===1?0:M.foliageLimits[kind]);for(const style of M.arrangementStyles){M.setArrangement(s,style);M.setWrapped(s,true);s.wrap='blush';s.paperStyle='gingham';out.push({name:copy.arrangementStyles[style],count,svg:M.bouquetSvg(s,'QA')});}}return out;}""")
    assert len(samples)==27
    page.set_content("""<!doctype html><html><head><meta charset="utf-8"><style>body{font:16px Georgia,serif;background:#f7f0e5;color:#435944;margin:16px}main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}article{background:#fffaf0;padding:8px;border:1px solid #cdbda7;border-radius:8px;text-align:center}article img{width:100%;height:345px;object-fit:contain;display:block}</style></head><body><h1>V9.7 structure review</h1><main></main></body></html>""")
    for count in [1,6,12]:
        batch=[v for v in samples if v["count"]==count]
        page.evaluate("""items=>{const main=document.querySelector('main');main.replaceChildren();for(const item of items){const card=document.createElement('article'),img=document.createElement('img'),title=document.createElement('strong');img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(item.svg);title.textContent=item.name;card.append(img,title);main.append(card);}}""",batch)
        page.wait_for_function("()=>[...document.querySelectorAll('article img')].every(i=>i.complete&&i.naturalWidth>0)")
        page.screenshot(path=str(OUT/("v9-structure-%02d-stems.png"%count)),full_page=True,animations="disabled")
    context.close()
    print("Structure review: 27 rendered arrangement samples captured.",flush=True)

def gallery_review(browser):
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,reduced_motion="reduce")
    page=context.new_page()
    page.goto(url,wait_until="networkidle")
    expect(page.locator("#app")).to_be_visible()
    page.evaluate("""()=>{const M=GardenModel,s=M.fresh();M.plant(s,'rose');for(let i=0;i<4;i++)M.water(s,'rose');M.add(s,'rose');M.setWrapped(s,true);for(let i=1;i<=7;i++)M.saveCollection(s,'Bouquet '+i);localStorage.setItem('the-garden-we-grew-v9',JSON.stringify(s));}""")
    page.reload(wait_until="networkidle");expect(page.locator("#app")).to_be_visible()
    click(page,"#openGate");go(page,"gardenPath","nursery");go(page,"nursery","glassEntrance");click(page,"#glassDoor")
    studio(page,"keepsakes")
    before=saved(page)
    click(page,"#openCollection")
    expect(page.locator("#collectionGallery .collection-card")).to_have_count(6)
    expect(page.locator("#collectionPage")).to_have_text("1 / 2")
    click(page,"#collectionNext")
    expect(page.locator("#collectionGallery .collection-card")).to_have_count(1)
    expect(page.locator("#collectionPage")).to_have_text("2 / 2")
    expect(page.locator('#collectionGallery button[data-collection-id="b7"]')).to_have_attribute("aria-pressed","true")
    click(page,"#collectionPrev")
    expect(page.locator("#collectionGallery .collection-card")).to_have_count(6)
    click(page,'#collectionGallery button[data-collection-id="b3"]')
    expect(page.locator("#collectionName")).to_have_value("Bouquet 3")
    expect(page.locator("#collectionPreview")).to_have_attribute("alt","Preview of Bouquet 3")
    page.wait_for_function("()=>[...document.querySelectorAll('#collectionGallery img,#collectionPreview')].every(i=>i.complete&&i.naturalWidth>0)")
    page.locator("#collectionDialog").screenshot(path=str(OUT/"v9-gallery-mobile.png"),animations="disabled")
    assert saved(page)==before
    click(page,"#closeCollection");fit(page)
    context.close()
    print("V9.9 gallery: paging, thumbnails, selection and no save mutation PASS.",flush=True)

def atmosphere_review(browser):
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,reduced_motion="reduce")
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(url,wait_until="networkidle");expect(page.locator("#app")).to_be_visible()
    before=saved(page)
    original_sky=page.locator("#pathSky stop").first.evaluate("el=>getComputedStyle(el).stopColor")
    baseline=page.evaluate("""()=>{const s=GardenModel.fresh();GardenModel.plant(s,'rose');for(let i=0;i<4;i++)GardenModel.water(s,'rose');GardenModel.add(s,'rose');GardenModel.setWrapped(s,true);return GardenModel.bouquetSvg(s,'QA')}""")
    click(page,"#openAtmosphere");expect(page.locator("#atmosphereDialog")).to_be_visible()
    for time in ["morning","afternoon","sunset","night"]:
        click(page,'#atmosphereTimes button[data-atmosphere-value="'+time+'"]')
        expect(page.locator("body")).to_have_attribute("data-garden-time",time)
        assert page.locator("#pathSky stop").first.evaluate("el=>getComputedStyle(el).stopColor")!=original_sky
    click(page,'#atmosphereWeathers button[data-atmosphere-value="rain"]')
    page.locator("#atmosphereLanterns").check();page.locator("#atmosphereBunting").check();page.locator("#atmosphereMotion").check()
    expect(page.locator("body")).to_have_attribute("data-garden-weather","rain")
    click(page,"#closeAtmosphere")
    assert saved(page)==before
    click(page,"#openGate")
    expect(page.locator("#gardenPath")).to_be_visible()
    expect(page.locator("#pathAtmosphereWeather .rain-streak")).to_have_count(28)
    assert page.locator("#pathAtmosphereWeather .rain-streak").first.evaluate("el=>getComputedStyle(el).animationName")== "none"
    assert page.locator("#pathAtmosphereDecor").locator("g").count()>0
    page.locator("#gardenPath .scene-picture").screenshot(path=str(OUT/"v9-atmosphere-night-rain.png"),animations="disabled")
    go(page,"gardenPath","nursery");go(page,"nursery","glassEntrance");click(page,"#glassDoor")
    assert page.locator(".room-backdrop").evaluate("el=>getComputedStyle(el).filter")!="none"
    assert page.locator("#bouquetArt").evaluate("el=>getComputedStyle(el).filter")=="none"
    assert page.evaluate("""()=>{const s=GardenModel.fresh();GardenModel.plant(s,'rose');for(let i=0;i<4;i++)GardenModel.water(s,'rose');GardenModel.add(s,'rose');GardenModel.setWrapped(s,true);return GardenModel.bouquetSvg(s,'QA')}""")==baseline
    expect(page.locator("#openLetter")).to_be_disabled()
    page.reload(wait_until="networkidle");expect(page.locator("#app")).to_be_visible()
    expect(page.locator("body")).to_have_attribute("data-garden-time","night")
    expect(page.locator("body")).to_have_attribute("data-garden-weather","rain")
    click(page,"#openAtmosphere");expect(page.locator("#atmosphereLanterns")).to_be_checked()
    click(page,'#atmosphereWeathers button[data-atmosphere-value="mist"]')
    expect(page.locator("#pathAtmosphereWeather .weather-mist")).to_have_count(1)
    click(page,"#resetAtmosphere");click(page,"#closeAtmosphere")
    expect(page.locator("body")).to_have_attribute("data-garden-time","original")
    expect(page.locator("body")).to_have_attribute("data-garden-weather","clear")
    assert page.locator("#pathSky stop").first.evaluate("el=>getComputedStyle(el).stopColor")==original_sky
    assert page.locator("#pathAtmosphereDecor").locator("g").count()==0
    assert saved(page)==before
    fit(page);assert not errors,errors
    context.close()
    print("V9.10 atmosphere: five time settings, three weather states, decorations, persistence, reduced motion, original reset and export isolation PASS.",flush=True)

def release_storage_review(browser):
    for raw in ["{bad json", '{"version":99,"plants":{},"bouquet":[]}', '{"version":2,"plants":null,"bouquet":[]}']:
        context=browser.new_context(reduced_motion="reduce")
        page=context.new_page()
        page.add_init_script("""(()=>{const key=%s;localStorage.setItem(key,%s)})()"""%(json.dumps(KEY),json.dumps(raw)))
        page.goto(url,wait_until="networkidle");expect(page.locator("#app")).to_be_visible()
        expect(page.locator("#storageWarning")).to_be_visible()
        click(page,"#openGate");go(page,"gardenPath","nursery");plant(page,"rose",0)
        assert page.evaluate("(key)=>localStorage.getItem(key)",KEY)==raw
        page.once("dialog",lambda d:d.accept());click(page,"#reset")
        assert page.evaluate("(key)=>localStorage.getItem(key)",KEY)==raw
        context.close()
    print("V9.11 corrupt/future save preservation PASS.",flush=True)

def creative_studio_review(browser):
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,reduced_motion="reduce")
    page=context.new_page();errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(url,wait_until="networkidle");expect(page.locator("#app")).to_be_visible()
    click(page,"#openGate");go(page,"gardenPath","nursery");plant(page,"rose")
    go(page,"nursery","glassEntrance");click(page,"#glassDoor");studio(page,"flowers")
    click(page,'#flowerTray button[data-id="rose"][data-action="add"]')
    click(page,'#flowerTray button[data-id="rose"][data-action="add"]')
    assert saved(page)["bouquet"]==["rose","rose~2"]
    click(page,'#flowerTray button[data-id="rose"][data-action="minusSpecies"]')
    assert saved(page)["bouquet"]==["rose"]
    click(page,"#undoBouquet");assert saved(page)["bouquet"]==["rose","rose~2"]
    click(page,'button[data-panel-size="expanded"]')
    expect(page.locator("#studioShell")).to_have_attribute("data-panel-size","expanded")
    expect(page.locator("#studioNav")).to_be_in_viewport()
    click(page,'button[data-panel-size="balanced"]')
    studio(page,"materials")
    expect(page.locator("#paperStyleCards button")).to_have_count(7)
    click(page,'#paperStyleCards button[data-option-value="gingham"]')
    assert saved(page)["paperStyle"]=="gingham"
    expect(page.locator('#paperStyleCards button[data-option-value="gingham"]')).to_have_attribute("aria-pressed","true")
    studio(page,"accessories")
    click(page,'#accessoryCardCards button[data-option-value="ivory"]')
    page.locator("#accessoryCardText").fill("A draft only")
    expect(page.locator("#bouquetArt .bouquet-message-card")).to_be_visible()
    assert saved(page)["accessories"]["card"]=="none"
    studio(page,"materials")
    expect(page.locator("#bouquetArt .bouquet-message-card")).to_have_count(0)
    before=saved(page)
    page.reload(wait_until="networkidle");expect(page.locator("#app")).to_be_visible()
    click(page,"#openGate");go(page,"gardenPath","nursery");go(page,"nursery","glassEntrance");click(page,"#glassDoor")
    expect(page.locator("#studio-materials")).to_be_visible()
    assert saved(page)==before
    page.locator("#greenhouse").screenshot(path=str(OUT/"v9-creative-studio-mobile.png"),animations="disabled")
    click(page,"#inspectBouquet");click(page,"#zoomIn");expect(page.locator("#inspectZoomValue")).to_have_text("125%");click(page,"#zoomOut");expect(page.locator("#inspectZoomValue")).to_have_text("100%");click(page,"#closeInspect")
    fit(page);assert not errors,errors
    context.close()
    print("V9.12 creative studio: quantity undo, panel sizing, visual selection, draft isolation, tool persistence and zoom PASS.",flush=True)

def compact_canvas_review(browser):
    context=browser.new_context(viewport={"width":400,"height":667},is_mobile=True,has_touch=True,reduced_motion="reduce")
    page=context.new_page()
    page.goto(url,wait_until="networkidle");expect(page.locator("#app")).to_be_visible()
    page.evaluate("""()=>{const M=GardenModel,s=M.fresh();for(const id of M.originalSpecies){M.plant(s,id);for(let i=0;i<4;i++)M.water(s,id);M.add(s,id);}M.setWrapped(s,true);localStorage.setItem('the-garden-we-grew-v9',JSON.stringify(s));}""")
    page.reload(wait_until="networkidle");expect(page.locator("#app")).to_be_visible()
    click(page,"#openGate");go(page,"gardenPath","nursery");go(page,"nursery","glassEntrance");click(page,"#glassDoor")
    for mode,minimum in [("balanced",175),("expanded",145)]:
        click(page,'button[data-panel-size="'+mode+'"]')
        for tool in ["flowers","arrange","materials","foliage","accessories"]:
            studio(page,tool)
            measured=page.locator("#bouquetArt svg").bounding_box()
            room=page.locator(".florist-room").bounding_box()
            assert measured and room and measured["height"]>=minimum,(mode,tool,measured,room)
            expect(page.locator("#bouquetArt")).to_be_in_viewport(ratio=0.9)
            expect(page.locator("#studioNav")).to_be_in_viewport()
            assert page.locator(".workbench-actions").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
            assert page.locator("#studioWorkspace").bounding_box()["height"]>=80
            page.locator("#greenhouse").screenshot(path=str(OUT/("v9-compact-"+mode+"-"+tool+".png")),animations="disabled")
            print(json.dumps({"viewport":[400,667],"mode":mode,"tool":tool,"canvas_height":measured["height"],"controls_height":page.locator("#studioWorkspace").bounding_box()["height"]}),flush=True)
    context.close()
    print("V9.13 compact viewport canvas minimums PASS.",flush=True)

def production_migration_review(browser):
    context=browser.new_context(reduced_motion="reduce")
    page=context.new_page()
    old={"version":1,"plants":{id:{"id":id,"stage":4} for id in SPECIES},"bouquet":["rose","rose~2","tulip"],"wrap":"blush","ribbon":"gold","paperStyle":"botanical","wrapped":True,"placements":{"rose~2":{"angle":8,"scale":1.32}}}
    old_raw=json.dumps(old,separators=(",",":"))
    preview_raw='{"version":2,"plants":{},"bouquet":[],"sentinel":"preview-only"}'
    page.add_init_script("""(()=>{const old=%s,preview=%s;const get=Storage.prototype.getItem,set=Storage.prototype.setItem;if(get.call(localStorage,old)===null)set.call(localStorage,old,%s);if(get.call(localStorage,preview)===null)set.call(localStorage,preview,%s);window.qaPreviewAccess=0;window.qaLegacyWrites=0;Storage.prototype.getItem=function(k){if(k===preview)window.qaPreviewAccess++;return get.call(this,k)};Storage.prototype.setItem=function(k,v){if(k===preview)window.qaPreviewAccess++;if(k===old)window.qaLegacyWrites++;return set.call(this,k,v)};})()"""%(json.dumps(LEGACY_KEY),json.dumps("the-garden-we-grew-v9-preview"),json.dumps(old_raw),json.dumps(preview_raw)))
    page.goto(url,wait_until="networkidle");expect(page.locator("#app")).to_be_visible()
    migrated=saved(page)
    assert migrated["version"]==2 and migrated["bouquet"]==old["bouquet"] and migrated["placements"]==old["placements"] and migrated["wrap"]=="blush"
    assert all(migrated["plants"][id]["stage"]==4 for id in SPECIES)
    expect(page.locator("#openLetter")).to_be_enabled()
    assert page.evaluate("()=>[qaPreviewAccess,qaLegacyWrites]")==[0,0]
    assert page.evaluate("(k)=>localStorage.getItem(k)",LEGACY_KEY)==old_raw
    page.once("dialog",lambda d:d.accept());click(page,"#reset")
    assert saved(page)["plants"]=={}
    page.reload(wait_until="networkidle");expect(page.locator("#app")).to_be_visible()
    assert saved(page)["plants"]=={} and saved(page)["bouquet"]==[]
    assert page.evaluate("()=>[qaPreviewAccess,qaLegacyWrites]")==[0,0]
    assert page.evaluate("(k)=>localStorage.getItem(k)",LEGACY_KEY)==old_raw
    assert page.evaluate("(k)=>localStorage.getItem(k)","the-garden-we-grew-v9-preview")==preview_raw
    context.close()
    print("Production V1 copy-forward, byte-exact rollback source, preview isolation, no reset resurrection PASS.",flush=True)

try:
    with sync_playwright() as p:
        chrome=os.environ.get("GARDEN_QA_CHROME")
        browser=p.chromium.launch(headless=True, **({"executable_path":chrome} if chrome else {}))
        for name,w,h,mobile in [("desktop",1280,900,False),("mobile",390,844,True),("narrow",320,740,True)]:
            journey(browser,name,w,h,mobile)
        journey(browser,"normal-motion",390,844,True,"no-preference")
        journey(browser,"desktop-normal-motion",1280,900,False,"no-preference")
        expansion_pilot(browser)
        catalog_review(browser)
        structure_review(browser)
        gallery_review(browser)
        atmosphere_review(browser)
        release_storage_review(browser)
        creative_studio_review(browser)
        compact_canvas_review(browser)
        production_migration_review(browser)
        browser.close()
    print("Browser QA PASS; screenshots and exports:",OUT,flush=True)
finally:
    server.shutdown();server.server_close()
