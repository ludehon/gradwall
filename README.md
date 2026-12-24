# gradwall
Make beautiful gradient wallpapers

Open [index.html](index.html) directly in a modern browser. All rendering and PNG encoding run locally. The app has no dependencies, build step, backend, or external network requests.

## Recreate the examples

Choose either of the first two presets, select **Reset to default** (or **Reset** on smaller screens), then select **Download PNG**. Reset restores Dusk or Tide at the default iPhone 17 Pro / 18 Pro size of 1206 × 2622. For the exact original PNG, select 1125 × 2436 after resetting. It also works after shuffling or trying other presets. Use **Undo** to recover your edits.

| Preset | Source | Palette |
| --- | --- | --- |
| Dusk | IMG_1816.PNG | Indigo, lavender, peach |
| Tide | IMG_1815.PNG | Navy, sky blue, mint |

Select a swatch to open the system color picker or enter a three- or six-digit hex code. Choose **2** to drop the middle color. Saturation ranges from grayscale at 0% through the original colors at 100% to stronger colors at 200%. Adjust the angle, glow, and grain, or use **Shuffle** to explore new palettes. Select a preset again to restore its original settings. The clock, camera, and phone frame appear only in the preview.

## How it works

The generator in [gradient.js](gradient.js) interpolates a color ramp and a soft light field, rotates the gradient, and applies seeded grain at the chosen resolution. [profiles.js](profiles.js) holds a 9 × 17 grid of RGB measurements from each example. Those measurements preserve the shape of the highlights and shadows as you edit the gradient.

A fresh grain pattern cannot reproduce every original pixel. For unmodified Dusk and Tide exports at their original size, the app loads the exact PNG data packaged in [presets/](presets/). The data is encoded in local scripts so downloads also work when opening the page directly from disk. Every edit or size change uses the canvas renderer.

## GitHub Pages

1. Put the contents of this folder in the root of your GitHub repository, including the `presets` directory.
2. Open **Settings → Pages**, choose **Deploy from a branch**, select the branch containing these files and **/(root)**, then save.

The page uses relative paths and works in a repository subdirectory. Publishing it will make both supplied wallpapers available for download.

See [GitHub's publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [Apple's screen size reference](https://developer.apple.com/design/human-interface-guidelines/layout).
