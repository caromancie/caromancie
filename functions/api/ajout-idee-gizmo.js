// Ajout d'idée par Gizmo uniquement : aucun droit de lecture, modification, suppression ou lancement.
// Protégé par le secret GIZMO_SECRET (variable Pages production), transmis dans l'en-tête X-Gizmo-Secret.
import { gerer, lireJson, repondre, ErreurRequete } from "../../serveur/commun.js";
import { ajouterIdee, champsIdee, dtoIdee } from "../../serveur/idees.js";

function secretValide(request, env) {
    const attendu = env.GIZMO_SECRET || "";
    const recu = request.headers.get("X-Gizmo-Secret") || "";
    if (!attendu || recu.length !== attendu.length) return false;
    let diff = 0;
    for (let i = 0; i < attendu.length; i++) diff |= attendu.charCodeAt(i) ^ recu.charCodeAt(i);
    return diff === 0;
}

export const onRequestPost = gerer(async ({ request, env }) => {
    if (!env.BASE) throw new ErreurRequete("Base de données non configurée.", 503);
    if (!secretValide(request, env)) throw new ErreurRequete("Accès refusé.", 403);
    const demande = await lireJson(request);
    // Ajout uniquement : titre et détail, statut forcé à « prévu », aucun responsable ni branche.
    const champs = champsIdee(
        { titre: demande?.titre, detail: demande?.detail ?? "", statut: "a_faire", responsable: null, branche: "", visible_joueurs: false },
        { complet: true }
    );
    const idee = await ajouterIdee(env, "gizmo@caromancie.be", champs);
    return repondre({ idee: dtoIdee(idee) }, 201);
});
