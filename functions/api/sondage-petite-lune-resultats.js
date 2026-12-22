import { ErreurRequete, gerer, repondre } from "../../serveur/commun.js";
import { URL_SCRIPT_PETITE_LUNE } from "../../serveur/sondage-petite-lune.js";

// Résultats agrégés renvoyés par le Web App Apps Script; aucune ligne individuelle n’est exposée.

export const onRequestGet = gerer(async () => {
    let resultat;
    try {
        const url = new URL(URL_SCRIPT_PETITE_LUNE);
        url.searchParams.set("action", "results");
        const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10000) });
        resultat = await response.json();
        if (!response.ok || !resultat?.success || !Number.isInteger(resultat.total)) {
            throw new ErreurRequete("Les résultats sont momentanément indisponibles.", 502);
        }
    } catch (probleme) {
        if (probleme instanceof ErreurRequete) throw probleme;
        throw new ErreurRequete("Les résultats sont momentanément indisponibles.", 502);
    }
    return repondre({
        total: resultat.total,
        totalFrequences: resultat.totalFrequences,
        interets: resultat.interets,
        frequences: resultat.frequences,
    });
});
