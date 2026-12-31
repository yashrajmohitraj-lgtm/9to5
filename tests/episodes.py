"""Run with the same browser and URL as playback.py."""
import asyncio
import os
import sys

from playwright.async_api import async_playwright


async def verify(page, episode):
    await page.wait_for_function("""() => {
        const v = document.querySelector("video");
        return v && v.currentTime > 0.5 && v.videoWidth > 0 &&
            v.getVideoPlaybackQuality().totalVideoFrames > 1;
    }""")
    assert await page.get_by_label("Season", exact=True).input_value() == "1"
    assert await page.get_by_label("Episode", exact=True).input_value() == str(episode)
    print("PASS", await page.locator("video").get_attribute("aria-label"), flush=True)


async def main(url):
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        try:
            page = await browser.new_page(
                viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True
            )
            page.set_default_timeout(85000)
            await page.route("https://archive.org/download/**", lambda route: route.abort())
            await page.goto(url.split("#")[0] + "#tv", wait_until="domcontentloaded")
            await page.locator(".available").first.tap()
            await verify(page, 0)
            assert (await page.get_by_label("Server", exact=True).input_value()).startswith("Mirror")
            await page.unroute("https://archive.org/download/**")
            for index in range(1, 6):
                await page.get_by_label("Episode", exact=True).select_option(str(index))
                await verify(page, index)
        finally:
            await browser.close()


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8080/"))
