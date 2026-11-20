import { courrielConnecte } from '../../../serveur/acces.js';
import { erreur } from '../../../serveur/commun.js';

export async function onRequest(contexte) {
    const { env, request } = contexte;
    const courriel = await courrielConnecte(request, env);
    const autorises = (env.ATELIER_COURRIELS || '').split(',').map(v => v.trim().toLowerCase()).filter(Boolean);
    if (!courriel || !autorises.includes(courriel)) return erreur('Accès à l’atelier réservé aux comptes autorisés.', 403);
    if (!env.BASE) return erreur('Base de données non configurée.', 503);
    contexte.data.courriel = courriel;
    return contexte.next();
}
