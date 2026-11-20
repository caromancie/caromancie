// Modification (partielle) et suppression d'une idée : chaque changement est noté dans le journal, dans la même écriture.
import { ErreurRequete, gerer, lireJson, maintenantIso, repondre } from "../../../serveur/commun.js";
import { auteurDe, champsIdee, dtoIdee, ligneJournal, resumeModifications } from "../../../serveur/idees.js";

export const onRequestPut = gerer(async ({ request, env, data, params }) => {
    const existante = await env.BASE.prepare("SELECT * FROM idees WHERE identifiant = ?").bind(params.identifiant).first();
    if (!existante) throw new ErreurRequete("Idée introuvable.", 404);
    const demande = await lireJson(request);
    const changements = champsIdee(demande, { complet: false });
    const apres = { ...existante, ...changements, date_maj: maintenantIso() };
    const resume = resumeModifications(existante, apres);
    const requetes = [
        env.BASE.prepare(`UPDATE idees SET titre = ?, detail = ?, statut = ?, responsable = ?, branche = ?, visible_joueurs = ?, date_maj = ?
            WHERE identifiant = ?`)
            .bind(apres.titre, apres.detail, apres.statut, apres.responsable, apres.branche, apres.visible_joueurs, apres.date_maj, params.identifiant)
    ];
    if (resume) {
        const auteur = await auteurDe(env, data.courriel);
        requetes.push(ligneJournal(env, params.identifiant, apres.titre, auteur, "modifie", resume, apres.date_maj));
    }
    await env.BASE.batch(requetes);
    return repondre({ idee: dtoIdee({ ...apres, identifiant: params.identifiant }) });
});

export const onRequestDelete = gerer(async ({ request, env, data, params }) => {
    const origine = request.headers.get("Origin");
    if (origine && origine !== new URL(request.url).origin) throw new ErreurRequete("Origine interdite", 403);
    const existante = await env.BASE.prepare("SELECT * FROM idees WHERE identifiant = ?").bind(params.identifiant).first();
    if (!existante) throw new ErreurRequete("Idée introuvable.", 404);
    const auteur = await auteurDe(env, data.courriel);
    await env.BASE.batch([
        env.BASE.prepare("DELETE FROM idees WHERE identifiant = ?").bind(params.identifiant),
        ligneJournal(env, params.identifiant, existante.titre, auteur, "supprime", "", maintenantIso())
    ]);
    return repondre({ supprimee: params.identifiant });
});
