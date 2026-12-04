export interface HoerenLinks {
  easyGerman: string[];
  zdf: string[];
}

function parseLinkLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export async function loadHoerenLinks(): Promise<HoerenLinks> {
  const [easyRes, zdfRes] = await Promise.all([
    fetch('./links/easygerman.txt'),
    fetch('./links/ZDF.txt'),
  ]);

  if (!easyRes.ok || !zdfRes.ok) {
    throw new Error('Failed to load local Hören link files.');
  }

  const [easyText, zdfText] = await Promise.all([easyRes.text(), zdfRes.text()]);

  return {
    easyGerman: parseLinkLines(easyText),
    zdf: parseLinkLines(zdfText),
  };
}
