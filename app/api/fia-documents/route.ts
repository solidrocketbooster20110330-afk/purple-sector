type FiaDocument = { title: string; url: string; published?: string };

function decodeHtml(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#8217;/g, "’")
    .replace(/&#8211;/g, "–")
    .replace(/&#(\\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET() {
  const headers = {
    "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900",
  };

  try {
    const response = await fetch(
      "https://www.fia.com/documents/championships/fia-formula-one-world-championship-",
      {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; PurpleSector/1.0)" },
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      return Response.json({ error: "FIA documents are temporarily unavailable" }, { status: 502, headers });
    }

    const html = await response.text();
    const documents: FiaDocument[] = [];
    const seen = new Set<string>();
    const anchorPattern = /<a\b[^>]*href=["']([^"']*\/system\/files\/decision-document\/[^"']+\.pdf(?:\?[^"']*)?)["'][^>]*>([\s\S]*?)<\/a>/gi;

    let match: RegExpExecArray | null;\n    while ((match = anchorPattern.exec(html)) !== null) {
      const url = new URL(decodeHtml(match[1]), "https://www.fia.com").toString();
      if (seen.has(url)) continue;
      seen.add(url);

      const title = decodeHtml(match[2].replace(/<[^>]*>/g, ""))
        .replace(/\s*Published on\s*/i, " · Published ");
      if (!title) continue;

      documents.push({ title, url });
      if (documents.length >= 50) break;
    }

    return Response.json(documents, { headers });
  } catch (error) {
    console.error("FIA documents API error:", error);
    return Response.json({ error: "Failed to load FIA documents" }, { status: 502, headers });
  }
}
