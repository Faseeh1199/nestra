/** Unsplash image URL helper (remote photography; a branded fallback renders if it fails). */
export const img = (id: string, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;
