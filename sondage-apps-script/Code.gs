const CHOIX_INTERET = ["oui", "interessee", "non"];
const CHOIX_FREQUENCE = ["mensuel", "trimestriel", "occasionnel"];
const CLE_TOTAL = "petite_lune_total";
const PREFIXE_INTERET = "petite_lune_interet_";
const PREFIXE_FREQUENCE = "petite_lune_frequence_";

function json(donnees) {
  return ContentService.createTextOutput(JSON.stringify(donnees))
    .setMimeType(ContentService.MimeType.JSON);
}

function nombre(properties, cle) {
  const valeur = Number(properties[cle] || 0);
  return Number.isSafeInteger(valeur) && valeur >= 0 ? valeur : 0;
}

function doPost(e) {
  try {
    const vote = JSON.parse(e?.postData?.contents || "{}");
    const frequence = vote.interet === "non" ? "" : vote.frequence;
    if (!CHOIX_INTERET.includes(vote.interet)
        || (vote.interet !== "non" && !CHOIX_FREQUENCE.includes(frequence))) {
      return json({ success: false, error: "invalid_vote" });
    }

    const verrou = LockService.getScriptLock();
    verrou.waitLock(10000);
    try {
      const props = PropertiesService.getScriptProperties();
      const actuelles = props.getProperties();
      const total = nombre(actuelles, CLE_TOTAL) + 1;
      const misesAJour = { [CLE_TOTAL]: String(total) };
      const cleInteret = PREFIXE_INTERET + vote.interet;
      misesAJour[cleInteret] = String(nombre(actuelles, cleInteret) + 1);
      if (frequence) {
        const cleFrequence = PREFIXE_FREQUENCE + frequence;
        misesAJour[cleFrequence] = String(nombre(actuelles, cleFrequence) + 1);
      }
      props.setProperties(misesAJour);
      return json({ success: true });
    } finally {
      verrou.releaseLock();
    }
  } catch (error) {
    console.error(error);
    return json({ success: false, error: "storage_error" });
  }
}

function doGet(e) {
  try {
    if (e?.parameter?.action !== "results") return json({ success: false, error: "not_found" });
    const properties = PropertiesService.getScriptProperties().getProperties();
    const total = nombre(properties, CLE_TOTAL);
    const interets = CHOIX_INTERET.map(choix => ({
      choix,
      nombre: nombre(properties, PREFIXE_INTERET + choix),
      pourcentage: total ? Math.round(nombre(properties, PREFIXE_INTERET + choix) * 100 / total) : 0,
    }));
    const frequences = CHOIX_FREQUENCE.map(choix => ({
      choix,
      nombre: nombre(properties, PREFIXE_FREQUENCE + choix),
    }));
    const totalFrequences = frequences.reduce((somme, ligne) => somme + ligne.nombre, 0);
    frequences.forEach(ligne => {
      ligne.pourcentage = totalFrequences ? Math.round(ligne.nombre * 100 / totalFrequences) : 0;
    });
    return json({ success: true, total, totalFrequences, interets, frequences });
  } catch (error) {
    console.error(error);
    return json({ success: false, error: "storage_error" });
  }
}
