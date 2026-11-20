export class ErreurRequete extends Error {
    constructor(message, statut) { super(message); this.statut = statut; }
}
export function repondre(donnees, statut = 200) {
    return Response.json(donnees, { status: statut, headers: { 'Cache-Control': 'no-store' } });
}
export const erreur = (message, statut) => repondre({ erreur: message }, statut);
export async function lireJson(request) {
    const origine = request.headers.get('Origin');
    if (origine && origine !== new URL(request.url).origin) throw new ErreurRequete('Origine interdite', 403);
    if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) throw new ErreurRequete('Format invalide', 415);
    const texte = await request.text();
    if (new TextEncoder().encode(texte).length > 20000) throw new ErreurRequete('Données trop volumineuses', 413);
    try { return JSON.parse(texte); } catch { throw new ErreurRequete('JSON invalide', 400); }
}
export function gerer(fonction) {
    return async contexte => {
        try { return await fonction(contexte); }
        catch (probleme) {
            if (probleme instanceof ErreurRequete) return erreur(probleme.message, probleme.statut);
            console.error(probleme);
            return erreur('Erreur du serveur', 500);
        }
    };
}
export const maintenantIso = () => new Date().toISOString();
export const nouvelIdentifiant = () => crypto.randomUUID();
