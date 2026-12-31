"""Mobile smoke test against a running CineVerse build and its real video hosts."""

import asyncio
import os
import sys
from playwright.async_api import async_playwright


async def check(page, index):
    card = page.locator(".grid .card:not([data-youtube])").nth(index)
    title = await card.locator("strong").inner_text()
    await card.locator(".available").tap()
    await page.wait_for_selector("video")
    assert not await page.locator(".shade iframe").count(), title
    await page.wait_for_function("""() => {
        const v = document.querySelector('video');
        return v && !v.paused && v.currentTime > 0.5 && v.videoWidth > 0 &&
          v.getVideoPlaybackQuality().totalVideoFrames > 0;
    }""")
    video = page.locator("video")
    duration = await video.evaluate("v => v.duration")
    assert duration > 40 * 60, (title, duration)
    frames = await video.evaluate("v => v.getVideoPlaybackQuality().totalVideoFrames")
    await video.evaluate("v => v.currentTime = v.duration / 2")
    await page.wait_for_function("""previous => {
        const v = document.querySelector('video');
        return v && !v.seeking && !v.paused && v.readyState >= 3 &&
          v.currentTime > v.duration / 2 + 0.8 &&
          v.getVideoPlaybackQuality().totalVideoFrames > previous;
    }""", arg=frames)
    assert not await page.locator(".shade iframe").count(), title
    print("PASS", title, round(duration / 60), "min", flush=True)
    await page.get_by_role("button", name="Close", exact=True).tap()


async def main(url):
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        try:
            async def worker(start, step):
                page = await browser.new_page(
                    viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True
                )
                page.set_default_timeout(55000)
                await page.goto(url.split("#")[0] + "#movies", wait_until="domcontentloaded")
                await page.wait_for_selector(".grid .card .available")
                count = await page.locator(".grid .card:not([data-youtube])").count()
                assert count == await page.locator(".grid .card:not([data-youtube]) .available").count()
                assert not await page.locator(".kind").count()
                for index in range(start, count, step):
                    await check(page, index)
                await page.close()

            await asyncio.gather(*(worker(i, 3) for i in range(3)))
        finally:
            await browser.close()


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8080/"))
