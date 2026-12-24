# Gradwall
Make beautiful gradient wallpapers

[Open Gradwall](https://ludehon.github.io/gradwall/)

All rendering and PNG encoding run locally. The editor works offline without a build step or backend.

![Gradwall editor showing Lock Screen and Home Screen wallpaper previews beside the editing controls](gradwall-screenshot.jpg)

## Recreate the examples

Choose either of the first two presets, select **Reset to default** (or **Reset** on smaller screens), then select **Download PNG**. Reset restores Dusk or Tide at the default iPhone 17 Pro / 18 Pro size of 1206 × 2622. For the exact original PNG, select 1125 × 2436 after resetting. It also works after shuffling or trying other presets. Use **Undo** to recover your edits.

| Preset | Source | Palette |
| --- | --- | --- |
| Dusk | IMG_1816.PNG | Indigo, lavender, peach |
| Tide | IMG_1815.PNG | Navy, sky blue, mint |

Select a swatch to open the system color picker or enter a three- or six-digit hex code. Choose **2** to drop the middle color. Saturation ranges from grayscale at 0% through the original colors at 100% to stronger colors at 200%. Adjust the angle, glow, and grain, or use **Shuffle** to explore new palettes. Select a preset again to restore its original settings. The Lock Screen and Home Screen update side by side. Select either phone to expand the wallpaper. The full view and PNG always show the wallpaper alone.

Home follows [Apple’s default iOS 26 Home Screen](https://support.apple.com/en-gb/guide/iphone/iphca3d8b4e3/26/ios/26). The local `icons/` directory contains [Apple’s App Store artwork](https://itunes.apple.com/lookup?id=284417353&entity=software&limit=200), the [App Store icon](https://developer.apple.com/assets/elements/icons/app-store-s/app-store-s-96x96_2x.png), and the macOS System Settings icon. Artwork belongs to Apple. Clock and Calendar use the local date and time. Weather and events are illustrative. The preview scales to each output aspect ratio using a common Dynamic Island frame and approximates Liquid Glass with CSS.

## Shuffle a wallpaper

Choose a **Color harmony** and press **Shuffle**. **Classic** is the default. It uses the original dark-to-light palette, RGB blending, and a random angle from 134° to 226°. It keeps your saturation, glow, and grain settings.

**Auto** picks a style at random from the five options below.

- **Monochromatic** varies lightness and intensity within one hue.
- **Analogous** uses neighboring hues.
- **Complementary** pairs opposite hues, with a bridging hue for three colors.
- **Split complementary** pairs a base hue with colors on either side of its opposite. Two-color mode uses one of those accents.
- **Pastel** uses softer colors with a brighter middle and end.

These five styles keep the top dark for the clock and reset saturation to 100%. Each shuffle varies glow from 50% to 65% and grain from 17% to 21%. You can adjust both sliders afterward. Turn on **True Random** to shuffle only the colors. Angle, saturation, glow, and grain stay at their current values, including any manual adjustments. All modes keep your chosen size and color count. Changing the mode only affects the next shuffle. Use Undo to return to the previous wallpaper.

## How it works

The palette generator in [harmony.js](harmony.js) interpolates custom gradients in OKLCH, reducing chroma when needed to fit the sRGB gamut. Dusk and Tide retain their original measured rendering. The generator in [gradient.js](gradient.js) interpolates a color ramp and a soft light field, rotates the gradient, and applies seeded grain at the chosen resolution. [profiles.js](profiles.js) holds a 9 × 17 grid of RGB measurements from each example. Those measurements preserve the shape of the highlights and shadows as you edit the gradient.

A fresh grain pattern cannot reproduce every original pixel. For unmodified Dusk and Tide exports at their original size, the app loads the exact PNG data packaged in [presets/](presets/). The data is encoded in local scripts so downloads also work when opening the page directly from disk. Every edit or size change uses the canvas renderer.

## Visitor analytics

View visits in the [GoatCounter dashboard](https://ludehon.goatcounter.com/). To disable analytics, set `goatCounterCode` in `index.html` to an empty string and republish.

Only pages under `https://ludehon.github.io/gradwall/` load GoatCounter's script and report visits. Local previews and copies on other domains skip analytics.

## GitHub Pages

1. Put the contents of this folder in the root of your GitHub repository, including the `presets` directory.
2. Open **Settings → Pages**, choose **Deploy from a branch**, select the branch containing these files and **/(root)**, then save.

The page uses relative paths and works in a repository subdirectory. Publishing it will make both supplied wallpapers available for download.

See [GitHub's publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [Apple's screen size reference](https://developer.apple.com/design/human-interface-guidelines/layout).
