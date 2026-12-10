# P2-19 report: billowed launch smoke

- **Date:** 10 December 2026
- **Branch:** `feat/p2-19-near-smoke`
- **Audit row:** R-06

## What was wrong

A review of fresh launch frames found two problems with the launch cloud. Systems checked: QRSAM, S-400, SPYDER, Akash and Barak-8, Cinematic, desktop.

- **Puffs read as round, soft-edged discs.** The clearest case was the S-400 cold launch, where the camera stays near the launcher as the cloud grows. Each puff's alpha fell off over three quarters of its radius, and the noise moved the rim by only a quarter of the radius. So every puff stayed a blurred circle.
- **Ruled out:** depth of field is not the cause. At 35 mm and f/2.8, focused on a missile 700 m away, a puff 50 m off blurs by about a quarter of a pixel, and the pass blurs only solid geometry.
- **Tried and reverted:** a near-camera fade. It changed nothing measurable: the discs are not puffs touching the lens.

## What changed

The cloud fragment shader now has:

- **A firmer edge:** opacity ramps over the outer 40% of the radius instead of 76%.
- **A deeper rim billow:** 0.8 of the radius instead of 0.5, from the existing noise.
- **Finer detail:** a second, two-octave noise breaks up the rim and patches the density inside. It runs in Cinematic and Ultra only (`uDetail`), so Standard, the phone default, keeps its former cost per smoke pixel.
- **A radial window:** keeps the billowed rim inside the sprite's square. The first attempt without it showed straight cut edges where puffs crossed their quad.

The P2-17 puff sort now packs distance and index into one Float64 and uses the native numeric sort: 0.27 ms per frame for 1,600 puffs, down from 0.38 ms. It refuses more than 65,536 puffs instead of mis-sorting.

## Result

Evidence: `reports/p2-19/billowed-smoke-before-left-after-right.jpg` shows Akash, QRSAM and S-400 at the same moments. The launch clouds now read as lumpy, billowing smoke instead of stacked soft discs. QRSAM and Akash show it most; the S-400 puffs keep their size but gain lumpy rims. `standard-tier-after.jpg` shows the Standard tier: billowed, with no cut edges.

## Frame rate

Measured with the hardware probe (`PERF=1`, RTX 3060 laptop). On desktop at Cinematic the launch ran at 270 fps and Ultra at 230 fps.

The phone-CPU 4× runs were too noisy to compare across builds. The same build idled at 42 fps in one run and 80 fps in another, and the pre-P2-17 run had a 410 ms hitch. So no frame-rate change is claimed either way.

Real-phone GPU cost is not measured. That is why the extra noise is limited to Cinematic and Ultra.

## Checks

| Check | Result |
|---|---|
| Unit tests | 356 of 356 passed (new: `p2-19-billowed-smoke.test.ts`) |
| Browser suite | 193 of 193 passed |
