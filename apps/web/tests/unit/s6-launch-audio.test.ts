import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadLaunchRecordings } from "../../src/infrastructure/seed/launch-audio-catalogue";

const repoRoot = path.resolve(__dirname, "../../../..");

/** Slice S6: newly measured Commons launch recordings load as playable, natural clips. */
describe("Slice S6: new launch recordings", () => {
  const all = [...loadLaunchRecordings(repoRoot).values()].flat();
  const byId = new Map(all.map((r) => [r.recording_id, r]));

  it.each([
    ["rec_s400_kavkaz_2020", "sys_s400", 10.06, 102],
    ["rec_patriot_artemis_2017", "sys_patriot_cmp", 24.4, 343],
  ])("%s is a natural recording with its launch inside the clip", (id, system, launchAt, duration) => {
    const rec = byId.get(id);
    expect(rec, id).toBeDefined();
    expect(rec!.system_id).toBe(system);
    expect(rec!.audio).toBe("natural");
    expect(rec!.launch_at_s).toBe(launchAt);
    expect(rec!.launch_at_s!).toBeLessThan(duration);
    expect(rec!.video_file_url.startsWith("https://upload.wikimedia.org/")).toBe(true);
    // Neither source names the round, so neither is offered as round-specific.
    expect(rec!.missile_ids).toEqual([]);
  });

  it("still offers only natural clips as original launch sound", () => {
    expect(all.filter((r) => r.audio === "natural").length).toBe(10);
  });
});
