// Liste des idées de développement : lecture et ajout. Réservé à l'équipe (Cloudflare Access + middleware /api).
import { gerer, lireJson, repondre } from "../../../serveur/commun.js";
import { ajouterIdee, champsIdee, dtoIdee, dtoJournal, auteurDe } from "../../../serveur/idees.js";

export const onRequestGet = gerer(async ({ env, data }) => {
    const [idees, journal, pseudo] = await Promise.all([
        env.BASE.prepare("SELECT * FROM idees ORDER BY ordre, date_creation").all(),
        env.BASE.prepare("SELECT * FROM idees_journal ORDER BY date DESC, identifiant DESC LIMIT 40").all(),
        auteurDe(env, data.courriel)
    ]);
    // pseudo : sert seulement à choisir l'outil proposé par défaut (Claude Code ou Codex) sur la page.
    return repondre({ idees: idees.results.map(dtoIdee), journal: journal.results.map(dtoJournal), pseudo });
});

export const onRequestPost = gerer(async ({ request, env, data }) => {
    const champs = champsIdee(await lireJson(request), { complet: true });
    const idee = await ajouterIdee(env, data.courriel, champs);
    return repondre({ idee: dtoIdee(idee) }, 201);
});
