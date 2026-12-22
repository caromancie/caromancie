import { ErreurRequete, gerer, lireJson, repondre } from "../../serveur/commun.js";
import { URL_SCRIPT_PETITE_LUNE } from "../../serveur/sondage-petite-lune.js";

const choixInteret = new Set(["oui", "interessee", "non"]);
const choixFrequence = new Set(["mensuel", "trimestriel", "occasionnel"]);

export const onRequestPost = gerer(async ({ request }) => {
    const origine = request.headers.get("Origin");
    if (!origine || origine !== new URL(request.url).origin) throw new ErreurRequete("Origine interdite.", 403);
    const donnees = await lireJson(request);
    if (typeof donnees?.site !== "string" || typeof donnees?.temps !== "number") throw new ErreurRequete("Réponse invalide.", 400);
    if (donnees.site) throw new ErreurRequete("Réponse invalide.", 400);
    if (donnees.temps < 2500) throw new ErreurRequete("Veuillez prendre un instant pour répondre au sondage.", 400);
    if (!choixInteret.has(donnees.interet)) throw new ErreurRequete("Choisissez une réponse pour la première question.", 400);
    const frequence = donnees.interet === "non" ? null : donnees.frequence;
    if (donnees.interet !== "non" && !choixFrequence.has(frequence)) throw new ErreurRequete("Choisissez une fréquence de réception.", 400);

    let resultat;
    try {
        const response = await fetch(URL_SCRIPT_PETITE_LUNE, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "vote", interet: donnees.interet, frequence }),
            signal: AbortSignal.timeout(10000),
        });
        resultat = await response.json();
        if (!response.ok || !resultat?.success) {
            throw new ErreurRequete("L’enregistrement de votre réponse a échoué. Réessayez plus tard.", 502);
        }
    } catch (probleme) {
        if (probleme instanceof ErreurRequete) throw probleme;
        throw new ErreurRequete("Le service de sondage est momentanément indisponible.", 502);
    }
    return repondre({ success: true }, 201);
});
