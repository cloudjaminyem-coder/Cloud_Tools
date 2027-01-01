export function telecharger(nom: string, contenu: string, type: string): void {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = nom;
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); }, 10_000);
}
