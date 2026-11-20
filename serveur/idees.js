// Règles de la liste des idées de développement : validation, présentation et journal.
import { ErreurRequete, maintenantIso, nouvelIdentifiant } from "./commun.js";

export const STATUTS = { a_faire: "prévu", en_cours: "en cours", fait: "fait" };
const NOMS_RESPONSABLE = { S: "Sylvain", A: "Arnaud" };
const REGEX_BRANCHE = /^[a-z0-9][a-z0-9/_.-]{0,79}$/;

// Valide seulement les champs présents (modification partielle), ou tous avec des valeurs par défaut (création).
export function champsIdee(demande, { complet }) {
    if (!demande || typeof demande !== "object" || Array.isArray(demande)) throw new ErreurRequete("Données invalides.", 400);
    // Création : les valeurs absentes prennent leur défaut avant validation.
    const source = complet
        ? { statut: "a_faire", responsable: null, branche: "", detail: "", visible_joueurs: false, ...demande }
        : demande;
    const champs = {};
    if (complet || "titre" in source) {
        const titre = typeof source.titre === "string" ? source.titre.trim() : "";
        if (!titre || titre.length > 120) throw new ErreurRequete("Le titre doit faire entre 1 et 120 caractères.", 400);
        champs.titre = titre;
    }
    if (complet || "detail" in source) {
        const detail = typeof source.detail === "string" ? source.detail.trim() : "";
        if (detail.length > 2000) throw new ErreurRequete("Le détail ne peut pas dépasser 2000 caractères.", 400);
        champs.detail = detail;
    }
    if (complet || "statut" in source) {
        if (!Object.hasOwn(STATUTS, source.statut)) throw new ErreurRequete("Statut inconnu.", 400);
        champs.statut = source.statut;
    }
    if (complet || "responsable" in source) {
        if (source.responsable !== null && !Object.hasOwn(NOMS_RESPONSABLE, source.responsable)) {
            throw new ErreurRequete("Responsable inconnu.", 400);
        }
        champs.responsable = source.responsable;
    }
    if (complet || "branche" in source) {
        const branche = typeof source.branche === "string" ? source.branche.trim() : "";
        if (branche && !REGEX_BRANCHE.test(branche)) throw new ErreurRequete("Nom de branche invalide (minuscules, chiffres, tirets, barres obliques).", 400);
        champs.branche = branche;
    }
    if (complet || "visible_joueurs" in source) {
        if (typeof source.visible_joueurs !== "boolean") throw new ErreurRequete("Valeur invalide.", 400);
        champs.visible_joueurs = source.visible_joueurs ? 1 : 0;
    }
    return champs;
}

export function dtoIdee(ligne) {
    return {
        identifiant: ligne.identifiant,
        titre: ligne.titre,
        detail: ligne.detail,
        statut: ligne.statut,
        responsable: ligne.responsable,
        branche: ligne.branche,
        visible_joueurs: Boolean(ligne.visible_joueurs),
        ordre: ligne.ordre,
        date_maj: ligne.date_maj
    };
}

export function dtoJournal(ligne) {
    return { idee: ligne.idee, titre: ligne.titre, auteur: ligne.auteur, action: ligne.action, detail: ligne.detail, date: ligne.date };
}

// Nom affiché dans le journal, sans l'adresse e-mail. Les prénoms viennent de la variable
// ATELIER_NOMS (« adresse=Prénom,adresse=Prénom »), configurée dans Cloudflare et non dans ce dépôt public.
export async function auteurDe(env, courriel) {
    for (const paire of (env?.ATELIER_NOMS || "").split(",")) {
        const [adresse, nom] = paire.split("=").map(valeur => valeur.trim());
        if (adresse && nom && adresse.toLowerCase() === courriel) return nom.slice(0, 40);
    }
    return "Atelier";
}

// Décrit en français ce qui change entre deux versions d'une idée, pour le journal.
export function resumeModifications(avant, apres) {
    const lignes = [];
    if (avant.titre !== apres.titre) lignes.push(`Titre : « ${avant.titre} » → « ${apres.titre} »`);
    if (avant.statut !== apres.statut) lignes.push(`Statut : ${STATUTS[avant.statut]} → ${STATUTS[apres.statut]}`);
    if ((avant.responsable ?? "") !== (apres.responsable ?? "")) {
        lignes.push(`Responsable : ${NOMS_RESPONSABLE[avant.responsable] || "personne"} → ${NOMS_RESPONSABLE[apres.responsable] || "personne"}`);
    }
    if (avant.branche !== apres.branche) lignes.push(`Branche : ${avant.branche || "aucune"} → ${apres.branche || "aucune"}`);
    if (avant.detail !== apres.detail) lignes.push("Détail modifié");
    if (avant.visible_joueurs !== apres.visible_joueurs) lignes.push(apres.visible_joueurs ? "Marquée visible par les joueurs" : "Plus visible par les joueurs");
    return lignes.join(" ; ");
}

// Ajoute une idée et sa ligne de journal dans un même lot ; renvoie l'idée créée.
export async function ajouterIdee(env, courriel, champs) {
    const identifiant = nouvelIdentifiant();
    const maintenant = maintenantIso();
    const auteur = await auteurDe(env, courriel);
    const { suivant } = await env.BASE.prepare("SELECT COALESCE(MAX(ordre), 0) + 1 AS suivant FROM idees").first();
    const idee = { identifiant, ...champs, ordre: suivant, date_creation: maintenant, date_maj: maintenant };
    await env.BASE.batch([
        env.BASE.prepare(`INSERT INTO idees (identifiant, titre, detail, statut, responsable, branche, visible_joueurs, ordre, date_creation, date_maj)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
            .bind(identifiant, idee.titre, idee.detail, idee.statut, idee.responsable, idee.branche,
                idee.visible_joueurs, idee.ordre, maintenant, maintenant),
        ligneJournal(env, identifiant, idee.titre, auteur, "ajoute", "", maintenant)
    ]);
    return idee;
}

// Écriture d'une ligne de journal (à placer dans le même lot que la modification).
export function ligneJournal(env, idee, titre, auteur, action, detail, date) {
    return env.BASE.prepare("INSERT INTO idees_journal (idee, titre, auteur, action, detail, date) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(idee, titre, auteur, action, detail, date);
}
