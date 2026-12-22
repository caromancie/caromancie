import { ErreurRequete, gerer, lireJson, repondre } from "../../serveur/commun.js";

const destinataire = "caromancie.aide@gmail.com";

export const onRequestPost = gerer(async ({ request }) => {
    const formulaire = await lireJson(request);
    if (!formulaire || typeof formulaire !== "object" || Array.isArray(formulaire)) {
        throw new ErreurRequete("Le contenu du message est invalide.", 400);
    }

    let response;
    try {
        response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(destinataire)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(formulaire),
            signal: AbortSignal.timeout(10000),
        });
    } catch {
        throw new ErreurRequete("Le service d’envoi est momentanément indisponible. Réessayez dans quelques instants.", 502);
    }

    let resultat;
    try {
        resultat = await response.json();
    } catch {
        resultat = null;
    }
    if (!response.ok || (resultat?.success !== "true" && resultat?.success !== true)) {
        throw new ErreurRequete(
            typeof resultat?.message === "string" ? resultat.message : "Le service d’envoi n’a pas accepté le message. Réessayez dans quelques instants.",
            502,
        );
    }

    return repondre({ success: true });
});
