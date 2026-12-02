# Next Polylepis experiment

Start with the [selected preset](best.json), [independent review](review.md) and [species profiles](references/ecuador-species.md). Preserve previous stages when testing a change. From the repository root, run `npm start` and open `http://127.0.0.1:8788/lab/polylepis.html`. On a computer with Playwright and Chromium or Chrome, the following commands capture a numbered stage. Replace 34 with the next revision when it exists.

```sh
node experiments/polylepis/run-iteration.mjs 34 --url http://127.0.0.1:8788
node experiments/polylepis/run-iteration.mjs 34 --preset validation --url http://127.0.0.1:8788
node experiments/polylepis/run-iteration.mjs 30 --preset leaves --url http://127.0.0.1:8788
```

If Playwright lives outside the project, set `PLAYWRIGHT_MODULE` to its installation. Comparison and validation presets fix the seed and camera, including multiple habits, ages, exposed sites and unseen trees. The field contact sheets compare woodland and specimen views with the supplied photographs. The growth-habit and maturity controls are artistic parameters. The species selector compares leaf morphology. The field trees have no voucher linking them to one of the four foliage profiles.

## Next test

Follow one fine branch continuously from its parent limb to its final leaf spray in field photo 5. Reconstruct one terminal fork with two unequal daughters, gradual taper through their junction, and foliage borne partway along the longer daughter. Bound the change to a subset of fine axes so neighboring tree crowns keep the large gaps visible in photos 1 and 5. Compare side by side with the current state for seed 5113 and the elbowed 55, then check on 8441, 217 and two new seeds from the front and a quarter turn. Inspect the structure view for detached wood and the full tree for ball-shaped masses at twig tips. Retain the change only if both improve on independent seeds.

For leaf detail, compare the complete compound leaf and its attachment with the matching monograph plate at the same scale. Use HA 314 and Huttel 1136 for five- and seven-leaflet *P. simpsoniae*. Keep geography and redetermination history with each source. A nearby record provides comparison material but cannot assign a name to a woodland photograph.

For the grove, compare the nearest fork with field photos 3 and 6. The material still stretches around some tight turns. Track grain continuously across the junction and add local thickness where a strip curls away from the wood. Test this on a second stem before changing the material preset.
