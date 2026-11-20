// Identité du joueur : jeton signé par Cloudflare Access, vérifié à chaque requête.
// Variables : ACCESS_EQUIPE (ex. « mon-equipe.cloudflareaccess.com ») et ACCESS_AUD (étiquette de l'application).
// En développement local uniquement : COURRIEL_DEV dans .dev.vars, accepté seulement sur localhost.

const DUREE_CACHE_CLES = 60 * 60 * 1000;
let cacheCles = { equipe: null, cles: new Map(), expiration: 0 };

function decoderBase64Url(texte) {
    const base64 = texte.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(texte.length / 4) * 4, "=");
    return Uint8Array.from(atob(base64), caractere => caractere.charCodeAt(0));
}

async function clesPubliques(equipe, forcer = false) {
    if (!forcer && cacheCles.equipe === equipe && Date.now() < cacheCles.expiration) return cacheCles.cles;
    const reponse = await fetch(`https://${equipe}/cdn-cgi/access/certs`);
    if (!reponse.ok) throw new Error("Clés Access indisponibles");
    const { keys } = await reponse.json();
    const cles = new Map();
    for (const cle of keys || []) {
        cles.set(cle.kid, await crypto.subtle.importKey("jwk", cle,
            { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]));
    }
    cacheCles = { equipe, cles, expiration: Date.now() + DUREE_CACHE_CLES };
    return cles;
}

async function verifierJeton(jeton, env) {
    const morceaux = jeton.split(".");
    if (morceaux.length !== 3) return null;
    const entete = JSON.parse(new TextDecoder().decode(decoderBase64Url(morceaux[0])));
    const charge = JSON.parse(new TextDecoder().decode(decoderBase64Url(morceaux[1])));
    if (entete.alg !== "RS256") return null;
    let cle = (await clesPubliques(env.ACCESS_EQUIPE)).get(entete.kid);
    // Access fait tourner ses clés : on recharge une fois si la clé est inconnue.
    if (!cle) cle = (await clesPubliques(env.ACCESS_EQUIPE, true)).get(entete.kid);
    if (!cle) return null;
    const valide = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cle, decoderBase64Url(morceaux[2]),
        new TextEncoder().encode(`${morceaux[0]}.${morceaux[1]}`));
    if (!valide) return null;
    const maintenant = Date.now() / 1000;
    const audiences = Array.isArray(charge.aud) ? charge.aud : [charge.aud];
    if (charge.iss !== `https://${env.ACCESS_EQUIPE}` || !audiences.includes(env.ACCESS_AUD)
        || !(charge.exp > maintenant) || (charge.nbf && charge.nbf > maintenant + 60)) return null;
    return typeof charge.email === "string" && charge.email.includes("@") ? charge.email.trim().toLowerCase() : null;
}

function lireCookie(request, nom) {
    for (const morceau of (request.headers.get("Cookie") || "").split(";")) {
        const [cle, ...valeur] = morceau.trim().split("=");
        if (cle === nom) return valeur.join("=");
    }
    return null;
}

export async function courrielConnecte(request, env) {
    const hote = new URL(request.url).hostname;
    if (env.COURRIEL_DEV && env.DEV_LOCAL === "oui" && (hote === "localhost" || hote === "127.0.0.1")) {
        // Un second joueur fictif peut être simulé en local pour tester le multijoueur.
        const autre = request.headers.get("X-Joueur-Dev");
        return (autre && /^[a-z0-9-]{1,20}$/.test(autre) ? `${autre}@dev.local` : env.COURRIEL_DEV).toLowerCase();
    }
    if (!env.ACCESS_EQUIPE || !env.ACCESS_AUD) return null;
    const jeton = request.headers.get("Cf-Access-Jwt-Assertion") || lireCookie(request, "CF_Authorization");
    if (!jeton) return null;
    try { return await verifierJeton(jeton, env); }
    catch (probleme) { console.error("Vérification Access impossible", probleme); return null; }
}
