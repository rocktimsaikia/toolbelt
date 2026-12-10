"use client";
import Clipboard from "@/components/clipboard";
import PanelHeader from "@/components/panel-header";
import {
  workbench,
  workbenchBody,
  workbenchColumns,
  workbenchSidebar,
} from "@/components/tool-workbench";
import ToolsHeader from "@/components/tools-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TOOLS } from "@/constants/tools";
import { RotateCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

const LOREM_WORDS = [
  "lorem",
  "ipsum",
  "dolor",
  "sit",
  "amet",
  "consectetur",
  "adipiscing",
  "elit",
  "sed",
  "do",
  "eiusmod",
  "tempor",
  "incididunt",
  "ut",
  "labore",
  "et",
  "dolore",
  "magna",
  "aliqua",
  "enim",
  "ad",
  "minim",
  "veniam",
  "quis",
  "nostrud",
  "exercitation",
  "ullamco",
  "laboris",
  "nisi",
  "aliquip",
  "ex",
  "ea",
  "commodo",
  "consequat",
  "duis",
  "aute",
  "irure",
  "in",
  "reprehenderit",
  "voluptate",
  "velit",
  "esse",
  "cillum",
  "fugiat",
  "nulla",
  "pariatur",
  "excepteur",
  "sint",
  "occaecat",
  "cupidatat",
  "non",
  "proident",
  "sunt",
  "culpa",
  "qui",
  "officia",
  "deserunt",
  "mollit",
  "anim",
  "id",
  "est",
  "laborum",
  "at",
  "vero",
  "eos",
  "accusamus",
  "accusantium",
  "doloremque",
  "laudantium",
  "totam",
  "rem",
  "aperiam",
  "eaque",
  "ipsa",
  "quae",
  "ab",
  "illo",
  "inventore",
  "veritatis",
  "et",
  "quasi",
  "architecto",
  "beatae",
  "vitae",
  "dicta",
  "sunt",
  "explicabo",
  "nemo",
  "ipsam",
  "voluptatem",
  "quia",
  "voluptas",
  "aspernatur",
  "aut",
  "odit",
  "fugit",
  "sed",
  "quia",
  "consequuntur",
  "magni",
  "dolores",
  "ratione",
  "sequi",
  "neque",
  "porro",
  "quisquam",
  "dolorem",
  "adipisci",
  "numquam",
  "eius",
  "modi",
  "tempora",
  "incidunt",
  "magnam",
  "quaerat",
  "voluptatem",
];

function generateLoremIpsum(
  paragraphs: number,
  sentencesPerParagraph: number,
  wordsPerSentence: number,
  startWithLorem: boolean,
  random: () => number = Math.random,
): string {
  const result: string[] = [];

  for (let p = 0; p < paragraphs; p++) {
    const sentences: string[] = [];

    for (let s = 0; s < sentencesPerParagraph; s++) {
      const words: string[] = [];

      for (let w = 0; w < wordsPerSentence; w++) {
        if (p === 0 && s === 0 && w === 0 && startWithLorem) {
          words.push("Lorem");
        } else if (p === 0 && s === 0 && w === 1 && startWithLorem) {
          words.push("ipsum");
        } else {
          const randomWord = LOREM_WORDS[Math.floor(random() * LOREM_WORDS.length)];
          words.push(
            w === 0
              ? randomWord.charAt(0).toUpperCase() + randomWord.slice(1)
              : randomWord,
          );
        }
      }

      sentences.push(`${words.join(" ")}.`);
    }

    result.push(sentences.join(" "));
  }

  return result.join("\n\n");
}

// Fixed-seed PRNG for the first render, so server and client produce the same text and
// the server HTML already contains it (faster LCP). Later generations use Math.random.
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export default function LoremIpsumGenerator() {
  const [loremText, setLoremText] = useState(() =>
    generateLoremIpsum(3, 4, 8, true, seededRandom(42)),
  );
  const isFirstRender = useRef(true);
  const [paragraphs, setParagraphs] = useState(3);
  const [sentencesPerParagraph, setSentencesPerParagraph] = useState(4);
  const [wordsPerSentence, setWordsPerSentence] = useState(8);
  const [startWithLorem, setStartWithLorem] = useState(true);

  const handleGenerateText = useCallback(() => {
    const generated = generateLoremIpsum(
      paragraphs,
      sentencesPerParagraph,
      wordsPerSentence,
      startWithLorem,
    );
    setLoremText(generated);
  }, [paragraphs, sentencesPerParagraph, wordsPerSentence, startWithLorem]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    handleGenerateText();
  }, [handleGenerateText]);

  return (
    <div>
      <ToolsHeader tool={TOOLS["lorem-ipsum"]} />
      <div className={`${workbench} ${workbenchColumns}`}>
        <div className={workbenchBody}>
          <PanelHeader id="lorem-output" label="Placeholder text">
            <Clipboard text={loremText} />
          </PanelHeader>
          <textarea
            aria-labelledby="lorem-output"
            className="block h-56 w-full resize-y rounded-xl border border-border bg-muted/45 p-4 font-mono text-sm leading-relaxed text-foreground lg:h-72"
            value={loremText}
            readOnly
            placeholder="Your Lorem Ipsum text will appear here…"
          />
        </div>
        <div className={workbenchSidebar}>
          <h2 className="mb-4 text-sm font-semibold">Text settings</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 [&_input]:w-20 [&_input]:shrink-0 [&_label]:order-first">
              <Input
                id="paragraphs"
                type="number"
                min="1"
                max="20"
                value={paragraphs}
                onChange={(e) => setParagraphs(Math.max(1, Number(e.target.value)))}
              />
              <label htmlFor="paragraphs" className="text-muted-foreground text-sm mt-1">
                Paragraphs
              </label>
            </div>
            <div className="flex items-center justify-between gap-3 [&_input]:w-20 [&_input]:shrink-0 [&_label]:order-first">
              <Input
                id="sentences"
                type="number"
                min="1"
                max="20"
                value={sentencesPerParagraph}
                onChange={(e) =>
                  setSentencesPerParagraph(Math.max(1, Number(e.target.value)))
                }
              />
              <label htmlFor="sentences" className="text-muted-foreground text-sm mt-1">
                Sentences
              </label>
            </div>
            <div className="flex items-center justify-between gap-3 [&_input]:w-20 [&_input]:shrink-0 [&_label]:order-first">
              <Input
                id="words"
                type="number"
                min="3"
                max="30"
                value={wordsPerSentence}
                onChange={(e) => setWordsPerSentence(Math.max(3, Number(e.target.value)))}
              />
              <label htmlFor="words" className="text-muted-foreground text-sm mt-1">
                Words/Sentence
              </label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="startWithLorem"
                checked={startWithLorem}
                onChange={(event) => setStartWithLorem(event.target.checked)}
                className="cursor-pointer accent-brand"
              />
              <label htmlFor="startWithLorem" className="text-sm">
                Start with "Lorem ipsum"
              </label>
            </div>
          </div>
          <Button
            className="mt-5 h-11 bg-brand text-brand-foreground hover:bg-brand/90"
            onClick={handleGenerateText}
          >
            Generate New Text{" "}
            <RotateCw
              aria-hidden="true"
              className="inline-block ml-1 h-4 w-4"
              strokeWidth={2}
            />
          </Button>
        </div>
      </div>
    </div>
  );
}
