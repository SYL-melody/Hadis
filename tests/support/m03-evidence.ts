import { mkdir, writeFile } from "node:fs/promises";
import { arch, platform, release } from "node:os";
import { join, resolve } from "node:path";

export async function saveM03Evidence(layer: "contracts" | "e2e", name: string, result: object) {
  const directory = resolve(
    process.env.HADIS_M03_EVIDENCE_DIR ?? "test-results/m0-3",
    layer,
    [platform(), arch()].join("-"),
  );
  await mkdir(directory, { recursive: true });
  const evidence = {
    case: name,
    layer,
    result: "passed",
    environment: { platform: platform(), arch: arch(), release: release(), node: process.versions.node },
    observations: result,
  };
  await writeFile(join(directory, [name, "json"].join(".")), `${JSON.stringify(evidence, null, 2)}\n`);
}
