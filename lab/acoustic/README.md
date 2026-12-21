# Acoustic Landscape Studio

[Open the listening walk](http://127.0.0.1:8788/lab/acoustic/) after starting Taller with `npm start`. The three-dimensional scene is an interpretation of the descent toward Chica Hunanchi in Cajas. Distances, slopes, shelter, shore and sound locations are simulated. The scene has no surveyed coordinates.

## First listen

1. Put on headphones and choose **Listen**. Switch between **Recording** and **Spatial mix** without stopping playback.
2. Choose **Follow trail** to start from the overlook. Drag the view or use the left and right arrows while walking. Turning away from the water keeps the sound at the shore.
3. Jump to **Shelter** and walk out of the wind shadow. Use WASD or the up and down arrows to take over. On touchscreens hold the arrow buttons and drag the view. Try walking beside the path to bring out the grass.
4. Choose **Solo** to hear one layer. **Solo** on Birds previews a call when available. Press the same button again for the full mix. **Reset mix** clears Solo and restores the four levels.
5. **Export profile** downloads settings and measurements for the separate recording set.

## Recording and privacy

Recordings are private and excluded from Git. On this workstation the local set combines a Chica Hunanchi camera reference with processed camera excerpts from several Cajas outings. The cuts and source notes stay in the ignored `out/acoustic/` folder. The bird species are unidentified. Their positions, behavior and calls in this scene are illustrative.

On another machine choose **Open audio** to load one reference or select a set of files together. The session accepts browser-decodable mono or stereo audio, up to 64 MiB per file. For automatic local loading place WAV files with the names below in `out/acoustic/` before opening the studio.

| File | Role |
| --- | --- |
| `field.wav` | Required stereo or mono reference, 2–180 seconds. Any name works when opening just one file manually. |
| `wind.wav` | Ridge gust |
| `grass.wav`, `brush.wav` | Tussocks moving in the wind and individual brush contacts |
| `lap.wav`, `water.wav` | Water against stone and ripples along the bank |
| `birds.wav`, `reply.wav` | Crossing call and perched reply |

The seven optional clips each accept 0.5–45 seconds. Use short calls or brush contacts since they play once per event. Missing clips fall back to reference bands for wind and grass, simulated water if both shoreline slots are empty, and silence if both calls are absent. The mixer identifies fallback sources.

Opening files replaces the current session only. Reload to return to the local set. The editor decodes and mixes on the device. The loopback server only serves the listed audio slots on requests with the studio header. Raw footage, private source notes and the enclosing directory are outside the route list.

The version 2 profile contains the loaded slot names, local simulated positions in metres, view angles in radians, level settings in percent, nominal filter frequencies, measured digital levels and a 100 ms level envelope. It excludes the filename, samples and real coordinates. The format is experimental. It has no Cajas runtime importer yet.

## Signal path

The decoder resamples to 48 kHz. Statistics include the stereo sample peak, RMS and the difference between the 90th and 10th percentiles of 100 ms RMS windows. The waveform shows peak magnitudes on a square-root scale. These are digital measurements, not calibrated outdoor sound levels.

- **Recording** preserves the decoded channel layout with gain adjustment, a 9 ms taper at the loop boundary and shared output compression.
- **Wind** combines a ridge recording with low frequencies from the reference. Two one-pole low-pass filters at 850 and 65 Hz isolate the bed. Shelter lowers exposure and softens the bed. The wind and the bending grass share a gust cycle.
- **Grass** plays two offset copies of the tussock clip in fixed positions. Walking through vegetation triggers a separate rustle at the point of contact. Without a tussock clip the reference supplies the band above 1.8 kHz.
- **Water** plays the two recordings at different positions on the bank. Approaching the lake brings them forward. In single-reference mode filtered noise follows the reference level and a slower swell.
- **Birds** call from the rocks. Approaching within 6.7 simulated metres prompts a crossing after a cooldown. An orange dot on the map and the moving sound source follow the same path as the bird.

The recordings can include other sounds. The fallback filters overlap. Spatial layers have independent loop offsets and short crossfades. The playhead tracks the reference. HRTF panners follow camera yaw and pitch. The orange meters show layer activity before master volume. With WebGL unavailable, a plan view retains movement and listening.

Run `node --test lab/acoustic/land.test.mjs` from the workshop root for path, shelter and signal checks.
