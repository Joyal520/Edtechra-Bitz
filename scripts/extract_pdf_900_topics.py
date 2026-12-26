import json
import re
from pathlib import Path
from pypdf import PdfReader

PDF_PATH = Path(r"C:\Users\hecsb\Downloads\EdTechraKnowledgeBitz900NewTopics.pdf")
OUT_PATH = Path("server/data/raw_900_topics.json")

CHAPTER_TO_CATEGORY = {
    "SCIENCE WONDERS": "science-wonders",
    "NATURE & EARTH": "nature-earth",
    "SPACE & UNIVERSE": "space-universe",
    "ANIMAL KINGDOM": "animal-kingdom",
    "WEIRD HISTORY": "weird-history",
    "MYSTERIES & UNSOLVED": "mysteries-unsolved",
    "PSYCHOLOGY & HUMAN MIND": "psychology-human-mind",
    "HUMAN BODY": "human-body",
    "TECHNOLOGY & FUTURE": "technology-future",
    "LIFE LESSONS": "life-lessons",
}

def clean_ws(text: str) -> str:
    text = text.replace("\u00a0", " ")
    text = re.sub(r"\s+", " ", text)
    return text.strip()

def main():
    reader = PdfReader(str(PDF_PATH))
    full_chunks = []
    # Pages 3..312 (0-indexed: 2..311) contain Topics 001..900
    for idx in range(2, 312):
        page_text = reader.pages[idx].extract_text() or ""
        # Remove recurring page headers/footers if any
        lines = []
        for line in page_text.splitlines():
            s = line.strip()
            if not s:
                continue
            if re.match(r"^EDTECHRA\s+KNOWLEDGE\s+BITZ\b", s, re.I):
                continue
            if re.match(r"^CHAPTER\s+\d+\s*[:•]", s, re.I):
                continue
            if re.match(r"^900\s+Fascinating\s+Discoveries", s, re.I):
                continue
            if re.match(r"^Page\s+\d+\b", s, re.I):
                continue
            if re.match(r"^\d+\s*$", s):
                continue
            lines.append(s)
        full_chunks.append("\n".join(lines))

    combined = "\n".join(full_chunks)

    # Split on TOPIC NNN • CATEGORY #MM
    topic_header_re = re.compile(
        r"TOPIC\s+(\d{1,3})\s*[•·\-–]\s*([A-Z &]+?)\s*#\s*(\d{1,2})\s*\n",
        re.MULTILINE,
    )
    matches = list(topic_header_re.finditer(combined))
    print(f"Found {len(matches)} topic headers")

    topics = []
    for i, m in enumerate(matches):
        num = int(m.group(1))
        cat_raw = clean_ws(m.group(2)).upper()
        cat_num = int(m.group(3))
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(combined)
        block = combined[start:end].strip()

        # Cut off chapter header bleed at the end of a chapter block
        chap_cut = re.search(r"\n\d{2}\s*\nCHAPTER|\nTopics Included in Chapter|\n90 NEW TOPICS", block)
        if chap_cut:
            block = block[:chap_cut.start()].strip()

        # Extract title, quick fact, learn more
        qf_match = re.search(r"QUICK\s+FACT\s*[•·\-–]\s*\d+\s+WORDS\s*\n", block, re.I)
        lm_match = re.search(r"LEARN\s+MORE\s*[•·\-–]\s*\d+\s+WORDS\s*\n", block, re.I)

        if not qf_match or not lm_match:
            print(f"WARNING: missing section markers on Topic {num:03d} ({cat_raw})")
            title = clean_ws(block.splitlines()[0]) if block else ""
            quick_fact = ""
            learn_more = ""
        else:
            title = clean_ws(block[:qf_match.start()])
            quick_fact = clean_ws(block[qf_match.end():lm_match.start()])
            learn_more = clean_ws(block[lm_match.end():])

        # Clean any stray trailing chapter number/title from learn_more
        learn_more = re.sub(
            r"\s+(?:0[1-9]|10)\s+(?:Science Wonders|Nature & Earth|Space & Universe|Animal Kingdom|Weird History|Mysteries & Unsolved|Psychology & Human Mind|Human Body|Technology & Future|Life Lessons).*$",
            "",
            learn_more,
        ).strip()
        learn_more = re.sub(
            r"\s+Surprising physics, chemistry, light, heat.*$",
            "",
            learn_more,
        ).strip()
        learn_more = re.sub(
            r"\s+Oceans, weather, forests, rocks,.*$",
            "",
            learn_more,
        ).strip()
        learn_more = re.sub(
            r"\s+Stars, planets, rockets, cosmic phenomena.*$",
            "",
            learn_more,
        ).strip()
        learn_more = re.sub(
            r"\s+Clever instincts, unusual survival tricks.*$",
            "",
            learn_more,
        ).strip()
        learn_more = re.sub(
            r"\s+Strange customs, forgotten inventions.*$",
            "",
            learn_more,
        ).strip()
        learn_more = re.sub(
            r"\s+Lost relics, eerie phenomena.*$",
            "",
            learn_more,
        ).strip()
        learn_more = re.sub(
            r"\s+Memory, dreams, biases, emotions.*$",
            "",
            learn_more,
        ).strip()
        learn_more = re.sub(
            r"\s+Organs, senses, reflexes, healing.*$",
            "",
            learn_more,
        ).strip()
        learn_more = re.sub(
            r"\s+AI, robotics, computing, clean energy.*$",
            "",
            learn_more,
        ).strip()
        learn_more = re.sub(
            r"\s+Habits, focus, kindness, resilience.*$",
            "",
            learn_more,
        ).strip()

        # Also clean trailing footer line like "EdTechra Knowledge Bitz" or page references
        learn_more = re.sub(r"\s+EDTECHRA\s+KNOWLEDGE\s+BITZ.*$", "", learn_more, flags=re.I).strip()
        learn_more = re.sub(r"\s+Category Index.*$", "", learn_more, flags=re.I).strip()
        # Strip trailing single-line next-chapter header bleed if any
        learn_more = re.sub(
            r"\s+(?:Science Wonders|Nature & Earth|Space & Universe|Animal Kingdom|Weird History|Mysteries & Unsolved|Psychology & Human Mind|Human Body|Technology & Future|Life Lessons)\s*$",
            "",
            learn_more,
        ).strip()

        cat_id = CHAPTER_TO_CATEGORY.get(cat_raw, cat_raw.lower().replace(" ", "-"))
        topics.append({
            "id": f"kb-v2-{num:03d}",
            "number": 100 + num,
            "raw_topic_number": num,
            "chapter_topic_number": cat_num,
            "category_id": cat_id,
            "category_name": cat_raw.title().replace("&", "&"),
            "title": title,
            "quick_fact": quick_fact,
            "learn_more": learn_more,
        })

    # Verify counts per category
    from collections import Counter
    counts = Counter(t["category_id"] for t in topics)
    print("Counts per category:")
    for k, v in counts.items():
        print(f"  {k}: {v}")
    print(f"Total extracted: {len(topics)}")

    # Check missing numbers
    nums = {t["raw_topic_number"] for t in topics}
    missing = [n for n in range(1, 901) if n not in nums]
    if missing:
        print(f"MISSING topic numbers ({len(missing)}): {missing[:20]}")

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(topics, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Saved to {OUT_PATH}")

if __name__ == "__main__":
    main()
