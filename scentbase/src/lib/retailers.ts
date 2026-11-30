/**
 * Liens de recherche vers des revendeurs (aucun achat dans l'app, aucun lien affilié).
 */
export function retailerLinks(brand: string, name: string) {
  const q = encodeURIComponent(`${brand} ${name}`);
  return [
    { name: "Sephora", url: `https://www.sephora.fr/recherche?q=${q}` },
    { name: "Nocibé", url: `https://www.nocibe.fr/fr/search?text=${q}` },
    { name: "Notino", url: `https://www.notino.fr/search.asp?exps=${q}` },
    { name: "Marionnaud", url: `https://www.marionnaud.fr/search?text=${q}` },
  ];
}
