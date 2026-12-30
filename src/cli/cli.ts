import { Command, Option } from "commander";
import { generateTemplate } from "../generator";
import loadInputs from "../generator/io-node.ts";
import { fileURLToPath } from "url";
import * as fs from "node:fs";
import * as path from "node:path";
import { fetchVersions } from "../generator/versions.ts";
import { DOMParser } from "@xmldom/xmldom";

const program = new Command();

program.name("mod-template-generator");

program
  .command("generate")
  .requiredOption("--mod-name <string>", "name of the mod")
  .requiredOption("--mod-id <string>", "id of the mod")
  .option("--mod-authors <string>", "authors of the mod")
  .option("--mod-description <string>", "description of the mod")
  .requiredOption("--package-name <string>", "package name")
  .requiredOption("--minecraft-version <string>", "minecraft version")
  .requiredOption("--output-folder <string>", "output folder")
  .addOption(
    new Option(
      "--gradle-plugin <string>",
      "choose between ModDevGradle and NeoGradle",
    )
      .makeOptionMandatory(true)
      .default("mdg")
      .choices(["moddevgradle", "mdg", "neogradle", "ng"]),
  )
  .addOption(
    new Option(
      "--executable-gradlew <string>",
      "strategy to make gradlew executable",
    )
      .default("workflow-step")
      .choices(["no", "workflow-step"]),
  )
  .option("--mixins", "Add a mixin config to the generated mod", false)
  .option("--disable-comments", "Disable explanation comments in files", false)
  .option("--minimal", "Minimize the amount of code in the generated project", false)
  .action(async (options) => {
    const {
      modName,
      modId,
      modAuthors,
      modDescription,
      packageName,
      minecraftVersion,
      outputFolder,
      gradlePlugin,
      executableGradlew,
      mixins,
      disableComments,
      minimal,
    } = options;

    const templatesFolder = fileURLToPath(
      import.meta.resolve("../src/assets/template"),
    );
    const templateInputs = await loadInputs(templatesFolder);
    const settings = {
      modName,
      modId,
      modAuthors,
      modDescription,
      packageName,
      minecraftVersion,
      useNeoGradle: gradlePlugin === "ng" || gradlePlugin === "neogradle",
      chmodGradlewStep: executableGradlew === "workflow-step",
      mixins: mixins,
      disableComments: disableComments,
      minimal: minimal,
    };
    const result = await generateTemplate(
      templateInputs,
      settings,
      await fetchVersions(settings, () => new DOMParser()),
    );

    fs.rmSync(outputFolder, { recursive: true, force: true });
    fs.mkdirSync(outputFolder, { recursive: true });
    let fileCount = 0;
    for (const [itemPath, itemContent] of Object.entries(result)) {
      const p = path.join(outputFolder, itemPath);
      if (itemContent === null) {
        fs.mkdirSync(p, { recursive: true });
      } else {
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, itemContent);
        fileCount++;
      }
    }
    console.log("Wrote %d files", fileCount);
  })
  .parse();
