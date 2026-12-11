/**
 * An areaportal is checked by its rim, not by its name.
 *
 * The compile refuses a portal that does not touch two areas, but only after vbsp runs. The
 * shape check is cheaper: each rim face is sampled 2 u outward, and the point must be inside a
 * world brush. A gap is reported before the compile, and a `func_detail` edge is a gap.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { writeVmf } from "../../src/maps/typescript/tools/vmfedit.js";
import { writeVmfSolidTool } from "../../src/maps/typescript/tools/build.js";
import { writePortalTool } from "../../src/maps/typescript/tools/wiring.js";
import { checkAreaportalsTool } from "../../src/maps/typescript/tools/vis.js";
import { ctx } from "../support/env.js";

const root = mkdtempSync(join(tmpdir(), "l4d2-portal-check-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

async function build(name: string, withTop: boolean): Promise<string> {
  const path = join(root, `${name}.vmf`);
  await writeVmf.handler({ path, skyname: "sky_l4d_rural02_hdr", gridSpacing: 64, confirm: true }, ctx as never);
  const walls: Array<{
    shape: "box";
    mins: [number, number, number];
    maxs: [number, number, number];
  }> = [
    { shape: "box", mins: [-512, -16, -64], maxs: [-64, 16, 192] },
    { shape: "box", mins: [64, -16, -64], maxs: [512, 16, 192] },
    { shape: "box", mins: [-64, -16, -64], maxs: [64, 16, 0] },
    ...(withTop ? [{ shape: "box" as const, mins: [-64, -16, 128] as [number, number, number], maxs: [64, 16, 192] as [number, number, number] }] : []),
  ];
  await writeVmfSolidTool.handler({ path, solids: walls, material: "CONCRETE/CONCRETE01", backup: true, confirm: true }, ctx as never);
  await writePortalTool.handler(
    {
      path,
      classname: "func_areaportal",
      mins: [-64, -4, 0] as [number, number, number],
      maxs: [64, 4, 128] as [number, number, number],
      backup: true,
      confirm: true,
    },
    ctx as never,
  );
  return path;
}

describe("the areaportal shape check", () => {
  it("seals a portal whose rim faces all touch world brushes", async () => {
    const path = await build("sealed", true);
    const result = (await checkAreaportalsTool.handler({ path }, ctx as never)) as {
      portalCount: number;
      gapCount: number;
      portals: Array<{ sealed: boolean; gaps: unknown[] }>;
      findings: Array<{ rule: string }>;
    };
    expect(result.portalCount).toBe(1);
    expect(result.gapCount).toBe(0);
    expect(result.portals[0]!.sealed).toBe(true);
  });

  it("reports the rim face with no world brush behind it", async () => {
    const path = await build("gap", false);
    const result = (await checkAreaportalsTool.handler({ path }, ctx as never)) as {
      portals: Array<{ sealed: boolean; gaps: unknown[] }>;
      findings: Array<{ rule: string }>;
    };
    expect(result.portals[0]!.sealed).toBe(false);
    expect(result.findings.map((finding) => finding.rule)).toContain("portal-gap");
    expect(result.portals[0]!.gaps.length).toBeGreaterThan(0);
  });

  it("reports a portal buried in a solid block, where the rim is sealed but no opening exists", async () => {
    const path = join(root, "embedded.vmf");
    await writeVmf.handler({ path, skyname: "sky_l4d_rural02_hdr", gridSpacing: 64, confirm: true }, ctx as never);
    await writeVmfSolidTool.handler(
      {
        path,
        solids: [{ shape: "box" as const, mins: [-256, -256, -64] as [number, number, number], maxs: [256, 256, 192] as [number, number, number] }],
        material: "CONCRETE/CONCRETE01",
        backup: true,
        confirm: true,
      },
      ctx as never,
    );
    await writePortalTool.handler(
      {
        path,
        classname: "func_areaportal",
        mins: [-64, -4, 0] as [number, number, number],
        maxs: [64, 4, 128] as [number, number, number],
        backup: true,
        confirm: true,
      },
      ctx as never,
    );
    const result = (await checkAreaportalsTool.handler({ path }, ctx as never)) as {
      findings: Array<{ rule: string }>;
    };
    expect(result.findings.map((finding) => finding.rule)).toContain("portal-not-in-opening");
  });
});
