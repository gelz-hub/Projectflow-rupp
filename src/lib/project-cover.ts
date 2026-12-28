const DEFAULT_COVERS = [
  '1522202176988-66273c2fd55f',
  '1517245386807-bb43f82c33c4',
  '1454165804606-c3d57bc86b40',
  '1518770660439-4636190af475',
  '1531497865144-0464ef8fb9a9',
  '1451187580459-43490279c0fa',
]

/** Picks a cover image from the title, so a project always gets the same one. */
export function defaultCover(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  const id = DEFAULT_COVERS[hash % DEFAULT_COVERS.length]
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&h=750&q=80`
}
