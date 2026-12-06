import type { Codegen } from "@/constants/codegen";

// Runs at build time for the sample (so the page ships with its output) and in the
// browser once the reader edits the input. quicktype is large, so it loads on first use.
export async function generateCode(json: string, rootName: string, codegen: Codegen) {
  const { quicktype, InputData, jsonInputForTargetLanguage } = await import(
    "quicktype-core"
  );
  const input = jsonInputForTargetLanguage(codegen.lang);
  await input.addSource({ name: rootName, samples: [json] });
  const inputData = new InputData();
  inputData.addInput(input);
  const result = await quicktype({
    inputData,
    lang: codegen.lang,
    rendererOptions: codegen.rendererOptions,
  });
  return result.lines.join("\n").trim();
}
