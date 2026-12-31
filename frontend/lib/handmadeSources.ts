export function handmadeSources(given: string = process.env.NEXT_PUBLIC_HANDMADE_SOURCES ?? ""): Readonly<Record<string, number>> {
  return given ? (JSON.parse(given) as Record<string, number>) : {};
}

export function sourcesOfCraft(name: string, held: number, counts: Readonly<Record<string, number>> = handmadeSources()): number {
  return counts[name.toLowerCase().replace(/[^a-z0-9]+/g, "-")] ?? held;
}
