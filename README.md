# A birthday story for Bhargav

The five chapters live on `/`. The app runs entirely in the browser with React, React Three Fiber and Three.js. The Vite build produces static files. There are no accounts, analytics, storage, API keys or server routes.

## Run locally

Use Node 22.12+ or Node 24 with npm.

```sh
npm ci
npm run dev
```

Run `npm run build` to recreate `dist/` and `npm run preview` to serve the compiled site locally. Serve the contents of `dist/` at the root of an HTTP site. Opening the HTML file directly from disk won't load the modules.

## Replace the memories

The five illustrations in `public/memories/` are placeholders. You can overwrite them with similarly sized WebP images using the same filenames. For other formats, change the filenames in `src/memories.jsx`. Update the descriptions there to match the new photos. Rebuild after editing.

| File | Where it appears |
| --- | --- |
| starlight.webp | Opening print and final orbit |
| shore.webp | Camera print, enlarged view and final orbit |
| morning.webp | Final orbit |
| lanterns.webp | Final orbit |
| home.webp | Final orbit |

The prints reserve square image areas and center-crop other aspect ratios. The opening image loads first. The camera and orbit mount their images when opened.

## Story and controls

- Edit the greeting and opening wish in `Opening` in `src/main.jsx`. The two lines in `Interlude` pass each other between the balloons and the cake. Each line repeats visually but is read only once by assistive technology. The balloon wishes, cake message and closing lines live in `src/scenes.jsx`.
- The flowers in `src/FlowerCurtain.jsx` lift away on arrival. Back to start covers the story in flowers, resets the scroll position while hidden and repeats the reveal. Tap to skip the reveal, or press Escape or Tab. Reduced motion skips both effects.
- Swipes, mouse wheels and the up and down arrows move the story at your pace. The chapter dots, Continue, Page Up and Page Down navigate between scenes. Using a control to advance through the interlude or the dive gives those transitions extra time. Touch the screen, use the wheel or press a key to interrupt them.
- Pause between scenes and the star draws a small heart, flower or infinity loop where you stopped. The previous trail fades. The star keeps moving around the little drawing until you scroll again, then leaves from its current position. A large shape appears only when its chapter is close and visible. Pausing never scrolls the page.
- Pop a balloon to open its wish in place. Once you open another wish, select the previous one's star to read it again.
- Choose Blow out the candles, then swipe or drag across the cake. The first slice turns toward you and lands on a plate with a birthday message. Keyboard users can press Enter or Space on the cake after the candles go out. Choose Light the candles again to replay the scene.
- Tap the camera or choose Print our photo. The print stays attached to the camera. Select it to zoom in and select it again, use Close, or press Escape to return.
- Unwrap the gift to open the flower and reveal five orbiting prints. Tap a print or focus it and press Enter to enlarge it. Tap again, use Close, or press Escape to return. The orbit pauses while a print is enlarged and restores your previous playback setting when you close it.
- Use the sound button to mute the effects. The browser synthesizes the brief chimes in `src/sound.js` after visitor actions. No audio service or microphone is needed.
- Reduced motion disables automatic drift, flickering, the animated title and the camera dive. The interlude becomes a stationary couplet. The photos start paused and can be played manually. The visible pause button works in either mode.
- The three typefaces and their open font licenses are in `public/fonts/`.

## Animated flower

The background follows scroll progress through all five chapters. A rose opens, scatters in the wind and gathers into a lotus over rippling water. The view moves into its center before the petals turn blue around the final heart.

- Edit the flower's position, scale and timing in `bloomPose` in `src/journey.js`. Scroll positions 0 through 4 correspond to the five chapters. In that same file, `journey` defines the five large shapes. `trailChapter` checks the distance to the chapter and its foreground opacity. `atRest` fits a miniature to the current point and direction. `trailMotion` supplies the same samples to both renderers.
- Run `node --test tests/trail.test.js` to check partial scrolls, completion, forward movement on restart, resizing, direction changes and reduced motion.
- `src/StoryBloom.jsx` shapes and lights 34 petals, the stem, leaves, stamens, ripples and stars. The flower uses procedural geometry and shaders with no downloaded models.
- `src/Dive.jsx` adds the warm-to-blue light and projected star trails during the passage through the lotus. They render only during the transition and do not require a post-processing pass.
- `src/Garden.jsx` draws the light trail and surrounding petals. It limits pixel density and frame rate on phones. The 3D code loads separately from the story.
- `src/Atmosphere.jsx` draws a simpler version using Canvas 2D while WebGL loads and on browsers without WebGL 2. Both renderers use the same scroll positions.
