"""Start the storefront first, then run with Python Playwright and Chromium."""
import os
import shutil
from playwright.sync_api import expect, sync_playwright

BASE = os.getenv("BASE_URL", "http://localhost:3000").rstrip("/")
COLLECTIONS = ["Shop all", "Men", "Women", "Accessories", "Brands", "About"]


def check_mobile_menu(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(8000)
    page.goto(BASE + "/", wait_until="networkidle")
    header = page.locator("header")
    toggle = header.get_by_role("button", name="Menu", exact=True)
    search = header.get_by_role("button", name="Search", exact=True)
    menu = header.locator("#store-menu")

    toggle.tap()
    expect(toggle).to_have_attribute("aria-expanded", "true")
    expect(menu.get_by_role("link")).to_have_text(["My Account"] + COLLECTIONS)
    expect(menu.get_by_role("button", name="Search")).to_have_count(0)
    expect(menu.get_by_role("link", name="My Account")).to_be_focused()
    page.keyboard.press("Escape")
    expect(toggle).to_be_focused()
    expect(menu).to_be_hidden()

    toggle.tap()
    search.tap()
    expect(menu).to_be_hidden()
    expect(header.get_by_role("searchbox")).to_be_focused()
    toggle.tap()
    expect(header.get_by_role("searchbox")).to_have_count(0)
    page.set_viewport_size({"width": 844, "height": 390})
    expect(menu.get_by_role("link", name="My Account")).to_be_in_viewport()
    page.set_viewport_size({"width": 1280, "height": 800})
    expect(toggle).to_have_count(0)
    expect(menu.get_by_role("link")).to_have_text(COLLECTIONS)
    expect(header.locator(".menuToggle")).to_have_attribute("aria-expanded", "false")
    page.set_viewport_size({"width": 390, "height": 844})
    expect(menu).to_be_hidden()
    toggle.tap()
    assert abs(menu.bounding_box()["width"] - 390) <= 1
    brands = menu.get_by_role("button", name="Brands menu")
    brands.tap()
    panel = menu.locator("#browse-Brands")
    expect(panel).to_be_visible()
    expect(panel.locator(".menuFeatures")).to_be_hidden()
    expect(panel.get_by_role("link", name="Nila Studio")).to_be_in_viewport()
    page.keyboard.press("Escape")
    expect(brands).to_be_focused()
    expect(panel).to_be_hidden()
    expect(menu).to_be_visible()
    brands.tap()
    panel.get_by_role("link", name="Shirts").tap()
    expect(page).to_have_url(BASE + "/collection/shirts")
    expect(menu).to_be_hidden()
    expect(page.locator(".card")).to_have_count(2)
    toggle.tap()
    expect(brands).to_have_attribute("aria-expanded", "false")
    menu.get_by_role("link", name="My Account").tap()
    expect(page).to_have_url(BASE + "/account")
    expect(menu).to_be_hidden()
    page.close()


def check_discovery(browser):
    """Menus support a diagonal mouse path, keyboard disclosure and deep links."""
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    page.set_default_timeout(8000)
    page.goto(BASE + "/", wait_until="networkidle")
    nav = page.locator("#store-menu")
    brands = nav.locator("#browse-Brands")
    headings = ["Subcategories", "Outerwear", "Collections"]

    def link(label):
        return nav.get_by_role("link", name=label, exact=True)

    for label, path in (("Men", "/collection/men"), ("Women", "/collection/women"), ("Brands", "/brands")):
        link(label).hover()
        panel = nav.locator("#browse-" + label)
        expect(panel).to_be_visible()
        expect(nav.locator(".mega:visible")).to_have_count(1)
        expected = ["Brands"] + headings if label == "Brands" else headings
        expect(panel.locator("h2")).to_have_text(expected)
        for name in ("Shirts", "Bottoms", "Jackets", "Daily Uniform"):
            expect(panel.get_by_role("link", name=name, exact=True)).to_be_visible()
        expect(panel.locator(".menuAll")).to_have_attribute("href", path)
        expect(panel.locator(".menuFeatures a")).to_have_count(2)
        assert panel.evaluate("el => el.scrollWidth <= el.clientWidth")

    first = brands.get_by_role("link", name="Alder Row")
    target = first.bounding_box()
    page.mouse.move(target["x"] + 10, target["y"] + 12, steps=18)
    expect(first).to_be_visible()
    brands.get_by_role("link", name="Nila Studio").click()
    expect(page).to_have_url(BASE + "/brands/nila-studio")
    expect(page.locator("main h1")).to_have_text("Nila Studio")
    expect(page.locator(".grid .card")).to_have_count(3)
    expect(page.get_by_role("button", name="Grid view")).to_have_attribute("aria-pressed", "true")
    assert all("Nila Studio" in text for text in page.locator(".tone").all_text_contents())
    expect(brands).to_be_hidden()

    link("Men").press("ArrowDown")
    expect(nav.locator("#browse-Men .menuGroup a").first).to_be_focused()
    page.keyboard.press("Escape")
    expect(nav.get_by_role("button", name="Men menu", exact=True)).to_be_focused()
    expect(nav.locator("#browse-Men")).to_be_hidden()
    page.keyboard.press("Enter")
    link("Shirts").click()
    expect(page).to_have_url(BASE + "/collection/men/shirts")
    expect(page.locator(".singlePiece h2")).to_have_text("Linen Shirt")
    expect(page.locator(".filters")).to_have_count(0)
    page.get_by_role("button", name="Quick add Linen Shirt").click()
    expect(page.get_by_role("dialog")).to_contain_text("Linen Shirt")
    page.keyboard.press("Escape")
    expect(page.get_by_role("dialog")).to_have_count(0)
    link("Women").hover()
    nav.locator("#browse-Women").get_by_role("link", name="Bottoms").click()
    expect(page).to_have_url(BASE + "/collection/women/bottoms")
    expect(page.locator(".singlePiece h2")).to_have_text("Pleated Trousers")
    link("Brands").hover()
    brands.locator(".menuAll").click()
    expect(page).to_have_url(BASE + "/brands")
    expect(page.locator(".brandDirectory h2")).to_have_text(["Alder Row", "Nila Studio", "Still Form"])
    link("About").click()
    expect(page).to_have_url(BASE + "/about")
    expect(page.locator("main h1")).to_have_text("About openloop")
    expect(page.locator("main")).to_contain_text("independent fashion labels")
    expect(page.locator("main button, main form")).to_have_count(0)
    expect(page.locator(".brand")).to_have_text(["openloop", "openloop"])
    assert page.evaluate("""() => [...document.querySelectorAll('header a, h1, .story p, button, footer a')]
        .every(el => getComputedStyle(el).fontFamily.includes("Manrope"))""")
    page.close()
    print("Brand, department and About links passed")


def check_search_motion(browser):
    """A returning shopper can type as soon as the sliding search field has focus."""
    page = browser.new_page(viewport={"width": 844, "height": 390}, reduced_motion="no-preference")
    page.set_default_timeout(8000)
    page.goto(BASE + "/", wait_until="networkidle")
    panel = page.locator("#store-search")
    panel.evaluate("""el => {
        window.slides = [];
        window.presses = 0;
        document.querySelector(".searchToggle").addEventListener("animationstart", () => window.presses++);
        el.addEventListener("transitionend", event => {
            if (event.target === el && event.propertyName === "transform")
                window.slides.push(el.inert ? "closed" : "open");
        });
    }""")
    button = page.get_by_role("button", name="Search", exact=True)
    field = page.get_by_role("searchbox")
    for i in range(2):
        button.click()
        expect(field).to_be_focused()
        field.fill("linen")
        page.wait_for_function("i => window.slides[2 * i] === 'open'", arg=i)
        expect(panel.locator(".searchHits a")).to_have_count(2)
        assert page.evaluate("window.presses") == i + 1
        expect(button).to_have_attribute("aria-expanded", "true")
        field.press("Escape")
        page.wait_for_function("i => window.slides[2 * i + 1] === 'closed'", arg=i)
        expect(panel).to_be_hidden()
        expect(button).to_be_focused()
    page.close()


def check_campaign(browser):
    """Advance real carousel timers without waiting through each campaign."""
    page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
    page.set_default_timeout(10000)
    page.clock.install()
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_function("""() => {
        const images = [...document.querySelectorAll(".campaign")];
        return images.length === 3 && images.every(image => image.complete && image.naturalWidth > 0);
    }""")
    hero = page.locator(".hero")
    action = hero.get_by_role("link", name="Shop the look")
    expect(hero.get_by_role("button")).to_have_count(1)

    def look(name, quote):
        expect(hero.locator(".campaign.current")).to_have_count(1)
        expect(hero.locator("h1")).to_contain_text(quote)
        expect(action).to_have_attribute("href", "/product/" + name)
        assert name + ".png" in hero.locator(".current").get_attribute("src")

    look("leather", "Wear what")
    page.clock.fast_forward(6500)
    look("knit", "Find your")
    hero.get_by_role("button", name="Pause slideshow").click()
    page.clock.fast_forward(13000)
    look("knit", "Find your")
    hero.get_by_role("button", name="Play slideshow").click()
    page.clock.fast_forward(6500)
    look("dress", "Leave a little")
    action.hover()
    page.clock.fast_forward(6500)
    look("dress", "Leave a little")
    page.mouse.move(2, 2)
    page.clock.fast_forward(6500)
    look("leather", "Wear what")
    action.focus()
    page.keyboard.press("ArrowLeft")
    look("dress", "Leave a little")
    expect(action).to_be_focused()
    page.clock.fast_forward(6500)
    look("dress", "Leave a little")
    page.emulate_media(reduced_motion="reduce")
    expect(hero.get_by_role("button", name="Play slideshow")).to_be_visible()
    action.blur()
    page.clock.fast_forward(13000)
    look("dress", "Leave a little")
    page.close()
    print("Automatic slides, matching shopping links, pause and reduced motion passed")


def swipe_touch(page, start_x, start_y, x, y):
    touch = page.context.new_cdp_session(page)
    for i in range(6):
        touch.send("Input.dispatchTouchEvent", {
            "type": "touchStart" if not i else "touchMove",
            "touchPoints": [{"x": start_x + x * i / 5, "y": start_y + y * i / 5}]
        })
    touch.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    touch.detach()


def check_campaign_touch(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                            reduced_motion="no-preference")
    page.clock.install()
    page.goto(BASE + "/", wait_until="networkidle")
    images = page.locator(".campaign")
    expect(images).to_have_count(3)
    images.evaluate_all("images => Promise.all(images.map(img => img.decode()))")
    action = page.locator(".shopLook")
    pause = page.get_by_role("button", name="Pause slideshow")
    play = page.get_by_role("button", name="Play slideshow")
    swipe_touch(page, 192, 308, -140, 0)
    expect(action).to_have_attribute("href", "/product/knit")
    swipe_touch(page, 192, 308, 140, 0)
    expect(action).to_have_attribute("href", "/product/leather")
    pause.tap()
    expect(play).to_be_visible()
    page.clock.fast_forward(13000)
    expect(action).to_have_attribute("href", "/product/leather")
    play.tap()
    expect(pause).to_be_visible()
    page.clock.fast_forward(6500)
    expect(action).to_have_attribute("href", "/product/knit")
    page.close()
    print("Mobile hero swipe, immediate pause and resume passed")


def check_gallery(browser, mobile):
    """Change images without scrolling the page or losing magnification."""
    size = {"width": 390, "height": 844} if mobile else {"width": 1440, "height": 900}
    page = browser.new_page(viewport=size, is_mobile=mobile, has_touch=mobile,
                            device_scale_factor=2 if mobile else 1)
    page.set_default_timeout(8000)
    page.goto(BASE + "/product/linen", wait_until="networkidle")
    primary = page.locator(".mainPhoto .photoSurface")
    zoom = page.locator(".lightbox .photoSurface")
    toolbar = page.locator(".photoToolbar")
    dialog = page.get_by_role("dialog")
    photos = page.locator(".thumbnails button")
    expect(photos).to_have_count(4)
    assert toolbar.bounding_box()["y"] >= primary.bounding_box()["y"] + primary.bounding_box()["height"] - 1
    assert page.locator(".inCart").inner_text() == ""
    expect(page.locator(".rating, .stars, .lucide-star")).to_have_count(0)
    expect(page.locator(".recommendations .grid .card")).to_have_count(8)
    controls = toolbar.locator(".photoControls").bounding_box()
    photo = primary.bounding_box()
    assert abs(controls["x"] + controls["width"] / 2 - photo["x"] - photo["width"] / 2) < 1
    if not mobile:
        photos.first.press("ArrowDown")
        expect(photos.nth(1)).to_be_focused()
        expect(photos.nth(1)).to_have_attribute("aria-pressed", "true")
        page.keyboard.press("ArrowUp")
        expect(photos.first).to_be_focused()
        expect(photos.first).to_have_attribute("aria-pressed", "true")

    def control(name):
        target = dialog.get_by_role("button", name=name, exact=True)
        target.tap() if mobile else target.click()

    def swipe(target, x, y):
        box = target.bounding_box()
        start_x = box["x"] + box["width"] / 2
        start_y = box["y"] + box["height"] / 2
        if mobile:
            swipe_touch(page, start_x, start_y, x, y)
        else:
            page.mouse.move(start_x, start_y)
            page.mouse.down()
            page.mouse.move(start_x + x, start_y + y, steps=6)
            page.mouse.up()

    if mobile:
        swipe(primary, 0, -120)
    else:
        primary.hover()
        page.mouse.wheel(0, 180)
    expect(photos.nth(1)).to_have_attribute("aria-pressed", "true")
    assert page.evaluate("scrollY") == 0
    swipe(primary, -120, 0)
    expect(photos.nth(2)).to_have_attribute("aria-pressed", "true")
    expect(dialog).to_have_count(0)
    expect(primary.get_by_role("img")).to_have_attribute("alt", "Linen Shirt in Sage, detail")
    primary.tap() if mobile else primary.click()
    expect(dialog).to_be_visible()
    expect(zoom).to_have_attribute("data-zoom", "false")
    page.wait_for_function("""() => {
        const image = document.querySelector('.lightbox img:not([alt=""])');
        const box = image.getBoundingClientRect();
        return image.naturalWidth && box.width <= innerWidth && box.height <= innerHeight
            && getComputedStyle(document.querySelector('.lightbox .magnify')).transform === 'none';
    }""")
    if mobile:
        zoom.tap()
        expect(zoom).to_have_attribute("data-zoom", "false")
        zoom.tap()
    else:
        zoom.dblclick()
    expect(zoom).to_have_attribute("data-zoom", "true")
    page.wait_for_function("""() => {
        const image = document.querySelector('.lightbox img:not([alt=""])');
        return image.naturalWidth && image.getBoundingClientRect().width >
            document.querySelector('.lightbox .slide').clientWidth * 1.9;
    }""")
    swipe(zoom, -140, 0)
    expect(zoom).to_have_attribute("data-index", "3")
    expect(zoom).to_have_attribute("data-zoom", "true")
    # A real tap directly after a swipe can arrive without a synthetic click.
    control("Next image")
    expect(zoom).to_have_attribute("data-index", "0")
    if mobile:
        swipe(zoom, 140, 0)
    else:
        zoom.hover()
        page.mouse.wheel(0, -120)
    expect(zoom).to_have_attribute("data-index", "3")
    expect(zoom).to_have_attribute("data-zoom", "true")
    assert page.evaluate("scrollY") == 0
    control("Fit image")
    expect(zoom).to_have_attribute("data-zoom", "false")
    if mobile:
        touch = page.context.new_cdp_session(page)
        for i in range(6):
            distance = 40 + 12 * i
            touch.send("Input.dispatchTouchEvent", {
                "type": "touchStart" if i == 0 else "touchMove",
                "touchPoints": [{"x": 195 + sign * distance, "y": 400, "id": n}
                                for n, sign in enumerate([-1, 1], start=1)]
            })
        touch.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        touch.detach()
        expect(zoom).to_have_attribute("data-zoom", "true")
        expect(zoom).to_have_attribute("data-index", "3")
        assert page.evaluate("window.visualViewport.scale") == 1
        control("Fit image")
    control("Magnify image")
    expect(zoom).to_have_attribute("data-zoom", "true")
    control("Close gallery")
    expect(photos.nth(3)).to_have_attribute("aria-pressed", "true")
    expect(dialog).to_have_count(0)
    primary.tap() if mobile else primary.click()
    expect(zoom).to_have_attribute("data-index", "3")
    expect(zoom).to_have_attribute("data-zoom", "false")
    # The linen model photo occupies one tall panel of a three-image strip.
    # The viewer must fit the original panel, including the ends cropped on cards.
    page.wait_for_function("""() => {
        const frame = document.querySelector('.lightbox .slide').getBoundingClientRect();
        const image = document.querySelector('.lightbox img:not([alt=""])');
        return image.naturalWidth && Math.abs(frame.width / frame.height
            - image.naturalWidth / (3 * image.naturalHeight)) < 0.01
            && frame.height <= innerHeight && frame.width <= innerWidth;
    }""")
    page.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    if mobile:
        # At the end of the gallery, an upward swipe can reach the buy box.
        swipe(primary, 0, -110)
    else:
        page.locator(".productInfo h1").hover()
        page.mouse.wheel(0, 140)
    page.wait_for_function("window.scrollY > 0")
    assert page.locator("header").bounding_box()["y"] == 0
    page.close()
    print("Gallery passed", size["width"])


def check_choices(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(8000)
    page.goto(BASE + "/product/linen", wait_until="networkidle")

    def button(label):
        return page.get_by_role("button", name=label, exact=True)

    button("160 GSM").tap()
    expect(page.locator(".fabricWeight")).to_contain_text("grams per square metre")
    button("Select size").tap()
    expect(page.locator(".fabricWeight")).to_be_hidden()
    button("M").tap()
    button("Increase quantity").tap()
    page.locator(".purchase .solid").tap()
    drawer = page.get_by_role("dialog")
    expect(drawer).to_contain_text("Shopping Cart")
    button("Continue shopping").tap()
    expect(page.locator(".inCart")).to_have_text("2 items already in your cart")
    button("Size M").tap()
    button("L").tap()
    button("Decrease quantity").tap()
    button("Add to Cart").tap()
    expect(drawer.locator(".line")).to_have_count(2)
    button("Continue shopping").tap()
    page.reload(wait_until="networkidle")
    expect(page.locator(".inCart")).to_have_text("3 items already in your cart")
    page.goto(BASE + "/product/crescent", wait_until="networkidle")
    expect(page.locator(".oneSize")).to_have_text("One size")
    expect(page.locator(".options button")).to_have_count(0)
    expect(page.locator(".inCart")).to_be_empty()
    button("Add to Cart").tap()
    expect(drawer).to_contain_text("4 items")
    button("Close").tap()
    expect(page.locator(".inCart")).to_have_text("1 item already in your cart")
    page.set_viewport_size({"width": 844, "height": 390})
    expect(button("Menu")).to_be_visible()
    expect(button("Add to Cart")).to_be_in_viewport()
    assert page.locator(".mainPhoto").bounding_box()["x"] < page.locator(".productInfo").bounding_box()["x"]
    page.close()
    print("Size, GSM and quantity passed")


def check_rail_stops(page):
    """Every arrow press must reach the adjacent snap point, including at fractional widths."""
    track = page.locator(".track")
    forward = page.get_by_role("button", name="Next products", exact=True)
    back = page.get_by_role("button", name="Previous products", exact=True)
    for width in (541, 568, 592, 695, 722, 724):
        page.set_viewport_size({"width": width, "height": 820})
        track.scroll_into_view_if_needed()
        stops = track.evaluate("""el => {
            const origin = el.firstElementChild.getBoundingClientRect().left;
            const end = el.scrollWidth - el.clientWidth;
            return [...new Set(Array.from(el.children, card =>
                Math.min(end, Math.round(card.getBoundingClientRect().left - origin))))];
        }""")
        expect(back).to_be_disabled()
        for control, targets in [(forward, stops[1:]), (back, stops[-2::-1])]:
            for target in targets:
                control.click()
                page.wait_for_function(
                    "x => Math.abs(document.querySelector('.track').scrollLeft - x) <= 1",
                    arg=target,
                )
            expect(control).to_be_disabled()


def exercise(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    page.set_default_timeout(8000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    header = page.locator("header")
    drawer = page.get_by_role("dialog")

    def button(name, root=page):
        return root.get_by_role("button", name=name, exact=True)

    def link(name, root=page):
        return root.get_by_role("link", name=name, exact=True)

    def check(path):
        expect(page).to_have_url(BASE + path)
        expect(header).to_have_count(1)
        expect(page.locator("a.brand")).to_have_text(["openloop", "openloop"])
        expect(page.locator("footer a")).to_have_text([
            "openloop", "Orders & returns", "Customer care", "Privacy", "Terms"
        ])
        logo = header.locator(".brand").bounding_box()
        assert abs(logo["x"] + logo["width"] / 2 - width / 2) <= 1, path
        nav = header.locator(".categories")
        right = header.locator(".toolGroup").last
        expect(right.locator(":scope > :visible")).to_have_count(2 if width < 768 else 3)
        expect(right.get_by_role("link", name="Shopping Cart")).to_be_visible()
        expect(button("Search", right)).to_be_visible()
        expect(link("My profile", right)).to_have_count(0 if width < 768 else 1)
        expect(page.locator('a[href="/wishlist"], .save, .lucide-heart')).to_have_count(0)
        if width < 768:
            expect(button("Menu", header)).to_have_attribute("aria-expanded", "false")
            expect(nav).to_be_hidden()
        else:
            expect(button("Menu", header)).to_have_count(0)
            expect(nav.get_by_role("link")).to_have_text(COLLECTIONS)
            categories = nav.bounding_box()
            assert categories["y"] >= logo["y"] + logo["height"] - 1, path
            assert abs(categories["x"] + categories["width"] / 2 - width / 2) <= 1, path
        expect(header.get_by_role("link", name="Home", exact=True)).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), path

    def search():
        before = page.url
        button("Search", header).click()
        field = header.get_by_role("searchbox")
        expect(field).to_be_focused()
        expect(header.locator(".searchToggle svg")).to_have_css("animation-name", "none")
        expect(header.locator(".searchBar")).to_be_visible()
        expect(button("Search", header)).to_have_attribute("aria-expanded", "true")
        gutter = header.locator(".bar").evaluate("el => parseFloat(getComputedStyle(el).paddingLeft)")
        assert abs(field.bounding_box()["x"] - gutter) <= 1
        assert field.bounding_box()["y"] >= header.bounding_box()["height"]
        field.fill("no-such-piece")
        expect(header.get_by_role("status")).to_contain_text("No matches")
        field.fill("sage")
        expect(header.locator(".searchHits a")).to_have_count(1)
        expect(header.locator(".searchHits")).to_contain_text("Linen Shirt")
        assert abs(header.locator(".searchHits a").bounding_box()["x"] - gutter) <= 1
        field.press("ArrowDown")
        expect(header.locator(".searchHits a")).to_be_focused()
        page.keyboard.press("Escape")
        expect(field).to_have_count(0)
        expect(button("Search", header)).to_be_focused()
        expect(button("Search", header)).to_have_attribute("aria-expanded", "false")
        button("Search", header).click()
        expect(field).to_have_value("")
        button("Close search", header).click()
        expect(header.locator("#store-search")).to_be_hidden()
        assert page.url == before

    page.goto(BASE + "/", wait_until="networkidle")
    check("/")
    search()
    expect(page.locator(".campaign.current")).to_be_visible()
    page.wait_for_function("document.querySelector('.current').naturalWidth > 0")
    expect(page.locator(".hero .direction, .lookLabel")).to_have_count(0)
    expect(button("Play slideshow")).to_be_visible()
    expect(page.locator(".quote")).to_contain_text("Wear what")
    expect(page.locator(".hero h1 span")).to_have_css("animation-name", "none")
    for label in ("Alder Row", "Nila Studio", "Still Form"):
        expect(page.locator("main")).not_to_contain_text(label)
    assert page.locator("#edit").bounding_box()["y"] > height
    assert page.locator(".hero").bounding_box()["height"] > height
    expect(link("Shop the look")).to_have_attribute("href", "/product/leather")
    expect(link("Scroll to the edit")).to_be_in_viewport(ratio=1)
    expect(link("Explore collection")).to_be_in_viewport(ratio=1)
    assert page.evaluate("""() => [...document.querySelectorAll('.quote h1, .heroActions a, .brand, .navLabel a')]
        .every(el => getComputedStyle(el).fontFamily.includes("Manrope"))""")
    link("Scroll to the edit").click()
    track = page.locator(".track")
    expect(track).to_be_in_viewport()
    assert header.bounding_box()["y"] == 0
    assert track.evaluate("""el => Array.from(el.children).some(card => {
        const r = card.getBoundingClientRect();
        return r.left < innerWidth - 10 && r.right > innerWidth + 10;
    })""")
    button("Next products").click()
    page.wait_for_function("document.querySelector('.track').scrollLeft > 0")
    button("Previous products").click()
    page.wait_for_function("document.querySelector('.track').scrollLeft < 1")
    track.focus()
    track.press("ArrowRight")
    page.wait_for_function("document.querySelector('.track').scrollLeft > 0")
    track.press("ArrowLeft")
    page.wait_for_function("document.querySelector('.track').scrollLeft < 1")

    button("Quick add Leather Bomber").click()
    expect(drawer).to_be_visible()
    drawer.locator(".buy .solid").click()
    expect(drawer.get_by_role("alert")).to_be_visible()
    expect(button("Select size", drawer)).to_have_attribute("aria-expanded", "true")
    button("S", drawer).click()
    button("Increase quantity", drawer).click()
    drawer.locator(".buy .solid").click()
    expect(drawer).to_contain_text("2 items")
    drawer.locator(".variant select").select_option("M")
    button("Remove Leather Bomber", drawer).click()
    button("Undo", drawer).click()
    expect(drawer).to_contain_text("2 items")
    button("Remove Leather Bomber", drawer).click()
    page.keyboard.press("Escape")
    expect(drawer).to_have_count(0)

    link("Explore collection").click()
    check("/collection")
    expect(page.locator(".grid .card")).to_have_count(9)
    expect(button("Grid view")).to_have_attribute("aria-pressed", "true")
    expect(button("Horizontal view")).to_have_attribute("aria-pressed", "false")
    button("Horizontal view").click()
    expect(page.locator(".track .card")).to_have_count(9)
    expect(button("Horizontal view")).to_have_attribute("aria-pressed", "true")
    if width < 768:
        button("Menu", header).click()
        expect(header.locator(".categories").get_by_role("link")).to_have_text(["My Account"] + COLLECTIONS)
    link("Women", header).click()
    check("/collection/women")
    expect(page.locator(".grid .card")).to_have_count(5)
    expect(button("Grid view")).to_have_attribute("aria-pressed", "true")
    button("Horizontal view").click()
    expect(page.locator(".track .card")).to_have_count(5)
    button("Grid view").click()
    expect(page.locator(".grid .card")).to_have_count(5)
    page.locator('.cardLink[href="/product/leather"]').first.click()
    check("/product/leather")
    expect(page.locator(".options button")).to_have_count(1)
    zoom = button("Open product gallery")
    zoom.focus()
    zoom.press("Enter")
    expect(drawer).to_be_visible()
    expect(drawer.locator(".photoSurface")).to_have_attribute("data-zoom", "false")
    page.keyboard.press("ArrowRight")
    expect(drawer.get_by_role("status")).to_contain_text("Back")
    page.keyboard.press("Escape")
    expect(drawer).to_have_count(0)
    expect(zoom).to_be_focused()
    expect(button("Back view")).to_have_attribute("aria-pressed", "true")
    button("Select size").click()
    expect(page.locator(".sizes button")).to_have_text(["XS", "S", "M", "L", "XL"])
    page.locator(".guide summary").click()
    expect(page.locator(".guide")).to_contain_text("centimetres")
    button("M").click()
    expect(button("Size M")).to_have_attribute("aria-expanded", "false")
    button("Add to Cart").click()
    expect(drawer.get_by_role("heading")).to_have_text("Shopping Cart")
    button("Close", drawer).click()
    expect(page.locator(".inCart")).to_have_text("1 item already in your cart")
    link("Shopping Cart, 1 item", header).click()
    check("/bag")
    expect(page.get_by_role("heading", level=1)).to_have_text("Shopping Cart")
    button("Increase quantity").click()
    expect(page.locator("aside")).to_contain_text("2 items")
    page.reload()
    expect(page.locator("aside")).to_contain_text("2 items")
    button("Decrease quantity").click()
    link("Checkout").click()
    check("/checkout")
    page.get_by_role("button", name="Review order").click()
    assert page.locator("input:invalid").count() > 0
    address = dict(name="Test Customer", email="test@example.com", phone="9000000000",
                   address="Example Street", city="Mumbai", state="Maharashtra", pin="400001")
    for name, value in address.items():
        page.fill('input[name="' + name + '"]', value)
    page.get_by_label("Shipping", exact=True).select_option("199")
    page.get_by_label("Promo code").fill("OPEN10")
    expect(page.locator("aside")).to_contain_text("8,290")
    search()
    expect(page.locator('input[name="name"]')).to_have_value("Test Customer")
    page.get_by_role("button", name="Review order").click()
    button("Edit details").click()
    expect(page.locator('input[name="city"]')).to_have_value("Mumbai")
    expect(page.get_by_label("Shipping", exact=True)).to_have_value("199")
    page.get_by_role("button", name="Review order").click()
    button("Place demo order").click()
    link("View orders").click()
    check("/orders")
    button("Simulate shipment").click()
    button("Simulate delivery").click()
    page.get_by_label("Return reason").select_option("Fit")
    button("Return entire order").click()
    page.reload()
    expect(page.get_by_text("Return requested", exact=True)).to_be_visible()
    link("openloop", header).click()
    check("/")
    if width == 1280:
        check_rail_stops(page)
    assert not errors, errors
    print(width, "passed")
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check_mobile_menu(browser)
        check_discovery(browser)
        check_search_motion(browser)
        check_campaign(browser)
        check_campaign_touch(browser)
        check_gallery(browser, mobile=False)
        check_gallery(browser, mobile=True)
        check_choices(browser)
        for viewport in [(1280, 800), (375, 812), (320, 640)]:
            exercise(browser, *viewport)
        browser.close()
